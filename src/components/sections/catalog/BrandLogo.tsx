import type { Brand } from "@/lib/widgetCatalog";

/**
 * Real service logos for the widgets that name a service (Builders, Trading,
 * Social), saved in public/logos/ from svgl.app (via the svgl-react package,
 * MIT). One-colour marks are drawn as a mask in the page's ink, so they hold
 * on light and dark Scenes; coloured marks are shown as they are. TikTok's
 * mark is black and white with a colour offset, so it is drawn as a mask too.
 * MetaTrader 5 has no logo, so it falls back to a Fluent icon and its name in
 * text. The marks added on 7 Dec 2026 (Jira, Twitch and the new Builders
 * services) are exported from the Figma file's Foundations logos.
 */
const LOGOS: Partial<Record<Brand, { src: string; mono?: boolean }>> = {
  "Claude Code": { src: "/logos/claude-code.svg" },
  DeepSeek: { src: "/logos/deepseek.svg" },
  Gemini: { src: "/logos/gemini.svg" },
  "GitHub Copilot": { src: "/logos/github-copilot.svg", mono: true },
  Antigravity: { src: "/logos/antigravity.svg", mono: true },
  Devin: { src: "/logos/devin.svg" },
  Mistral: { src: "/logos/mistral.svg" },
  Supabase: { src: "/logos/supabase.svg" },
  Shopify: { src: "/logos/shopify.svg" },
  "Search Console": { src: "/logos/search-console.svg" },
  LeetCode: { src: "/logos/leetcode.svg" },
  Jira: { src: "/logos/jira.svg" },
  Twitch: { src: "/logos/twitch.svg" },
  Codex: { src: "/logos/codex.svg", mono: true },
  Cursor: { src: "/logos/cursor.svg", mono: true },
  Grok: { src: "/logos/grok.svg", mono: true },
  Anthropic: { src: "/logos/anthropic.svg", mono: true },
  OpenAI: { src: "/logos/openai.svg", mono: true },
  GitHub: { src: "/logos/github.svg", mono: true },
  Vercel: { src: "/logos/vercel.svg", mono: true },
  Netlify: { src: "/logos/netlify.svg" },
  Docker: { src: "/logos/docker.svg" },
  Linear: { src: "/logos/linear.svg" },
  Slack: { src: "/logos/slack.svg" },
  "Google Meet": { src: "/logos/google-meet.svg" },
  Zoom: { src: "/logos/zoom.svg" },
  "Microsoft Teams": { src: "/logos/microsoft-teams.svg" },
  Stripe: { src: "/logos/stripe.svg" },
  PostHog: { src: "/logos/posthog.svg" },
  Plausible: { src: "/logos/plausible.svg" },
  "Product Hunt": { src: "/logos/product-hunt.svg" },
  Sentry: { src: "/logos/sentry.svg", mono: true },
  Bitcoin: { src: "/logos/bitcoin.svg" },
  Ethereum: { src: "/logos/ethereum.svg" },
  Solana: { src: "/logos/solana.svg" },
  YouTube: { src: "/logos/youtube.svg" },
  X: { src: "/logos/x.svg", mono: true },
  Instagram: { src: "/logos/instagram.svg" },
  TikTok: { src: "/logos/tiktok.svg", mono: true },
  // Simple Icons (CC0): svgl has no Spotify mark.
  Spotify: { src: "/logos/spotify.svg" },
};

export function hasLogo(b: Brand) {
  return !!LOGOS[b];
}

/** A brand's logo at the size its className gives (a square box; the mark is contained in it). Decorative: the name is always in text nearby. */
export function BrandLogo({ brand, className = "h-4 w-4" }: { brand: Brand; className?: string }) {
  const l = LOGOS[brand];
  if (!l) return null;
  if (l.mono) return <span className={`brand-logo brand-mono inline-block shrink-0 ${className}`} style={{ ["--logo" as string]: `url(${l.src})` }} aria-hidden />;
  // eslint-disable-next-line @next/next/no-img-element -- a tiny local SVG; next/image adds nothing here
  return <img src={l.src} alt="" aria-hidden className={`brand-logo inline-block shrink-0 object-contain ${className}`} loading="lazy" decoding="async" draggable={false} />;
}
