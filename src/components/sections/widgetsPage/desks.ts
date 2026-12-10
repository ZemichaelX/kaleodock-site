import type { CatalogSize, WidgetCategory } from "@/lib/widgetCatalog";
import { WALL_FILES, type WallId } from "@/lib/wallFiles";
import { wallFile } from "@/lib/wallImages";

/**
 * Each category's desk wears one of the site's own wallpapers (Figma, Widgets
 * page, matched by image): the gallery categories in public/painted, and (round 17)
 * the owner's pack where a desk wore a Scene's painting before ("wall:<id>", the
 * Scene's own wallpaper or one of the Desktop set). `dark` desks carry dark glass and
 * light ink. Round 25: `veil`, where the wallpaper is busy under the cards, is the alpha of the
 * cards' fill (default 0.26 light, 0.28 dark), raised until every card's text holds AA over the
 * wallpaper's worst patch (the contrast check, scripts/contrast).
 */
export const DESK_WALL: Record<WidgetCategory, { src: string; dark?: boolean; veil?: number }> = {
  Builders: { src: "wall:focus", veil: 0.4 },
  Utilities: { src: "wall:chill" },
  Time: { src: "wall:create" },
  Weather: { src: "wall:four-petals-light", veil: 0.46 },
  // Calendar's Figma desk is a soft beige wash that isn't in the site set; Morning fog is the closest.
  Calendar: { src: "minimal/03" },
  Music: { src: "wall:chill" },
  System: { src: "cities/03", veil: 0.55 },
  Productivity: { src: "wall:create" },
  Gaming: { src: "nature/02", veil: 0.48 },
  Streaming: { src: "nature/05", veil: 0.56 },
  Social: { src: "cities/04", veil: 0.56 },
  Creative: { src: "abstract/02", veil: 0.62 },
  Code: { src: "minimal/04", dark: true },
  Health: { src: "minimal/06" },
  Home: { src: "glass/06" },
  Money: { src: "space/06", dark: true },
  Trading: { src: "abstract/06", dark: true },
  Travel: { src: "wall:glass-sunrise", veil: 0.5 },
  News: { src: "space/05", dark: true, veil: 0.58 },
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
 * A card on a desk: a catalogue widget at a size. A desk can show a widget
 * twice, at another size, or a widget from another category, where Figma
 * fills a desk that way (round 15: Money shows Bitcoin, Health shows Focus).
 * Those extra cards never change a category's count.
 */
export type DeskCard = [name: string, size: CatalogSize];

/**
 * Where a desk isn't simply its catalogue widgets in order at their own sizes
 * (Figma round 15, Widgets 1440 and 390, read card by card). `six` is the
 * 1440 desk, `two` the 390 desk. Every catalogue widget of a category sits on
 * each of its desks at least once.
 */
export const DESK_PLAN: Partial<Record<WidgetCategory, { six?: DeskCard[]; two?: DeskCard[] }>> = {
  Builders: {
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
      ["GLM", "S"],
    ],
  },
  Utilities: {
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
      ["Disk space", "S"],
      ["Battery health", "S"],
      ["Colour picker", "M"],
      ["Network speed", "M"],
      ["Headphone battery", "S"],
      ["Photo frame", "S"],
      ["Downloads", "M"],
      ["Screenshots", "M"],
      ["Commands", "M"],
      ["Emoji", "M"],
      ["QR code", "M"],
    ],
  },
  System: {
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
      ["Night light", "S"],
      ["Recycle Bin", "S"],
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
      ["Camera and mic", "S"],
    ],
  },
  Social: {
    // Figma 390 draws TikTok at S beside a hole; it stays at M here, as at 1440.
    six: [
      ["YouTube channel counter", "L"],
      // Round 18: WhatsApp takes the slot the YouTube M repeat filled, so the desk stays two rows.
      ["WhatsApp", "M"],
      ["YouTube channel counter", "S"],
      ["X followers", "S"],
      ["Instagram followers", "M"],
      ["TikTok followers", "M"],
    ],
  },
  Creative: {
    six: [
      ["Palette", "L"],
      ["Export progress", "M"],
      ["Ruler", "S"],
      ["Contrast checker", "S"],
      ["Reference image", "M"],
      ["Contrast checker", "M"],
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
    six: [
      ["Exchange rates", "L"],
      ["Subscriptions", "M"],
      ["Exchange rates", "S"],
      ["Bills due", "S"],
      ["Budget", "M"],
      ["Savings goal", "S"],
      ["Crypto price", "S"],
    ],
    two: [
      ["Exchange rates", "L"],
      ["Exchange rates", "S"],
      ["Bills due", "S"],
      ["Budget", "M"],
      ["Subscriptions", "M"],
      ["Savings goal", "S"],
      ["Crypto price", "S"],
    ],
  },
  Trading: {
    six: [
      ["Crypto price", "L"],
      ["Price alert", "M"],
      ["Price alert", "S"],
      ["Crypto watchlist", "S"],
      ["Forex pairs", "S"],
      ["Market hours", "S"],
      ["Stock ticker", "S"],
      ["MT5 positions", "S"],
    ],
    // Figma 390 leaves Stock ticker out; here it closes the desk beside the BTC alert.
    two: [
      ["Crypto price", "L"],
      ["Price alert", "M"],
      ["Crypto watchlist", "S"],
      ["Market hours", "S"],
      ["Forex pairs", "M"],
      ["MT5 positions", "M"],
      ["Stock ticker", "S"],
      ["Price alert", "S"],
    ],
  },
  Travel: {
    six: [
      ["Time zones", "L"],
      ["Trip countdown", "M"],
      ["Exchange rates", "S"],
      ["Time zones", "S"],
      ["Flight", "S"],
      ["Packing list", "S"],
      ["Transit", "S"],
      ["Commute", "S"],
    ],
    // Figma 390 leaves Transit out; here it closes the desk beside Lisbon.
    two: [
      ["Time zones", "L"],
      ["Trip countdown", "M"],
      ["Exchange rates", "S"],
      ["Packing list", "S"],
      ["Flight", "M"],
      ["Commute", "M"],
      ["Transit", "S"],
      ["Time zones", "S"],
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
