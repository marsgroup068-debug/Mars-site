import type { Item } from "@/lib/types";
import { lengthOf, STAGES, type Reel, type Stage } from "@/lib/schemas";
import type { Action } from "@/lib/actions";
import { ActionForm } from "./forms";

/** What each of Google's four circles means for a reel. */
export const CIRCLE: Record<Stage, { name: string; who: string; aim: string }> = {
  See: { name: "يعرفنا", who: "ناس ممكن تحتاجنا ولسه مش بتدور", aim: "نلفت نظرهم من غير بيع" },
  Think: { name: "يفكر", who: "ناس بتقارن وبتسأل", aim: "نجاوب ونكسب ثقتهم" },
  Do: { name: "يشتري", who: "ناس جاهزة تاخد القرار", aim: "نشيل آخر تردد" },
  Care: { name: "يرجع", who: "ناس اشترت قبل كده", aim: "نرجّعهم ويرشحونا" },
};
/** Four circles inside each other, with the one this script speaks to filled in. */
export function Rings({ stage, size = 22 }: { stage?: Stage; size?: number }) {
  const at = stage ? STAGES.indexOf(stage) : -1;
  return <svg className="rings" viewBox="0 0 44 44" width={size} height={size} aria-hidden>
    {[20.5, 15, 9.5, 4].map((r, i) => <circle key={r} cx={22} cy={22} r={r} data-on={i === at || undefined} />)}</svg>;
}
export const StageTag = ({ stage }: { stage: Stage }) => <span className="stage"><Rings stage={stage} />{CIRCLE[stage].name} <bdi>{stage}</bdi></span>;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export const scriptText = (i: Item): string => !i.reel ? `${i.hook}\n\n${i.script}`
  : [`الهوك: ${i.hook}`, ...i.reel.scenes.map((s, n) => `${n + 1}. ${s.say || "(من غير كلام)"}\n   اللقطة: ${s.show}${s.screen ? `\n   على الشاشة: ${s.screen}` : ""}`), `CTA: ${i.reel.cta}`].join("\n\n");
export const filmParts = (hook: string, r: Reel) => [{ label: "الهوك", say: hook, show: r.hook_show },
  ...r.scenes.map((s, i) => ({ label: `مشهد ${i + 1}`, say: s.say, show: s.show })), { label: "CTA", say: r.cta, show: r.cta_show }];

/** The script from the first second to the last. `swap` lets the reader try another hook. */
export function ScriptView({ item: i, swap }: { item: Item; swap?: Action }) {
  const r = i.reel;
  if (!r) return <div className="script"><section className="hook"><h3>الهوك</h3><p className="line">{i.hook}</p></section>{i.script && <p className="pre">{i.script}</p>}</div>;
  let at = 3;
  return (
    <div className="script">
      <p className="aim"><StageTag stage={r.stage} /><span>بنكلم {CIRCLE[r.stage].who}. {r.why}</span></p>
      <section className="hook"><h3>الهوك <time>0:00</time></h3><p className="line">{i.hook}</p><p className="show">{r.hook_show}</p>
        {r.hooks.length > 0 && <div className="others"><h4>هوكات بديلة</h4>{r.hooks.map((h, n) => <div key={h + n}><span>{h}</span>
          {swap && <ActionForm action={swap} submit="استخدم ده" tone="quiet"><input type="hidden" name="id" value={i.id} /><input type="hidden" name="index" value={n} /></ActionForm>}</div>)}</div>}</section>
      <ol className="scenes">{r.scenes.map((s, n) => { const from = at; at += s.seconds; return (
        <li key={n}><h3>مشهد {n + 1} <time>{clock(from)}</time></h3>{s.say && <p className="line">{s.say}</p>}<p className="show">{s.show}</p>{s.screen && <p className="screen"><span className="sr">على الشاشة: </span>{s.screen}</p>}</li>); })}</ol>
      <section className="cta"><h3>CTA <time>{clock(at)}</time></h3><p className="line">{r.cta}</p><p className="show">{r.cta_show}</p></section>
      <p className="hint">المدة حوالي {lengthOf(r)} ثانية.</p>
    </div>
  );
}

const BLANK = { seconds: 5, say: "", show: "", screen: "" };
/** Every part of a script as fields. The empty scene at the end adds one, and clearing a scene removes it. */
export function ScriptFields({ item }: { item: Item }) {
  const r = item.reel, scenes = [...(r?.scenes ?? []), BLANK].slice(0, 12);
  return (
    <>
      <input type="hidden" name="reel" value="1" />
      <label>الدايرة<select name="stage" defaultValue={r?.stage ?? "See"}>{STAGES.map((s) => <option key={s} value={s}>{CIRCLE[s].name} ({s}): {CIRCLE[s].aim}</option>)}</select></label>
      <label>الهوك<textarea name="hook" rows={2} required maxLength={500} defaultValue={item.hook} /></label>
      <label>اللي بنشوفه مع الهوك<input name="hook_show" maxLength={1000} defaultValue={r?.hook_show} /></label>
      <label>هوكات بديلة، كل واحد في سطر<textarea name="hooks" rows={2} defaultValue={r?.hooks.join("\n")} /></label>
      {scenes.map((s, i) => <fieldset key={i}><legend>{s === BLANK ? "مشهد زيادة (اختياري)" : `مشهد ${i + 1}`}</legend>
        <label>الكلام<textarea name={`scene.${i}.say`} rows={2} maxLength={1000} defaultValue={s.say} /></label>
        <label>اللقطة<input name={`scene.${i}.show`} maxLength={1000} defaultValue={s.show} /></label>
        <label>المكتوب على الشاشة<input name={`scene.${i}.screen`} maxLength={200} defaultValue={s.screen} /></label>
        <label>المدة بالثواني<input name={`scene.${i}.seconds`} type="number" min={1} max={60} defaultValue={s.seconds} /></label></fieldset>)}
      <label>الـ CTA<textarea name="reel_cta" rows={2} required maxLength={500} defaultValue={r?.cta} /></label>
      <label>اللي بنشوفه مع الـ CTA<input name="cta_show" maxLength={1000} defaultValue={r?.cta_show} /></label>
      <input type="hidden" name="why" value={r?.why ?? ""} />
    </>
  );
}
