// Creates staff accounts and resets passwords. Needs the service key, so it cannot live in the browser.
// Deployed with verify_jwt off because it verifies the caller itself: only an active owner gets through.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: object, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });
const ROLES = ["owner", "co_owner", "manager", "designer", "video_editor", "sales", "accountant", "employee"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "طريقة الطلب غير مدعومة" }, 405);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: caller } = await admin.auth.getUser(token);
    if (!caller?.user) return json({ error: "سجّل الدخول مرة أخرى" }, 401);
    const { data: me } = await admin.from("profiles").select("role, is_active").eq("id", caller.user.id).maybeSingle();
    if (!me?.is_active || me.role !== "owner") return json({ error: "المالك فقط يقدر يدير الحسابات" }, 403);

    const body = await req.json().catch(() => ({}));
    const password = String(body.password ?? "");
    if (password.length < 8 || password.length > 72) return json({ error: "كلمة المرور لازم تكون من 8 إلى 72 حرف" }, 400);

    if (body.action === "reset_password") {
      const { data: target } = await admin.from("profiles").select("id").eq("id", String(body.user_id ?? "")).maybeSingle();
      if (!target) return json({ error: "الموظف غير موجود" }, 404);
      const { error } = await admin.auth.admin.updateUserById(target.id, { password });
      if (error) { console.error("reset_password", error); return json({ error: "تعذر تغيير كلمة المرور" }, 400); }
      return json({ ok: true });
    }

    if (body.action === "create") {
      const username = String(body.username ?? "").trim().toLowerCase();
      const full_name = String(body.full_name ?? "").trim();
      if (!/^[a-z0-9._-]{3,64}$/.test(username)) return json({ error: "اسم المستخدم: 3 حروف إنجليزي أو أرقام على الأقل، من غير مسافات" }, 400);
      if (!full_name) return json({ error: "اكتب اسم الموظف" }, 400);
      if (!ROLES.includes(body.role)) return json({ error: "الدور غير صحيح" }, 400);
      const { data: taken } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
      if (taken) return json({ error: "اسم المستخدم مستخدم بالفعل" }, 409);
      // Staff sign in by username. The address only satisfies Supabase Auth and can never receive mail.
      const { data: made, error } = await admin.auth.admin.createUser({
        email: `${crypto.randomUUID()}@staff.mars.invalid`, password, email_confirm: true,
      });
      if (error || !made.user) { console.error("createUser", error); return json({ error: "تعذر إنشاء الحساب: " + (error?.message ?? "") }, 400); }
      const { error: pErr } = await admin.from("profiles").insert({
        id: made.user.id, username, full_name, role: body.role, job_title: String(body.job_title ?? "").trim() || null,
      });
      if (pErr) {
        await admin.auth.admin.deleteUser(made.user.id);   // no half-made accounts
        console.error("profile insert", pErr);
        return json({ error: "تعذر إنشاء ملف الموظف" }, 400);
      }
      return json({ id: made.user.id });
    }
    return json({ error: "طلب غير معروف" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "حدث خطأ في الخادم" }, 500);
  }
});
