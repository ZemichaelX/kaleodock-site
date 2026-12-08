"use client";

/**
 * Calendar on the WidgetFrame (round 16, faces B). Figma Widgets page, section
 * Calendar (238:9345), "X - variants" frames, Size S, M, L in Clear Light and
 * Dark; Calendar - Today from the Hero set (63:1593). Sample moment: Sat 5 Dec
 * 2026, 21:27, New York. Where a Figma variant breaks the strict spec, the spec
 * wins and the face keeps Figma's content; each case is noted at the face.
 */

import { CalendarClock16Regular, CalendarLtr12Regular, CalendarLtr16Regular, Globe12Regular, Timer12Regular, History16Regular, TargetArrow16Regular, Timer16Regular, Video16Regular } from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { Avatar, Bars, Button, Chip, Dot, Meter, Ring, Toggle, Well } from "../parts";
import { Grow, Hero, HeroPhrase, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";
import { EventBar, Initials, Rule } from "./kit-b";

type V = { size: WidgetSize };

/** An event: its bar, the title over its time. `muted` for one that is over. */
function Event({ title, time, muted, w = 4, right, big = true }: { title: string; time: string; muted?: boolean; w?: 3 | 4; right?: ReactNode; big?: boolean }) {
  return (
    <Row gap={8} align="stretch">
      <EventBar w={w} muted={muted} />
      <Stack gap={0} grow>
        <Text kind={big ? "title" : "label"} tone={muted ? "secondary" : "primary"} truncate>
          {title}
        </Text>
        <Text kind="caption">{time}</Text>
      </Stack>
      {right && <Row align="center">{right}</Row>}
    </Row>
  );
}

/* ---------- Calendar - Today (Hero set, 63:1593) ---------- */
// Figma's S and M have no header; on the frame a Calendar header leads (the weekday stays
// in the body). M: the event times are captions (Figma: Label) so three events fit under
// the 12 header gap. L: the day's timeline, 19:00 to 23:00, with the now line at 21:27.

const TODAY: [string, string, boolean][] = [
  ["Gym", "19:00 to 20:00", true],
  ["Call with Alex Morgan", "21:00 to 22:00", false],
  ["Write release notes", "22:15 to 23:00", false],
];

function Timeline() {
  // The body is 274 tall on L under a chip header; one hour is 64, 19:00 sits 6 down.
  const H = 64;
  const y = (h: number) => 6 + (h - 19) * H;
  const block = (from: number, to: number) => ({ position: "absolute" as const, left: 48, right: 0, top: y(from) + 1, height: (to - from) * H - 2 });
  return (
    <span className="wf-grow" style={{ position: "relative", display: "block" }} aria-hidden>
      {[19, 20, 21, 22, 23].map((h) => (
        <span key={h} style={{ position: "absolute", left: 0, right: 0, top: y(h) - 7, height: 14, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 40 }}>
            <Text kind="caption">{h}:00</Text>
          </span>
          <span style={{ flex: "1 1 0", height: 1, background: "var(--wf-line)" }} />
        </span>
      ))}
      <span className="wf-well is-row" style={{ ...block(19, 20), padding: "8px 8px 8px 12px", gap: 8, borderRadius: 8, alignItems: "flex-start" }}>
        <EventBar w={3} muted />
        <Stack gap={0}>
          <Text kind="title">Gym</Text>
          <Text kind="caption">19:00 to 20:00</Text>
        </Stack>
      </span>
      <span className="wf-well is-row" style={{ ...block(21, 22), padding: "8px 8px 8px 12px", gap: 8, borderRadius: 8, alignItems: "flex-start", background: "var(--wf-soft)" }}>
        <EventBar w={3} />
        <Stack gap={0} grow>
          <Text kind="title" tone="primary" truncate>
            Call with Alex Morgan
          </Text>
          <Text kind="caption">21:00 to 22:00</Text>
        </Stack>
        <Button accent icon={<Video16Regular />}>
          Join
        </Button>
      </span>
      <span className="wf-well is-row" style={{ ...block(22.25, 23), padding: "4px 8px 4px 12px", gap: 8, borderRadius: 8, alignItems: "flex-start" }}>
        <EventBar w={3} />
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Write release notes
          </Text>
          <Text kind="caption">22:15 to 23:00</Text>
        </Stack>
      </span>
      <span style={{ position: "absolute", left: 0, right: 0, top: y(21 + 27 / 60) - 8, height: 16, display: "flex", alignItems: "center" }}>
        <span style={{ display: "flex", alignItems: "center", height: 16, padding: "0 4px", borderRadius: 999, background: "var(--wf-mark)" }}>
          <span className="wf-caption wf-text wf-nowrap wf-on-mark">21:27</span>
        </span>
        <span style={{ width: 8, height: 2, background: "var(--wf-mark)" }} />
      </span>
    </span>
  );
}

function CalendarToday({ size }: V) {
  const icon = <CalendarLtr16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Saturday">
        <Hero>5</Hero>
        <Row gap={8} align="stretch">
          <EventBar w={3} />
          <Stack gap={0} grow>
            <Text kind="title" tone="primary" wrap>
              Call with Alex Morgan
            </Text>
            <Text>Now, until 22:00</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Today">
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} style={{ width: 64 }}>
            <Stack gap={4}>
              <Text tone="accent">SAT</Text>
              <Hero>5</Hero>
            </Stack>
            <Text>December</Text>
          </Stack>
          <Rule />
          <Stack gap={4} grow>
            {TODAY.map(([t, time, past], i) => (
              <Event key={t} w={3} title={t} time={time} muted={past} big={false} right={i === 1 ? <Chip tone="accent">Now</Chip> : undefined} />
            ))}
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Saturday 5 December" chip={<Chip dot={false} icon={<CalendarLtr12Regular />}>3 events</Chip>}>
      <Timeline />
    </WidgetFrame>
  );
}

