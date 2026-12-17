"use client";

/**
 * News on the WidgetFrame (round 16). Figma Widgets page, section News
 * (329:35121), the "X - variants" frames, Size S, M, L in Clear Light and Dark.
 * Word of the day is set as a type specimen (exception="specimen").
 *
 * Spec over Figma: Quote of the day sets the quote as the phrase hero at every
 * size (Figma's S uses Text/Title) and gets a header title on S, where Figma
 * shows only the quote mark; Notifications shows senders as initials, since
 * public/logos holds no Discord, Notion, Steam or Chrome marks. Word of the day
 * shows "sillage" where Figma shows "petrichor": the specimen is 36 on S and
 * "petrichor" runs 152 px into the 130 px body. Publications,
 * teams and people are made up. Sample moment: Sat 5 Dec 2026, 21:27.
 */

import { KitBell16 } from "@/components/icons/kitset/KitBell16";
import { KitBell20 } from "@/components/icons/kitset/KitBell20";
import { KitBellOff16 } from "@/components/icons/kitset/KitBellOff16";
import { KitBookOpen16 } from "@/components/icons/kitset/KitBookOpen16";
import { KitBookOpen20 } from "@/components/icons/kitset/KitBookOpen20";
import { KitBookmark16 } from "@/components/icons/kitset/KitBookmark16";
import { KitBookmark20 } from "@/components/icons/kitset/KitBookmark20";
import { KitCalendarToday16 } from "@/components/icons/kitset/KitCalendarToday16";
import { KitCalendarToday20 } from "@/components/icons/kitset/KitCalendarToday20";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitFootball16 } from "@/components/icons/kitset/KitFootball16";
import { KitFootball20 } from "@/components/icons/kitset/KitFootball20";
import { KitNews16 } from "@/components/icons/kitset/KitNews16";
import { KitNews20 } from "@/components/icons/kitset/KitNews20";
import { KitQuote16 } from "@/components/icons/kitset/KitQuote16";
import { KitQuote20 } from "@/components/icons/kitset/KitQuote20";
import { KitRefresh16 } from "@/components/icons/kitset/KitRefresh16";
import { KitRss16 } from "@/components/icons/kitset/KitRss16";
import { KitRss20 } from "@/components/icons/kitset/KitRss20";
import { KitVolumeHigh16 } from "@/components/icons/kitset/KitVolumeHigh16";
import { Avatar, Button, Chip, Dot, Segmented, Well } from "../parts";
import { Grow, Hero, HeroPhrase, Row, Small, Specimen, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };

/** A story or item: its title over its source, and an optional time on the right. */
function Item({ t, src, right, dot }: { t: string; src: string; right?: string; dot?: boolean }) {
  return (
    <Row gap={8}>
      {dot && <Dot tone="accent" />}
      <Stack gap={0} grow>
        <Text tone="primary" truncate>
          {t}
        </Text>
        <Text kind="caption" tone="primary">
          {src}
        </Text>
      </Stack>
      {right && <Text tone="primary">{right}</Text>}
    </Row>
  );
}

/* ---------- Headlines (331:35369) ---------- */

const STORIES: [string, string][] = [
  ["Ferry service adds late sailings for the holidays", "Harbor Post, 12 min ago"],
  ["Researchers map an ancient coral reef", "The Meridian, 40 min ago"],
  ["Museum keeps its doors open late through January", "Northline, 1h ago"],
  ["Night bus routes approved for the east side", "Harbor Post, 2h ago"],
  ["Library extends weekend hours", "The Meridian, 3h ago"],
];

