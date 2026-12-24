"use server";
import { type Db, one, pool, rows, tx } from "@/lib/db";
import { action, Oops } from "@/lib/form";
import { advanceLeft, log } from "@/lib/work";
import { addDays, addMonths, count, daysBetween, egp, ltr, monthEnd, monthOf, showMonth, today, type User } from "@/lib/words";

type Entry = { kind: "in" | "out"; on: string; amount: number; account: number; category?: number; code?: string; client?: number | null; user?: number; invoice?: number; recurring?: number; period?: string; note?: string };
/** The only way money enters the book. */
async function post(db: Db, u: User, e: Entry) {
  const cat = await one(e.code ? "select * from categories where code = $1" : "select * from categories where id = $1", [e.code ?? e.category], db);
  if (cat?.kind !== e.kind) throw new Oops("اختار البند.");
  if (cat.counts_as === "ads" && !e.client) throw new Oops("اختار العميل صاحب ميزانية الإعلانات.");
  if (!(await one("select 1 from accounts where id = $1 and active", [e.account], db))) throw new Oops("اختار الحساب.");
  return (await one<{ id: number }>(`insert into entries (kind, on_date, amount, account_id, category_id, client_id, user_id, invoice_id, recurring_id, period, note, created_by)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`, [e.kind, e.on, e.amount, e.account, cat.id, e.client ?? null, e.user ?? null, e.invoice ?? null, e.recurring ?? null, e.period ?? null, e.note ?? "", u.id], db))!.id;
}
export const saveEntry = action("finance", async (u, f) => {
  const kind = f.pick("kind", { in: 1, out: 1, transfer: 1 }, "نوع الحركة"), amount = f.amount("amount", "المبلغ"), on = f.past("on_date", "التاريخ"), account = f.id("account_id", "الحساب"), note = f.text("note", "", 500);
  await tx(async (db) => {
    if (kind === "transfer") {
      const to = f.id("to_account_id", "الحساب المحوّل ليه");
      if (to === account) throw new Oops("اختار حسابين مختلفين.");
      await db.query("insert into entries (kind, on_date, amount, account_id, to_account_id, note, created_by) values ('transfer',$1,$2,$3,$4,$5,$6)", [on, amount, account, to, note, u.id]);
    } else await post(db, u, { kind, on, amount, account, category: f.id("category_id", "البند"), client: f.idOr("client_id"), note });
    await log(db, u, `سجّل ${kind === "in" ? "إيراد" : kind === "out" ? "مصروف" : "تحويل"} ${egp(amount)}${note && `: ${note}`}`, "/finance", true);
  });
  return { ok: "الحركة اتسجلت" };
});
export const voidEntry = action("finance", async (u, f) => {
  const reason = f.text("reason", "سبب الإلغاء", 300);
  await tx(async (db) => {
    const e = await one("select * from entries where id = $1 for update", [f.idOr("id")], db);
    if (!e || e.void_at) throw new Oops("الحركة دي ملغية قبل كده.");
    if (await one("select 1 from payslips where entry_id = $1", [e.id], db)) throw new Oops("ده مرتب. الغي الصرف من صفحة المرتبات.");
    const adv = await one("delete from advances where entry_id = $1 returning user_id", [e.id], db);
    if (adv && (await advanceLeft(adv.user_id, db)) < 0) throw new Oops("السلفة دي اتخصمت من مرتب قبل كده. الغي صرف المرتب الأول.");
    await db.query("update entries set void_at = now(), void_reason = $2 where id = $1", [e.id, reason]);
    await log(db, u, `لغى حركة ${egp(e.amount)}: ${reason}`, "/finance", true);
  });
  return { ok: "الحركة اتلغت والأرصدة اتعدلت" };
});

