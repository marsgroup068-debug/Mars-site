"use server";
import { type Db, one, pool, rows, tx } from "@/lib/db";
import { action, Fields, guard, Oops, type Result } from "@/lib/form";
import { approvers, log, notify, seesClient, seesContent, seesShoot, seesTask } from "@/lib/work";
import { addDays, can, count, FORMAT, monthEnd, monthOf, nextStage, pathOf, PLATFORM, PRIORITY, SHOOT, STAGE, showDate, showMonth, TASK, today, type User } from "@/lib/words";

const getTask = async (u: User, id: number | null, db: Db = pool) => {
  const t = id && await one(`select t.* from tasks t where t.id = $1 and ${seesTask(u)}`, [id], db);
  if (!t) throw new Oops("المهمة دي مش موجودة.");
  return t;
};
const getContent = async (u: User, id: number | null, db: Db = pool) => {
  const c = id && await one(`select c.*, k.manager_id, k.name client from content c join clients k on k.id = c.client_id where c.id = $1 and ${seesContent(u)} for update of c`, [id], db);
  if (!c) throw new Oops("المحتوى ده مش موجود.");
  return c;
};
const checkClient = async (u: User, id: number | null, db: Db = pool) => { if (id && !(await one(`select 1 from clients k where id = $1 and ${seesClient(u)}`, [id], db))) throw new Oops("اختار العميل."); };

// ---------- Tasks ----------
export const saveTask = action(null, async (u, f) => {
  const id = f.idOr("id"), old = id ? await getTask(u, id) : null;
  const title = f.text("title", "عنوان المهمة"), client = f.idOr("client_id"), assignee = f.idOr("assignee_id") ?? (old ? null : u.id);
  if (client !== old?.client_id) await checkClient(u, client);
  // The person being checked can't switch the check off.
  const held = !!old?.needs_review && !can(u, "approve") && old.created_by !== u.id;
  const vals = [title, f.long("details"), client, assignee, f.pick("priority", PRIORITY, "الأولوية"), f.dateOr("due_on"), f.on("needs_review") || held, f.url("link")];
  const checklist = f.long("checklist").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 50)
    .map((text) => ({ text: text.slice(0, 200), done: !!old?.checklist.find((c: { text: string; done: boolean }) => c.text === text)?.done }));
  return tx(async (db) => {
    const row = await one<{ id: number }>(id
      ? "update tasks set title=$1, details=$2, client_id=$3, assignee_id=$4, priority=$5, due_on=$6, needs_review=$7, link=$8, checklist=$9 where id=$10 returning id"
      : "insert into tasks (title, details, client_id, assignee_id, priority, due_on, needs_review, link, checklist, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id",
      [...vals, JSON.stringify(checklist), id ?? u.id], db);
    if (assignee !== old?.assignee_id) await notify(db, [assignee], `مهمة جديدة من ${u.name}: ${title}`, `/tasks/${row!.id}`, u.id);
    await log(db, u, `${id ? "عدّل" : "ضاف"} مهمة «${title}»`, `/tasks/${row!.id}`);
    return { ok: id ? "اتحفظت" : "المهمة اتضافت" };
  });
});
export const setTask = action(null, async (u, f) => tx(async (db) => {
  const t = await getTask(u, f.idOr("id"), db);
  let to = f.pick("status", TASK, "الحالة");
  if (to === t.status) return;
  const mayApprove = can(u, "approve") || (t.created_by === u.id && t.assignee_id !== u.id), held = to === "done" && t.needs_review && !mayApprove;
  if (held) to = "review";
  if (to === t.status) throw new Oops("المهمة مستنية حد يراجعها ويعتمدها.");
  await db.query("update tasks set status = $2, done_at = case when $2 = 'done' then now() end where id = $1", [t.id, to]);
  if (to === "review") await notify(db, await approvers(db), `محتاجة مراجعة: ${t.title}`, `/tasks/${t.id}`, u.id);
  else await notify(db, [t.assignee_id, ...(to === "done" ? [t.created_by] : [])], `${u.name} نقل «${t.title}» لـ «${TASK[to][0]}»`, `/tasks/${t.id}`, u.id);
  await log(db, u, `نقل مهمة «${t.title}» لـ «${TASK[to][0]}»`, `/tasks/${t.id}`);
  return { ok: held ? "راحت للمراجعة" : TASK[to][0] };
}));
export const toggleCheck = action(null, async (u, f) => {
  const t = await getTask(u, f.idOr("id")), i = f.int("i");
  if (!t.checklist[i]) return;
  await pool.query("update tasks set checklist = jsonb_set(checklist, array[$2::text, 'done'], to_jsonb(not (checklist->$2::int->>'done')::boolean)) where id = $1", [t.id, i]);
});
export const deleteTask = action(null, async (u, f) => {
  const t = await getTask(u, f.idOr("id"));
  if (u.role !== "owner" && t.created_by !== u.id) throw new Oops("اللي ضاف المهمة أو المدير بس اللي يقدر يمسحها.");
  await tx(async (db) => {
    await db.query("delete from comments where about = 'task' and ref_id = $1", [t.id]);
    await db.query("delete from tasks where id = $1", [t.id]);
    await log(db, u, `مسح مهمة «${t.title}»`);
  });
  return { ok: "اتمسحت", href: "/tasks" };
});
export const addComment = action(null, async (u, f) => {
  const about = f.pick("about", { task: 1, content: 1, lead: 1 }), id = f.id("id", "العنصر"), body = f.text("body", "التعليق", 3000);
  let to: number[], title: string, href: string;
  if (about === "task") { const t = await getTask(u, id); to = [t.assignee_id, t.created_by]; title = t.title; href = `/tasks/${id}`; }
  else if (about === "content") { const c = await getContent(u, id); to = [c.writer_id, c.maker_id, c.manager_id]; title = c.title; href = `/content/${id}`; }
  else {
    const l = can(u, "sales") && await one("select * from leads where id = $1", [id]);
    if (!l) throw new Oops("مش موجود.");
    to = [l.owner_id]; title = l.name; href = `/sales/${id}`;
  }
  await tx(async (db) => {
    await db.query("insert into comments (about, ref_id, user_id, author, body) values ($1, $2, $3, $4, $5)", [about, id, u.id, u.name, body]);
    await notify(db, to, `${u.name} كتب على «${title}»: ${body.slice(0, 80)}`, href, u.id);
  });
});

