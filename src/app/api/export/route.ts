import { getUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { can, monthEnd, pickMonth } from "@/lib/words";
/** One month of the book as a spreadsheet. */
export async function GET(req: Request) {
  const u = await getUser();
  if (!u || !can(u, "finance")) return new Response("Not found", { status: 404 });
  const month = pickMonth(new URL(req.url).searchParams.get("month"));
  const list = await rows(`select e.on_date, case e.kind when 'in' then 'دخل' when 'out' then 'مصروف' else 'تحويل' end kind, coalesce(c.name, '') cat, a.name acc, coalesce(b.name, '') to_acc, coalesce(k.name, '') client, e.amount, e.note, case when e.void_at is null then '' else 'ملغية: ' || e.void_reason end void
    from entries e left join categories c on c.id = e.category_id join accounts a on a.id = e.account_id left join accounts b on b.id = e.to_account_id left join clients k on k.id = e.client_id where e.on_date between $1 and $2 order by e.on_date, e.id`, [month, monthEnd(month)]);
  // A leading = + - @ would run as a formula when the file is opened.
  const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const csv = [["التاريخ", "النوع", "البند", "الحساب", "إلى حساب", "العميل", "المبلغ", "ملاحظة", "الحالة"], ...list.map((r) => Object.values(r))].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(`\ufeff${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="mars-${month.slice(0, 7)}.csv"`, "Cache-Control": "no-store" } });
}
