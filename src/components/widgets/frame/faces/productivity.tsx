"use client";

/**
 * Productivity on the WidgetFrame (round 16, faces B). Figma Widgets page,
 * section Productivity (238:9347), "X - variants" frames, Size S, M, L in Clear
 * Light and Dark; Focus timer from the Hero set (63:945). Gmail (round 18) is in
 * ./round18.tsx. Where a Figma variant breaks the strict spec, the spec wins and
 * the face keeps Figma's content; each case is noted at the face.
 */

import {
  Add16Regular,
  Apps16Regular,
  ArrowSwap16Regular,
  ArrowSync16Regular,
  BoardSplit16Regular,
  Braces16Regular,
  CalendarLtr12Regular,
  CalendarLtr16Regular,
  CheckboxChecked16Regular,
  ClockAlarm16Regular,
  Code16Regular,
  Copy16Regular,
  CurrencyDollarEuro16Regular,
  Document16Regular,
  Fire16Regular,
  Folder16Regular,
  History16Regular,
  Image16Regular,
  Mail16Regular,
  Next16Filled,
  NotePin16Regular,
  Pause16Filled,
  Pin16Regular,
  Search16Regular,
  Table16Regular,
  TargetArrow16Regular,
  TextWordCount20Regular,
  Timer12Regular,
  Video16Regular,
  WindowWrench16Regular,
  AlertOff16Regular,
} from "@fluentui/react-icons";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { Area, Bars, Button, Chip, Dot, IconButton, KeyCap, Ring, Segmented, Tile, Toggle, Well } from "../parts";
import { Code, Hero, HeroPhrase, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";
import { AppIcon } from "./kit-b";

type V = { size: WidgetSize };
type Icon = ComponentType<{ className?: string; style?: CSSProperties }>;

/** A file's icon in a 32 px tile (Pinned files, Recent files, Search). */
function FileTile({ icon: I }: { icon: Icon }) {
  return (
    <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 32, height: 32, borderRadius: 8, background: "var(--wf-well-strong)" }} aria-hidden>
      <I className="wf-check" />
    </span>
  );
}

/** A list row: a tile, the name over its detail, something on the right. */
function FileRow({ icon, name, sub, right }: { icon: Icon; name: string; sub: string; right?: ReactNode }) {
  return (
    <Row gap={8}>
      <FileTile icon={icon} />
      <Stack gap={0} grow>
        <Text kind="title" tone="primary" truncate>
          {name}
        </Text>
        <Text kind="caption">{sub}</Text>
      </Stack>
      {right}
    </Row>
  );
}

/* ---------- Focus timer (Hero set, 63:945) ---------- */
// L: the Focus and Break tabs are the header's control (Figma: first body row), the round
// dots sit beside "Round 2 of 4". The value in the ring takes the ring style (Figma 18).

function RoundDots() {
  return (
    <Row gap={4}>
      {[8, 20, 8, 8].map((w, i) => (
        <span key={i} style={{ display: "block", width: w, height: 8, borderRadius: 999, background: i < 2 ? "var(--wf-mark)" : "var(--wf-track)" }} aria-hidden />
      ))}
    </Row>
  );
}