/* ---------- Next event (196:423) ---------- */

function NextEvent({ size }: V) {
  const icon = <CalendarClock16Regular />;
  const chip = (
    <Chip tone="accent" icon={<Timer12Regular />}>
      In 48 min
    </Chip>
  );
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Next" footer={<Text kind="caption" wrap>Then free until 11:00 tomorrow</Text>}>
        <Stack gap={4}>
          <HeroPhrase>Write release notes</HeroPhrase>
          <Text>22:15, in 48 min</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Next event" chip={chip} footer={<Text>Then free until 11:00 tomorrow</Text>}>
        <Row gap={12} align="stretch">
          <EventBar />
          <Stack gap={4}>
            <HeroPhrase>Write release notes</HeroPhrase>
            <Text>22:15 to 23:00, Work</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Next event" chip={chip} footer={<Text kind="caption">Then free until 11:00 tomorrow</Text>}>
      <Well row pad={12} gap={12} style={{ alignItems: "stretch" }}>
        <EventBar />
        <Stack gap={4} grow>
          <HeroPhrase>Write release notes</HeroPhrase>
          <Text>Today, 22:15 to 23:00</Text>
          <Text kind="body" tone="primary" wrap>
            Work calendar. Draft the notes from this week&apos;s changelog.
          </Text>
        </Stack>
      </Well>
      <Stack gap={8}>
        <Text>Tomorrow</Text>
        <Event title="Brunch with Sarah Chen" time="11:00 to 12:30" />
        <Event title="Plan the week" time="19:00 to 19:30" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Month (196:3266) ---------- */
// S: Figma's grid rows are 18; with the 12 header gap they are 16. M: the "Coming up"
// label goes (three events fit under the header, not four lines).

const WEEKS = [
  [30, 1, 2, 3, 4, 5, 6],
  [7, 8, 9, 10, 11, 12, 13],
  [14, 15, 16, 17, 18, 19, 20],
  [21, 22, 23, 24, 25, 26, 27],
  [28, 29, 30, 31, 1, 2, 3],
];
/** Days with something on (the L grid's dots), December only. */
const BUSY = new Set([6, 7, 8, 11, 14, 17, 19, 22, 25]);

function Grid({ size }: V) {
  const cell = size === "L" ? 30 : 16;
  const today = size === "L" ? 22 : size === "M" ? 14 : 16;
  return (
    <Stack gap={0}>
      <Row gap={0}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} style={{ flex: "1 1 0", minWidth: 0, height: size === "L" ? 20 : 16, display: "grid", placeItems: "center" }}>
            <Text kind="caption">{d}</Text>
          </span>
        ))}
      </Row>
      {WEEKS.map((w, r) => (
        <Row key={r} gap={0}>
          {w.map((d, i) => {
            const out = (r === 0 && d > 20) || (r === 4 && d < 10);
            const isToday = r === 0 && d === 5;
            return (
              <span key={i} style={{ flex: "1 1 0", minWidth: 0, height: cell, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
                {isToday ? (
                  <span style={{ width: today, height: today, borderRadius: 999, background: "var(--wf-mark)", display: "grid", placeItems: "center" }}>
                    <span className={`${size === "L" ? "wf-body-text" : "wf-caption"} wf-text wf-nowrap wf-on-mark`}>{d}</span>
                  </span>
                ) : (
                  <Text kind={size === "L" ? "body" : "caption"} tone={out ? "tertiary" : "primary"}>
                    {d}
                  </Text>
                )}
                {size === "L" && !out && BUSY.has(d) && <Dot d={6} tone={d === 7 ? "accent" : "tertiary"} />}
              </span>
            );
          })}
        </Row>
      ))}
    </Stack>
  );
}

