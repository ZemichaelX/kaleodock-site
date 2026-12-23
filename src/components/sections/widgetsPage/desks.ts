import type { CatalogSize, WidgetCategory } from "@/lib/widgetCatalog";
import { WALL_FILES, type WallId } from "@/lib/wallFiles";
import { wallFile } from "@/lib/wallImages";

/**
 * Each category's desk wears one of the site's own wallpapers (Figma, Widgets
 * page, matched by image): the gallery categories in public/painted, and (round 17)
 * the owner's pack where a desk wore a Scene's painting before ("wall:<id>", the
 * Scene's own wallpaper or one of the Desktop set). `dark` desks carry dark glass and
 * light ink. Round 25c (owner, one protection system): `guard`, where the wallpaper is busy under
 * the cards, puts them on glass/guard (tone.css --glass-guard) instead of Figma's Clear/Surface
 * fill (26% light, 28% dark); round 25's graded per-desk veils (40% to 62%) are gone.
 */
export const DESK_WALL: Record<WidgetCategory, { src: string; dark?: boolean; guard?: boolean }> = {
  Builders: { src: "wall:focus", guard: true },
  Utilities: { src: "wall:chill" },
  Time: { src: "wall:create" },
  Weather: { src: "wall:four-petals-light", guard: true },
  // Calendar's Figma desk is a soft beige wash that isn't in the site set; Morning fog is the closest.
  Calendar: { src: "minimal/03" },
  Music: { src: "wall:chill" },
  System: { src: "cities/03", guard: true },
  Productivity: { src: "wall:create" },
  Gaming: { src: "nature/02", guard: true },
  Streaming: { src: "nature/05", guard: true },
  Social: { src: "cities/04", guard: true },
  Creative: { src: "abstract/02", guard: true },
  Code: { src: "minimal/04", dark: true },
  Health: { src: "minimal/06" },
  Home: { src: "glass/06" },
  Money: { src: "space/06", dark: true },
  Trading: { src: "abstract/06", dark: true },
  Travel: { src: "wall:glass-sunrise", guard: true },
  News: { src: "space/05", dark: true, guard: true },
};

/** The owner's files for a "wall:<id>" desk: the desk crop where there is one, else the gallery size. */
function ownFile(src: string, width: number, fmt: "avif" | "webp") {
  const id = src.slice(5) as WallId;
  return wallFile(id, `${"desk" in WALL_FILES[id] ? "desk" : "wall"}-${width}`, fmt);
}
export const wallUrl = (src: string) => (src.startsWith("wall:") ? ownFile(src, 1920, "webp") : `/painted/${src}.webp`);
export const wallThumb = (src: string, fmt: "avif" | "webp" = "webp") => (src.startsWith("wall:") ? wallFile(src.slice(5) as WallId, "thumb", fmt) : `/painted/${src}-thumb.webp`);
/** The desk's background image as CSS: AVIF then WebP for the owner's files. */
export const wallImage = (src: string) =>
  src.startsWith("wall:") ? `image-set(url("${ownFile(src, 1920, "avif")}") type("image/avif"), url("${ownFile(src, 1920, "webp")}") type("image/webp"))` : `url(${wallUrl(src)})`;
export const wallThumbImage = (src: string) =>
  src.startsWith("wall:") ? `image-set(url("${wallThumb(src, "avif")}") type("image/avif"), url("${wallThumb(src)}") type("image/webp"))` : `url(${wallThumb(src)})`;

/**
 * A card on a desk: a catalogue widget at a size. Round 43 (owner): no widget
 * appears twice on a desk; a desk closes its rows by resizing cards, never with
 * filler. A desk can borrow a widget from another category where Figma does
 * (round 15: Money shows Crypto price, Health shows Focus); borrowed cards never
 * change a category's count.
 */
export type DeskCard = [name: string, size: CatalogSize];

/**
 * Where a desk isn't simply its catalogue widgets in order at their own sizes
 * (Figma round 15, Widgets 1440 and 390, read card by card). `six` is the
 * 1440 desk, `two` the 390 desk. Every catalogue widget of a category sits on
 * each of its desks at least once.
 */
