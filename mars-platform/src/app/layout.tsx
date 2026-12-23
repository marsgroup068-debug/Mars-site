import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "مارس بزنس سوليوشن", template: "%s | مارس" },
  description: "وكالة تسويق بالذكاء الاصطناعي: خطة 90 يوم، سكريبتات، تصميمات، وتصوير مع فريق مارس.",
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
