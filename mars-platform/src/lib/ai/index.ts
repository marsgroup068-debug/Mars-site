import type { Brief, ContentFields, ContentMonth, InterviewTurn, Strategy } from "../schemas";
import type { Message, Project } from "../types";
import { claude } from "./claude";
import { demo } from "./demo";

export type Usage = { model: string; input: number; output: number };
export type Result<T> = { value: T; usage?: Usage };
export type Prompt = { system: string; user: string };

export type Provider = {
  interview(system: string, history: Pick<Message, "role" | "content">[], brief: Brief): Promise<Result<InterviewTurn>>;
  strategy(prompt: Prompt, project: Project): Promise<Result<Strategy>>;
  content(prompt: Prompt, project: Project, strategy: Strategy): Promise<Result<ContentMonth>>;
  rewrite(prompt: Prompt, item: ContentFields, instructions: string): Promise<Result<ContentFields>>;
};

/** An AI failure whose message is safe to show to people. */
export class AIError extends Error {}

export const isDemo = () => process.env.AI_PROVIDER === "demo";
export const ai = (): Provider => (isDemo() ? demo : claude);
