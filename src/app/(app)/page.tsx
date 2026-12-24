import { ArrowLeft, Camera, CheckSquare, FileText, Plus } from "lucide-react";
import Link from "next/link";
import { Modal } from "@/components/client";
import { ClientForm, TaskForm } from "@/components/forms";
import { Due, Empty, Head, LineKey, MonthLine, Panel, Stat, Tag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { accounts, clientList, INVOICES, seesClient, team, TURN } from "@/lib/work";
import { addDays, addMonths, can, count, egp, FORMAT, monthOf, num, showDay, showMonth, showTime, STAGE, TASK, today } from "@/lib/words";

export default async function Home() {
  const u = await requireUser(), now = today(), month = monthOf(now), soon = addDays(now, 7), money = can(u, "finance");
  const [people, clients, mine, turn, shoots, lines] = await Promise.all([team(), clientList(u),
    rows("select t.*, k.name client from tasks t left join clients k on k.id = t.client_id where assignee_id = $1 and t.status in ('todo','doing') and (due_on is null or due_on <= $2) order by due_on nulls last, array_position(array['urgent','high','normal','low'], priority) limit 12", [u.id, soon]),
    rows(`select c.id, c.title, c.format, c.stage, c.publish_on, k.name client from content c join clients k on k.id = c.client_id where c.stage <> 'published' and ${TURN} = $1 and (c.publish_on is null or c.publish_on <= $2) order by c.publish_on nulls last limit 12`, [u.id, addDays(now, 14)]),
    rows("select s.*, k.name client from shoots s join clients k on k.id = s.client_id where s.status = 'planned' and on_date between $1 and $2 and ($3 or $4 = any(crew)) order by on_date, at_time limit 8", [now, soon, can(u, "all_work"), u.id]),
    rows(`select k.id, k.name, json_agg(json_build_object('id', c.id, 'title', c.title, 'format', c.format, 'stage', c.stage) order by c.id) items from clients k join content c on c.client_id = k.id and c.month = $1 where k.status = 'active' and ${seesClient(u)} group by k.id order by k.name`, [month])]);
  const needs: [string, string, number][] = [], add = (n: number, text: string, href: string) => { if (n) needs.push([text, href, n]); };
  if (can(u, "approve")) {
    const r = (await one("select (select count(*) from content where stage = 'review') content, (select count(*) from tasks where status = 'review') tasks"))!;
    add(r.content, "محتوى مستني مراجعتك", "/content?view=board&stage=review"); add(r.tasks, "مهام مستنية اعتمادك", "/tasks?status=review");
  }
  if (can(u, "all_work")) add((await one("select count(*) n from tasks where status <> 'done' and due_on < $1 and assignee_id is distinct from $2", [now, u.id]))!.n, "مهام متأخرة على الفريق", "/tasks?late=1");
  if (can(u, "clients")) {
    add((await one("select count(*) n from clients k where status = 'active' and exists (select 1 from contract_items where client_id = k.id) and not exists (select 1 from content where client_id = k.id and month = $1) and not exists (select 1 from tasks where client_id = k.id and month = $1) and not exists (select 1 from shoots where client_id = k.id and month = $1)", [month]))!.n, `عملاء لسه ماتجهزش شغلهم في ${showMonth(month)}`, "/content");
    add((await one("select count(*) n from clients where status = 'active' and ends_on between $1 and $2", [now, addDays(now, 30)]))!.n, "عقود بتخلص خلال 30 يوم", "/clients");
  }
  if (can(u, "sales")) add((await one("select count(*) n from leads where stage not in ('won','lost') and next_on <= $1", [now]))!.n, "عملاء محتملين ميعاد متابعتهم جه", "/sales");
  if (can(u, "hr")) {
    add((await one("select count(*) n from leaves where status = 'pending'"))!.n, "طلبات إجازة مستنية رد", "/payroll?tab=leaves");
    const prev = addMonths(month, -1);
    add((await one("select count(*) n from users x where active and role = 'staff' and base_salary > 0 and (joined_on is null or joined_on < $2) and created_at < $2 and not exists (select 1 from payslips where user_id = x.id and month = $1)", [prev, month]))!.n, `مرتبات ${showMonth(prev)} لسه ماتصرفتش`, `/payroll?month=${prev.slice(0, 7)}`);
  }
  let cash = null;
  if (money) {
    const [m, inv, acc, bills] = await Promise.all([
      one("select coalesce(sum(e.amount) filter (where e.kind = 'in'), 0) got, coalesce(sum(e.amount) filter (where e.kind = 'out'), 0) spent from entries e join categories c on c.id = e.category_id where e.void_at is null and c.counts_as = 'profit' and e.on_date >= $1", [month]),
      one(`select coalesce(sum(rest) filter (where state in ('open','part','late')), 0) due, count(*) filter (where state = 'late') late from (${INVOICES}) x`), accounts(),
      one("select count(*) n from recurring r where active and day <= extract(day from $2::date) and not exists (select 1 from entries where recurring_id = r.id and period = $1 and void_at is null)", [month, now])]);
    cash = { got: m!.got, spent: m!.spent, due: inv!.due, held: acc.reduce((n, a) => n + a.balance, 0) };
    add(inv!.late, "فواتير فات ميعادها", "/invoices?state=late"); add(bills!.n, "مصاريف شهرية ميعادها جه", "/finance?tab=bills");
  }
  const setup = u.role === "owner" ? (await one("select exists (select 1 from users where role = 'staff' and password_hash is not null) team, exists (select 1 from users where role = 'staff' and base_salary > 0) pay, exists (select 1 from accounts where opening <> 0) or exists (select 1 from entries) money, exists (select 1 from clients) client, exists (select 1 from contract_items) contract, exists (select 1 from content where contract_id is not null) or exists (select 1 from tasks where contract_id is not null) plan"))! : null;
  const steps: [string, string, string, boolean][] = setup ? [["client", "ضيف أول عميل", "/clients", setup.client], ["contract", "حدد خدمات العميل ومين مسؤول عن كل خدمة", "/clients", setup.contract], ["plan", "جهز شغل الشهر بضغطة", "/content", setup.plan], ["pay", "اكتب مرتبات كريم ونرمين وصلاحياتهم", "/team", setup.pay], ["team", "ابعت لكل واحد رابط دخوله", "/team", setup.team], ["money", "اكتب رصيد الخزنة والبنك دلوقتي", "/finance?tab=accounts", setup.money]] : [];
  const left = steps.filter((s) => !s[3]).length;
  return <>
    <Head title={`أهلًا ${u.name.split(" ")[0]}`} sub={showDay(now)}>
      {can(u, "clients") && <Modal wide title="عميل جديد" label="عميل جديد"><ClientForm team={people} u={u} /></Modal>}
      <Modal title="مهمة جديدة" label={<><Plus />مهمة جديدة</>} className="btn primary"><TaskForm team={people} clients={clients} me={u.id} /></Modal></Head>
    {cash && <div className="stats"><Stat label="دخل الشهر" value={egp(cash.got)} href="/finance" /><Stat label="مصروفات الشهر" value={egp(cash.spent)} href="/finance" /><Stat label="صافي الشهر" value={egp(cash.got - cash.spent)} tone={cash.got < cash.spent ? "red" : cash.got > cash.spent ? "green" : undefined} href="/reports" /><Stat label="لينا عند العملاء" value={egp(cash.due)} href="/invoices" /><Stat label="الموجود في الحسابات" value={egp(cash.held)} tone={cash.held < 0 ? "red" : undefined} href="/finance?tab=accounts" /></div>}
    {!!left && <Panel title="ابدأ من هنا" action={<span className="hint">فاضل {count(left, "خطوة", "خطوتين", "خطوات").replace("واحد", "واحدة")}</span>} className="setup"><ol>{steps.map(([k, l, href, done]) => <li key={k} data-done={done || undefined}><Link href={href}>{l}{done && <span className="sr"> (خلصت)</span>}</Link></li>)}</ol></Panel>}
    <div className="split"><div>
      <Panel title="شغلي" action={<Link href="/tasks?who=me">كل مهامي</Link>}>
        {mine.length + turn.length ? <ul className="list">
          {mine.map((t) => <li key={`t${t.id}`}><Link href={`/tasks/${t.id}`}><CheckSquare aria-hidden /><span><b>{t.title}</b><small>{t.client ?? "شغل داخلي"}</small></span><Tag of={TASK} k={t.status} /><Due on={t.due_on} /></Link></li>)}
          {turn.map((c) => <li key={`c${c.id}`}><Link href={`/content/${c.id}`}><FileText aria-hidden /><span><b>{c.title}</b><small>{c.client}، {FORMAT[c.format]}</small></span><Tag of={STAGE} k={c.stage} /><Due on={c.publish_on} /></Link></li>)}</ul>
          : <Empty title="مفيش حاجة عليك الأسبوع ده"><p>أي مهمة أو محتوى ييجي دورك فيه هيظهر هنا.</p></Empty>}
      </Panel>
      <Panel title={`محتوى ${showMonth(month)}`} action={<Link href="/content">التقويم</Link>}>
        {lines.length ? <><ul className="months">{lines.map((k) => { const done = k.items.filter((c: { stage: string }) => c.stage === "published").length; return <li key={k.id}><Link href={`/clients/${k.id}?tab=content`}>{k.name}</Link><MonthLine items={k.items} /><span>{num(done)} من {num(k.items.length)}</span></li>; })}</ul><LineKey /></>
          : <Empty title="لسه مفيش محتوى متجهز للشهر ده">{can(u, "clients") && <Link className="btn" href="/content">جهز شغل الشهر</Link>}</Empty>}
      </Panel></div>
      <div>{!!needs.length && <Panel title="محتاج تصرف" className="needs"><ul>{needs.map(([text, href, n]) => <li key={text}><Link href={href}><b>{num(n)}</b><span>{text}</span><ArrowLeft aria-hidden /></Link></li>)}</ul></Panel>}
        <Panel title="التصوير الجاي" action={<Link href="/shoots">الكل</Link>}>{shoots.length ? <ul className="list">{shoots.map((s) => <li key={s.id}><Link href="/shoots"><Camera aria-hidden /><span><b>{s.title}</b><small>{[s.client, s.location, s.at_time && showTime(s.at_time)].filter(Boolean).join("، ")}</small></span><Due on={s.on_date} /></Link></li>)}</ul> : <p className="hint">مفيش تصوير خلال 7 أيام.</p>}</Panel></div></div>
  </>;
}
