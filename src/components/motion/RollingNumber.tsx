"use client";

import { useState, type CSSProperties } from "react";
import { useInstant } from "./tokens";

const num = (s: string) => {
  const n = Number(s.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/** Each digit is its own token; text between digits stays one run, so it keeps its kerning. */
const tokens = (s: string) => s.match(/\d|\D+/g) ?? [];
const isDigit = (t: string) => t.length === 1 && t >= "0" && t <= "9";

type Roll = { text: string; prev: string; gen: number; up: boolean };
type Slot = { key: string; now: string; old: string; order: number };

/**
 * Lines the old and new value up from the right, token by token. Digits that
 * differ roll; extra digits on the left (9 to 10) roll in. When the text
 * around the digits changes ("64%" to "Off"), the whole value rolls as one.
 */
function plan(now: string, prev: string, moved: boolean): Slot[] {
  const a = tokens(now);
  const b = tokens(prev);
  if (moved) {
    for (let back = 1; back <= Math.min(a.length, b.length); back++) {
      const x = a[a.length - back];
      const y = b[b.length - back];
      if (x !== y && !(isDigit(x) && isDigit(y))) return [{ key: "all", now, old: prev, order: 0 }];
    }
  }
  const out: Slot[] = [];
  let order = 0;
  for (let back = 1; back <= a.length; back++) {
    const x = a[a.length - back];
    const y = b[b.length - back] ?? "";
    out.unshift({ key: `t${back}`, now: x, old: y, order: moved && x !== y ? order++ : -1 });
  }
  return out;
}

/**
 * A number whose changed digits roll, one by one from the right, 25ms apart
 * (75ms at most, so a long number still lands inside 300ms): the old digit
 * slides out and the new one in, 220ms (up when the value grows, down when
 * it shrinks). Unchanged digits stay still. Each digit sits in its own
 * slot, clipped top and bottom, in tabular figures, so a change never shifts
 * the layout; a longer number (9 to 10) adds a slot on the left that rolls
 * in. CSS animations on transform and opacity: React renders once per
 * change, never per frame. Instant under reduced motion or with `still`.
 *
 *   <RollingNumber value={secondsLeft} format={(n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`} dir="down" />
 *   <RollingNumber value={price} format={(n) => `$${n.toFixed(2)}`} />
 *   <RollingNumber value="About 5 h 10 min left" />
 */
export function RollingNumber({
  value,
  format,
  dir,
  still = false,
  className = "",
  style,
}: {
  value: number | string;
  format?: (n: number) => string;
  /** Roll direction; by default up when the number grows, down when it shrinks. */
  dir?: "up" | "down";
  /** Change without rolling (while a slider is dragged, for instance). */
  still?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const text = typeof value === "number" ? (format ? format(value) : String(value)) : value;
  const instant = useInstant();
  const [r, setR] = useState<Roll>({ text, prev: text, gen: 0, up: true });
  // A new value: keep the old one for this change's outgoing digits.
  if (r.text !== text) {
    const up = dir ? dir === "up" : num(text) >= num(r.text);
    setR({ text, prev: still || instant ? text : r.text, gen: r.gen + 1, up });
  }
  const slots = plan(text, r.prev, r.gen > 0 && r.prev !== text);

  return (
    <span className={`mo-roll ${className}`} style={style} data-dir={r.up ? "up" : "down"}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {slots.map((s) =>
          s.order < 0 ? (
            <span key={s.key} className="mo-roll-slot">
              {s.now}
            </span>
          ) : (
            <span key={s.key} className="mo-roll-slot">
              {/* Keyed by change, so each change replays the roll from the start. */}
              <span key={`n${r.gen}`} className="mo-roll-in" style={{ animationDelay: `${Math.min(s.order, 3) * 25}ms` }}>
                {s.now}
              </span>
              {s.old && (
                <span key={`o${r.gen}`} className="mo-roll-out" style={{ animationDelay: `${Math.min(s.order, 3) * 25}ms` }}>
                  {s.old}
                </span>
              )}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
