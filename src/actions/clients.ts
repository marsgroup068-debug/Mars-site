"use server";
import { one, pool, tx } from "@/lib/db";
import { action, need, Oops } from "@/lib/form";
import { log, notify } from "@/lib/work";
import { CAMPAIGN, can, CLIENT, GOAL, LEAD, MAKES, PLATFORM, today } from "@/lib/words";

export const saveClient = action("clients", async (u, f) => {
  const id = f.idOr("id"), name = f.text("name", "اسم العميل"), starts = f.dateOr("starts_on"), ends = f.dateOr("ends_on"), manager = f.idOr("manager_id");
  if (starts && ends && ends < starts) throw new Oops("نهاية العقد قبل بدايته.");
  const labels = f.all("link_label"), links = f.all("link_url").flatMap((url, i) => {
    if (!url) return [];
    const full = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    if (!URL.canParse(full) || !/\./.test(full)) throw new Oops("فيه رابط مش صحيح.");
    return [{ label: (labels[i] || "رابط").slice(0, 60), url: full }];
  }).slice(0, 20);
  const vals = [name, f.text("contact"), f.text("industry"), f.text("phone"), f.pick("status", CLIENT, "الحالة"), starts, ends, manager, f.long("about"), JSON.stringify(links)];
  return tx(async (db) => {
    const old = id ? await one("select * from clients where id = $1", [id], db) : null;
    if (id && !old) throw new Oops("العميل ده مش موجود.");
    const row = await one<{ id: number }>(id
      ? "update clients set name=$1, contact=$2, industry=$3, phone=$4, status=$5, starts_on=$6, ends_on=$7, manager_id=$8, about=$9, links=$10 where id=$11 returning id"
      : "insert into clients (name, contact, industry, phone, status, starts_on, ends_on, manager_id, about, links) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id", id ? [...vals, id] : vals, db);
    // The fee is part of the form only for people who may see money.
    if (can(u, "finance")) await db.query("update clients set monthly_fee = $2, billing_day = $3 where id = $1", [row!.id, f.num("monthly_fee"), f.int("billing_day", "يوم الدفع", 1, 28)]);
    if (manager !== old?.manager_id) await notify(db, [manager], `بقيت مسؤول عن ${name}`, `/clients/${row!.id}`, u.id);
    await log(db, u, `${id ? "عدّل بيانات" : "ضاف"} العميل ${name}`, `/clients/${row!.id}`);
    return { ok: "اتحفظ", ...(!id && { href: `/clients/${row!.id}?tab=contract` }) };
  });
});
export const saveContractItem = action("clients", async (u, f) => {
  const client = f.id("client_id", "العميل");
  await pool.query(`insert into contract_items (client_id, service_id, qty, writer_id, maker_id, notes) values ($1,$2,$3,$4,$5,$6)
    on conflict (client_id, service_id) do update set qty = excluded.qty, writer_id = excluded.writer_id, maker_id = excluded.maker_id, notes = excluded.notes`,
    [client, f.id("service_id", "الخدمة"), f.int("qty", "العدد", 1, 100), f.idOr("writer_id"), f.idOr("maker_id"), f.text("notes", "", 500)]);
  await log(pool, u, "عدّل عقد عميل", `/clients/${client}?tab=contract`);
  return { ok: "اتحفظ في العقد" };
});
export const removeContractItem = action("clients", async (_u, f) => { await pool.query("delete from contract_items where id = $1", [f.idOr("id")]); return { ok: "اتشال من العقد" }; });
/** A new secret link; the old one stops working at once. */
export const renewLink = action("clients", async (_u, f) => {
  await pool.query("update clients set share_token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') where id = $1", [f.idOr("id")]);
  return { ok: "اتعمل رابط جديد، والقديم وقف" };
});
export const saveService = action("owner", async (_u, f) => {
  const id = f.idOr("id"), vals = [f.text("name", "اسم الخدمة"), f.text("unit"), f.num("price"), f.pick("makes", MAKES, "بتطلع إيه"), f.on("active")];
  await pool.query(id ? "update services set name=$1, unit=$2, price=$3, makes=$4, active=$5 where id=$6" : "insert into services (name, unit, price, makes, active) values ($1,$2,$3,$4,$5)", id ? [...vals, id] : vals);
  return { ok: "اتحفظت" };
});