export const DESK_PLAN: Partial<Record<WidgetCategory, { six?: DeskCard[]; two?: DeskCard[]; sixResize?: Partial<Record<string, CatalogSize>> }>> = {
  Productivity: {
    // Round 44 (owner): no holes, short last rows included. 1440: Sticky note at M closes the last row (Window layouts sat alone).
    sixResize: { "Sticky note": "M" },
  },
  Builders: {
    // Round 44 (owner): no holes, short last rows included. 1440: Resend at S closes the last row.
    sixResize: { Resend: "S" },
    // 390: the AI limit widgets step down to S, and the S cards pair up before Total revenue.
    two: [
      ["Claude Code usage", "M"],
      ["GitHub streak", "M"],
      ["Dev servers", "M"],
      ["Vercel deploys", "M"],
      ["Docker containers", "L"],
      ["GitHub PRs", "S"],
      ["GitHub CI", "S"],
      ["GitHub stars", "S"],
      ["Netlify deploys", "S"],
      ["Codex usage", "S"],
      ["Grok", "S"],
      ["Grok Build", "S"],
      ["Slack unread", "S"],
      ["API spend", "M"],
      ["Jira tickets", "M"],
      ["Linear issues", "M"],
      ["Next meeting", "M"],
      ["Stripe revenue", "M"],
      ["Live users", "S"],
      ["Product Hunt rank", "S"],
      ["Sentry errors", "S"],
      ["Uptime status", "S"],
      ["Shopify orders", "S"],
      ["Site visitors", "S"],
      ["AI limits", "S"],
      ["Search Console", "S"],
      ["Supabase usage", "S"],
      ["LeetCode streak", "S"],
      ["Total revenue", "M"],
      ["DeepSeek", "S"],
      ["ChatGPT", "S"],
      ["Gemini", "S"],
      ["GitHub Copilot", "S"],
      ["Antigravity", "S"],
      ["Devin Desktop", "S"],
      ["Mistral Vibe", "M"],
      // Round 18.
      ["Paddle", "M"],
      ["Polar", "S"],
      ["Gumroad", "S"],
      ["Lemon Squeezy", "M"],
      ["Dodo Payments", "S"],
      ["OpenCode", "S"],
      ["Dub links", "M"],
      ["Resend", "M"],
      // Round 44: GLM at M closes the last row (it sat alone at S).
      ["GLM", "M"],
    ],
  },
  Utilities: {
    // Round 44 (owner): no holes, short last rows included. 1440: To-dos at M closes the last row (Voice memo sat alone).
    // Truth check (Lane 5, rows 31 and 32): Disk space and Battery health show at M (every drive; charge
    // cycles), at 390 too; Photo frame and QR code (coming soon) at S close the 1440 rows again.
    sixResize: { "To-dos": "M", "Photo frame": "S", "QR code": "S" },
    // 390: Headphones and Photo frame at S.
    two: [
      ["Clipboard history", "M"],
      ["Screen time", "M"],
      ["Keep awake", "S"],
      ["Timer", "S"],
      ["Stopwatch", "S"],
      ["Quick note", "S"],
      ["To-dos", "L"],
      ["Calculator", "S"],
      ["Unit converter", "S"],
      ["Disk space", "M"],
      ["Battery health", "M"],
      ["Colour picker", "M"],
      ["Network speed", "M"],
      ["Headphone battery", "S"],
      ["Photo frame", "S"],
      ["Downloads", "M"],
      ["Screenshots", "M"],
      ["Commands", "M"],
      ["File shelf", "M"],
      ["Emoji", "M"],
      ["QR code", "M"],
      ["Voice memo", "M"],
    ],
  },
  System: {
    // Truth check (Lane 5, row 47): Recycle Bin shows at M, where it can empty the bin. 1440: Top apps
    // (coming soon) at S closes the rows; 390: Camera and mic (coming soon) at M pairs the S cards.
    sixResize: { "Top apps": "S" },
    // 390: Batteries comes before the S pairs.
    two: [
      ["CPU", "L"],
      ["Wi-Fi", "M"],
      ["Memory", "S"],
      ["GPU", "S"],
      ["Battery", "M"],
      ["Bluetooth", "S"],
      ["Brightness", "S"],
      ["Temperatures", "M"],
      ["Warm screen", "S"],
      ["Recycle Bin", "M"],
      ["Uptime", "S"],
      ["Fan speed", "S"],
      ["Windows updates", "M"],
      ["Top apps", "M"],
      ["Device batteries", "M"],
      ["Quick settings", "S"],
      ["Microphone", "S"],
      ["Disk activity", "S"],
      ["Power mode", "S"],
      ["Keyboard layout", "S"],
      ["Camera and mic", "M"],
    ],
  },
  Social: {
    // Round 43 (owner): each widget once, no holes, no filler. 1440: two L, then two M stacked.
    six: [
      ["YouTube channel counter", "L"],
      ["Instagram followers", "L"],
      ["X followers", "M"],
      ["TikTok followers", "M"],
    ],
    // 390: the L, Instagram's M, then X and TikTok side by side at S.
    two: [
      ["YouTube channel counter", "L"],
      ["Instagram followers", "M"],
      ["X followers", "S"],
      ["TikTok followers", "S"],
    ],
  },

  Creative: {
    // Round 43 (owner): each widget once. Ruler and Contrast checker at M close three rows.
    six: [
      ["Palette", "L"],
      ["Export progress", "M"],
      ["Ruler", "M"],
      ["Contrast checker", "M"],
      ["Reference image", "M"],
      ["Render queue", "M"],
      ["Font preview", "M"],
      ["Pen pressure", "S"],
      ["Screen recorder", "S"],
    ],
  },

  Health: {
    six: [
      ["Break reminder", "M"],
      ["Eye rest", "L"],
      ["Stand up", "M"],
      ["Water", "M"],
      ["Breathing", "M"],
      ["Focus timer", "M"],
      ["Steps", "M"],
      ["Sleep", "M"],
    ],
    two: [
      ["Break reminder", "M"],
      ["Eye rest", "L"],
      ["Stand up", "S"],
      ["Water", "S"],
      ["Breathing", "M"],
      ["Focus timer", "M"],
      ["Steps", "M"],
      ["Sleep", "M"],
    ],
  },
  Money: {
    // Round 43 (owner): each widget once; Bills due at M closes the rows. Crypto price stays (round 15, Figma).
    six: [
      ["Exchange rates", "L"],
      ["Subscriptions", "M"],
      ["Bills due", "M"],
      ["Budget", "M"],
      ["Savings goal", "S"],
      ["Crypto price", "S"],
    ],
    two: [
      ["Exchange rates", "L"],
      ["Bills due", "M"],
      ["Budget", "M"],
      ["Subscriptions", "M"],
      ["Savings goal", "S"],
      ["Crypto price", "S"],
    ],
  },

  Trading: {
    // Round 43 (owner): each widget once; Crypto watchlist at M closes 1440, Stock ticker at M closes 390.
    six: [
      ["Crypto price", "L"],
      ["Price alert", "M"],
      ["Crypto watchlist", "M"],
      ["Forex pairs", "S"],
      ["Market hours", "S"],
      ["Stock ticker", "S"],
      ["MT5 positions", "S"],
    ],
    two: [
      ["Crypto price", "L"],
      ["Price alert", "M"],
      ["Crypto watchlist", "S"],
      ["Market hours", "S"],
      ["Forex pairs", "M"],
      ["MT5 positions", "M"],
      ["Stock ticker", "M"],
    ],
  },

  Travel: {
    // Round 43 (owner): each widget once; Flight at M closes 1440, Transit at M closes 390. Exchange rates stays (Figma).
    six: [
      ["Time zones", "L"],
      ["Trip countdown", "M"],
      ["Flight", "M"],
      ["Exchange rates", "S"],
      ["Packing list", "S"],
      ["Transit", "S"],
      ["Commute", "S"],
    ],
    two: [
      ["Time zones", "L"],
      ["Trip countdown", "M"],
      ["Exchange rates", "S"],
      ["Packing list", "S"],
      ["Flight", "M"],
      ["Commute", "M"],
      ["Transit", "M"],
    ],
  },

  News: {
    // 390: Quote and Sports at M.
    two: [
      ["Headlines", "M"],
      ["RSS feed", "L"],
      ["Quote of the day", "M"],
      ["Read later", "S"],
      ["Word of the day", "S"],
      ["On this day", "S"],
      ["Notifications", "S"],
      ["Sports scores", "M"],
    ],
  },
};
