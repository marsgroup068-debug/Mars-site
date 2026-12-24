import type { Metadata } from "next";
import { Consult } from "@/components/site";
import { needName } from "@/lib/services";

export const metadata: Metadata = { title: "احجز استشارة مجانية", description: "45 دقيقة مع مؤسس مارس، ندرس فيها موقف البراند بتاعك." };
export default async function Page({ searchParams }: { searchParams: Promise<{ need?: string }> }) {
  const { need } = await searchParams;
  return <Consult as="h1" title="احكيلنا عن البيزنس بتاعك" need={typeof need === "string" && needName(need) ? need : undefined} />;
}