// ---------- Content ----------
export const saveContent = action(null, async (u, f) => {
  const id = f.idOr("id"), title = f.text("title", "العنوان"), publish = f.dateOr("publish_on");
  return tx(async (db) => {
    const old = id ? await getContent(u, id, db) : null, client = old?.client_id ?? f.id("client_id", "العميل"), month = old?.month ?? monthOf(publish ?? today());
    if (!old) await checkClient(u, client, db);
    const format = f.pick("format", FORMAT, "النوع"), shoot = f.idOr("shoot_id");
    if (shoot && !(await one("select 1 from shoots where id = $1 and client_id = $2", [shoot, client], db))) throw new Oops("يوم التصوير ده لعميل تاني.");
    const vals = [title, format, f.picks("platforms", PLATFORM), publish, f.timeOr("publish_at"), f.idOr("writer_id"), f.idOr("maker_id"), f.long("idea"), f.long("script"), f.long("caption"), f.url("file_url"), f.url("post_url"), shoot];
    const row = await one<{ id: number }>(id
      ? "update content set title=$1, format=$2, platforms=$3, publish_on=$4, publish_at=$5, writer_id=$6, maker_id=$7, idea=$8, script=$9, caption=$10, file_url=$11, post_url=$12, shoot_id=$13, month = case when contract_id is null and $4::date is not null then date_trunc('month', $4::date)::date else month end, stage = case when stage = 'shoot' and $2 <> 'reel' then 'make' else stage end where id=$14 returning id"
      : "insert into content (title, format, platforms, publish_on, publish_at, writer_id, maker_id, idea, script, caption, file_url, post_url, shoot_id, client_id, month) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id",
      id ? [...vals, id] : [...vals, client, month], db);
    if (!id) await notify(db, [f.idOr("writer_id")], `محتوى جديد ليك: ${title}`, `/content/${row!.id}`, u.id);
    await log(db, u, `${id ? "عدّل" : "ضاف"} ${FORMAT[format]} «${title}»`, `/content/${row!.id}`);
    return { ok: id ? "اتحفظ" : "المحتوى اتضاف" };
  });
});
/** Moves a piece to another stage. Going past the internal review needs someone who may approve. */
async function moveStage(db: Db, u: User, id: number | null, stage: string, note = "") {
  const c = await getContent(u, id, db), path = pathOf(c.format), at = path.indexOf(c.stage), to = path.indexOf(stage), gate = path.indexOf("review");
  if (to < 0) throw new Oops("المرحلة دي مش موجودة في النوع ده.");
  if (to === at) return c;
  if (to > gate && at <= gate && !can(u, "approve")) throw new Oops("لازم حد عنده صلاحية المراجعة يعتمده الأول.");
  await db.query("update content set stage = $2, stage_at = now(), published_on = case when $2 = 'published' then $3::date end, client_note = case when $2 = 'client' then '' else client_note end where id = $1", [c.id, stage, today()]);
  if (note) await db.query("insert into comments (about, ref_id, user_id, author, body) values ('content', $1, $2, $3, $4)", [c.id, u.id, u.name, note]);
  const next = stage === "review" ? await approvers(db) : ["idea", "script"].includes(stage) ? [c.writer_id] : ["shoot", "make"].includes(stage) ? [c.maker_id] : [c.manager_id ?? c.maker_id];
  await notify(db, next, to < at ? `«${c.title}» رجع لـ «${STAGE[stage][0]}»${note && `: ${note.slice(0, 80)}`}` : `دورك في «${c.title}»: ${STAGE[stage][0]}`, `/content/${c.id}`, u.id);
  await log(db, u, `نقل «${c.title}» لـ «${STAGE[stage][0]}»`, `/content/${c.id}`);
  return c;
}
export const setStage = action(null, async (u, f) => {
  const stage = f.pick("stage", STAGE, "المرحلة");
  await tx((db) => moveStage(db, u, f.idOr("id"), stage, f.text("note", "", 3000)));
  return { ok: STAGE[stage][0] };
});
export const advance = action(null, async (u, f) => tx(async (db) => {
  const c = await getContent(u, f.idOr("id"), db), to = nextStage(c.format, c.stage);
  // The button names the stage it was drawn for, so a double click can't skip one.
  if (!to || c.stage !== f.text("from")) throw new Oops("المرحلة اتغيرت. حدّث الصفحة.");
  await moveStage(db, u, c.id, to);
  return { ok: STAGE[to][0] };
}));
export const moveDate = action(null, async (u, f) => {
  const day = f.date("day", "اليوم");
  if (f.text("kind") === "shoot") {
    const { rowCount } = await pool.query(`update shoots s set on_date = $2 from clients k where k.id = s.client_id and s.id = $1 and ${seesShoot(u)}`, [f.idOr("id"), day]);
    if (!rowCount) throw new Oops("التصوير ده مش موجود.");
  } else await tx(async (db) => { const c = await getContent(u, f.idOr("id"), db); await db.query("update content set publish_on = $2, month = case when contract_id is null and $2::date is not null then date_trunc('month', $2::date)::date else month end where id = $1", [c.id, day]); });
  return { ok: `اتنقل ليوم ${showDate(day)}` };
});
export const deleteContent = action(null, async (u, f) => {
  await tx(async (db) => {
    const c = await getContent(u, f.idOr("id"), db);
    if (u.role !== "owner" && !can(u, "clients") && c.manager_id !== u.id) throw new Oops("مسؤول العميل أو المدير بس اللي يقدر يمسحه.");
    if (c.stage === "published") throw new Oops("ده اتنشر خلاص. رجّعه لمرحلة قبلها الأول لو عايز تمسحه.");
    await db.query("delete from comments where about = 'content' and ref_id = $1", [c.id]);
    await db.query("delete from content where id = $1", [c.id]);
    await log(db, u, `مسح «${c.title}»`);
  });
  return { ok: "اتمسح", href: "/content" };
});

