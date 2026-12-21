import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const storage = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const nextConfig: NextConfig = {
  images: {
    remotePatterns: storage && URL.canParse(storage)
      ? [new URL("/storage/v1/object/public/**", storage)] : [],
    formats: ["image/avif", "image/webp"],
  },
};
export default createNextIntlPlugin()(nextConfig);
