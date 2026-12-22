import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { LAUNCHED } from "./src/lib/launch";
import { launchAtMs } from "./src/lib/pricing";

// Launch guard (launch-readiness check): a production build with LAUNCHED on stops here if
// anything the checkout, the license, the download or the price switch needs is missing, instead of shipping a
// site whose Buy button takes money and sends nothing (a missing webhook secret answers every
// Paddle event with 401, a missing download URL puts a dead link in every license email).
// Names only: values are never printed. Previews and LAUNCHED off are not checked.
if (process.env.VERCEL_ENV === "production" && LAUNCHED) {
  const required = [
    "NEXT_PUBLIC_DOWNLOAD_URL",
    "DATABASE_URL",
    "PADDLE_WEBHOOK_SECRET",
    "PADDLE_API_KEY",
    "LICENSE_KEY_SECRET",
    "LICENSE_SIGNING_KEY",
    "LOOPS_API_KEY",
    "LOOPS_LICENSE_EMAIL_ID",
  ];
  const missing = required.filter((k) => !process.env[k]);
  // LAUNCH_AT: when the $6.99 launch price starts (the regular price follows 14 days later, on its
  // own). A UTC time with its zone, e.g. 2027-01-12T15:00:00Z.
  if (launchAtMs(process.env.LAUNCH_AT) === null) missing.push("LAUNCH_AT (a UTC time like 2027-01-12T15:00:00Z)");
  if (missing.length) {
    throw new Error(`LAUNCHED is on, but this production build is missing: ${missing.join(", ")}. Set them in Vercel (Settings > Environment Variables, Production), or turn LAUNCHED off.`);
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Round 25: the Docs guides are MDX (src/content/docs), imported by the /docs pages.
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  // Which deployment this build is (Vercel's VERCEL_ENV: production, preview; "development"
  // locally), baked in at build time so client and server agree and production builds
  // compile the preview-only checkout switch out (src/lib/paddle.ts, src/lib/launch.ts).
  env: {
    NEXT_PUBLIC_KD_DEPLOY_ENV: process.env.VERCEL_ENV || "development",
    // The launch price's start (src/lib/pricing.ts), the same moment for the page and the server.
    LAUNCH_AT: process.env.LAUNCH_AT || "",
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
