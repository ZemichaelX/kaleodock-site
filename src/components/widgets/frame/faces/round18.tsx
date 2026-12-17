"use client";

/**
 * The thirteen widgets added in round 18 (Figma Widgets page, section "New
 * widgets - Round 18", 471:38441), on the WidgetFrame. Paddle, Polar, Gumroad,
 * Lemon Squeezy, Dodo Payments, Dub links, Resend, Gmail, WhatsApp, OpenCode and
 * GLM are coming soon; Screenshots and Commands are at launch and run locally.
 * Polar, Dub and GLM use monogram stand-ins (./logos). Builder sample data uses
 * the made-up project Fieldnote; the sample moment is Sat 5 Dec 2026, 21:27.
 * Brand names are integration labels only.
 */

import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitAlarm20 } from "@/components/icons/kitset/KitAlarm20";
import { KitApps16 } from "@/components/icons/kitset/KitApps16";
import { KitApps20 } from "@/components/icons/kitset/KitApps20";
import { KitChats16 } from "@/components/icons/kitset/KitChats16";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitCopy20 } from "@/components/icons/kitset/KitCopy20";
import { KitFolderOpen16 } from "@/components/icons/kitset/KitFolderOpen16";
import { KitLock20 } from "@/components/icons/kitset/KitLock20";
import { KitMail16 } from "@/components/icons/kitset/KitMail16";
import { KitMicrophoneOff20 } from "@/components/icons/kitset/KitMicrophoneOff20";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitMoon20 } from "@/components/icons/kitset/KitMoon20";
import { KitScan16 } from "@/components/icons/kitset/KitScan16";
import { KitScan20 } from "@/components/icons/kitset/KitScan20";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitSync20 } from "@/components/icons/kitset/KitSync20";
import { KitTarget20 } from "@/components/icons/kitset/KitTarget20";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitTrash20 } from "@/components/icons/kitset/KitTrash20";
import type { ComponentType } from "react";
import { DodoMark, DubMark, GlmMark, GmailMark, GumroadMark, LemonSqueezyMark, OpenCodeMark, PaddleMark, PolarMark, ResendMark, WhatsAppMark } from "../logos";
import { Area, Avatar, Bars, Button, Chip, Dot, KeyCap, Meter, Segmented, Spark, Tile, Well } from "../parts";
import { Grow, Hero, Row, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";
import { DownloadRow, ProgressWell } from "./utilities";

type V = { size: WidgetSize };
type Mark = ComponentType<{ size?: 16 | 20 }>;
/** A logo as a header icon component (className is ignored: marks size themselves). */
const asIcon = (M: Mark) => {
  const I = () => <M />;
  I.displayName = "MarkIcon";
  return I;
};

/* ---------- Payments: Paddle, Polar, Gumroad, Lemon Squeezy, Dodo Payments ---------- */

type Pay = {
  mark: Mark;
  name: string;
  revenue: string;
  line: string;
  stats: [string, string][];
  sales: [string, string][];
};

const WEEK = [58, 66, 54, 78, 74, 63, 88].map((x) => x / 88);
const TREND = [0.1, 0.16, 0.2, 0.3, 0.34, 0.45, 0.5, 0.58, 0.66, 0.72, 0.8, 0.88];

function payment(p: Pay): Face {
  const View = ({ size }: V) => {
    const icon = <p.mark />;
    if (size === "S")
      return (
        <WidgetFrame size="S" icon={icon} title="Revenue" footer={<Text>{p.line}</Text>}>
          <Stack gap={4}>
            <Hero>{p.revenue}</Hero>
            <Chip tone="up">18% vs Friday</Chip>
          </Stack>
        </WidgetFrame>
      );
    if (size === "M")
      return (
        <WidgetFrame size="M" icon={icon} title={p.name}>
          <Row gap={16} align="stretch" grow>
            <Stack gap={8} justify="end" style={{ width: 120 }}>
              <Text kind="caption">Revenue today</Text>
              <Hero>{p.revenue}</Hero>
              <Chip tone="up">18%</Chip>
            </Stack>
            <Grow>
              <Bars v={WEEK} labels={["S", "M", "T", "W", "T", "F", "S"]} grow />
            </Grow>
          </Row>
        </WidgetFrame>
      );
    return (
      <WidgetFrame
        size="L"
        icon={icon}
        title="Fieldnote"
        chip={<Segmented items={["Today", "Month"]} />}
        footer={
          <Stack gap={4} grow>
            {p.sales.map(([what, amount], i) => (
              <Row key={what} gap={8}>
                <Dot tone="up" />
                <Grow>
                  <Text tone="primary" truncate>
                    {what}
                  </Text>
                </Grow>
                <Text kind="caption">{i ? "9 min ago" : "2 min ago"}</Text>
                <Text kind="title" tone="primary">
                  {amount}
                </Text>
              </Row>
            ))}
          </Stack>
        }
      >
        <Row between>
          <Hero>{p.revenue}</Hero>
          <Chip tone="up">18% vs Friday</Chip>
        </Row>
        <Area pts={TREND} h={60} />
        <Row gap={8}>
          {p.stats.map(([k, v]) => (
            <Well key={k} pad={12} gap={4} grow>
              <Text truncate>{k}</Text>
              <Small>{v}</Small>
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  };
  return { icon: asIcon(p.mark), View };
}

const PADDLE = payment({
  mark: PaddleMark,
  name: "Paddle",
  revenue: "$486",
  line: "9 sales, no refunds",
  stats: [
    ["Sales", "9"],
    ["Refunds", "0"],
    ["Month", "$6.9k"],
  ],
  sales: [
    ["Fieldnote Pro, yearly", "$54.00"],
    ["Team plan, 2 seats", "$108.00"],
  ],
});
const POLAR = payment({
  mark: PolarMark,
  name: "Polar",
  revenue: "$312",
  line: "6 orders, 2 new",
  stats: [
    ["Orders", "6"],
    ["Subscribers", "+2"],
    ["Month", "$4.1k"],
  ],
  sales: [
    ["Fieldnote Pro, monthly", "$9.00"],
    ["Icon pack", "$24.00"],
  ],
});
const GUMROAD = payment({
  mark: GumroadMark,
  name: "Gumroad",
  revenue: "$214",
  line: "11 sales, 340 views",
  stats: [
    ["Sales", "11"],
    ["Views", "340"],
    ["Month", "$3.2k"],
  ],
  sales: [
    ["Linen pattern pack", "$18.00"],
    ["Field notes zine", "$12.00"],
  ],
});
const LEMON = payment({
  mark: LemonSqueezyMark,
  name: "Lemon Squeezy",
  revenue: "$398",
  line: "7 orders, 1 refund",
  stats: [
    ["Orders", "7"],
    ["Refunds", "1"],
    ["Month", "$5.6k"],
  ],
  sales: [
    ["Fieldnote Pro, yearly", "$59.00"],
    ["Team plan, 3 seats", "$39.00"],
  ],
});
const DODO = payment({
  mark: DodoMark,
  name: "Dodo Payments",
  revenue: "$264",
  line: "5 sales, 3 countries",
  stats: [
    ["Payments", "5"],
    ["Countries", "3"],
    ["Month", "$2.8k"],
  ],
  sales: [
    ["Fieldnote Pro, yearly", "$49.00"],
    ["Team plan, 2 seats", "$99.00"],
  ],
});

/* ---------- Dub links (471:42703) ---------- */

const CLICKS = [0.1, 0.12, 0.08, 0.07, 0.06, 0.08, 0.1, 0.16, 0.3, 0.44, 0.52, 0.56, 0.6, 0.66, 0.7, 0.74, 0.7, 0.62, 0.72, 0.8, 0.76, 0.86];

function Dub({ size }: V) {
  const icon = <DubMark />;
  const chip = <Chip tone="success">12 links</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Clicks" footer={<Text kind="caption">Across 12 links</Text>}>
        <Hero unit="today">318</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Dub links" chip={chip}>
        <Row between align="end">
          <Hero unit="clicks today">318</Hero>
          <Chip tone="up">8%</Chip>
        </Row>
        <Area pts={[0.3, 0.26, 0.22, 0.2, 0.22, 0.3, 0.46, 0.56, 0.6, 0.62, 0.56, 0.6, 0.64, 0.58, 0.66, 0.7, 0.68, 0.6]} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Dub links" chip={chip}>
      <Row between>
        <Hero unit="clicks today">318</Hero>
        <Chip tone="up">8% vs last Sat</Chip>
      </Row>
      <Bars v={CLICKS} h={64} radius={3} />
      <Stack gap={4}>
        <Text kind="caption">Top links</Text>
        {[
          ["fieldno.te/launch", "164"],
          ["fieldno.te/tote", "92"],
          ["fieldno.te/zine", "41"],
        ].map(([l, n]) => (
          <Row key={l} between>
            <Text tone="primary">{l}</Text>
            <Text>{n}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Resend (471:42896) ---------- */

const MAILS: [string, string, string, number[]][] = [
  ["Welcome to Fieldnote", "99% delivered, 41% opened", "612", [0.2, 0.3, 0.26, 0.5, 0.56, 0.7, 0.8]],
  ["Your receipt", "100% delivered", "388", [0.2, 0.36, 0.3, 0.44, 0.38, 0.6, 0.76]],
  ["Your invoice is ready", "2 bounced", "204", [0.1, 0.16, 0.3, 0.26, 0.5, 0.46, 0.8]],
];
const SENDS = [0.1, 0.1, 0.4, 0.1, 0.1, 0.1, 0.1, 0.5, 0.1, 0.1, 0.4, 0.8, 0.1, 0.4, 0.1, 0.1, 0.8, 0.4, 0.1, 0.4, 0.1, 1, 0.4, 0.1];

function MailRow({ m }: { m: (typeof MAILS)[number] }) {
  return (
    <Row gap={8}>
      <KitMail16 className="wf-check" />
      <Stack gap={0} grow>
        <Text kind="title" tone="primary" truncate>
          {m[0]}
        </Text>
        <Text kind="caption">{m[1]}</Text>
      </Stack>
      <Spark pts={m[3]} />
      <span style={{ width: 32, textAlign: "right" }}>
        <Text kind="title" tone="primary">
          {m[2]}
        </Text>
      </span>
    </Row>
  );
}

function Resend({ size }: V) {
  const icon = <ResendMark />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Emails, 24h" footer={<Chip tone="error">3 bounced</Chip>}>
        <Hero unit="sent" unitKind="label">
          1,204
        </Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="fieldnote.app" chip={<Chip tone="error">3 bounced</Chip>} footer={<Text kind="caption">1 more: Your invoice is ready</Text>} gap={4}>
        <MailRow m={MAILS[0]} />
        <MailRow m={MAILS[1]} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="fieldnote.app" chip={<Segmented items={["24 h", "7 d"]} />}>
      <Row between gap={4}>
        <Hero unit="sent" unitKind="label">
          1,204
        </Hero>
        <Chip tone="up">4% vs yesterday</Chip>
      </Row>
      <Stack gap={4}>
        <Bars v={SENDS} h={40} radius={2} tones={(i) => (SENDS[i] > 0.3 ? "var(--wf-mark)" : "var(--wf-well-strong)")} />
        <Row between>
          <Text kind="caption">22:00 yesterday</Text>
          <Text kind="caption">Now</Text>
        </Row>
      </Stack>
      <Stack gap={8}>
        {MAILS.map((m) => (
          <MailRow key={m[0]} m={m} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Gmail (471:43969) ---------- */

const INBOX: [string, string, string][] = [
  ["Lena Fischer", "November invoice", "21:23"],
  ["Daniel Okoye", "Photos from Saturday", "20:58"],
  ["Priya Raman", "Lunch on Tuesday?", "19:40"],
  ["Parcel desk", "Your parcel is out for delivery", "17:12"],
  ["Tomás Ortega", "Notes from the design review", "16:05"],
];

function MailItem({ m }: { m: [string, string, string] }) {
  return (
    <Row gap={8}>
      <Dot />
      <Stack gap={0} grow>
        <Row between>
          <Text tone="primary">{m[0]}</Text>
          <Text kind="caption">{m[2]}</Text>
        </Row>
        <Text kind="caption" truncate>
          {m[1]}
        </Text>
      </Stack>
    </Row>
  );
}

function Gmail({ size }: V) {
  const icon = <GmailMark />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Gmail" footer={<Text kind="caption" wrap>Newest from Lena Fischer, 21:23</Text>}>
        <Hero unit="unread">12</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Gmail"
        chip={<Chip>12 in 2 inboxes</Chip>}
        footer={
          <Row gap={4}>
            <GmailMark />
            <Text kind="caption">10 more, 4 of them in Work</Text>
          </Row>
        }
      >
        <MailItem m={INBOX[0]} />
        <MailItem m={INBOX[1]} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Gmail" chip={<Chip>12 unread</Chip>}>
      <Segmented items={["All 12", "Work 4", "Personal 8"]} full />
      <Stack gap={8}>
        {INBOX.map((m) => (
          <MailItem key={m[0]} m={m} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- WhatsApp (471:44170) ---------- */

function WhatsApp({ size }: V) {
  const icon = <WhatsAppMark />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="WhatsApp" footer={<Chip tone="accent">3 mentions</Chip>}>
        <Hero unit="unread" unitKind="label">
          12
        </Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Chats" chip={<Text>12 unread</Text>}>
        {(
          [
            ["Family", "@2", "5", false],
            ["Studio team", null, "4", false],
            ["Alex Morgan", "@1", "3", true],
          ] as const
        ).map(([n, at, count, person]) => (
          <Row key={n} gap={8}>
            <Row gap={4} grow>
              {person ? <Avatar i="AM" d={20} /> : <KitChats16 className="wf-check" />}
              <Text kind="title" tone="primary">
                {n}
              </Text>
            </Row>
            {at && <Chip tone="accent">{at}</Chip>}
            <span style={{ width: 8, textAlign: "right" }}>
              <Text>{count}</Text>
            </span>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Chats"
      chip={<Segmented items={["Mentions", "All"]} />}
      footer={
        <Row between grow>
          <Text kind="caption">3 chats, 9 more unread</Text>
          <Button>Open WhatsApp</Button>
        </Row>
      }
    >
      {(
        [
          ["AM", "Alex Morgan", "21:20", "Dinner at ours on Sunday? Bring the kids."],
          ["ST", "Studio team", "Hana, 21:02", "Prints are back from the lab, all 12 look great."],
          ["FA", "Family", "Sam, 20:41", "Photo: the new tote in the window"],
        ] as const
      ).map(([i, n, meta, msg]) => (
        <Row key={n} gap={8} align="start">
          <Avatar i={i} />
          <Stack gap={0} grow>
            <Row gap={4} align="baseline">
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{meta}</Text>
            </Row>
            <Text kind="body" tone="primary" truncate>
              {msg}
            </Text>
          </Stack>
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- OpenCode (471:45107) ---------- */

function OpenCode({ size }: V) {
  const icon = <OpenCodeMark />;
  const meters = (
    <>
      <Stack gap={4} grow>
        <Row between>
          <Text tone="primary">Sessions</Text>
          <Text kind="title" tone="primary">
            6
          </Text>
        </Row>
        <Meter p={0.22} />
      </Stack>
      <Stack gap={4} grow>
        <Row between>
          <Text tone="primary">This week</Text>
          <Text kind="title" tone="primary">
            $14.80
          </Text>
        </Row>
        <Meter p={0.48} />
      </Stack>
    </>
  );
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="OpenCode"
        footer={
          <Row gap={4}>
            {Array.from({ length: 10 }, (_, i) => (
              <Dot key={i} d={8} tone={i < 5 ? "accent" : "track"} />
            ))}
          </Row>
        }
      >
        <Stack gap={4}>
          <Hero>$3.20</Hero>
          <Text>spent today</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="OpenCode">
        <Row gap={16} align="stretch" grow>
          <Stack gap={4} justify="end" style={{ width: 112 }}>
            <Hero>$3.20</Hero>
            <Text>spent today</Text>
          </Stack>
          <Stack gap={8} grow>
            {meters}
            <Text kind="caption">$14.80 across 3 models</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="OpenCode"
      chip={<Chip icon={<KitMonitor16 />}>This PC</Chip>}
      footer={
        <Row gap={4}>
          <KitTimer16 className="wf-check" />
          <Text kind="caption">This week $14.80, 31 sessions</Text>
        </Row>
      }
    >
      <Hero unit="spent today" unitKind="label">
        $3.20
      </Hero>
      <Row gap={16}>{meters}</Row>
      <Stack gap={4}>
        <Bars v={[0.33, 0.78, 0.5, 1, 0.66, 0.2, 0.62]} h={64} labels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]} />
        <Text kind="caption">Sessions per day</Text>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- GLM (471:45980): 20 px mark ---------- */

function Glm({ size }: V) {
  const icon = <GlmMark size={20} />;
  const chip = <Chip>Pay as you go</Chip>;
  const rows: [string, number, string, string][] = [
    ["Balance", 0.74, "$11.60", "Of $15.00 topped up on 2 Dec"],
    ["Spent today", 0.41, "$0.38", "0.9M tokens, alert set at $1.00"],
    ["Plan", 0.64, "Lite", "GLM-4.6 is the default model"],
  ];
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="GLM" footer={<Text kind="caption" wrap>Balance, about 30 days left</Text>}>
        <Hero>$11.60</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="GLM" chip={chip} gap={12}>
        {rows.map(([k, p, v]) => (
          <Row key={k} gap={8}>
            <span style={{ width: 104 }}>
              <Text tone="primary">{k}</Text>
            </span>
            <Grow>
              <Meter p={p} />
            </Grow>
            <span style={{ width: 64, textAlign: "right" }}>
              <Text>{v}</Text>
            </span>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="GLM" chip={chip} gap={8} footer={<Text kind="caption">About 30 days left at this week&apos;s pace</Text>}>
      {rows.map(([k, p, v, note]) => (
        <Well key={k} pad={12} padY={8} gap={8}>
          <Row between>
            <Text kind="title" tone="primary">
              {k}
            </Text>
            <Small>{v}</Small>
          </Row>
          <Meter p={p} />
          <Text kind="caption">{note}</Text>
        </Well>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Screenshots (471:46263): at launch, local ---------- */

function Screenshots({ size }: V) {
  const icon = <KitScan16 />;
  const chip = <Chip dot={false}>12 today</Chip>;
  const latest = <ProgressWell icon={<KitScan16 className="wf-check" />} name="Screenshot 21:14.png" right="12" meta="Saved to Pictures and copied" />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Screenshots" footer={<Text kind="caption">Just now, copied</Text>}>
        <Text kind="title" tone="primary">
          Screenshot 21:14
        </Text>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Screenshots"
        chip={chip}
        footer={
          <Row gap={4}>
            <KitCheck16 className="wf-check" />
            <Text kind="caption">12 today, 18.4 MB</Text>
          </Row>
        }
      >
        {latest}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Screenshots"
      chip={chip}
      footer={
        <Row between grow>
          <Text kind="caption">Screenshots folder, 1.2 GB</Text>
          <Button icon={<KitFolderOpen16 />}>Open folder</Button>
        </Row>
      }
    >
      {latest}
      <Stack gap={8}>
        <Text kind="caption">Earlier today</Text>
        <DownloadRow name="Screenshot 20:48.png" meta="1.6 MB, 20:48" icon="doc" />
        <DownloadRow name="Screenshot 19:15.png" meta="940 KB, 19:15" icon="img" />
        <DownloadRow name="Screenshot 16:40.png" meta="2.2 MB, 16:40" icon="doc" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Commands (471:46440): at launch, local ---------- */

const COMMANDS: [ComponentType<{ className?: string }>, string][] = [
  [KitTrash20, "Empty bin"],
  [KitLock20, "Lock PC"],
  [KitMoon20, "Dark mode"],
  [KitSync20, "Explorer"],
  [KitCopy20, "Clipboard"],
  [KitMicrophoneOff20, "Mute mic"],
  [KitAlarm20, "Sleep"],
  [KitTarget20, "Focus 25"],
];

function Commands({ size }: V) {
  const icon = <KitApps16 />;
  const key = <KeyCap>Ctrl + Alt + K</KeyCap>;
  const grid = (cols: number, rows: number, h: number, radius: 8 | 12) =>
    Array.from({ length: rows }, (_, r) => (
      <Row key={r} gap={8}>
        {COMMANDS.slice(r * cols, r * cols + cols).map(([I, n]) => (
          <Tile key={n} h={h} radius={radius}>
            <I />
          </Tile>
        ))}
      </Row>
    ));
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Commands">
        {grid(2, 2, 44, 12)}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Commands" chip={key}>
        {grid(4, 2, 40, 12)}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Commands" chip={key} footer={<Button icon={<KitAdd16 />} full>Add command</Button>}>
      <Well row pad={12} padY={8} gap={8}>
        <KitSearch16 className="wf-check" />
        <Text>Run a saved command</Text>
      </Well>
      <Stack gap={8}>
        {[0, 1].map((r) => (
          <Row key={r} gap={8}>
            {COMMANDS.slice(r * 4, r * 4 + 4).map(([I, n]) => (
              <Stack key={n} gap={4} grow>
                <Tile h={56} radius={12} grow={false}>
                  <I />
                </Tile>
                <Text kind="caption" className="text-center">
                  {n}
                </Text>
              </Stack>
            ))}
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- The round 18 set ---------- */

export const ROUND18: Record<string, Face> = {
  Paddle: PADDLE,
  Polar: POLAR,
  Gumroad: GUMROAD,
  "Lemon Squeezy": LEMON,
  "Dodo Payments": DODO,
  "Dub links": { icon: asIcon(DubMark), View: Dub },
  Resend: { icon: asIcon(ResendMark), View: Resend },
  Gmail: { icon: asIcon(GmailMark), View: Gmail },
  WhatsApp: { icon: asIcon(WhatsAppMark), View: WhatsApp },
  OpenCode: { icon: asIcon(OpenCodeMark), View: OpenCode },
  GLM: { icon: asIcon(GlmMark), View: Glm },
  Screenshots: { icon: KitScan16, icon20: KitScan20, View: Screenshots },
  Commands: { icon: KitApps16, icon20: KitApps20, View: Commands },
};
