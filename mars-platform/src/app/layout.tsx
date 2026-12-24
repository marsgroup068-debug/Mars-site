import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

const description = "سوشيال ميديا، تصوير ومونتاج، إعلانات، مواقع وتطبيقات وسيستم، واشتراك محتوى بالذكاء الاصطناعي. شغل على مقاس البيزنس بتاعك.";
// Read when a page is asked for, because the address isn't known while building.
export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000"),
  title: { default: "Mars Business Solutions | مارس بزنس سوليوشن", template: "%s | Mars Business Solutions" }, description,
  openGraph: { siteName: "Mars Business Solutions", locale: "ar_EG", type: "website", images: [{ url: "/share.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
});
export const viewport: Viewport = { themeColor: "#000000" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