// ---------- Shoots ----------
export const saveShoot = action(null, async (u, f) => {
  const id = f.idOr("id"), day = f.dateOr("on_date"), crew = f.ids("crew"), title = f.text("title", "اسم التصوير");
  return tx(async (db) => {
    const old = id ? await one(`select s.* from shoots s join clients k on k.id = s.client_id where s.id = $1 and ${seesShoot(u)}`, [id], db) : null;
    if (id && !old) throw new Oops("التصوير ده مش موجود.");
    const client = old?.client_id ?? f.id("client_id", "العميل");
    if (!old) await checkClient(u, client, db);
    const vals = [title, day, f.timeOr("at_time"), f.text("location"), f.long("notes"), crew];
    if (id) await db.query("update shoots set title=$1, on_date=$2, at_time=$3, location=$4, notes=$5, crew=$6 where id=$7", [...vals, id]);
    else await db.query("insert into shoots (title, on_date, at_time, location, notes, crew, client_id, month) values ($1,$2,$3,$4,$5,$6,$7,$8)", [...vals, client, monthOf(day ?? today())]);
    if (day && (day !== old?.on_date || crew.some((c) => !old?.crew.includes(c)))) await notify(db, crew, `تصوير «${title}» يوم ${showDate(day)}`, "/shoots", u.id);
    await log(db, u, `${id ? "عدّل" : "ضاف"} تصوير «${title}»`, "/shoots");
    return { ok: id ? "اتحفظ" : "التصوير اتضاف" };
  });
});
/** Marking a shoot done also moves its reels on to editing. */
export const setShoot = action(null, async (u, f) => {
  const status = f.pick("status", SHOOT, "الحالة");
  return tx(async (db) => {
    const s = await one(`select s.* from shoots s join clients k on k.id = s.client_id where s.id = $1 and ${seesShoot(u)}`, [f.idOr("id")], db);
    if (!s) throw new Oops("التصوير ده مش موجود.");
    if (status === "done" && !s.on_date) throw new Oops("حدد يوم التصوير الأول.");
    await db.query("update shoots set status = $2 where id = $1", [s.id, status]);
    const moved = status === "done" ? await rows("update content set stage = 'make', stage_at = now() where shoot_id = $1 and stage = 'shoot' returning id, title, maker_id", [s.id], db) : [];
    for (const c of moved) await notify(db, [c.maker_id], `«${c.title}» اتصور وجاهز للمونتاج`, `/content/${c.id}`, u.id);
    await log(db, u, `تصوير «${s.title}»: ${SHOOT[status][0]}`, "/shoots");
    return { ok: moved.length ? `اتسجل، و${count(moved.length, "ريل", "ريلين", "ريلز")} راح للمونتاج` : "اتسجل" };
  });
});

