"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "الإيميل أو كلمة المرور مش صحيحة.",
  USER_ALREADY_EXISTS: "فيه حساب بالإيميل ده. سجل دخول.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "فيه حساب بالإيميل ده. سجل دخول.",
  PASSWORD_TOO_SHORT: "كلمة المرور لازم تكون 10 حروف على الأقل.",
  INVALID_EMAIL: "الإيميل مش صحيح.",
  INVALID_PASSWORD: "كلمة المرور الحالية مش صحيحة.",
};
const explain = (e: { code?: string; status: number }) =>
  e.status === 429 ? "محاولات كتير. استنى دقيقة وجرب تاني." : ERRORS[e.code ?? ""] ?? "حصلت مشكلة. جرب تاني.";

function useSubmit(send: (value: (name: string) => string) => Promise<{ error: { code?: string; status: number } | null }>, done: () => void) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError("");
    try {
      const { error } = await send((n) => String(data.get(n) ?? ""));
      if (error) setError(explain(error)); else { form.reset(); done(); return; }
    } catch { setError("مفيش اتصال بالسيرفر. جرب تاني."); }
    setBusy(false);
  }
  return { error, busy, setBusy, onSubmit };
}

export function SignIn() {
  const router = useRouter();
  const { error, busy, onSubmit } = useSubmit(
    (v) => authClient.signIn.email({ email: v("email").trim(), password: v("password") }),
    () => { router.push("/app"); router.refresh(); });
  return (
    <form onSubmit={onSubmit} method="post">
      <label>الإيميل<input name="email" type="email" dir="ltr" autoComplete="email" required /></label>
      <label>كلمة المرور<input name="password" type="password" dir="ltr" autoComplete="current-password" required /></label>
      <p role="alert" className="error">{error}</p>
      <button className="btn primary wide" disabled={busy}>{busy ? "لحظة..." : "دخول"}</button>
    </form>
  );
}

export function SignUp() {
  const router = useRouter();
  const { error, busy, onSubmit } = useSubmit(
    (v) => authClient.signUp.email({ name: v("name").trim(), email: v("email").trim(), password: v("password") }),
    () => { router.push("/app/interview"); router.refresh(); });
  return (
    <form onSubmit={onSubmit} method="post">
      <label>اسمك<input name="name" autoComplete="name" maxLength={100} required /></label>
      <label>الإيميل<input name="email" type="email" dir="ltr" autoComplete="email" required /></label>
      <label>كلمة المرور<input name="password" type="password" dir="ltr" autoComplete="new-password" minLength={10} maxLength={128} required /><small>10 حروف على الأقل</small></label>
      <p role="alert" className="error">{error}</p>
      <button className="btn primary wide" disabled={busy}>{busy ? "لحظة..." : "اعمل حساب"}</button>
    </form>
  );
}

export function ChangePassword() {
  const [ok, setOk] = useState(false);
  const { error, busy, setBusy, onSubmit } = useSubmit(
    (v) => { setOk(false); return authClient.changePassword({ currentPassword: v("current"), newPassword: v("next"), revokeOtherSessions: true }); },
    () => { setOk(true); setBusy(false); });
  return (
    <form onSubmit={onSubmit} method="post" className="stack narrow">
      <label>كلمة المرور الحالية<input name="current" type="password" dir="ltr" autoComplete="current-password" required /></label>
      <label>كلمة المرور الجديدة<input name="next" type="password" dir="ltr" autoComplete="new-password" minLength={10} maxLength={128} required /><small>10 حروف على الأقل</small></label>
      <div className="submit-row"><button className="btn primary" disabled={busy}>{busy ? "لحظة..." : "غيّر كلمة المرور"}</button>
        <span role="status" className={error ? "error" : "ok"}>{error || (ok && "اتغيرت، وخرجنا أي جهاز تاني.")}</span></div>
    </form>
  );
}

export function SignOut() {
  const router = useRouter();
  return <button className="link" onClick={async () => { await authClient.signOut(); router.push("/"); router.refresh(); }}>خروج</button>;
}
