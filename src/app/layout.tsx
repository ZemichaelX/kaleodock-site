import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import "./globals.css";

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

export const metadata: Metadata = {
  title: "Kaleo Dock: Windows finally feels like yours",
  description:
    "Kaleo Dock replaces the Windows taskbar with a dock, a live Island and five Scenes. Windows 10 and 11. $6.99 once, 14-day refund.",
};

export const viewport: Viewport = {
  themeColor: "#ECE8DE",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} antialiased`} data-glass="webgl">
      <body>{children}</body>
    </html>
  );
}
