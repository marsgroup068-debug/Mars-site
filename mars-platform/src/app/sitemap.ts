import type { MetadataRoute } from "next";
import { SERVICES } from "@/lib/services";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/services", ...SERVICES.map((s) => `/services/${s.slug}`), "/work", "/ai", "/about", "/founder", "/contact"].map((p) => ({ url: siteUrl() + (p || "/") }));
}
