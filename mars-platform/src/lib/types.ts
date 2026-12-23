import type { Brief, ContentFields, Strategy } from "./schemas";

export type Project = {
  id: string; owner_id: string; status: "lead" | "active" | "paused"; package_name: string;
  posts_per_month: number; shoots_per_month: number; starts_on: string | null;
  brief: Brief; brief_completed_at: Date | null; created_at: Date;
};
export type Message = { id: string; role: "user" | "assistant"; content: string };
export type StrategyRow = {
  id: string; project_id: string; version: number; data: Strategy; client_note: string;
  status: "draft" | "client_review" | "changes_requested" | "approved";
};
export type Item = ContentFields & {
  id: string; project_id: string; shoot_id: string | null; month: number; scheduled_on: string;
  asset_url: string; client_note: string;
  status: "draft" | "client_review" | "changes_requested" | "approved" | "published";
};
export type Shoot = {
  id: string; project_id: string; starts_at: Date; location: string; notes: string; client_note: string;
  status: "proposed" | "confirmed" | "change_requested" | "done";
};
export type Channel = { id: string; platform: string; url: string; access: "none" | "granted" | "verified" };
export type Resource = { id: string; project_id: string | null; kind: "design" | "editing"; title: string; url: string; notes: string };
export type Settings = { playbook: string; meta_business_id: string };
export type Job = {
  id: string; project_id: string; kind: "interview" | "strategy" | "content" | "rewrite"; lock_key: string;
  params: { instructions?: string; month?: number; itemId?: string }; status: "running" | "done" | "failed"; error: string;
};
