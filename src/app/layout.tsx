import { CAPTURE_SCRIPT } from "@/lib/captureScript";
import { HERO_BOOT_SCRIPT } from "@/lib/heroBoot";
import { H12_SCRIPT } from "@/lib/hourCycle";
import { HANDHELD_SCRIPT } from "@/lib/handheld";
import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
// Round 25: the one token file for text colour, after globals.css (docs/tone.md).
import "./tone.css";
import { SCENE_COUNT_WORD } from "@/lib/scenes";
import { OverlayScrollbar } from "@/components/OverlayScrollbar";
import { Count } from "@/components/Count";
import { SITE_URL, SUPPORT_EMAIL, socialMeta } from "@/lib/site";
import { SOCIALS } from "@/lib/socials";
import { PriceProvider } from "@/components/PriceProvider";
import { currentPrice } from "@/lib/server/price";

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

// Code content inside widgets only; not preloaded, so it never competes with the headline.
const mono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// Launch check (owner): the price changes on its own 14 days after LAUNCH_AT. Every page is
// regenerated at most every 30 minutes, so no page (or its description and share image) is still
// served at the launch price an hour after the switch; on screen, PriceProvider switches at once.
export const revalidate = 1800;

const TITLE = "Kaleo Dock: Windows finally feels like yours";
// Absolute URLs (OG and Twitter images, canonical links) resolve against the live domain.
export function generateMetadata(): Metadata {
  const description = `Kaleo Dock replaces the Windows taskbar with a dock, a live Island and ${SCENE_COUNT_WORD} Scenes. Windows 10 and 11. ${currentPrice().line}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: TITLE,
    description,
    alternates: { canonical: "/" },
    ...socialMeta("/", TITLE, description),
  };
}

// Who we are, for search engines: the site, the contact address and the social accounts.
const ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Kaleo Dock",
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  email: SUPPORT_EMAIL,
  contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: SUPPORT_EMAIL },
  sameAs: SOCIALS.map((s) => s.url),
};

export const viewport: Viewport = {
  themeColor: "#ECE8DE",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-capture, data-glass, data-handheld and the hero's wall tone (data-wall-*) are set on <html> by script: React leaves them be.
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} antialiased`} data-glass="css" suppressHydrationWarning>
      <head>
        {/* Round 25: the tones that depend on the visitor, before the first paint, on every route (heroBoot.ts, docs/tone.md). */}
        <script dangerouslySetInnerHTML={{ __html: HERO_BOOT_SCRIPT }} />
        {/* KD-156: phones and tablets (data-handheld), so /download and /thanks never start the installer there. */}
        <script dangerouslySetInnerHTML={{ __html: HANDHELD_SCRIPT }} />
        {/* KD-467: 12-hour systems (data-h12), so the real clock tiles have room for "PM" from the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: H12_SCRIPT }} />
      </head>
      <body>
        {/* Capture mode (?capture=1): set before anything paints, so the nav and card never flash. */}
        <script dangerouslySetInnerHTML={{ __html: CAPTURE_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION) }} />
        <PriceProvider initial={currentPrice()}>{children}</PriceProvider>
        {/* The page's thin overlay scrollbar (mouse and trackpad screens). */}
        <OverlayScrollbar />
        {/* Counts visits, without cookies or storage (lib/count.ts). */}
        <Count />
      </body>
    </html>
  );
}
