"use client";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, type FormEvent, type ReactNode } from "react";
import type { Action } from "@/lib/actions";

/** A form that shows the action's result under its button and keeps what was typed if it fails. */
export function ActionForm({ action, submit, tone = "primary", ask, className, children }: {
  action: Action; submit: string; tone?: "primary" | "quiet" | "danger"; ask?: string; className?: string; children?: ReactNode;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || (ask && !window.confirm(ask))) return;
    const form = new FormData(e.currentTarget);
    startTransition(() => dispatch(form));
  }
  return (
    <form onSubmit={onSubmit} className={className}>
      {children}
      <div className="submit-row">
        <button className={`btn ${tone}`} disabled={pending}>{pending ? "لحظة..." : submit}</button>
        <span role="status" className={state.error ? "error" : "ok"}>{!pending && (state.error ?? state.ok)}</span>
      </div>
    </form>
  );
}

/** Refreshes the page's data while work is running in the background. */
export function KeepFresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
