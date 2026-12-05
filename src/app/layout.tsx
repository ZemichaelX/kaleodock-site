import { LAUNCH_PRICE_TEXT } from "@/lib/pricing";
import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import "./globals.css";
import { SCENE_COUNT_WORD } from "@/lib/scenes";
import { OverlayScrollbar } from "@/components/OverlayScrollbar";
import { SITE_URL, SUPPORT_EMAIL } from "@/lib/site";
import { SOCIALS } from "@/lib/socials";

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

const TITLE = "Kaleo Dock: Windows finally feels like yours";
const DESCRIPTION = `Kaleo Dock replaces the Windows taskbar with a dock, a live Island and ${SCENE_COUNT_WORD} Scenes. Windows 10 and 11. ${LAUNCH_PRICE_TEXT} once at launch, 14-day refund.`;

// Absolute URLs (OG and Twitter images, canonical links) resolve against the live domain.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Kaleo Dock", title: TITLE, description: DESCRIPTION, locale: "en_US" },
  twitter: { card: "summary_large_image", site: "@kaleodock", creator: "@kaleodock", title: TITLE, description: DESCRIPTION },
};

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
    <html lang="en" className={`${display.variable} ${sans.variable} antialiased`} data-glass="css">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION) }} />
        {children}
        {/* The page's thin overlay scrollbar (mouse and trackpad screens). */}
        <OverlayScrollbar />
      </body>
    </html>
  );
}