// ---------- Invoices ----------
type Line = { title: string; qty: number; price: number };
type NewInvoice = { client: number; period?: string | null; issue: string; due: string; items: Line[]; discount?: number; tax?: number; notes?: string };
/** Worked out in piastres, so totals never drift. */
const totalOf = (x: NewInvoice) => {
  const sub = x.items.reduce((n, l) => n + Math.round(l.qty * Math.round(l.price * 100)), 0) - Math.round((x.discount ?? 0) * 100);
  return (sub + Math.round((sub * (x.tax ?? 0)) / 100)) / 100;
};
async function addInvoice(db: Db, x: NewInvoice) {
  const total = totalOf(x), year = x.issue.slice(0, 4);
  if (total <= 0) throw new Oops("إجمالي الفاتورة لازم يكون أكبر من صفر.");
  if (x.due < x.issue) throw new Oops("تاريخ الاستحقاق قبل تاريخ الفاتورة.");
  await db.query("select pg_advisory_xact_lock(727003)"); // one number at a time, with no gaps
  const last = (await one<{ n: number }>("select coalesce(max(split_part(number, '-', 2)::int), 0) n from invoices where number like $1", [`${year}-%`], db))!.n;
  return (await one<{ id: number; number: string }>("insert into invoices (number, client_id, period, issue_on, due_on, items, discount, tax_rate, total, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id, number",
    [`${year}-${String(last + 1).padStart(3, "0")}`, x.client, x.period ?? null, x.issue, x.due, JSON.stringify(x.items), x.discount ?? 0, x.tax ?? 0, total, x.notes ?? ""], db))!;
}
export const saveInvoice = action("finance", async (u, f) => {
  const qty = f.nums("item_qty", 1), price = f.nums("item_price", 0);
  const items = f.all("item_title").map((title, i) => ({ title: title.slice(0, 200), qty: qty[i], price: price[i] })).filter((l) => l.title || l.price).slice(0, 50);
  if (!items.length || items.some((l) => !l.title)) throw new Oops("اكتب وصف كل بند في الفاتورة.");
  const x = { client: f.id("client_id", "العميل"), issue: f.date("issue_on", "تاريخ الفاتورة"), due: f.date("due_on", "تاريخ الاستحقاق"), items, discount: f.num("discount"), tax: f.num("tax_rate"), notes: f.text("notes", "", 1000) };
  if (x.tax > 100) throw new Oops("نسبة الضريبة مش صحيحة.");
  return tx(async (db) => { const i = await addInvoice(db, x); await log(db, u, `عمل فاتورة ${ltr(i.number)} بـ ${egp(totalOf(x))}`, `/invoices/${i.id}`, true); return { ok: "الفاتورة اتعملت", href: `/invoices/${i.id}` }; });
});
/** One subscription invoice per active client for the month, skipping whoever already has one. */
export const monthInvoices = action("finance", async (u, f) => {
  const month = f.month("month"), now = today();
  if (month > addMonths(monthOf(now), 1)) throw new Oops("مينفعش تعمل فواتير لأبعد من الشهر الجاي.");
  return tx(async (db) => {
    const list = await rows(`select k.* from clients k where status = 'active' and monthly_fee > 0 and (starts_on is null or starts_on <= $2) and (ends_on is null or ends_on >= $1)
      and not exists (select 1 from invoices where client_id = k.id and period = $1 and void_at is null) order by id for update`, [month, monthEnd(month)], db);
    const days = (await one<{ due_days: number }>("select due_days from company", [], db))!.due_days;
    for (const k of list) {
      const day = addDays(month, k.billing_day - 1);
      await addInvoice(db, { client: k.id, period: month, issue: now, due: day > now ? day : addDays(now, days), items: [{ title: `خدمات التسويق عن شهر ${showMonth(month)}`, qty: 1, price: k.monthly_fee }] });
    }
    if (list.length) await log(db, u, `عمل فواتير ${showMonth(month)}: ${list.length}`, "/invoices", true);
    return { ok: list.length ? `اتعمل ${list.length} فاتورة` : "كل العملاء اللي ليهم اشتراك اتعملهم فواتير الشهر ده" };
  });
});
export const payInvoice = action("finance", async (u, f) => {
  const amount = f.amount("amount", "المبلغ");
  return tx(async (db) => {
    const i = await one("select * from invoices where id = $1 for update", [f.idOr("id")], db);
    if (!i || i.void_at) throw new Oops("الفاتورة دي ملغية.");
    const rest = i.total - (await one<{ n: number }>("select coalesce(sum(amount), 0) n from entries where invoice_id = $1 and void_at is null", [i.id], db))!.n;
    if (amount > rest + 0.001) throw new Oops(`المتبقي على الفاتورة ${egp(rest)} بس.`);
    await post(db, u, { kind: "in", on: f.past("on_date", "تاريخ الدفع"), amount, account: f.id("account_id", "الحساب"), code: "fees", client: i.client_id, invoice: i.id, note: `فاتورة ${ltr(i.number)}` });
    await log(db, u, `استلم ${egp(amount)} من فاتورة ${ltr(i.number)}`, `/invoices/${i.id}`, true);
    return { ok: "الدفعة اتسجلت" };
  });
});
export const voidInvoice = action("finance", async (u, f) => tx(async (db) => {
  const i = await one("select * from invoices where id = $1 for update", [f.idOr("id")], db);
  if (!i || i.void_at) throw new Oops("الفاتورة دي ملغية قبل كده.");
  if (await one("select 1 from entries where invoice_id = $1 and void_at is null", [i.id], db)) throw new Oops("عليها دفعات. الغي الدفعات من الحسابات الأول.");
  await db.query("update invoices set void_at = now() where id = $1", [i.id]);
  await log(db, u, `لغى فاتورة ${ltr(i.number)}`, `/invoices/${i.id}`, true);
  return { ok: "الفاتورة اتلغت" };
}));