// ---------- The month, from the contract ----------
/** Creates whatever the contract promises for a month and isn't there yet. Running it twice adds nothing. */
export const planMonth = action("clients", async (u, f) => {
  const month = f.month("month"), end = monthEnd(month), only = f.idOr("client_id");
  if (end < today()) throw new Oops("الشهر ده خلص.");
  return tx(async (db) => {
    const list = await rows("select * from clients where status = 'active' and ($1::int is null or id = $1) and (starts_on is null or starts_on <= $3) and (ends_on is null or ends_on >= $2) order by id for update", [only, month, end], db);
    if (only && !list.length) throw new Oops("العميل مش شغالين معاه في الشهر ده.");
    let made = 0, contracts = 0;
    for (const k of list) {
      const start = [month, addDays(today(), 1), k.starts_on ?? month].sort().at(-1)!, first = start > end ? end : start;
      const items = await rows(`select x.*, s.name, s.makes, case s.makes when 'shoot' then (select count(*) from shoots where contract_id = x.id and month = $2)
        when 'task' then (select count(*) from tasks where contract_id = x.id and month = $2) else (select count(*) from content where contract_id = x.id and month = $2) end have
        from contract_items x join services s on s.id = x.service_id where x.client_id = $1 order by x.id`, [k.id, month], db);
      contracts += items.length;
      const slots: { item: (typeof items)[number]; n: number; pos: number }[] = [];
      for (const x of items) {
        for (let n = x.have; n < x.qty; n++) {
          made++;
          if (x.makes === "task") await db.query("insert into tasks (title, client_id, contract_id, month, assignee_id, created_by, due_on, details) values ($1,$2,$3,$4,$5,$6,$7,$8)",
            [`${x.name}${x.qty > 1 ? ` ${n + 1}` : ""} - ${k.name}`, k.id, x.id, month, x.maker_id ?? k.manager_id, u.id, end, x.notes]);
          else if (x.makes === "shoot") await db.query("insert into shoots (title, client_id, contract_id, month, crew, notes) values ($1,$2,$3,$4,$5,$6)", [`تصوير ${k.name}${x.qty > 1 ? ` ${n + 1}` : ""}`, k.id, x.id, month, x.maker_id ? [x.maker_id] : [], x.notes]);
          else slots.push({ item: x, n, pos: (n + 0.5) / x.qty });
        }
      }
      // Mix the formats, then spread them evenly over the days that are left.
      slots.sort((a, b) => a.pos - b.pos || a.item.id - b.item.id);
      const days = Math.round((Date.parse(end) - Date.parse(first)) / 864e5) + 1;
      for (const [i, { item: x, n }] of slots.entries())
        await db.query("insert into content (title, client_id, contract_id, month, format, publish_on, writer_id, maker_id, platforms) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
          [`${FORMAT[x.makes]} ${n + 1}`, k.id, x.id, month, x.makes, addDays(first, Math.floor((i * days) / slots.length)), x.writer_id ?? k.manager_id, x.maker_id ?? k.manager_id, ["facebook", "instagram"]]);
    }
    if (!contracts) throw new Oops("مفيش خدمات متسجلة في العقد. ضيفها من صفحة العميل الأول.");
    if (made) { await log(db, u, `جهز شغل ${showMonth(month)}: ${made} عنصر`, "/content"); await notify(db, (await rows<{ id: number }>("select id from users where active", [], db)).map((r) => r.id), `شغل ${showMonth(month)} اتجهز`, "/content", u.id); }
    return { ok: made ? `اتضاف ${count(made, "عنصر", "عنصرين", "عناصر")}` : "شغل الشهر كله متجهز قبل كده" };
  });
});

