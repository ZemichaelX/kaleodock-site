import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Round 25: the Docs guides are MDX (src/content/docs), imported by the /docs pages.
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  // Which deployment this build is (Vercel's VERCEL_ENV: production, preview; "development"
  // locally), baked in at build time so client and server agree and production builds
  // compile the preview-only checkout switch out (src/lib/paddle.ts, src/lib/launch.ts).
  env: {
    NEXT_PUBLIC_KD_DEPLOY_ENV: process.env.VERCEL_ENV || "development",
  },
  // Round 17: the wallpapers' files carry a version from their bytes in every URL (?v=,
  // src/lib/wallFiles.ts), so they can be kept for a year: a Scene switch shows its wallpaper
  // from memory, never asking the server again.
  async headers() {
    return [{ source: "/wallpapers/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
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

// No remark or rehype plugins: under Turbopack they would have to be named by string, and the
// guides need none (headings get their ids from the page's own h2 component).
const withMDX = createMDX({});

export default withMDX(nextConfig);
