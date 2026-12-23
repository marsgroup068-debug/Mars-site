import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { ContentFields, ContentMonth, InterviewTurn, Strategy, SupportTurn } from "../schemas";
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
    const u = message.usage;
    return {
      value: message.parsed_output as z.infer<S>,
      usage: {
        model: message.model,
        input: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
        output: u.output_tokens,
      },
    };
  } catch (e) {
    if (e instanceof AIError) throw e;
    throw explain(e);
  }
}
const single = (p: Prompt): [string, Anthropic.Beta.BetaMessageParam[]] => [p.system, [{ role: "user", content: p.user }]];

export const claude = (key: string | undefined): Provider => ({
  interview: (system, history) => ask(key, InterviewTurn, "low", system, history.map(({ role, content }) => ({ role, content }))),
  support: (system, history) => ask(key, SupportTurn, "low", system, history.map(({ role, content }) => ({ role, content }))),
  strategy: (prompt) => ask(key, Strategy, "high", ...single(prompt)),
  content: (prompt) => ask(key, ContentMonth, "medium", ...single(prompt)),
  rewrite: (prompt) => ask(key, ContentFields, "medium", ...single(prompt)),
});