// ---------- The client's own page (no login: the secret link is the key) ----------
export async function clientAnswer(fd: FormData): Promise<Result> {
  return guard(async () => {
    const f = new Fields(fd), yes = f.text("answer") === "yes", note = f.text("note", yes ? "" : "التعديل المطلوب", 2000);
    await tx(async (db) => {
      const c = await one("select c.*, k.name client, k.manager_id from content c join clients k on k.id = c.client_id where c.id = $1 and k.share_token = $2 and k.status <> 'ended' for update of c", [f.idOr("id"), f.text("token")], db);
      if (!c || c.stage !== "client") throw new Oops("ده اترد عليه قبل كده. حدّث الصفحة.");
      await db.query("update content set stage = $2, stage_at = now(), client_note = $3 where id = $1", [c.id, yes ? "ready" : "make", note]);
      if (note) await db.query("insert into comments (about, ref_id, author, body) values ('content', $1, $2, $3)", [c.id, `العميل (${c.client})`, note]);
      const owners = await rows<{ id: number }>("select id from users where role = 'owner' and active", [], db);
      await notify(db, [c.manager_id, c.maker_id, ...owners.map((o) => o.id)], `${c.client} ${yes ? "وافق على" : "طلب تعديل في"} «${c.title}»`, `/content/${c.id}`);
      await log(db, { name: `العميل: ${c.client}` }, `${yes ? "وافق على" : "طلب تعديل في"} «${c.title}»`, `/content/${c.id}`);
    });
    return { ok: yes ? "شكرًا، اتسجلت موافقتك" : "وصلنا التعديل" };
  });
}
