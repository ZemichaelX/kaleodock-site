import { CAPTURE_SCRIPT } from "@/lib/captureScript";
import { HERO_BOOT_CSS, HERO_BOOT_SCRIPT } from "@/lib/heroBoot";
import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SCENE_COUNT_WORD } from "@/lib/scenes";
import { OverlayScrollbar } from "@/components/OverlayScrollbar";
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

const TITLE = "Kaleo Dock: Windows finally feels like yours";
/**
 * Checkout round: pages are regenerated at most hourly, so the price line follows
 * LAUNCH_DATE (launch price, then the regular price) without a redeploy. Before a
 * launch date is set the output is the same every time.
 */
export const revalidate = 3600;

// Absolute URLs (OG and Twitter images, canonical links) resolve against the live domain.
export function generateMetadata(): Metadata {
  const description = `Kaleo Dock replaces the Windows taskbar with a dock, a live Island and ${SCENE_COUNT_WORD} Scenes. Windows 10 and 11. ${currentPrice().line}.`;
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
    // data-capture, data-glass and the hero's wall tone (data-wall-*) are set on <html> by script: React leaves them be.
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} antialiased`} data-glass="css" suppressHydrationWarning>
      <head>
        {/* Round 18: the hero's wallpaper tone and ink before the first paint (heroBoot.ts). */}
        <script dangerouslySetInnerHTML={{ __html: HERO_BOOT_SCRIPT }} />
        {/* Round 18b: the nav's light ink and logo over a dark wallpaper until TopNav's own render has them. */}
        <style dangerouslySetInnerHTML={{ __html: HERO_BOOT_CSS }} />
      </head>
      <body>
        {/* Capture mode (?capture=1): set before anything paints, so the nav and card never flash. */}
        <script dangerouslySetInnerHTML={{ __html: CAPTURE_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION) }} />
        <PriceProvider initial={currentPrice()}>{children}</PriceProvider>
        {/* The page's thin overlay scrollbar (mouse and trackpad screens). */}
        <OverlayScrollbar />
      </body>
    </html>
  );
}
