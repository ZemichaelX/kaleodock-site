import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Which deployment this build is (Vercel's VERCEL_ENV: production, preview; "development"
  // locally), baked in at build time so client and server agree and production builds
  // compile the preview-only checkout switch out (src/lib/paddle.ts, src/lib/launch.ts).
  env: {
    NEXT_PUBLIC_KD_DEPLOY_ENV: process.env.VERCEL_ENV || "development",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
