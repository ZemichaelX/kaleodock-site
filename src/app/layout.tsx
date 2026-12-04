import { LAUNCH_PRICE_TEXT } from "@/lib/pricing";
import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import "./globals.css";
import { SCENE_COUNT_WORD } from "@/lib/scenes";
import { OverlayScrollbar } from "@/components/OverlayScrollbar";

const display = Funnel_Display({
  variable: "--font-funnel-display",
  subsets: ["latin"],
  display: "swap",
});

const sans = Funnel_Sans({
  variable: "--font-funnel-sans",
  subsets: ["latin"],
  display: "swap",
});

// Absolute URLs for the social images. The domain isn't bought yet (docs/decisions.md),
// so use NEXT_PUBLIC_SITE_URL once it is, and the Vercel deployment URL until then.
const site =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Kaleo Dock: Windows finally feels like yours",
  description:
    `Kaleo Dock replaces the Windows taskbar with a dock, a live Island and ${SCENE_COUNT_WORD} Scenes. Windows 10 and 11. ${LAUNCH_PRICE_TEXT} once at launch, 14-day refund.`,
};

export const viewport: Viewport = {
  themeColor: "#ECE8DE",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} antialiased`} data-glass="css">
      <body>
        {children}
        {/* The page's thin overlay scrollbar (mouse and trackpad screens). */}
        <OverlayScrollbar />
      </body>
    </html>
  );
}
