import type { Analysis, Brief, ContentBatch, ContentDraft, ContentFields, Direction, Execution, InterviewTurn, Strategy, SupportTurn } from "../schemas";
import { one } from "../db";
import { decrypt } from "../secret";
import type { Message, Project } from "../types";
import { claude } from "./claude";
import { demo } from "./demo";

export type Usage = { model: string; input: number; output: number };
export type Result<T> = { value: T; usage?: Usage };
export type Prompt = { system: string; user: string };

export type Batch = { project: Project; strategy: Strategy; sessions: number; slots: { day: number; reel: boolean }[]; from: number; photos: string[] };

export type Provider = {
  interview(system: string, history: Pick<Message, "role" | "content">[], brief: Brief): Promise<Result<InterviewTurn>>;
  support(system: string, history: Pick<Message, "role" | "content">[]): Promise<Result<SupportTurn>>;
  /** What the web says about the market and competitors, as notes with links. Empty when nothing could be found. */
  research(prompt: Prompt): Promise<Result<string>>;
  analysis(prompt: Prompt, project: Project, start: string): Promise<Result<Analysis>>;
  direction(prompt: Prompt, project: Project): Promise<Result<Direction>>;
  execution(prompt: Prompt, project: Project): Promise<Result<Execution>>;
  /** Writes some of a month's pieces, in the order of the given slots. */
  content(prompt: Prompt, batch: Batch): Promise<Result<ContentBatch>>;
  rewrite(prompt: Prompt, item: ContentFields, instructions: string): Promise<Result<ContentDraft>>;
};

/** An AI failure whose message is safe to show to people. */
export class AIError extends Error {}

const savedKey = async () => (await one<{ ai_key: string }>("select ai_key from settings"))!.ai_key;
/** Real AI runs as soon as a key is saved in the studio, whatever AI_PROVIDER says. */
export const isDemo = async () => process.env.AI_PROVIDER === "demo" && !(await savedKey());
export const hasSavedKey = async () => !!(await savedKey());
export async function ai(): Promise<Provider> {
  const saved = await savedKey();
  if (!saved) return process.env.AI_PROVIDER === "demo" ? demo : claude(process.env.ANTHROPIC_API_KEY);
  const key = decrypt(saved);
  if (!key) throw new AIError("مفتاح الذكاء الاصطناعي المحفوظ مبقاش يتقري. فريق مارس محتاج يحطه تاني.");
  return claude(key);
}
