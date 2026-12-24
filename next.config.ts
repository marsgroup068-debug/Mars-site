import type { NextConfig } from "next";
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];
const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  headers: async () => [{ source: "/:path*", headers }],
};
export default config;
