"use server";
import { field, perform, type ActionState } from "@/lib/actions";
import { addLead } from "@/lib/site";

export async function sendEnquiry(_: ActionState, form: FormData): Promise<ActionState> {
  // People never see this field, so only a bot fills it.
  if (field(form, "website")) return { ok: "وصلنا" };
  return perform(() => addLead({ name: field(form, "name", 100), phone: field(form, "phone", 40), business: field(form, "business", 150), need: field(form, "need", 40), message: field(form, "message", 2000) }), "وصلنا");
}
