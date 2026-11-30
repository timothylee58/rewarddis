import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // The catalog already ships compressed WebP assets; no paid image binding is needed.
  images: { unoptimized: true },
  turbopack: { root: process.cwd() },
};
export default config;