function Headlines({ size }: V) {
  const icon = <KitNews16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Top story" footer={<Text kind="caption" tone="primary">Harbor Post, 12 min</Text>}>
        <Text kind="title" tone="primary" wrap>
          {STORIES[0][0]}
        </Text>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Headlines" chip={<Chip dot={false}>Top stories</Chip>} footer={<Text tone="primary">6 more in Top stories</Text>} gap={4}>
        {STORIES.slice(0, 2).map(([t, s]) => (
          <Item key={t} t={t} src={s} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Headlines" chip={<Segmented items={["Top", "Local", "Science"]} />} footer={<Text tone="primary">From 3 sources you picked</Text>} gap={8}>
      {STORIES.map(([t, s]) => (
        <Item key={t} t={t} src={s} />
      ))}
    </WidgetFrame>
  );
}

/* ---------- RSS feed (331:36133) ---------- */

const POSTS: [string, string, string][] = [
  ["Why I still keep notes in plain text", "Small Systems", "2h"],
  ["A field guide to variable fonts", "Notes on Type", "5h"],
  ["Planting garlic before the first frost", "The Garden Log", "Yesterday"],
  ["Fixing a squeaky floorboard in ten minutes", "Home Quarters", "Yesterday"],
  ["Five ways to store winter squash", "The Garden Log", "2 days"],
];

function RssFeed({ size }: V) {
  const icon = <KitRss16 />;
  const fresh = (
    <Chip tone="accent" dot={false}>
      14 new
    </Chip>
  );
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Feeds" footer={<Text tone="primary">From 9 feeds</Text>}>
        <Hero unit="new">14</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="RSS feed" chip={fresh} footer={<Text tone="primary">12 more from 9 feeds</Text>} gap={4}>
        {POSTS.slice(0, 2).map(([t, s, r]) => (
          <Item key={t} t={t} src={s} right={r} dot />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="RSS feed"
      chip={fresh}
      gap={8}
      footer={
        <Row between grow>
          <Text tone="primary">9 feeds</Text>
          <Button icon={<KitCheck16 />}>Mark all read</Button>
        </Row>
      }
    >
      {POSTS.map(([t, s, r]) => (
        <Item key={t} t={t} src={s} right={r} dot />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Read later (331:36762) ---------- */

const SAVED: [string, string, string][] = [
  ["A field guide to variable fonts", "Notes on Type", "12 min"],
  ["How tides are predicted", "The Meridian", "9 min"],
  ["The case for smaller kitchens", "Northline", "7 min"],
  ["A desk from one sheet of plywood", "Home Quarters", "11 min"],
  ["Notes on keeping a field journal", "Small Systems", "8 min"],
];

function ReadLater({ size }: V) {
  const icon = <KitBookmark16 />;
  const saved = <Chip dot={false}>6 saved</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Read later" footer={<Text tone="primary">About 48 min in all</Text>}>
        <Hero unit="saved">6</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Read later" chip={saved} footer={<Text tone="primary">5 more, about 36 min</Text>}>
        <Well row pad={12} padY={8} gap={8}>
          <Stack gap={0} grow>
            <Text kind="caption" tone="primary">
              Up next
            </Text>
            <Text kind="title" tone="primary" truncate>
              {SAVED[0][0]}
            </Text>
            <Text kind="caption" tone="primary">
              Notes on Type, 12 min read
            </Text>
          </Stack>
          <Button accent>Read</Button>
        </Well>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Read later"
      chip={saved}
      gap={8}
      footer={
        <Row between grow>
          <Text tone="primary">About 48 min in all</Text>
          <Button accent>Open next</Button>
        </Row>
      }
    >
      {SAVED.map(([t, s, r]) => (
        <Item key={t} t={t} src={s} right={r} />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Quote of the day (332:35750) ---------- */

const QUOTE = "While we are postponing, life speeds by.";
const mark = <KitQuote20 className="wf-check" style={{ width: 20, height: 20, color: "var(--wf-mark)" }} />;

function QuoteOfTheDay({ size }: V) {
  const icon = <KitQuote16 />;
  const date = <Chip dot={false}>Sat 5 Dec</Chip>;
  if (size === "S")
    return (
      // S: the author goes in the header, so the quote keeps the body and footer room (spacing test, wider text).
      <WidgetFrame size="S" icon={icon} title="Seneca">
        <HeroPhrase>{QUOTE}</HeroPhrase>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Quote of the day" chip={date} footer={<Text tone="primary">Seneca, Letters to Lucilius</Text>}>
        <HeroPhrase>{QUOTE}</HeroPhrase>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Quote of the day"
      chip={date}
      footer={
        <Row between grow>
          <Text tone="primary">Tomorrow&apos;s comes at 06:00</Text>
          <Row gap={16}>
            <KitCopy16 className="wf-check" />
            <KitRefresh16 className="wf-check" />
          </Row>
        </Row>
      }
    >
      {mark}
      <Stack gap={8}>
        <HeroPhrase>{QUOTE}</HeroPhrase>
        <Text tone="primary">Seneca, Letters to Lucilius, letter 1</Text>
      </Stack>
      <Text kind="caption" tone="primary">
        From a list of 365, no repeats this year
      </Text>
    </WidgetFrame>
  );
}

/* ---------- Word of the day (332:36239) ---------- */

function WordOfTheDay({ size }: V) {
  const icon = <KitBookOpen16 />;
  const noun = <Chip dot={false}>noun</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Word of the day"
        exception="specimen"
        footer={
          <Text kind="caption" tone="primary" wrap>
            The scent left in the air after someone passes
          </Text>
        }
      >
        <Specimen>sillage</Specimen>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Word of the day" chip={noun} exception="specimen" footer={<Text kind="body" tone="primary">The scent left in the air after someone passes.</Text>}>
        <Row gap={12} align="baseline">
          <Specimen>sillage</Specimen>
          <Text kind="caption" tone="primary">
            see-YAHZH
          </Text>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Word of the day"
      chip={noun}
      exception="specimen"
      footer={
        <Row between grow>
          <Text kind="caption" tone="primary">
            From French sillage, the wake of a boat
          </Text>
          <KitVolumeHigh16 className="wf-check" />
        </Row>
      }
    >
      <Stack gap={4}>
        <Specimen>sillage</Specimen>
        <Text kind="caption" tone="primary">
          see-YAHZH
        </Text>
      </Stack>
      <Text kind="body" tone="primary">
        The scent left in the air after someone passes.
      </Text>
      <Well pad={12} gap={4}>
        <Text kind="caption" tone="primary">
          In a sentence
        </Text>
        <Text tone="primary" wrap>
          Her sillage was still in the lift.
        </Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- On this day (332:36759) ---------- */

const EVENTS: [string, string, string][] = [
  ["1933", "Prohibition ends in the United States", "Prohibition ends in the United States as the 21st Amendment is ratified."],
  ["1945", "Five Navy bombers known as Flight 19 vanish off Florida", "Five Navy bombers known as Flight 19 vanish off Florida"],
  ["1952", "A thick smog settles over London", "A thick smog settles over London for five days"],
];

function Year({ y, t }: { y: string; t: string }) {
  return (
    <Row gap={16} align="start">
      <span style={{ width: 36 }}>
        <Text kind="title" tone="accent">
          {y}
        </Text>
      </span>
      <Grow>
        <Text tone="primary" wrap>
          {t}
        </Text>
      </Grow>
    </Row>
  );
}

function OnThisDay({ size }: V) {
  const icon = <KitCalendarToday16 />;
  const date = <Chip dot={false}>5 December</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="On this day"
        footer={
          <Text kind="caption" tone="primary" wrap>
            Prohibition ends in the United States
          </Text>
        }
      >
        <Hero>1933</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="On this day" chip={date}>
        {EVENTS.map(([y, t]) => (
          <Year key={y} y={y} t={t} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="On this day" chip={date} footer={<Text kind="caption" tone="primary">Short summaries, from public sources</Text>}>
      <Stack gap={4}>
        <Hero>1933</Hero>
        <Text kind="body" tone="primary" wrap>
          {EVENTS[0][2]}
        </Text>
      </Stack>
      <Stack gap={8}>
        {EVENTS.slice(1).map(([y, , t]) => (
          <Year key={y} y={y} t={t} />
        ))}
      </Stack>
      <Text kind="caption" tone="primary" wrap>
        Also on this day in 1848, word of California gold reaches the East
      </Text>
    </WidgetFrame>
  );
}

/* ---------- Notifications (332:37553) ---------- */

const NOTES: [string, string, string, string][] = [
  ["D", "Daniel Okoye", "Are we still on for tonight?", "21:24"],
  ["N", "Weekly review", "Reminder for Sunday 10:00", "21:00"],
  ["S", "Download finished", "Your game is ready to play", "20:41"],
  ["C", "Parcel desk", "Your parcel is out for delivery", "17:12"],
];

function Note({ n, compact }: { n: (typeof NOTES)[number]; compact?: boolean }) {
  const [i, who, what, at] = n;
  return (
    <Row gap={12}>
      <Avatar i={i} />
      <Stack gap={0} grow>
        <Text kind="title" tone="primary">
          {who}
        </Text>
        <Text kind={compact ? "caption" : "label"} tone="primary" truncate>
          {what}
        </Text>
      </Stack>
      <Text kind="caption" tone="primary">
        {at}
      </Text>
    </Row>
  );
}

function Notifications({ size }: V) {
  const icon = <KitBell16 />;
  const fresh = (
    <Chip tone="accent" dot={false}>
      7 new
    </Chip>
  );
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Notifications"
        footer={
          <Row gap={4}>
            {["D", "N", "S"].map((i) => (
              <Avatar key={i} i={i} d={20} />
            ))}
          </Row>
        }
      >
        <Hero unit="new">7</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Notifications" chip={fresh} footer={<Text tone="primary">5 more from Steam, Chrome and Notion</Text>} gap={4}>
        {NOTES.slice(0, 2).map((n) => (
          <Note key={n[1]} n={n} compact />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Notifications"
      chip={fresh}
      footer={
        <Row between grow>
          <Text tone="primary">3 more from earlier</Text>
          <Button>Clear all</Button>
        </Row>
      }
    >
      <Stack gap={8}>
        {NOTES.map((n) => (
          <Note key={n[1]} n={n} />
        ))}
      </Stack>
      <Row gap={4}>
        <KitBellOff16 className="wf-check" />
        <Text kind="caption" tone="primary">
          Do Not Disturb holds alerts until 22:00
        </Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Sports scores (333:36465) ---------- */

/** A team's badge: its initial in a circle, the home side in the accent. */
function Badge({ i, home, d = 28 }: { i: string; home?: boolean; d?: 24 | 28 }) {
  return (
    <span className={`wf-tile ${home ? "is-accent" : ""}`} style={{ width: d, height: d, borderRadius: 999, ...(home ? {} : { background: "#2A2E33", color: "#F4F1EA" }) }} aria-hidden>
      <span className="wf-caption">{i}</span>
    </span>
  );
}

function SportsScores({ size }: V) {
  const icon = <KitFootball16 />;
  const live = <Chip tone="error">Live, 67&apos;</Chip>;
  const teams: [string, string, string, string, boolean][] = [
    ["H", "HAR", "Harbor City", "2", true],
    ["N", "NOR", "Northgate United", "1", false],
  ];
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Live, 67'" footer={<Text kind="caption" tone="primary">City League</Text>}>
        {teams.map(([i, code, , score, home]) => (
          <Row key={code} gap={8}>
            <Badge i={i} home={home} d={24} />
            <Grow>
              <Text kind="title" tone="primary">
                {code}
              </Text>
            </Grow>
            <Hero>{score}</Hero>
          </Row>
        ))}
      </WidgetFrame>
    );
  const rows = (
    <Stack gap={8}>
      {teams.map(([i, code, name, score, home]) => (
        <Row key={code} gap={12}>
          <Badge i={i} home={home} />
          <Grow>
            <Text kind="title" tone="primary">
              {name}
            </Text>
          </Grow>
          <Small>{score}</Small>
        </Row>
      ))}
    </Stack>
  );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Sports scores" chip={live} footer={<Text tone="primary">Second half. Harbor City ahead since 52&apos;</Text>}>
        {rows}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Sports scores" chip={<Chip dot={false}>Your teams</Chip>}>
      <Well pad={12} gap={8}>
        <Row between>
          <Text kind="caption" tone="primary">
            City League
          </Text>
          {live}
        </Row>
        {rows}
      </Well>
      <Stack gap={8}>
        {[
          ["Riverside Rovers vs Eastport", "Full time", "3 - 0"],
          ["Lakeshore vs Harbor City", "Next", "Sun 14:00"],
          ["Westfield Owls vs Pine Valley", "Final, basketball", "88 - 91"],
        ].map(([m, s, r]) => (
          <Row key={m} gap={8}>
            <Stack gap={0} grow>
              <Text tone="primary">{m}</Text>
              <Text kind="caption" tone="primary">
                {s}
              </Text>
            </Stack>
            <Text kind="title" tone="primary">
              {r}
            </Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

export const NEWS: Record<string, Face> = {
  Headlines: { icon: KitNews16, icon20: KitNews20, View: Headlines },
  "RSS feed": { icon: KitRss16, icon20: KitRss20, View: RssFeed },
  "Read later": { icon: KitBookmark16, icon20: KitBookmark20, View: ReadLater },
  "Quote of the day": { icon: KitQuote16, icon20: KitQuote20, View: QuoteOfTheDay },
  "Word of the day": { icon: KitBookOpen16, icon20: KitBookOpen20, View: WordOfTheDay },
  "On this day": { icon: KitCalendarToday16, icon20: KitCalendarToday20, View: OnThisDay },
  Notifications: { icon: KitBell16, icon20: KitBell20, View: Notifications },
  "Sports scores": { icon: KitFootball16, icon20: KitFootball20, View: SportsScores },
};