function FocusTimer({ size }: V) {
  const icon = <TargetArrow16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Focus">
        <Stack align="center">
          <Ring p={0.26} d={88} stroke={7}>
            <RingValue>18:24</RingValue>
            <Text kind="caption">of 25 min</Text>
          </Ring>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Focus">
        <Row gap={16}>
          <Ring p={0.26} d={88} stroke={7}>
            <RingValue>18:24</RingValue>
            <Text kind="caption">of 25 min</Text>
          </Ring>
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Small>Round 2 of 4</Small>
              <Text>Break at 21:45</Text>
            </Stack>
            <RoundDots />
            <Row gap={8}>
              <Button icon={<Pause16Filled />}>Pause</Button>
              <IconButton>
                <Next16Filled />
              </IconButton>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Focus"
      chip={<Segmented items={["Focus", "Break"]} />}
      footer={
        <Row between grow>
          <Stack gap={0}>
            <Text>Today</Text>
            <Text kind="title" tone="primary">
              1h 15m
            </Text>
          </Stack>
          <Row gap={8}>
            <IconButton>
              <Next16Filled />
            </IconButton>
            <Button accent icon={<Pause16Filled />}>
              Pause
            </Button>
          </Row>
        </Row>
      }
    >
      <Row between>
        <Text>Round 2 of 4, break at 21:45</Text>
        <RoundDots />
      </Row>
      <Stack align="center">
        <Ring p={0.26} d={136} stroke={10}>
          <RingValue>18:24</RingValue>
          <Text kind="caption">of 25 min</Text>
        </Ring>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Sticky note (212:338) ---------- */
// Figma's S and M have no header (the notes fill the tile); on the frame they keep one.

const NOTES: [string, string, boolean][] = [
  ["Pick up the prints before 10:00", "Tomorrow", true],
  ["Ask Sarah Chen for the brand files", "Monday", false],
  ["Book the dentist, any day after the 14th", "This week", false],
  ["Renew the domain by 20 Dec", "Due 20 Dec", true],
];

function Note({ text, when, accent }: { text: string; when: string; accent: boolean }) {
  return (
    <Well pad={12} gap={8} grow style={{ background: accent ? "var(--wf-soft)" : "var(--wf-well-strong)" }}>
      <Text kind="title" tone="primary" wrap>
        {text}
      </Text>
      <Text kind="caption">{when}</Text>
    </Well>
  );
}

function StickyNote({ size }: V) {
  const icon = <NotePin16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Sticky note">
        <Well pad={8} gap={8} grow style={{ background: "var(--wf-soft)" }}>
          <HeroPhrase>Pick up the prints before 10:00</HeroPhrase>
          <Text kind="caption">Pinned to desktop</Text>
        </Well>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Sticky notes">
        <Row gap={8} align="stretch" grow>
          {NOTES.slice(0, 2).map(([t, w, a]) => (
            <Note key={t} text={t} when={w} accent={a} />
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Sticky notes" chip={<Chip dot={false} icon={<NotePin16Regular />}>4 notes</Chip>} gap={8} footer={<Button full icon={<Add16Regular />}>New sticky note</Button>}>
      {[0, 2].map((r) => (
        <Row key={r} gap={8} align="stretch" grow>
          {NOTES.slice(r, r + 2).map(([t, w, a]) => (
            <Note key={t} text={t} when={w} accent={a} />
          ))}
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Pinned files (212:1040) ---------- */
// S and M: the pinned wells are 32 tall (Figma 36, 10 px padding), on the gap scale.

const PINNED: [Icon, string, string, string][] = [
  [Document16Regular, "Release notes.docx", "Release notes", "Documents, Edited 21:05"],
  [Table16Regular, "Budget 2027.xlsx", "Budget 2027", "Documents, Edited 18:30"],
  [Folder16Regular, "Brand photos", "Brand photos", "Pictures, 42 items"],
  [Document16Regular, "Pitch deck.pdf", "Pitch deck", "Desktop, Edited Thu"],
  [Image16Regular, "Moodboard v2.png", "Moodboard v2", "Downloads, Edited 20:48"],
];

function PinWell({ icon: I, name }: { icon: Icon; name: string }) {
  return (
    <Well row pad={8} gap={4} grow>
      <I className="wf-check" />
      <Text tone="primary" truncate>
        {name}
      </Text>
    </Well>
  );
}

function PinnedFiles({ size }: V) {
  const icon = <Pin16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Pinned">
        {PINNED.slice(0, 2).map(([I, , short]) => (
          <PinWell key={short} icon={I} name={short} />
        ))}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Pinned files" chip={<Text>5 pinned</Text>}>
        {[0, 2].map((r) => (
          <Row key={r} gap={8}>
            {PINNED.slice(r, r + 2).map(([I, n]) => (
              <PinWell key={n} icon={I} name={n} />
            ))}
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Pinned files" chip={<Chip dot={false} icon={<Pin16Regular />}>5 pinned</Chip>} gap={8} footer={<Text>Drag a file onto the widget to pin it</Text>}>
      {PINNED.map(([I, n, , sub]) => (
        <FileRow key={n} icon={I} name={n} sub={sub} right={<Pin16Regular className="wf-check" />} />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Recent files (212:1663) ---------- */

const RECENT: [Icon, string, string, string][] = [
  [Document16Regular, "Release notes draft.docx", "Word", "21:05"],
  [Image16Regular, "Moodboard v2.png", "Photos", "20:48"],
  [Table16Regular, "Budget 2027.xlsx", "Excel", "18:30"],
  [Document16Regular, "Lease renewal.pdf", "Edge", "16:10"],
  [Folder16Regular, "Brand photos", "Explorer", "15:42"],
];

function RecentFiles({ size }: V) {
  const icon = <History16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Recent">
        <FileTile icon={Document16Regular} />
        <Stack gap={0}>
          <Text kind="title" tone="primary" wrap>
            Release notes draft
          </Text>
          <Text>Word, 21:05</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Recent files" chip={<Text>Today</Text>}>
        {RECENT.slice(0, 3).map(([I, n, , t]) => (
          <Row key={n} between>
            <Row gap={4}>
              <I className="wf-check" />
              <Text tone="primary">{n}</Text>
            </Row>
            <Text kind="caption">{t}</Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Recent files" chip={<Chip dot={false} icon={<CalendarLtr12Regular />}>Today</Chip>} gap={8} footer={<Text>Only files from your user folders</Text>}>
      {RECENT.map(([I, n, app, t]) => (
        <FileRow key={n} icon={I} name={n} sub={`${app}, ${t}`} />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Do Not Disturb (212:2157) ---------- */

function DndChips() {
  return (
    <Row gap={4}>
      <Chip icon={<Timer12Regular />}>30 min</Chip>
      <Chip tone="accent" icon={<Timer12Regular />}>
        Until 22:00
      </Chip>
      <Chip icon={<Timer12Regular />}>Until morning</Chip>
    </Row>
  );
}

function DoNotDisturb({ size }: V) {
  const icon = <AlertOff16Regular />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Do Not Disturb"
        footer={
          <Row between grow>
            <Text>On</Text>
            <Toggle />
          </Row>
        }
      >
        <Stack gap={4}>
          <HeroPhrase>Until 22:00</HeroPhrase>
          <Text>6 notifications held</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Do Not Disturb" chip={<Toggle />} footer={<DndChips />}>
        <Stack gap={4}>
          <HeroPhrase>On until 22:00</HeroPhrase>
          <Text>Ends with your call, 6 notifications held</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Do Not Disturb"
      chip={<Toggle />}
      footer={
        <Row between grow>
          <Text>Held while on</Text>
          <Text kind="title" tone="primary">
            6 notifications
          </Text>
        </Row>
      }
    >
      <Stack gap={4}>
        <HeroPhrase>On until 22:00</HeroPhrase>
        <Text>Ends with your call with Alex Morgan</Text>
      </Stack>
      <DndChips />
      <Well pad={12} gap={8}>
        <Text>Still allowed</Text>
        {(
          [
            [ClockAlarm16Regular, "Alarms"],
            [CalendarLtr16Regular, "Calendar reminders"],
            [Video16Regular, "Calls from your contacts"],
          ] as const
        ).map(([I, k]) => (
          <Row key={k} gap={4}>
            <I className="wf-check" />
            <Text tone="primary">{k}</Text>
          </Row>
        ))}
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Quick launcher (213:1561) ---------- */

const LAUNCH: [string, string][] = [
  ["chrome", "Chrome"],
  ["vscode", "VS Code"],
  ["spotify", "Spotify"],
  ["discord", "Discord"],
  ["figma", "Figma"],
  ["notion", "Notion"],
  ["steam", "Steam"],
  ["obs", "OBS"],
];

function QuickLauncher({ size }: V) {
  const icon = <Apps16Regular />;
  const keys = <KeyCap>Alt + Space</KeyCap>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Launcher">
        {[0, 2].map((r) => (
          <Row key={r} gap={8}>
            {LAUNCH.slice(r, r + 2).map(([a]) => (
              <Tile key={a} h={44} radius={12}>
                <AppIcon app={a} d={28} />
              </Tile>
            ))}
          </Row>
        ))}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Quick launcher" chip={keys}>
        {[0, 4].map((r) => (
          <Row key={r} gap={8}>
            {LAUNCH.slice(r, r + 4).map(([a]) => (
              <Tile key={a} h={40} radius={12}>
                <AppIcon app={a} d={24} />
              </Tile>
            ))}
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Quick launcher" chip={keys} footer={<Button full icon={<Add16Regular />}>Add an app</Button>}>
      <Well row pad={12} padY={8} gap={8}>
        <Search16Regular className="wf-check" />
        <Text>Type to open an app or file</Text>
      </Well>
      <Stack gap={8}>
        {[0, 4].map((r) => (
          <Row key={r} gap={8}>
            {LAUNCH.slice(r, r + 4).map(([a, n]) => (
              <Stack key={a} gap={4} align="stretch" grow>
                <Tile h={56} radius={12} grow={false}>
                  <AppIcon app={a} d={32} />
                </Tile>
                <span style={{ textAlign: "center" }}>
                  <Text kind="caption">{n}</Text>
                </span>
              </Stack>
            ))}
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Currency converter (213:2139) ---------- */
// L: the 7-day chart is 32 tall (Figma 36) so the list and chart fit under the 16 header gap.

function Money({ code, name, v, big }: { code: string; name: string; v: string; big?: boolean }) {
  return (
    <Well row pad={12} padY={8} gap={8} grow={big}>
      <Stack gap={0} grow>
        <Text kind="title" tone="primary">
          {code}
        </Text>
        <Text kind="caption">{name}</Text>
      </Stack>
      {big ? (
        <Small>{v}</Small>
      ) : (
        <Text kind="title" tone="primary">
          {v}
        </Text>
      )}
    </Well>
  );
}

function CurrencyConverter({ size }: V) {
  const icon = <CurrencyDollarEuro16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Convert" footer={<Text kind="caption">1 USD = 0.864 EUR</Text>}>
        <Stack gap={8}>
          <Text>100 USD</Text>
          <Hero unit="EUR">86.40</Hero>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Currency" chip={<Text>1 USD = 0.864 EUR</Text>} footer={<Text kind="caption">Also 74.10 GBP, 15,320 JPY</Text>}>
        <Row gap={8}>
          <Money code="USD" name="US dollar" v="100" big />
          <IconButton>
            <ArrowSwap16Regular />
          </IconButton>
          <Money code="EUR" name="Euro" v="86.40" big />
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Currency converter" chip={<Chip dot={false} icon={<ArrowSync16Regular />}>Rates at 21:00</Chip>}>
      <Stack gap={4}>
        <Money code="USD" name="US dollar" v="100.00" />
        <Money code="EUR" name="Euro" v="86.40" />
        <Money code="GBP" name="British pound" v="74.10" />
        <Money code="JPY" name="Japanese yen" v="15,320" />
      </Stack>
      <Stack gap={4}>
        <Row between>
          <Text>USD to EUR, 7 days</Text>
          <Text tone="up">+0.4%</Text>
        </Row>
        <Area pts={[0.4, 0.5, 0.3, 0.6, 0.66, 0.6, 0.8]} h={32} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Search (213:2674) ---------- */
// Figma's M and L have no header (the field is the first row); on the frame they keep
// one. M: the recent searches sit 4 apart (Figma 8). L: each result group stacks its
// label 4 over its row.

function SearchField({ text, typed }: { text: string; typed?: boolean }) {
  return (
    <Well row pad={12} padY={8} gap={8}>
      <Search16Regular className="wf-check" />
      <Text tone={typed ? "primary" : "secondary"}>{text}</Text>
    </Well>
  );
}

function SearchFace({ size }: V) {
  const icon = <Search16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Search" footer={<KeyCap>Alt + Space</KeyCap>}>
        <Well row pad={12} gap={8} grow>
          <Search16Regular className="wf-check" />
          <Text>Search</Text>
        </Well>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Search">
        <SearchField text="Search apps, files and settings" />
        <Stack gap={4}>
          {(
            [
              ["release notes", "File"],
              ["night light", "Setting"],
              ["budget 2027", "File"],
            ] as const
          ).map(([q, k]) => (
            <Row key={q} between>
              <Row gap={4}>
                <History16Regular className="wf-check" />
                <Text tone="primary">{q}</Text>
              </Row>
              <Text kind="caption">{k}</Text>
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    );
  const result = (I: Icon, n: string, sub: string, on?: boolean) => {
    const inner = (
      <>
        <FileTile icon={I} />
        <Stack gap={0} grow>
          <Text tone="primary">{n}</Text>
          <Text kind="caption">{sub}</Text>
        </Stack>
      </>
    );
    return on ? (
      <Well row pad={8} padY={4} gap={8} radius={8} strong>
        {inner}
      </Well>
    ) : (
      <Row gap={8} padX={8} padY={4}>
        {inner}
      </Row>
    );
  };
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Search"
      footer={
        <Row gap={4}>
          <KeyCap>Enter</KeyCap>
          <Text kind="caption">to open</Text>
        </Row>
      }
    >
      <SearchField text="rel" typed />
      <Stack gap={8}>
        <Stack gap={4}>
          <Text kind="caption">Files</Text>
          {result(Document16Regular, "Release notes draft.docx", "Documents", true)}
        </Stack>
        <Stack gap={4}>
          <Text kind="caption">Apps</Text>
          {result(Code16Regular, "Release notes in VS Code", "Recent project")}
        </Stack>
        <Stack gap={4}>
          <Text kind="caption">Settings</Text>
          {result(WindowWrench16Regular, "Restore points", "System")}
        </Stack>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Habit tracker (213:2927) ---------- */

/** A week of dots, Sunday to Saturday: done in the accent, missed on the track, today ringed. */
function Week({ done, d = 12 }: { done: boolean[]; d?: 12 | 14 }) {
  return (
    <Row gap={4}>
      {done.map((on, i) => {
        const today = i === done.length - 1;
        return (
          <span
            key={i}
            style={{ display: "block", flexShrink: 0, width: d, height: d, borderRadius: 999, background: on ? "var(--wf-mark)" : "var(--wf-track)", boxShadow: today ? "inset 0 0 0 1.5px var(--wf-ink-2)" : undefined }}
            aria-hidden
          />
        );
      })}
    </Row>
  );
}

const HABITS: [string, boolean[], string][] = [
  ["Read 20 min", [true, true, false, true, true, true, false], "5 of 7 days"],
  ["Walk 6,000 steps", [true, false, true, true, true, true, true], "5 of 7 days"],
  ["No screens after 23:00", [false, true, true, true, true, false, false], "4 of 7 days"],
];

function HabitTracker({ size }: V) {
  const icon = <CheckboxChecked16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Habits" footer={<Week done={HABITS[0][1]} />}>
        <Stack gap={4}>
          <Hero>5</Hero>
          <Text wrap>days in a row, reading</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Habits this week" chip={<Text>2 of 3 today</Text>}>
        {HABITS.map(([n, w]) => (
          <Row key={n} between>
            <Text tone="primary">{n}</Text>
            <Week done={w} />
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Habits" chip={<Chip dot={false} icon={<CalendarLtr12Regular />}>This week</Chip>} footer={<Text kind="caption">Sun to Sat, today ringed. Tick today from the dock tile.</Text>}>
      <Stack gap={8}>
        {HABITS.map(([n, w, k]) => (
          <Well key={n} row pad={12} padY={8} gap={8}>
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{k}</Text>
            </Stack>
            <Week done={w} d={14} />
          </Well>
        ))}
      </Stack>
      <Row gap={4}>
        <Fire16Regular className="wf-check" />
        <Text kind="caption">Best streak: Read 20 min, 12 days</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Word count goal (213:3092) ---------- */

function WordCountGoal({ size }: V) {
  const icon = <TextWordCount20Regular />;
  const info = (
    <Stack gap={8}>
      <Stack gap={4}>
        <Small>1,240 words</Small>
        <Text>760 to go today</Text>
      </Stack>
      <Text tone="primary">Release notes draft.docx</Text>
    </Stack>
  );
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Words">
        <Stack align="center">
          <Ring p={0.62} d={88} stroke={7}>
            <RingValue>1,240</RingValue>
            <Text kind="caption">of 2,000</Text>
          </Ring>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Word count goal">
        <Row gap={16}>
          <Ring p={0.62} d={88} stroke={7}>
            <RingValue>62%</RingValue>
            <Text kind="caption">of goal</Text>
          </Ring>
          {info}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Word count goal" chip={<Chip>2,000 a day</Chip>}>
      <Row gap={16}>
        <Ring p={0.62} d={120} stroke={9}>
          <RingValue>62%</RingValue>
          <Text kind="caption">of goal</Text>
        </Ring>
        {info}
      </Row>
      <Stack gap={4}>
        <Text>Words per day</Text>
        <Bars v={[41, 48, 17, 43, 52, 24, 27].map((x) => x / 52)} h={52} labels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Snippets (213:3255): code text for the shortcut ---------- */
// M: the copy action is a 16 px glyph per row (Figma: a 32 px icon button), so three rows
// fit under a chip header at the 8 gap.

const SNIPPETS: [string, string][] = [
  ["Out of office reply", "I'm away until Monday and will reply then."],
  ["Weekly update", "Done this week, next week, blocked on."],
  ["Code review checklist", "Tests pass, names are clear, no dead code."],
];

function Snippets({ size }: V) {
  const icon = <Braces16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Snippets" code footer={<Button icon={<Copy16Regular />}>Copy</Button>}>
        <Stack gap={4}>
          <Text kind="title" tone="primary" wrap>
            Out of office reply
          </Text>
          <Row gap={4} align="baseline">
            <Text>Type</Text>
            <Code size="m">;ooo</Code>
            <Text>to paste</Text>
          </Row>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Snippets" code chip={<Text>3 saved</Text>}>
        {SNIPPETS.map(([n]) => (
          <Row key={n} between>
            <Text tone="primary">{n}</Text>
            <Copy16Regular className="wf-check" />
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Snippets" code chip={<Chip>3 saved</Chip>} footer={<Button full icon={<Add16Regular />}>New snippet</Button>}>
      <Stack gap={8}>
        {SNIPPETS.map(([n, t]) => (
          <Well key={n} row pad={12} padY={8} gap={8}>
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption" truncate>
                {t}
              </Text>
            </Stack>
            <IconButton>
              <Copy16Regular />
            </IconButton>
          </Well>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Unread mail (325:34464) ---------- */

const MAIL: [string, string, string][] = [
  ["Lena Fischer", "21:23", "November invoice"],
  ["Daniel Okoye", "20:58", "Photos from Saturday"],
  ["Priya Raman", "19:40", "Lunch on Tuesday?"],
  ["Parcel desk", "17:12", "Your parcel is out for delivery"],
  ["Tomás Ortega", "16:05", "Notes from the design review"],
];

function MailRow({ from, at, subject }: { from: string; at: string; subject: string }) {
  return (
    <Row gap={8} align="center">
      <Dot />
      <Stack gap={0} grow>
        <Row between>
          <Text tone="primary">{from}</Text>
          <Text kind="caption">{at}</Text>
        </Row>
        <Text kind="caption">{subject}</Text>
      </Stack>
    </Row>
  );
}

function UnreadMail({ size }: V) {
  const icon = <Mail16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Mail" footer={<Text kind="caption" wrap>Newest from Lena Fischer, 21:23</Text>}>
        <Hero unit="unread">12</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Unread mail"
        chip={<Chip dot={false}>12 in 2 inboxes</Chip>}
        gap={4}
        footer={
          <Row gap={4}>
            <Mail16Regular className="wf-check" />
            <Text kind="caption">10 more, 4 of them in Work</Text>
          </Row>
        }
      >
        {MAIL.slice(0, 2).map(([f, a, s]) => (
          <MailRow key={f} from={f} at={a} subject={s} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Unread mail" chip={<Chip dot={false}>12 unread</Chip>}>
      <Segmented items={["All 12", "Work 4", "Personal 8"]} full />
      <Stack gap={8}>
        {MAIL.map(([f, a, s]) => (
          <MailRow key={f} from={f} at={a} subject={s} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Window layouts (325:34747) ---------- */

type LayoutKind = "halves" | "main" | "thirds" | "corners";
const LAYOUT: Record<LayoutKind, { cols: string; n: number; rows?: string }> = {
  halves: { cols: "1fr 1fr", n: 2 },
  main: { cols: "1.8fr 1fr", n: 2 },
  thirds: { cols: "1fr 1fr 1fr", n: 3 },
  corners: { cols: "1fr 1fr", rows: "1fr 1fr", n: 4 },
};

/** A snap layout drawn as panes in a well; `on` is the one in use. */
function Layout({ kind, h, on }: { kind: LayoutKind; h: number; on?: boolean }) {
  const l = LAYOUT[kind];
  return (
    <span
      style={{ display: "grid", gridTemplateColumns: l.cols, gridTemplateRows: l.rows, gap: 4, padding: 4, height: h, width: "100%", borderRadius: 8, background: on ? "var(--wf-soft)" : "var(--wf-well)" }}
      aria-hidden
    >
      {Array.from({ length: l.n }, (_, i) => (
        <span key={i} style={{ display: "block", minHeight: 0, borderRadius: 4, background: on ? "var(--wf-mark)" : "var(--wf-well-strong)" }} />
      ))}
    </span>
  );
}

const LAYOUTS: [LayoutKind, string][] = [
  ["halves", "Halves"],
  ["main", "Main and side"],
  ["thirds", "Thirds"],
  ["corners", "Four corners"],
];

function WindowLayouts({ size }: V) {
  const icon = <BoardSplit16Regular />;
  const chip = <Chip dot={false}>Win + Z</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Layouts">
        {[0, 2].map((r) => (
          <Row key={r} gap={8}>
            {LAYOUTS.slice(r, r + 2).map(([k]) => (
              <Layout key={k} kind={k} h={44} />
            ))}
          </Row>
        ))}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Window layouts"
        chip={chip}
        footer={
          <Row gap={4}>
            <History16Regular className="wf-check" />
            <Text kind="caption">Last used: Main and side, Notion and Chrome</Text>
          </Row>
        }
      >
        <Row gap={8} align="start">
          {LAYOUTS.map(([k, n]) => (
            <Stack key={k} gap={4} grow>
              <Layout kind={k} h={46} on={k === "main"} />
              <Text kind="caption" tone={k === "main" ? "primary" : "secondary"}>
                {n}
              </Text>
            </Stack>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Window layouts" chip={chip}>
      <Stack gap={8}>
        {[0, 2].map((r) => (
          <Row key={r} gap={8} align="start">
            {LAYOUTS.slice(r, r + 2).map(([k, n]) => (
              <Stack key={k} gap={4} grow>
                <Layout kind={k} h={72} on={k === "main"} />
                <Text kind="caption" tone={k === "main" ? "primary" : "secondary"}>
                  {n}
                </Text>
              </Stack>
            ))}
          </Row>
        ))}
      </Stack>
      <Well row pad={12} padY={8} gap={8}>
        <Row gap={0}>
          <AppIcon app="notion" />
          <AppIcon app="chrome" />
        </Row>
        <Stack gap={0} grow>
          <Text tone="primary">Writing</Text>
          <Text kind="caption">Notion and Chrome</Text>
        </Stack>
        <Button>Restore</Button>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const PRODUCTIVITY: Record<string, Face> = {
  "Focus timer": { icon: TargetArrow16Regular, View: FocusTimer },
  "Sticky note": { icon: NotePin16Regular, View: StickyNote },
  "Pinned files": { icon: Pin16Regular, View: PinnedFiles },
  "Recent files": { icon: History16Regular, View: RecentFiles },
  "Do Not Disturb": { icon: AlertOff16Regular, View: DoNotDisturb },
  "Quick launcher": { icon: Apps16Regular, View: QuickLauncher },
  "Currency converter": { icon: CurrencyDollarEuro16Regular, View: CurrencyConverter },
  Search: { icon: Search16Regular, View: SearchFace },
  "Habit tracker": { icon: CheckboxChecked16Regular, View: HabitTracker },
  "Word count goal": { icon: TextWordCount20Regular, View: WordCountGoal },
  Snippets: { icon: Braces16Regular, View: Snippets },
  "Unread mail": { icon: Mail16Regular, View: UnreadMail },
  "Window layouts": { icon: BoardSplit16Regular, View: WindowLayouts },
};
