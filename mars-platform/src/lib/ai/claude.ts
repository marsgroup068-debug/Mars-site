import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { Analysis, ContentFields, ContentMonth, Direction, Execution, InterviewTurn, SupportTurn } from "../schemas";
import { AIError, type Prompt, type Provider, type Result } from "./index";

const model = () => process.env.AI_MODEL || "claude-opus-5-6";

function explain(e: unknown): AIError {
  console.error("AI request failed:", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
  if (e instanceof Anthropic.AuthenticationError) return new AIError("مفتاح الذكاء الاصطناعي مش صحيح.");
  if (e instanceof Anthropic.APIError && /credit balance|billing/i.test(e.message)) return new AIError("رصيد حساب Claude Console خلص. اشحنه وجرب تاني.");
  if (e instanceof Anthropic.PermissionDeniedError || e instanceof Anthropic.NotFoundError) return new AIError("المفتاح ده ملوش صلاحية على الموديل المستخدم.");
  if (e instanceof Anthropic.RateLimitError) return new AIError("فيه ضغط على الذكاء الاصطناعي دلوقتي، أو وصلت لحد الصرف. جرب بعد شوية.");
  if (e instanceof Anthropic.APIConnectionError) return new AIError("مقدرناش نوصل للذكاء الاصطناعي. جرب تاني.");
  return new AIError("حصلت مشكلة في الذكاء الاصطناعي. جرب تاني.");
}

/** Free check that a key works before it is saved. */
export async function checkKey(apiKey: string): Promise<void> {
  try { await new Anthropic({ apiKey, authToken: null }).models.retrieve(model()); } catch (e) { throw explain(e); }
}

const tokens = (u: Anthropic.Beta.BetaUsage) =>
  ({ input: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), output: u.output_tokens });

async function ask<S extends z.ZodType>(
  apiKey: string | undefined, schema: S, effort: "low" | "medium" | "high", system: string, messages: Anthropic.Beta.BetaMessageParam[],
): Promise<Result<z.infer<S>>> {
  if (!apiKey) throw new AIError("مفتاح الذكاء الاصطناعي لسه متضافش في إعدادات السيرفر.");
  const client = new Anthropic({ apiKey, authToken: null });
  try {
    const message = await client.beta.messages.stream({
      model: model(),
      max_tokens: 64000,
      // If a safety classifier declines a request by mistake, the API retries it on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort, format: betaZodOutputFormat(schema) },
      system,
      messages,
    }).finalMessage();
    if (message.stop_reason !== "end_turn" || message.parsed_output == null) {
      console.error("AI reply not usable:", message.stop_reason);
      throw new AIError("الذكاء الاصطناعي ما كملش الرد. جرب تاني.");
    }
    return { value: message.parsed_output as z.infer<S>, usage: { model: message.model, ...tokens(message.usage) } };
  } catch (e) {
    if (e instanceof AIError) throw e;
    throw explain(e);
  }
}
/** Searches the web and returns notes with links. A plan can be written without it, so an unusable search comes back empty. */
async function search(apiKey: string | undefined, { system, user }: Prompt): Promise<Result<string>> {
  if (!apiKey) throw new AIError("مفتاح الذكاء الاصطناعي لسه متضافش في إعدادات السيرفر.");
  const client = new Anthropic({ apiKey, authToken: null });
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: user }];
  const usage = { model: model(), input: 0, output: 0 };
  let notes = "", container: string | undefined;
  try {
    // A long search pauses now and then; sending the turn back lets it go on.
    for (let turn = 0; turn < 5; turn++) {
      const message = await client.beta.messages.stream({
        model: model(), max_tokens: 32000, output_config: { effort: "medium" }, system, messages, container,
        tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 12 }, { type: "web_fetch_20260318", name: "web_fetch", max_uses: 8, max_content_tokens: 8000 }],
      }).finalMessage();
      const used = tokens(message.usage);
      usage.input += used.input; usage.output += used.output;
      container = message.container?.id ?? container;
      for (const block of message.content) {
        if (block.type !== "text") continue;
        const links = new Set((block.citations ?? []).flatMap((c) => c.type === "web_search_result_location" ? [c.url] : []));
        notes += block.text + [...links].map((url) => ` [${url}]`).join("");
      }
      if (message.stop_reason !== "pause_turn") {
        if (message.stop_reason !== "end_turn") console.error("Research stopped early:", message.stop_reason);
        break;
      }
      messages.push({ role: "assistant", content: message.content });
    }
  } catch (e) {
    // Web search can be switched off for an account. Anything else, like no credit, would stop the plan too.
    if (!(e instanceof Anthropic.BadRequestError) || /credit balance|billing/i.test(e.message)) throw explain(e);
    console.error("Research skipped:", e.message);
  }
  return { value: notes.trim(), usage };
}
const single = (p: Prompt): [string, Anthropic.Beta.BetaMessageParam[]] => [p.system, [{ role: "user", content: p.user }]];

export const claude = (key: string | undefined): Provider => ({
  interview: (system, history) => ask(key, InterviewTurn, "low", system, history.map(({ role, content }) => ({ role, content }))),
  support: (system, history) => ask(key, SupportTurn, "low", system, history.map(({ role, content }) => ({ role, content }))),
  research: (prompt) => search(key, prompt),
  analysis: (prompt) => ask(key, Analysis, "high", ...single(prompt)),
  direction: (prompt) => ask(key, Direction, "high", ...single(prompt)),
  execution: (prompt) => ask(key, Execution, "medium", ...single(prompt)),
  content: (prompt) => ask(key, ContentMonth, "medium", ...single(prompt)),
  rewrite: (prompt) => ask(key, ContentFields, "medium", ...single(prompt)),
});
