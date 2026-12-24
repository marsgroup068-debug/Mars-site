import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Toasts } from "@/components/client";

export const metadata: Metadata = { title: { default: "سيستم مارس", template: "%s | سيستم مارس" }, description: "إدارة شغل مارس: العملاء والمهام والمحتوى والحسابات", robots: { index: false }, icons: "/icon.svg", manifest: "/app.webmanifest" };
export const viewport: Viewport = { themeColor: "#0b0b0c" };
export default ({ children }: { children: ReactNode }) => <html lang="ar" dir="rtl"><body>{children}<Toasts /></body></html>;
