import { BRIEF_GROUPS, type Brief } from "@/lib/schemas";

/** Every question of the brief as a form, one block per topic. */
export function BriefFields({ brief }: { brief: Brief }) {
  return BRIEF_GROUPS.map((g) => (
    <fieldset key={g.name}><legend>{g.name}</legend>
      {g.fields.map((f) => <label key={f.key}><span>{f.label}{f.required && " (أساسي)"}<small>{f.ask}</small></span><textarea name={f.key} aria-label={f.label} rows={2} defaultValue={brief[f.key] ?? ""} maxLength={3000} /></label>)}
    </fieldset>
  ));
}
