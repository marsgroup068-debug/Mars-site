import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (data: object, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Reads a key from the classic single env var, or from the newer JSON env var ({"default": "..."}).
function pickKey(single?: string, multi?: string): string | undefined {
  if (single) return single;
  try {
    const parsed = JSON.parse(multi ?? "{}");
    return parsed?.default as string | undefined;
  } catch {
    return undefined;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "طريقة الطلب غير مدعومة" }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const username = String(body?.username ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!username || !password) {
      return json({ error: "اسم المستخدم وكلمة المرور مطلوبان" }, 400);
    }
    if (username.length > 64 || password.length > 256) {
      return json({ error: "بيانات الدخول غير صحيحة" }, 401);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = pickKey(
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
      Deno.env.get("SUPABASE_SECRET_KEYS"),
    );
    const anonKey = pickKey(
      Deno.env.get("SUPABASE_ANON_KEY"),
      Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"),
    );

    if (!url || !serviceKey || !anonKey) {
      console.error("Missing Supabase env configuration");
      return json({ error: "إعدادات الخادم غير مكتملة" }, 500);
    }

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const auth = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, is_active")
      .eq("username", username)
      .maybeSingle();

    if (profileError || !profile || !profile.is_active) {
      return json({ error: "بيانات الدخول غير صحيحة" }, 401);
    }

    const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.id);
    if (userError || !userData.user?.email) {
      return json({ error: "بيانات الدخول غير صحيحة" }, 401);
    }

    const { data, error } = await auth.auth.signInWithPassword({
      email: userData.user.email,
      password,
    });

    if (error || !data.session) {
      console.error("LOGIN_AUTH_FAILED", {
        message: error?.message,
        status: error?.status,
        code: error?.code,
      });
      return json({ error: "بيانات الدخول غير صحيحة" }, 401);
    }

    return json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  } catch (error) {
    console.error("Login error:", error);
    return json({ error: "حدث خطأ أثناء تسجيل الدخول" }, 500);
  }
});
