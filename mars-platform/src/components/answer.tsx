import type { Action } from "@/lib/actions";
import { ActionForm } from "./forms";

/** Approve, or say what should change. */
export function Answer({ action, id, yes, no, ask }: { action: Action; id: string; yes: string; no: string; ask: string }) {
  return (
    <div className="answer">
      <ActionForm action={action} submit={yes}><input type="hidden" name="id" value={id} /><input type="hidden" name="approve" value="yes" /></ActionForm>
      <details><summary className="btn quiet">{no}</summary>
        <ActionForm action={action} submit="ابعت" className="stack"><input type="hidden" name="id" value={id} /><label>{ask}<textarea name="note" rows={3} required maxLength={3000} /></label></ActionForm>
      </details>
    </div>
  );
}
