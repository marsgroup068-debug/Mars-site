import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { ContentFields, ContentMonth, InterviewTurn, Strategy } from "../schemas";
import { AIError, type Prompt, type Provider, type Result } from "./index";

let client: Anthropic | undefined;

async function ask<S extends z.ZodType>(
  schema: S, effort: "low" | "medium" | "high", system: string, messages: Anthropic.Beta.BetaMessageParam[],
): Promise<Result<z.infer<S>>> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AIError("مفتاح الذكاء الاصطناعي لسه متضافش في إعدادات السيرفر.");
  client ??= new Anthropic();
  try {
    const message = await client.beta.messages.stream({
      model: process.env.AI_MODEL || "claude-opus-5-6",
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
    console.error("AI request failed:", e);
    if (e instanceof Anthropic.AuthenticationError) throw new AIError("مفتاح الذكاء الاصطناعي مش صحيح.");
    if (e instanceof Anthropic.RateLimitError) throw new AIError("فيه ضغط على الذكاء الاصطناعي دلوقتي. جرب بعد دقيقة.");
    if (e instanceof Anthropic.APIConnectionError) throw new AIError("مقدرناش نوصل للذكاء الاصطناعي. جرب تاني.");
    throw new AIError("حصلت مشكلة في الذكاء الاصطناعي. جرب تاني.");
  }
}
const single = (p: Prompt): [string, Anthropic.Beta.BetaMessageParam[]] => [p.system, [{ role: "user", content: p.user }]];

export const claude: Provider = {
  interview: (system, history) => ask(InterviewTurn, "low", system, history.map(({ role, content }) => ({ role, content }))),
  strategy: (prompt) => ask(Strategy, "high", ...single(prompt)),
  content: (prompt) => ask(ContentMonth, "medium", ...single(prompt)),
  rewrite: (prompt) => ask(ContentFields, "medium", ...single(prompt)),
};
