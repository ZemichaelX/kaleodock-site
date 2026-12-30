import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { LAUNCHED } from "./src/lib/launch";
import { launchAtInWords, launchAtMs, launchAtProblem } from "./src/lib/pricing";
import { writeCssStamp } from "./scripts/build/css-stamp.mjs";

// The stylesheet's source stamp (scripts/build/check-css.mjs): the hash of globals.css, written
// to src/app/css-stamp.css before anything is compiled, so a build can prove its CSS is this
// commit's and not one a cache kept from an earlier build.
writeCssStamp();

// Launch guard (launch-readiness check): a production build with LAUNCHED on stops here if
// anything the checkout, the license, the download or the price switch needs is missing, instead of shipping a
// site whose Buy button takes money and sends nothing (a missing webhook secret answers every
// Paddle event with 401, a missing download URL puts a dead link in every license email).
// Names only: secret values are never printed. Previews and LAUNCHED off are not checked.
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
  // own). ISO 8601 with its zone, e.g. 2027-01-12T15:00:00Z, and (KD-209) no more than 60 days ahead.
  const launchAt = launchAtProblem(process.env.LAUNCH_AT);
  if (missing.length || launchAt) {
    throw new Error(
      [
        missing.length ? `LAUNCHED is on, but this production build is missing: ${missing.join(", ")}.` : "",
        launchAt ? `${launchAt}.` : "",
        "Set them in Vercel (Settings > Environment Variables, Production), then Redeploy (Deployments, the latest, the three dots, Redeploy), or turn LAUNCHED off.",
      ].filter(Boolean).join(" "),
    );
  }
}

// KD-268 (round 2E): the launch moment in the build log, in UTC and in Nairobi time, so a wrong zone
// or year is seen at once (LAUNCH_AT is no secret: the price switch shows it to every visitor).
{
  const t = launchAtMs(process.env.LAUNCH_AT);
  if (t !== null) console.log(`LAUNCH_AT: ${launchAtInWords(t)}. The launch price ends 14 days later.`);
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
    // Counting visits (src/lib/count.ts): on only in a build whose deployment has the key. Only this
    // yes or no reaches the browser, never the key.
    NEXT_PUBLIC_COUNT: process.env.AMPLITUDE_API_KEY ? "1" : "",
  },
  // Round 17: the wallpapers' files carry a version from their bytes in every URL (?v=,
  // src/lib/wallFiles.ts), so they can be kept for a year: a Scene switch shows its wallpaper
  // from memory, never asking the server again.
  async headers() {
    return [{ source: "/wallpapers/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  experimental: {
    // PR #40 (23 Dec 2026): Turbopack's build cache, on by default since Next 16.4, kept the CSS of
    // an earlier commit. Vercel restores .next/cache before every build, and the result was a
    // preview of 91c4a3a with 34e57ef's stylesheet and a production build of 5c9af6c with
    // af8848e's (new HTML, old CSS: no skip link, the hero column at the left edge). Reproduced
    // locally with a chain of four builds sharing one cache (docs/decisions.md). Every build starts
    // clean; a build takes about a minute either way. vercel.json also clears the cache, and
    // scripts/build/check-css.mjs stops any build whose CSS isn't this commit's.
    turbopackFileSystemCacheForBuild: false,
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
