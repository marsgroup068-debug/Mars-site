import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/client";
import { Invoice } from "@/components/invoice";
import { one } from "@/lib/db";
import { INVOICES } from "@/lib/work";
export const metadata: Metadata = { title: "فاتورة" };
export default async function PublicInvoice({ params }: { params: Promise<{ token: string }> }) {
  const [i, co] = await Promise.all([one(`select * from (${INVOICES}) x where token = $1`, [(await params).token]), one("select * from company")]);
  if (!i) notFound();
  return <main className="paper"><div className="no-print"><PrintButton /></div><Invoice i={i} co={co!} /></main>;
}
