import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    const headers = [
      {key: "X-Content-Type-Options", value: "nosniff"},
      {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
      {key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()"},
      {key: "X-Frame-Options", value: "SAMEORIGIN"},
      {key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'self'"},
    ];
    return [{source: "/:path*", headers}];
  },
  images: { formats: ["image/avif", "image/webp"] },
};
export default createNextIntlPlugin()(nextConfig);
