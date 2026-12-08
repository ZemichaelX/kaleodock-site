"use client";

/**
 * Social on the WidgetFrame (round 16): YouTube channel counter, Instagram, X and
 * TikTok followers. Figma Widgets page, section Social (259:24783), the "X -
 * variants" frames (260:25149, 260:25358, 260:25537, 260:25716), Size S, M, L in
 * Clear Light and Dark. WhatsApp (round 18) is in ./round18.tsx.
 *
 * The four share one layout, as in Figma: S is the count and the week's change,
 * M adds the trend and two stats, L adds three stat wells and the latest post.
 * Spec over Figma: the L stat wells pad 12 all round (Figma 12 x 10, off the gap
 * scale). Sample channel only (Paperlane Builds); real names are integration labels.
 */

import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import type { Brand } from "@/lib/widgetCatalog";
import { Area, Chip, Thumb, Well } from "../parts";
import { Grow, Hero, Row, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };

type Social = {
  brand: Brand;
  /** S title: what the count is. */
  label: string;
  /** M and L title: the sample account. */
  account: string;
  short: string;
  full: string;
  /** The unit under the count. */
  unit: string;
  week: string;
  /** M footer: left and right. */
  stats: [string, string];
  /** L wells. */
  wells: [string, string][];
  post: { title: string; meta: string; src: string };
  trend: number[];
};

/** A brand mark as a header icon (16 px, the card's ink for one-colour marks). */
const brandIcon = (brand: Brand) => {
  const I = ({ className }: { className?: string }) => <BrandLogo brand={brand} className={className ?? "h-4 w-4"} />;
  I.displayName = `${brand}Icon`;
  return I;
};

function social(s: Social): Face {
  const Icon = brandIcon(s.brand);
  const View = ({ size }: V) => {
    const icon = <Icon className="h-4 w-4" />;
    const week = <Chip tone="up">{s.week}</Chip>;
    if (size === "S")
      return (
        <WidgetFrame size="S" icon={icon} title={s.label} footer={week}>
          <Hero>{s.short}</Hero>
        </WidgetFrame>
      );
    if (size === "M")
      return (
        <WidgetFrame
          size="M"
          icon={icon}
          title={s.account}
          chip={week}
          footer={
            <Row between grow>
              <Text>{s.stats[0]}</Text>
              <Text>{s.stats[1]}</Text>
            </Row>
          }
        >
          <Row gap={16} align="stretch">
            <Stack gap={4}>
              <Hero>{s.full}</Hero>
              <Text>{s.unit}</Text>
            </Stack>
            <Grow>
              <Area pts={s.trend} />
            </Grow>
          </Row>
        </WidgetFrame>
      );
    return (
      <WidgetFrame
        size="L"
        icon={icon}
        title={s.account}
        chip={week}
        footer={
          <Row gap={8} grow>
            <Thumb src={s.post.src} w={56} h={40} />
            <Stack gap={0} grow>
              <Text tone="primary" truncate>
                {s.post.title}
              </Text>
              <Text kind="caption">{s.post.meta}</Text>
            </Stack>
          </Row>
        }
      >
        <Hero unit={s.unit}>{s.full}</Hero>
        <Area pts={s.trend} h={56} />
        <Row gap={8} align="stretch">
          {s.wells.map(([k, v]) => (
            <Well key={k} pad={12} gap={4} grow>
              <Text>{k}</Text>
              <Small>{v}</Small>
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  };
  View.displayName = `${s.brand}Face`;
  return { icon: Icon, View };
}

const RISE = [0.08, 0.16, 0.24, 0.3, 0.36, 0.44, 0.52, 0.62, 0.7, 0.76, 0.86, 0.94];

export const SOCIAL: Record<string, Face> = {
  /* YouTube channel counter (260:25149) */
  "YouTube channel counter": social({
    brand: "YouTube",
    label: "Subscribers",
    account: "Paperlane Builds",
    short: "48.2K",
    full: "48,206",
    unit: "subscribers",
    week: "312 this week",
    stats: ["412K views, 28 days", "9.8K watch hours"],
    wells: [
      ["Views", "412K"],
      ["Watch h", "9.8K"],
      ["Videos", "6"],
    ],
    post: { title: "A week of desk setups", meta: "18K views, 2 days ago", src: "/painted/nature/04-thumb.webp" },
    trend: RISE,
  }),
  /* Instagram followers (260:25358) */
  "Instagram followers": social({
    brand: "Instagram",
    label: "Followers",
    account: "@paperlane.builds",
    short: "12.4K",
    full: "12,418",
    unit: "followers",
    week: "86 this week",
    stats: ["Reach 38K, 7 days", "Saves 1.2K"],
    wells: [
      ["Reach", "38K"],
      ["Saves", "1.2K"],
      ["Posts", "4"],
    ],
    post: { title: "Cable tidy, start to finish", meta: "2.4K likes, yesterday", src: "/painted/nature/01-thumb.webp" },
    trend: [0.1, 0.2, 0.28, 0.36, 0.42, 0.5, 0.56, 0.64, 0.72, 0.78, 0.86, 0.94],
  }),
  /* X followers (260:25537) */
  "X followers": social({
    brand: "X",
    label: "Followers",
    account: "@paperlanebuilds",
    short: "8,930",
    full: "8,930",
    unit: "followers",
    week: "41 this week",
    stats: ["Impressions 96K", "Replies 310"],
    wells: [
      ["Impr.", "96K"],
      ["Replies", "310"],
      ["Posts", "12"],
    ],
    post: { title: "Desk lamp build, part 2", meta: "4.1K views, 6h ago", src: "/painted/nature/04-thumb.webp" },
    trend: [0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.74, 0.74, 0.94],
  }),
  /* TikTok followers (260:25716) */
  "TikTok followers": social({
    brand: "TikTok",
    label: "Followers",
    account: "@paperlanebuilds",
    short: "21.7K",
    full: "21,684",
    unit: "followers",
    week: "640 this week",
    stats: ["Views 214K, 7 days", "Likes 18K"],
    wells: [
      ["Views", "214K"],
      ["Likes", "18K"],
      ["Videos", "5"],
    ],
    post: { title: "Three keyboards in fifteen seconds", meta: "62K views, 3 days ago", src: "/painted/nature/01-thumb.webp" },
    trend: [0.1, 0.22, 0.34, 0.44, 0.52, 0.6, 0.66, 0.72, 0.8, 0.86, 0.9, 0.94],
  }),
};
