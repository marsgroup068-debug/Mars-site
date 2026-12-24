import type { Metadata } from "next";
import { Consult } from "@/components/site";
import { needName } from "@/lib/services";

export const metadata: Metadata = { title: "احجز استشارتك المجانية", description: "جلسة استشارية من 45 دقيقة مع مؤسس مارس، لقراءة موقع علامتك وتحديد أولوياتها." };
export default async function Page({ searchParams }: { searchParams: Promise<{ need?: string }> }) {
  const { need } = await searchParams;
  return <Consult as="h1" title="لنتحدث عن أعمالك" need={typeof need === "string" && needName(need) ? need : undefined} />;
}