// ---------- Ads ----------
export const saveCampaign = action("ads", async (u, f) => {
  const id = f.idOr("id"), starts = f.date("starts_on", "بداية الحملة"), ends = f.dateOr("ends_on"), name = f.text("name", "اسم الحملة");
  if (ends && ends < starts) throw new Oops("نهاية الحملة قبل بدايتها.");
  const vals = [f.id("client_id", "العميل"), name, f.pick("platform", PLATFORM, "المنصة"), f.pick("goal", GOAL, "الهدف"), f.num("budget"), starts, ends, f.pick("status", CAMPAIGN, "الحالة"), f.idOr("manager_id"), f.long("notes")];
  await tx(async (db) => {
    await db.query(id ? "update campaigns set client_id=$1, name=$2, platform=$3, goal=$4, budget=$5, starts_on=$6, ends_on=$7, status=$8, manager_id=$9, notes=$10 where id=$11"
      : "insert into campaigns (client_id, name, platform, goal, budget, starts_on, ends_on, status, manager_id, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", id ? [...vals, id] : vals);
    await log(db, u, `${id ? "عدّل" : "ضاف"} حملة «${name}»`, "/ads");
  });
  return { ok: "اتحفظت" };
});
export const saveStat = action("ads", async (_u, f) => {
  await pool.query(`insert into campaign_stats (campaign_id, on_date, spend, results, reach) values ($1,$2,$3,$4,$5)
    on conflict (campaign_id, on_date) do update set spend = excluded.spend, results = excluded.results, reach = excluded.reach`,
    [f.id("campaign_id", "الحملة"), f.past("on_date", "اليوم"), f.num("spend", "الصرف"), f.int("results"), f.int("reach")]);
  return { ok: "الأرقام اتسجلت" };
});
export const removeStat = action("ads", async (_u, f) => { await pool.query("delete from campaign_stats where id = $1", [f.idOr("id")]); return { ok: "اتمسح" }; });

// ---------- Sales ----------
export const saveLead = action("sales", async (u, f) => {
  const id = f.idOr("id"), name = f.text("name", "الاسم"), owner = f.idOr("owner_id"), old = id ? await one("select * from leads where id = $1", [id]) : null;
  const vals = [name, f.text("business"), f.text("phone"), f.text("source"), f.text("wants", "", 1000), f.num("value"), owner, f.dateOr("next_on")];
  await tx(async (db) => {
    const row = await one<{ id: number }>(id ? "update leads set name=$1, business=$2, phone=$3, source=$4, wants=$5, value=$6, owner_id=$7, next_on=$8 where id=$9 returning id"
      : "insert into leads (name, business, phone, source, wants, value, owner_id, next_on) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id", id ? [...vals, id] : vals, db);
    if (!row) throw new Oops("العميل المحتمل ده مش موجود.");
    if (owner !== old?.owner_id) await notify(db, [owner], `عميل محتمل ليك: ${name}`, `/sales/${row.id}`, u.id);
    await log(db, u, `${id ? "عدّل" : "ضاف"} عميل محتمل: ${name}`, `/sales/${row.id}`);
  });
  return { ok: "اتحفظ" };
});
export const setLead = action("sales", async (u, f) => {
  const stage = f.pick("stage", LEAD, "المرحلة"), l = await one("select * from leads where id = $1", [f.idOr("id")]);
  if (!l) throw new Oops("مش موجود.");
  if (l.stage === stage) return;
  await tx(async (db) => {
    await db.query("update leads set stage = $2, stage_at = now(), lost_reason = $3 where id = $1", [l.id, stage, stage === "lost" ? f.text("reason", "", 500) : ""]);
    await log(db, u, `نقل ${l.name} لـ «${LEAD[stage][0]}»`, `/sales/${l.id}`);
  });
  return { ok: LEAD[stage][0] };
});
/** Turns a won lead into a client, once. */
export const convertLead = action("sales", async (u, f) => {
  need(u, "clients");
  return tx(async (db) => {
    const l = await one("select * from leads where id = $1 for update", [f.idOr("id")], db);
    if (!l) throw new Oops("مش موجود.");
    if (l.client_id) return { href: `/clients/${l.client_id}` };
    const k = await one<{ id: number }>("insert into clients (name, contact, phone, manager_id, about, starts_on, monthly_fee) values ($1,$2,$3,$4,$5,$6,$7) returning id", [l.business || l.name, l.name, l.phone, l.owner_id, l.wants, today(), l.value], db);
    await db.query("update leads set stage = 'won', stage_at = now(), client_id = $2 where id = $1", [l.id, k!.id]);
    await log(db, u, `اتعاقدنا مع ${l.business || l.name}`, `/clients/${k!.id}`);
    return { ok: "بقى عميل. كمّل العقد", href: `/clients/${k!.id}?tab=contract` };
  });
});
