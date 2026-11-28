import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/ai", "@repo/types"],
  // Isolate e2e/prod builds from a running dev server (which owns .next).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
