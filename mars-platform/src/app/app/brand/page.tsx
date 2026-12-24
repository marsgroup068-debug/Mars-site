import type { Metadata } from "next";
import { BrandKit } from "@/components/brand-kit";
import { requireClient } from "@/lib/session";
import { getMedia } from "@/lib/workflow";
import { addMedia, removeMedia, saveColors } from "../actions";

export const metadata: Metadata = { title: "الهوية والصور" };
export default async function Page() {
  const { project: p } = await requireClient();
  return <><h1>الهوية والصور</h1><p className="sub">تصميماتك بتترسم من اللوجو والألوان والصور دي. لو غيرت اللوجو أو الألوان، التصميمات كلها بتتحدث لوحدها. والصور بتختارها لكل تصميم من صفحة البوست نفسه.</p>
    <BrandKit media={await getMedia(p.id)} colors={p.colors} add={addMedia} remove={removeMedia} save={saveColors} /></>;
}