// ---------- Monthly bills, accounts and categories ----------
export const saveRecurring = action("finance", async (_u, f) => {
  const id = f.idOr("id"), vals = [f.text("name", "اسم المصروف"), f.id("category_id", "البند"), f.amount("amount", "المبلغ"), f.int("day", "يوم الدفع", 1, 28), f.on("active")];
  if (!(await one("select 1 from categories where id = $1 and kind = 'out' and counts_as = 'profit'", [vals[1]]))) throw new Oops("اختار بند مصروفات.");
  await pool.query(id ? "update recurring set name=$1, category_id=$2, amount=$3, day=$4, active=$5 where id=$6" : "insert into recurring (name, category_id, amount, day, active) values ($1,$2,$3,$4,$5)", id ? [...vals, id] : vals);
  return { ok: "اتحفظ" };
});
export const payRecurring = action("finance", async (u, f) => {
  const r = await one("select * from recurring where id = $1 and active", [f.idOr("id")]), month = f.month("month");
  if (!r) throw new Oops("المصروف ده مش موجود.");
  const amount = f.amount("amount", "المبلغ");
  await tx(async (db) => {
    await post(db, u, { kind: "out", on: f.past("on_date", "التاريخ"), amount, account: f.id("account_id", "الحساب"), category: r.category_id, recurring: r.id, period: month, note: `${r.name} عن ${showMonth(month)}` });
    await log(db, u, `دفع ${r.name}: ${egp(amount)}`, "/finance", true);
  });
  return { ok: "اتسجل مدفوع" };
});
export const saveAccount = action("finance", async (_u, f) => {
  const id = f.idOr("id"), neg = f.on("minus"), vals = [f.text("name", "اسم الحساب"), f.num("opening") * (neg ? -1 : 1), f.on("active")];
  await pool.query(id ? "update accounts set name=$1, opening=$2, active=$3 where id=$4" : "insert into accounts (name, opening, active) values ($1,$2,$3)", id ? [...vals, id] : vals);
  return { ok: "اتحفظ" };
});
export const saveCategory = action("finance", async (_u, f) => {
  await pool.query("insert into categories (name, kind) values ($1, $2)", [f.text("name", "اسم البند"), f.pick("kind", { in: 1, out: 1 }, "النوع")]);
  return { ok: "البند اتضاف" };
});

