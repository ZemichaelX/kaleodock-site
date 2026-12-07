"use client";

import { DrinkCoffee16Regular, Edit16Regular, Hourglass16Regular } from "@fluentui/react-icons";
import { useState } from "react";
import { Ring, fmt } from "@/components/hero/widgets";
import { Switch } from "@/components/motion";
import { KCard, KHead } from "@/components/sections/teaser/kit";
import { useTick } from "@/lib/state";

/**
 * Round 14: the "Tools in the dock" card's three S widgets (Figma 124:447):
 * a named timer, keep awake and a quick note. Each one works: the timer runs
 * while it is on screen (a click pauses it), keep awake's switch holds the
 * screen on, and the note takes typing.
 */

const g16 = { width: 16, height: 16 };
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
    <KCard size="S" label="Timer, Pasta" className="justify-between">
      <KHead icon={<Hourglass16Regular style={g16} />} title="Pasta" />
      <button type="button" onClick={toggle} aria-label={`${run.on ? "Pause" : "Resume"} the Pasta timer, ${fmt(left)} left`} className="relative mx-auto grid h-24 w-24 place-items-center rounded-full">
        <span className="absolute inset-0 grid place-items-center" aria-hidden>
          <Ring progress={1 - left / PASTA} size={96} stroke={6} track="var(--kt-track)" />
        </span>
        <span className="relative flex flex-col items-center" aria-hidden>
          <span className="t-d-s t-trim tabular-nums text-[var(--ink)]">{left === 0 ? "Done" : fmt(left)}</span>
          <span className="t-caption mt-1.5 text-[var(--ink-2)]">{run.on || left === 0 ? "of 20:00" : "Paused"}</span>
        </span>
      </button>
    </KCard>
  );
}

/** Keep awake, S: time left and when it ends, and a switch for the screen. */
export function KeepAwake() {
  const [screen, setScreen] = useState(true);
  return (
    <KCard size="S" label="Keep awake" className="justify-between">
      <KHead icon={<DrinkCoffee16Regular style={g16} />} title="Keep awake" />
      <div className="flex flex-col">
        <span className="t-d-xl t-trim !font-medium tabular-nums text-[var(--ink)]">1:40</span>
        <span className="t-label mt-1 text-[var(--ink-2)]">left, until 23:30</span>
      </div>
      <span className="flex w-full items-center justify-between">
        <span className="t-label text-[var(--ink)]" id="kt-screen-on">
          Screen on
        </span>
        <Switch checked={screen} onChange={setScreen} label="Keep the screen on" />
      </span>
    </KCard>
  );
}

/** Quick note, S: the note in Display S, editable in place. */
export function QuickNote() {
  const [text, setText] = useState("Buy filters, ask about the 3rd PC");
  const [edited, setEdited] = useState(false);
  return (
    <KCard size="S" label="Quick note" className="justify-between gap-2">
      <span className="flex w-full items-center justify-between">
        <span className="t-label text-[var(--accent-text)]">Note</span>
        <Edit16Regular style={g16} className="text-[var(--ink)]" aria-hidden />
      </span>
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
        className="knote t-d-s min-h-0 w-full flex-1 resize-none bg-transparent text-[var(--ink)] outline-none"
      />
      <span className="t-caption text-[var(--ink-2)]">{edited ? "Edited just now" : "Edited 9:40"}</span>
    </KCard>
  );
}
