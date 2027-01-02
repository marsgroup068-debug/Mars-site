"use server";
import { field, link, perform, picture, reelFrom, uuid, type ActionState } from "@/lib/actions";
import { run, one } from "@/lib/db";
import { BRIEF_FIELDS, PLATFORMS, type Brief } from "@/lib/schemas";
import { requireClient } from "@/lib/session";
import * as flow from "@/lib/workflow";
import { AIError } from "@/lib/ai";
import { after } from "next/server";

export async function supportChat(message: string): Promise<{ error: string } | { reply: string }> {
  const { project } = await requireClient();
  try {
    const { reply, job } = await flow.sendSupport(project.id, String(message));
    if (job) after(() => flow.runJob(job));
    return { reply };
  } catch (e) {
    if (e instanceof flow.RuleError || e instanceof AIError) return { error: e.message };
    throw e;
  }
}
export async function pay(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.submitPayment(project.id, uuid(form, "package"), field(form, "phone", 30), field(form, "reference", 200)), "وصلنا.");
}

export async function chat(message: string): Promise<{ error: string } | { reply: string; brief: Brief }> {
  const { project } = await requireClient();
  try { return await flow.sendMessage(project.id, String(message)); }
  catch (e) {
    if (e instanceof flow.RuleError || e instanceof AIError) return { error: e.message };
    throw e;
  }
}
export async function saveBrief(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(async () => {
    if (project.brief_completed_at) throw new flow.RuleError("الملف اتعتمد خلاص. لو فيه تعديل كلم فريق مارس.");
    await flow.saveBrief(project.id, Object.fromEntries(BRIEF_FIELDS.map((f) => [f.key, field(form, f.key)])));
    if (form.get("complete")) return flow.completeBrief(project.id);
  }, form.get("complete") ? "الملف اتعتمد." : "اتحفظ.");
}
export async function answerPlan(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.answerStrategy(uuid(form), project.id, form.get("approve") === "yes", field(form, "note")), "وصلنا ردك.");
}
export async function answerContent(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  const part = field(form, "part"), yes = form.get("approve") === "yes";
  return perform(() => flow.answerItems(project.id, form.get("id") ? uuid(form) : undefined, yes, field(form, "note"), part ? part === "scripts" : undefined), yes ? "اعتمدته." : "وصلنا ردك.");
}
export async function answerShoot(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.answerShoot(uuid(form), project.id, form.get("approve") === "yes", field(form, "note")), "وصلنا ردك.");
}
export async function addChannel(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(async () => {
    const platform = field(form, "platform");
    if (!(PLATFORMS as readonly string[]).includes(platform)) throw new flow.RuleError("اختار المنصة.");
    const url = link(form);
    if ((await one<{ n: number }>("select count(*)::int as n from channels where project_id = $1", [project.id]))!.n >= 20) throw new flow.RuleError("وصلت لأقصى عدد حسابات.");
    await run("insert into channels (project_id, platform, url) values ($1, $2, $3)", [project.id, platform, url]);
  }, "الحساب اتضاف.");
}
export async function grantChannel(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(async () => { await run("update channels set access = 'granted' where id = $1 and project_id = $2 and access = 'none'", [uuid(form), project.id]); });
}
export async function removeChannel(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(async () => { await run("delete from channels where id = $1 and project_id = $2", [uuid(form), project.id]); });
}
export async function addMedia(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(async () => flow.addMedia(project.id, field(form, "kind"), await picture(form), field(form, "note", 300)), "اترفعت.");
}
export async function removeMedia(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(async () => { await flow.removeMedia(uuid(form), project.id); });
}
export async function saveColors(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.saveColors(project.id, [field(form, "main"), field(form, "second")]));
}
export async function setLook(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.setLook(uuid(form), project.id, { template: field(form, "template"), style: field(form, "style"), photo: field(form, "photo") ? uuid(form, "photo") : null }), "التصميم اتغير.");
}
export async function saveScript(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.saveScript(uuid(form), project.id, field(form, "hook", 500), reelFrom(form)), "السكريبت اتحفظ.");
}
export async function changeHook(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.pickHook(uuid(form), project.id, Number(field(form, "index"))), "الهوك اتغير.");
}
export async function restoreScript(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.restoreScript(uuid(form), project.id, uuid(form, "version")), "النسخة رجعت.");
}
export async function renewScript(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.renewScript(uuid(form), project.id, field(form, "note", 3000)), "بدأنا نكتب.");
}
export async function bookShoot(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.bookShoot(project.id, uuid(form, "pack"), field(form, "reference", 200)), "وصلنا.");
}
export async function sendOwnVideo(_: ActionState, form: FormData) {
  const { project } = await requireClient();
  return perform(() => flow.sendOwnVideo(uuid(form), project.id, link(form)), "وصلنا الفيديو.");
}