// ---------- Salaries ----------
/** Nobody but the owner may touch their own pay. */
const notSelf = (u: User, id: number) => { if (u.role !== "owner" && u.id === id) throw new Oops("مرتبك بيعدّله المدير بس."); return id; };
export const addSalaryItem = action("hr", async (u, f) => {
  const user = notSelf(u, f.id("user_id", "الموظف")), month = f.month("month"), kind = f.pick("kind", { bonus: 1, deduction: 1 }, "النوع"), amount = f.amount("amount", "المبلغ"), reason = f.text("reason", "السبب");
  if (await one("select 1 from payslips where user_id = $1 and month = $2", [user, month])) throw new Oops("مرتب الشهر ده اتصرف. الغي الصرف الأول أو سجّلها على الشهر الجاي.");
  await pool.query("insert into salary_items (user_id, month, kind, amount, reason) values ($1,$2,$3,$4,$5)", [user, month, kind, amount, reason]);
  await log(pool, u, `${kind === "bonus" ? "مكافأة" : "خصم"} ${egp(amount)}: ${reason}`, "/payroll", true);
  return { ok: "اتسجل" };
});
export const removeSalaryItem = action("hr", async (u, f) => {
  const s = await one("select * from salary_items where id = $1", [f.idOr("id")]);
  if (!s) return;
  notSelf(u, s.user_id);
  if (await one("select 1 from payslips where user_id = $1 and month = $2", [s.user_id, s.month])) throw new Oops("مرتب الشهر ده اتصرف.");
  await pool.query("delete from salary_items where id = $1", [s.id]);
  return { ok: "اتمسح" };
});
export const giveAdvance = action("hr", async (u, f) => {
  const user = notSelf(u, f.id("user_id", "الموظف")), amount = f.amount("amount", "المبلغ"), on = f.past("on_date", "التاريخ");
  await tx(async (db) => {
    const who = (await one<{ name: string }>("select name from users where id = $1", [user], db))!;
    const entry = await post(db, u, { kind: "out", on, amount, account: f.id("account_id", "الحساب"), code: "advances", user, note: `سلفة ${who.name}` });
    await db.query("insert into advances (user_id, amount, on_date, entry_id) values ($1,$2,$3,$4)", [user, amount, on, entry]);
    await log(db, u, `سلفة ${egp(amount)} لـ ${who.name}`, "/payroll", true);
  });
  return { ok: "السلفة اتسجلت" };
});
export const paySalary = action("hr", async (u, f) => {
  const user = notSelf(u, f.id("user_id", "الموظف")), month = f.month("month"), base = f.num("base", "المرتب الأساسي"), advance = f.num("advance");
  if (month > monthOf(today())) throw new Oops("الشهر ده لسه مابدأش.");
  return tx(async (db) => {
    const who = (await one<{ name: string }>("select name from users where id = $1 for update", [user], db))!;
    if (await one("select 1 from payslips where user_id = $1 and month = $2", [user, month], db)) throw new Oops("مرتب الشهر ده اتصرف قبل كده.");
    const s = (await one<{ bonus: number; deduction: number }>("select coalesce(sum(amount) filter (where kind = 'bonus'), 0) bonus, coalesce(sum(amount) filter (where kind = 'deduction'), 0) deduction from salary_items where user_id = $1 and month = $2", [user, month], db))!;
    if (advance > (await advanceLeft(user, db))) throw new Oops("خصم السلفة أكبر من المتبقي عليه.");
    const net = Math.round((base + s.bonus - s.deduction - advance) * 100) / 100, on = f.past("on_date", "تاريخ الصرف");
    if (net < 0) throw new Oops("الخصومات أكبر من المرتب. قلل خصم السلفة.");
    if (!base && !s.bonus) throw new Oops("اكتب المرتب الأساسي.");
    const entry = net ? await post(db, u, { kind: "out", on, amount: net, account: f.id("account_id", "الحساب"), code: "salaries", user, period: month, note: `مرتب ${who.name} عن ${showMonth(month)}` }) : null;
    await db.query("insert into payslips (user_id, month, base, bonus, deduction, advance, net, entry_id, paid_on) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [user, month, base, s.bonus, s.deduction, advance, net, entry, on]);
    await log(db, u, `صرف مرتب ${who.name}: ${egp(net)}`, "/payroll", true);
    return { ok: `اتصرف ${egp(net)}` };
  });
});
export const undoSalary = action("hr", async (u, f) => {
  await tx(async (db) => {
    const p = await one("delete from payslips where id = $1 returning *", [f.idOr("id")], db);
    if (!p) throw new Oops("ده ملغي قبل كده.");
    notSelf(u, p.user_id);
    if (p.entry_id) await db.query("update entries set void_at = now(), void_reason = 'إلغاء صرف مرتب' where id = $1", [p.entry_id]);
    await log(db, u, `لغى صرف مرتب بـ ${egp(p.net)}`, "/payroll", true);
  });
  return { ok: "الصرف اتلغى والمبلغ رجع للحساب" };
});
export const decideLeave = action("hr", async (u, f) => {
  const yes = f.text("answer") === "yes";
  return tx(async (db) => {
    const l = await one("select l.*, u.base_salary from leaves l join users u on u.id = l.user_id where l.id = $1 for update of l", [f.idOr("id")], db);
    if (!l || l.status !== "pending") throw new Oops("اترد عليه قبل كده.");
    notSelf(u, l.user_id);
    await db.query("update leaves set status = $2 where id = $1", [l.id, yes ? "approved" : "rejected"]);
    let ok = yes ? "اتوافق عليها" : "اترفضت";
    if (yes && l.kind === "unpaid" && l.base_salary > 0) {
      let month = monthOf(l.from_on);
      while (await one("select 1 from payslips where user_id = $1 and month = $2", [l.user_id, month], db)) month = addMonths(month, 1);
      const days = daysBetween(l.from_on, l.to_on) + 1, cut = Math.round((Math.min(days, 30) * l.base_salary * 100) / 30) / 100;
      await db.query("insert into salary_items (user_id, month, kind, amount, reason) values ($1,$2,'deduction',$3,$4)", [l.user_id, month, cut, `إجازة من غير مرتب، ${count(days, "يوم", "يومين", "أيام")}`]);
      ok = `اتوافق عليها، واتخصم ${egp(cut)} من مرتب ${showMonth(month)}`;
    }
    await db.query("insert into notices (user_id, title, href) values ($1,$2,'/me')", [l.user_id, `طلب الإجازة: ${yes ? "موافقة" : "مرفوض"}`]);
    return { ok };
  });
});
