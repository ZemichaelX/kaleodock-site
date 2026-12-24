"use client";

import { Named } from "@/components/ui/Named";
import { KitCoffee16 } from "@/components/icons/kitset/KitCoffee16";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitHourglass16 } from "@/components/icons/kitset/KitHourglass16";
import { useState, type ReactNode } from "react";
import { fmt } from "@/components/hero/widgets";
import { Switch } from "@/components/motion";
import { KCard } from "@/components/sections/teaser/kit";
import { Ring } from "@/components/widgets/frame/parts";
import { Hero, HeroPhrase, HostProvider, RingValue, Row, Stack, Text, WidgetFrame } from "@/components/widgets/frame/WidgetFrame";
import { useTick } from "@/lib/state";

/**
 * Round 14: the "Tools in the dock" card's three S widgets (Figma 124:447):
 * a named timer, keep awake and a quick note. Each one works: the timer runs
 * while it is on screen (a click pauses it), keep awake's switch holds the
 * screen on, and the note takes typing.
 *
 * Round 25 (widget sizing): drawn on the shared WidgetFrame, as the catalogue's
 * Timer, Keep awake and Quick note S faces (the Figma components): the 16 inset,
 * the header, the gaps and the type. They drew their own before (padding 12, Keep
 * awake's "1:40" at Display/XL 48, the timer's time at 18 in a 96 ring).
 */

/** The kit's glass at S, the frame inside it. */
function Card({ label, name, children }: { label: string; name: string; children: ReactNode }) {
  return (
    <KCard size="S" label={label} style={{ padding: 0 }}>
      <HostProvider value={{ name, soon: false, live: true }}>{children}</HostProvider>
    </KCard>
  );
}

const PASTA = 20 * 60;

/** Timer, S: "Pasta", 12:30 of 20:00 on a ring. Counts down while on screen; the ring pauses and resumes it. */
export function PastaTimer() {
  const tick = useTick();
  // `left` as of `from` (a tick of the shared clock); the clock reads 0 until the section is live.
  const [run, setRun] = useState<{ from: number | null; left: number; on: boolean }>({ from: null, left: 12 * 60 + 30, on: true });
  if (run.on && run.from === null && tick > 0) setRun({ ...run, from: tick });
  const left = run.on && run.from !== null ? Math.max(0, run.left - (tick - run.from)) : run.left;
  const toggle = () => setRun(run.on ? { from: null, left, on: false } : { from: tick, left: left === 0 ? PASTA : left, on: true });
  return (
    <Card label="Timer, Pasta" name="Timer">
      <WidgetFrame size="S" icon={<KitHourglass16 />} title="Pasta">
        <Stack align="center">
          <button type="button" onClick={toggle} className="rounded-full">
            <Named name={`${run.on ? "Pause" : "Resume"} the Pasta timer, ${fmt(left)} left`}>
              <Ring p={1 - left / PASTA} d={88} stroke={6}>
                <RingValue>{left === 0 ? "Done" : fmt(left)}</RingValue>
                <Text kind="caption">{run.on || left === 0 ? "of 20:00" : "Paused"}</Text>
              </Ring>
            </Named>
          </button>
        </Stack>
      </WidgetFrame>
    </Card>
  );
}

/** Keep awake, S: time left and when it ends, and a switch for the screen. */
export function KeepAwake() {
  const [screen, setScreen] = useState(true);
  return (
    <Card label="Keep awake" name="Keep awake">
      <WidgetFrame
        size="S"
        icon={<KitCoffee16 />}
        title="Keep awake"
        footer={
          <Row between grow>
            <Text tone="primary">Screen on</Text>
            <Switch checked={screen} onChange={setScreen} label="Keep the screen on" className="mo-switch-hit" />
          </Row>
        }
      >
        <Stack gap={4}>
          <Hero>1:40</Hero>
          <Text>left, until 23:07</Text>
        </Stack>
      </WidgetFrame>
    </Card>
  );
}

/** Quick note, S: the note as the phrase hero (Display/S 18), editable in place. */
export function QuickNote() {
  const [text, setText] = useState("Buy filters, ask about the 3rd PC");
  const [edited, setEdited] = useState(false);
  return (
    <Card label="Quick note" name="Quick note">
      <WidgetFrame size="S" icon={<KitEdit16 />} title={<Text tone="accent">Note</Text>} footer={<Text kind="caption">{edited ? "Edited just now" : "Edited 9:40"}</Text>}>
        <HeroPhrase>
          <textarea
            value={text}
            maxLength={60}
            rows={3}
            spellCheck={false}
            aria-label="Note"
            onChange={(e) => {
              setText(e.target.value);
              setEdited(true);
            }}
            className="knote block h-full w-full resize-none bg-transparent p-0 text-inherit outline-none"
            style={{ font: "inherit", letterSpacing: "inherit", lineHeight: "inherit" }}
          />
        </HeroPhrase>
      </WidgetFrame>
    </Card>
  );
}
