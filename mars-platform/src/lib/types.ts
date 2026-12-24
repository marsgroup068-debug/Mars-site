import type { Brief, ContentFields, Reel, Strategy } from "./schemas";

export type Project = {
  id: string; owner_id: string; status: "lead" | "active" | "paused"; package_name: string;
  level: number; suggested_level: number | null; posts_per_month: number; reels_per_month: number; shoots_per_month: number; starts_on: string | null; colors: string[]; trends: string; trends_at: Date | null;
  brief: Brief; brief_completed_at: Date | null; created_at: Date;
};
export type Message = { id: string; role: "user" | "assistant"; content: string };
export type StrategyRow = {
  id: string; project_id: string; version: number; data: Strategy; client_note: string;
  status: "draft" | "client_review" | "changes_requested" | "approved";
};
export type Item = ContentFields & {
  id: string; project_id: string; shoot_id: string | null; month: number; scheduled_on: string;
  asset_url: string; client_note: string; booked: boolean;
  status: "draft" | "client_review" | "changes_requested" | "approved" | "published";
};
export type ScriptVersion = { id: string; hook: string; reel: Reel | null; script: string; created_at: Date };
export type Shoot = {
  id: string; project_id: string; starts_at: Date; location: string; notes: string; client_note: string;
  status: "proposed" | "confirmed" | "change_requested" | "done";
};
export type Channel = { id: string; platform: string; url: string; access: "none" | "granted" | "verified" };
export type Resource = { id: string; project_id: string | null; kind: "design" | "editing"; title: string; url: string; notes: string };
export type Media = { id: string; kind: "logo" | "photo"; note: string };
export type Settings = { playbook: string; meta_business_id: string; team_review: boolean; payment_info: string };
export type Offer = { name: string; description: string; price: number; currency: string; period: "month" | "quarter"; level: number; posts_per_month: number; reels_per_month: number; shoots_per_month: number };
export type Package = Offer & { id: string; active: boolean };
export type Payment = {
  id: string; project_id: string; package_name: string; amount: number; currency: string; period: "month" | "quarter";
  level: number; posts_per_month: number; reels_per_month: number; shoots_per_month: number; phone: string; reference: string; status: "pending" | "confirmed" | "rejected"; created_at: Date;
};
export type ShootPack = { id: string; reels: number; price: number; currency: string };
export type Booking = ShootPack & { project_id: string; reference: string; status: "pending" | "confirmed" | "rejected" };
export type Job = {
  id: string; project_id: string; kind: "interview" | "support" | "strategy" | "content" | "rewrite"; lock_key: string;
  params: { instructions?: string; month?: number; itemId?: string; auto?: boolean }; status: "running" | "done" | "failed"; error: string; step: string;
};
