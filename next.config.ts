import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Pin the workspace root (a stray lockfile in $HOME confuses inference).
  turbopack: {
    root: dirname(fileURLToPath(import.meta.url)),
  },
  // An address of an article that does not exist is answered at request time, and needs the law files.
  outputFileTracingIncludes: {
    "/[locale]/leyes/**": ["./src/data/laws/*.json"],
  },
  // The law pages exist in Spanish only.
  async redirects() {
    return [
      { source: "/leyes/:path*", destination: "/es/leyes/:path*", permanent: false },
      { source: "/:locale(en|fr)/leyes/:path*", destination: "/es/leyes/:path*", permanent: false },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default withNextIntl(nextConfig);