function Month({ size }: V) {
  const icon = <CalendarLtr16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="December 2026">
        <Grid size="S" />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="December 2026">
        <Row gap={16} align="start">
          <span style={{ width: 154, flexShrink: 0 }}>
            <Grid size="M" />
          </span>
          <Stack gap={4} grow>
            {(
              [
                ["Sun 6", "Brunch with Sarah Chen"],
                ["Tue 8", "Design review"],
                ["Fri 11", "Release day"],
              ] as const
            ).map(([d, t], i) => (
              <Stack key={d} gap={0}>
                <Text kind="caption" tone={i === 0 ? "accent" : "secondary"}>
                  {d}
                </Text>
                <Text tone="primary" truncate>
                  {t}
                </Text>
              </Stack>
            ))}
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="December 2026" chip={<Chip dot={false} icon={<CalendarLtr12Regular />}>14 events</Chip>}>
      <Grid size="L" />
      <Stack gap={4}>
        <Text>Today</Text>
        <Event title="Call with Alex Morgan" time="Now, until 22:00" />
        <Event title="Write release notes" time="22:15 to 23:00" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Join meeting (196:4818) ---------- */

function JoinMeeting({ size }: V) {
  const icon = <Video16Regular />;
  const chip = <Chip tone="accent">Live</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Meeting" chip={chip} footer={<Button accent full icon={<Video16Regular />}>Join</Button>}>
        <Stack gap={0}>
          <Text kind="title" tone="primary" wrap>
            Call with Alex Morgan
          </Text>
          <Text>Started 27 min ago</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Video call"
        chip={chip}
        footer={
          <Row between grow>
            <Row gap={8}>
              <Row gap={0}>
                <Avatar i="AM" />
                <Avatar i="SC" />
              </Row>
              <Text>Alex Morgan, Sarah Chen</Text>
            </Row>
            <Button accent icon={<Video16Regular />}>
              Join
            </Button>
          </Row>
        }
      >
        <Stack gap={4}>
          <HeroPhrase>Call with Alex Morgan</HeroPhrase>
          <Text>21:00 to 22:00, started 27 min ago</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Video call"
      chip={chip}
      footer={
        <Row gap={8} grow>
          <Grow>
            <Button accent full icon={<Video16Regular />}>
              Join with video
            </Button>
          </Grow>
          <Grow>
            <Button full>Audio only</Button>
          </Grow>
        </Row>
      }
    >
      <Stack gap={4}>
        <HeroPhrase>Call with Alex Morgan</HeroPhrase>
        <Text>21:00 to 22:00, started 27 min ago</Text>
      </Stack>
      <Stack gap={8}>
        {(
          [
            ["AM", "Alex Morgan"],
            ["SC", "Sarah Chen"],
          ] as const
        ).map(([i, n]) => (
          <Row key={i} gap={8}>
            <Initials i={i} d={32} />
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">In the call</Text>
            </Stack>
            <Dot d={8} tone="up" />
          </Row>
        ))}
      </Stack>
      <Row gap={8}>
        {["Camera", "Mic"].map((k) => (
          <Well key={k} row pad={12} padY={8} gap={8} grow>
            <Grow>
              <Text tone="primary">{k}</Text>
            </Grow>
            <Toggle />
          </Well>
        ))}
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Week agenda (198:1265) ---------- */
// M: the two lists stack their items 4 apart (Figma 8) so the day strip and four events
// fit under the 12 header gap. L: the rows are 24 (Figma 28), on the gap scale.

const WEEK: [string, string, string][] = [
  ["Sat 5", "Write release notes", "22:15"],
  ["Sun 6", "Brunch with Sarah Chen", "11:00"],
  ["Mon 7", "Sprint planning", "10:00"],
  ["Tue 8", "Design review", "14:00"],
  ["Wed 9", "Paperlane sync", "11:30"],
  ["Thu 10", "1:1 with Daniel Park", "16:00"],
  ["Fri 11", "Release day", "All day"],
];

function Item({ when, what, accent, wrap }: { when: string; what: string; accent?: boolean; wrap?: boolean }) {
  return (
    <Stack gap={0}>
      <Text kind="caption" tone={accent ? "accent" : "secondary"}>
        {when}
      </Text>
      <Text tone="primary" wrap={wrap} truncate={!wrap}>
        {what}
      </Text>
    </Stack>
  );
}

function WeekAgenda({ size }: V) {
  const icon = <CalendarLtr16Regular />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="This week"
        chip={
          <Text kind="title" tone="primary">
            8
          </Text>
        }
        gap={12}
      >
        <Item when="Today, 22:15" what="Write release notes" accent />
        <Item when="Sun, 11:00" what="Brunch with Sarah Chen" wrap />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Week agenda, 8 events">
        <Row gap={4}>
          {WEEK.map(([d], i) => (
            <Well key={d} pad={4} gap={0} radius={8} center grow style={i === 0 ? { background: "var(--wf-mark)" } : undefined}>
              {i === 0 ? <span className="wf-caption wf-text wf-nowrap wf-on-mark">{d}</span> : <Text kind="caption" tone="primary">{d}</Text>}
              <Row gap={4}>
                {Array.from({ length: i === 2 ? 2 : 1 }, (_, k) => (
                  <Dot key={k} d={6} color={i === 0 ? "var(--wf-on-mark)" : undefined} />
                ))}
              </Row>
            </Well>
          ))}
        </Row>
        <Row gap={16} align="start">
          <Stack gap={4} grow>
            <Item when="Today, 22:15" what="Write release notes" accent />
            <Item when="Sun, 11:00" what="Brunch with Sarah Chen" />
          </Stack>
          <Stack gap={4} grow>
            <Item when="Mon, 10:00" what="Sprint planning" />
            <Item when="Tue, 14:00" what="Design review" />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Week agenda"
      chip={<Chip dot={false} icon={<CalendarLtr12Regular />}>5 to 11 Dec</Chip>}
      gap={4}
      footer={
        <Row gap={4}>
          <CalendarLtr16Regular className="wf-check" />
          <Text kind="caption">8 events this week, 3 for work</Text>
        </Row>
      }
    >
      {WEEK.map(([d, t, time], i) => (
        <Row key={d} gap={8}>
          <span style={{ width: 44, flexShrink: 0 }}>
            <Text tone={i === 0 ? "accent" : "secondary"}>{d}</Text>
          </span>
          <Well row pad={8} padY={4} gap={8} radius={8} grow>
            <EventBar h={14} />
            <Grow>
              <Text tone="primary" truncate>
                {t}
              </Text>
            </Grow>
            <Text kind="caption">{time}</Text>
          </Well>
          {i === 2 && <Chip dot={false}>+1</Chip>}
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Holidays (199:1047) ---------- */

const HOLIDAYS: [string, string, string, string, string][] = [
  ["Dec", "25", "Christmas Day", "Fri 25 Dec", "20 days"],
  ["Jan", "1", "New Year's Day", "Fri 1 Jan", "27 days"],
  ["Feb", "15", "Presidents' Day", "Mon 15 Feb", "72 days"],
  ["May", "31", "Memorial Day", "Mon 31 May", "177 days"],
];

function Holidays({ size }: V) {
  const icon = <CalendarLtr16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Next holiday" footer={<Text kind="caption">Then New Year&apos;s, 1 Jan</Text>}>
        <Stack gap={4}>
          <HeroPhrase>Christmas Day</HeroPhrase>
          <Text>Fri 25 Dec, in 20 days</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Holidays, United States">
        <Row gap={16} align="start">
          <Well pad={12} gap={4} center style={{ width: 96, height: 96 }}>
            <Text kind="caption" tone="accent">
              Dec
            </Text>
            <Hero>25</Hero>
            <Text kind="caption">Friday</Text>
          </Well>
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Small>Christmas Day</Small>
              <Text>In 20 days</Text>
            </Stack>
            <Text tone="primary">Next: New Year&apos;s Day, 1 Jan</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Holidays" chip={<Chip dot={false} icon={<Globe12Regular />}>United States</Chip>} gap={8} footer={<Text>Region from your Windows settings</Text>}>
      {HOLIDAYS.map(([m, d, n, when, left]) => (
        <Row key={n} gap={12}>
          <Well pad={8} gap={0} center style={{ width: 48, height: 48 }}>
            <Text kind="caption" tone="accent">
              {m}
            </Text>
            <Text kind="title" tone="primary">
              {d}
            </Text>
          </Well>
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Text kind="caption">{when}</Text>
          </Stack>
          <Text>{left}</Text>
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Time until (199:1549) ---------- */

function Units() {
  return (
    <Row gap={8}>
      {(
        [
          ["5", "days"],
          ["11", "hours"],
          ["33", "min"],
        ] as const
      ).map(([v, u]) => (
        <Well key={u} pad={12} gap={4} center grow>
          <Hero>{v}</Hero>
          <Text kind="caption">{u}</Text>
        </Well>
      ))}
    </Row>
  );
}

function TimeUntil({ size }: V) {
  const icon = <Timer16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Time until" footer={<Text>Release day, Fri 09:00</Text>}>
        <Hero>5d 11h</Hero>
        <Meter p={0.7} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Release day"
        chip={<Text>Fri 11 Dec, 09:00</Text>}
        footer={
          <Row gap={4}>
            <History16Regular className="wf-check" />
            <Text kind="caption">Counting since 22 Nov, 70% of the wait done</Text>
          </Row>
        }
      >
        <Units />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Time until" chip={<Chip tone="accent" icon={<CalendarLtr12Regular />}>Release day</Chip>} footer={<Text kind="caption">Counted in your time zone, New York</Text>}>
      <Units />
      <Stack gap={4}>
        <Meter p={0.7} />
        <Row between>
          <Text kind="caption">Set 13 days ago</Text>
          <Text kind="caption">Fri 11 Dec, 09:00</Text>
        </Row>
      </Stack>
      <Stack gap={8}>
        <Text>Also counting</Text>
        {(
          [
            ["Holiday trip", "13 days"],
            ["Christmas Day", "20 days"],
          ] as const
        ).map(([k, v]) => (
          <Row key={k} between>
            <Text kind="title" tone="primary">
              {k}
            </Text>
            <Text>{v}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Birthdays (199:1747) ---------- */

const BIRTHDAYS: [string, string, string, string][] = [
  ["SC", "Sarah Chen", "Tuesday 8 Dec", "in 3 days"],
  ["DP", "Daniel Park", "Saturday 19 Dec", "in 14 days"],
  ["AM", "Alex Morgan", "Saturday 2 Jan", "in 28 days"],
];

function Birthdays({ size }: V) {
  const icon = <CalendarLtr16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Birthdays">
        <Initials i="SC" d={40} />
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Sarah Chen
          </Text>
          <Text>Tuesday, in 3 days</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Birthdays" chip={<Text>Next 30 days</Text>} gap={4} footer={<Text kind="caption">Then Alex Morgan, Sat 2 Jan</Text>}>
        {BIRTHDAYS.slice(0, 2).map(([i, n, d, left]) => (
          <Row key={i} gap={8}>
            <Avatar i={i} />
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{d}</Text>
            </Stack>
            <Text>{left}</Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Birthdays"
      chip={<Chip dot={false} icon={<CalendarLtr12Regular />}>Next 30 days</Chip>}
      footer={
        <Row between grow>
          <Text kind="title" tone="primary">
            Remind me the day before
          </Text>
          <Toggle />
        </Row>
      }
    >
      {BIRTHDAYS.map(([i, n, d, left]) => (
        <Well key={i} row pad={12} gap={12}>
          <Initials i={i} d={40} />
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Text kind="caption">{d}</Text>
          </Stack>
          <Text>{left}</Text>
        </Well>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Countdown to event (199:1964) ---------- */

function Countdown({ size }: V) {
  const icon = <CalendarClock16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Trip">
        <Stack align="center">
          <Ring p={0.66} d={88} stroke={7}>
            <RingValue>13</RingValue>
            <Text kind="caption">days</Text>
          </Ring>
        </Stack>
      </WidgetFrame>
    );
  const info = (
    <Stack gap={4}>
      <Small>Holiday trip</Small>
      <Text>Sat 19 Dec, 18:40</Text>
    </Stack>
  );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Countdown">
        <Row gap={16}>
          <Ring p={0.66} d={88} stroke={7}>
            <RingValue>13</RingValue>
            <Text kind="caption">days</Text>
          </Ring>
          <Stack gap={8} grow>
            {info}
            <Text tone="primary">13d 21h 13m to go</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Countdown" chip={<Chip dot={false} icon={<CalendarLtr12Regular />}>From calendar</Chip>} footer={<Text>Linked to the event on your calendar</Text>}>
      <Row gap={16}>
        <Ring p={0.66} d={120} stroke={9}>
          <RingValue>13</RingValue>
          <Text kind="caption">days</Text>
        </Ring>
        <Stack gap={8} grow>
          {info}
          <Text kind="title" tone="primary">
            13d 21h 13m
          </Text>
        </Stack>
      </Row>
      <Bars v={Array.from({ length: 14 }, () => 1)} h={24} hi={0} labels={Array.from({ length: 14 }, (_, i) => String(5 + i))} />
    </WidgetFrame>
  );
}

/* ---------- Focus blocks (199:2163) ---------- */
// S: the hours in the ring take the ring style (Figma: Title 14).

function DayStrip() {
  const at = (h: number) => `${((h - 8) / 16) * 100}%`;
  const blk = (from: number, to: number, strong?: boolean) => ({ position: "absolute" as const, top: 0, bottom: 0, left: at(from), width: `calc(${at(to)} - ${at(from)})`, borderRadius: 4, background: strong ? "var(--wf-well-strong)" : "var(--wf-mark)" });
  return (
    <span style={{ position: "relative", display: "block", height: 14, borderRadius: 4, background: "var(--wf-track)" }} aria-hidden>
      <span style={blk(9, 11)} />
      <span style={blk(14, 15.5)} />
      <span style={blk(22.25, 23, true)} />
      <span style={{ position: "absolute", top: 0, bottom: 0, left: at(21.45), width: 2, background: "var(--wf-ink)" }} />
    </span>
  );
}

function FocusBlocks({ size }: V) {
  const icon = <TargetArrow16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Focus blocks">
        <Stack align="center">
          <Ring p={0.79} d={88} stroke={7}>
            <RingValue>9.5h</RingValue>
            <Text kind="caption">of 12h</Text>
          </Ring>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Focus blocks today" chip={<Chip tone="accent">2 of 3 done</Chip>} footer={<Text tone="primary">Next: Write release notes, 22:15</Text>}>
        <DayStrip />
        <Row between>
          {["08:00", "12:00", "16:00", "20:00", "24:00"].map((t) => (
            <Text key={t} kind="caption">
              {t}
            </Text>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Focus blocks" chip={<Chip>9.5 of 12 h</Chip>}>
      <Bars v={[36, 24, 36, 12, 36, 84, 4].map((x) => x / 84)} h={84} hi={5} gap={8} tones={(i) => (i === 6 ? "var(--wf-track)" : "var(--wf-mark)")} labels={["M", "T", "W", "T", "F", "S", "S"]} />
      <Stack gap={4}>
        <Text>Today</Text>
        <Event title="Deep work" time="09:00 to 11:00" right={<Text>Done</Text>} />
        <Event title="Write docs" time="14:00 to 15:30" right={<Text>Done</Text>} />
        <Event title="Write release notes" time="22:15 to 23:00" right={<Text tone="accent">Next</Text>} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const CALENDAR: Record<string, Face> = {
  "Calendar - Today": { icon: CalendarLtr16Regular, View: CalendarToday },
  "Next event": { icon: CalendarClock16Regular, View: NextEvent },
  Month: { icon: CalendarLtr16Regular, View: Month },
  "Join meeting": { icon: Video16Regular, View: JoinMeeting },
  "Week agenda": { icon: CalendarLtr16Regular, View: WeekAgenda },
  Holidays: { icon: CalendarLtr16Regular, View: Holidays },
  "Time until": { icon: Timer16Regular, View: TimeUntil },
  Birthdays: { icon: CalendarLtr16Regular, View: Birthdays },
  "Countdown to event": { icon: CalendarClock16Regular, View: Countdown },
  "Focus blocks": { icon: TargetArrow16Regular, View: FocusBlocks },
};

