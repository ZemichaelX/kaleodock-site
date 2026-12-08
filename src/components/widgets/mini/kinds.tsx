"use client";

/**
 * The generic preview kinds: one reading, a ring, a meter, a toggle, a list,
 * a chart. Each kind is drawn three times, not scaled: S shows the one
 * reading, M adds one line of context, L adds the detail (the `d` rows,
 * `opts`, or a chart).
 */

import { ArrowDown16Regular, ArrowSwap16Regular, ArrowUp16Regular, Checkmark12Filled } from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { T } from "@/components/widgets/ui";
import { Bar, Cap, Spark, Stats, Val, type Z } from "./parts";

/** Label and value pairs for the detail of a widget. */
export type Detail = [string, string][];

/* ---------- Shared pieces ---------- */

/** Label and value rows under hairlines: the L detail of most widgets. */
export function KV({ d, n = 4 }: { d: Detail; n?: number }) {
  return (
    <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
      {d.slice(0, n).map(([k, v]) => (
        <span key={k} className={`flex h-8 min-w-0 items-center justify-between gap-3 ${T.row}`}>
          <span className={`${T.ink2} truncate`}>{k}</span>
          <span className={`${T.ink} ${T.num} shrink-0 font-semibold`}>{v}</span>
        </span>
      ))}
    </span>
  );
}

/** Two label and value lines, small, beside an M reading. */
export function KVSmall({ d }: { d: Detail }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
      {d.slice(0, 2).map(([k, v]) => (
        <span key={k} className={`flex min-w-0 items-baseline justify-between gap-2 ${T.label}`}>
          <span className={`${T.ink2} truncate`}>{k}</span>
          <span className={`${T.ink} ${T.num} shrink-0 font-semibold`}>{v}</span>
        </span>
      ))}
    </span>
  );
}

/**
 * The L layout: the reading on top, the detail pinned to the foot. With no
 * middle row the reading sits centred in the space above the detail, so the
 * tile has one focal point and no hole.
 */
export function LTop({ top, foot, mid }: { top: ReactNode; foot?: ReactNode; mid?: ReactNode }) {
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      {mid || !foot ? top : <span className="flex min-h-0 w-full flex-1 flex-col justify-center pb-2">{top}</span>}
      {mid && <span className="mt-3 flex min-h-0 flex-1 flex-col justify-center">{mid}</span>}
      {foot && <span className={mid ? "mt-3" : "mt-auto pt-3"}>{foot}</span>}
    </span>
  );
}

/** M: a reading on the left, context on the right. */
export function MSplit({ left, right, align = "items-center" }: { left: ReactNode; right?: ReactNode; align?: string }) {
  return (
    <span className={`flex w-full min-w-0 gap-5 ${align}`}>
      <span className="flex min-w-0 max-w-[58%] shrink-0 flex-col">{left}</span>
      {right && <span className="flex min-w-0 flex-1 flex-col">{right}</span>}
    </span>
  );
}

/* ---------- One reading ---------- */

export function Reading({ v, s, mono, d, tone, z }: { v: string; s?: string; mono?: boolean; d?: Detail; tone?: string; z: Z }) {
  if (z === "s") return <Val v={v} s={s} z="s" mono={mono} tone={tone} />;
  if (z === "m") return <MSplit left={<Val v={v} s={s} z="m" mono={mono} tone={tone} />} right={d && <KVSmall d={d} />} />;
  return <LTop top={<Val v={v} s={s} z="l" mono={mono} tone={tone} />} foot={d && <KV d={d} n={3} />} />;
}

export function MeterKind({ p, v, s, d, z }: { p: number; v: string; s?: string; d?: Detail; z: Z }) {
  const pct = `${Math.round(p * 100)}%`;
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-2">
        <Val v={v} s={s} z="s" />
        <Bar p={p} />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 flex-col gap-2">
        <Val v={v} z="m" />
        <Bar p={p} h={6} />
        <Cap right={pct}>{s ?? " "}</Cap>
      </span>
    );
  return (
    <LTop
      top={<Val v={v} s={s} z="l" />}
      mid={
        <span className="flex flex-col gap-1.5">
          <Bar p={p} h={8} />
          <Cap right={pct}>0</Cap>
        </span>
      }
      foot={d && <Stats items={d.slice(0, 3)} />}
    />
  );
}

/* ---------- Lists ---------- */

function Check({ on, big }: { on: boolean; big?: boolean }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[4px] ${big ? "h-4 w-4" : "h-3.5 w-3.5"} ${on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "shadow-[inset_0_0_0_1.5px_rgb(var(--ink-rgb)/0.45)]"}`}
    >
      {on && <Checkmark12Filled className="h-2.5 w-2.5" aria-hidden />}
    </span>
  );
}

export function ListKind({ items, check, r, v, s, z }: { items: string[]; check?: boolean; r?: string[]; v?: string; s?: string; z: Z }) {
  const row = (t: string, i: number, big: boolean, meta: boolean) => (
    <span key={t} className={`flex w-full min-w-0 items-center gap-2 ${big ? T.row : T.label}`}>
      {check ? <Check on={i === 0} big={big} /> : <span className="block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" style={{ opacity: i === 0 ? 1 : 0.45 }} />}
      <span className={`min-w-0 flex-1 truncate ${i === 0 && check ? `${T.ink2} line-through` : T.ink} ${i === 0 && !check ? "font-semibold" : ""}`}>{t}</span>
      {meta && r?.[i] && <span className={`${T.ink2} ${T.num} shrink-0`}>{r[i]}</span>}
    </span>
  );
  if (z === "s") return <span className="flex w-full min-w-0 flex-col gap-1">{items.slice(0, 3).map((t, i) => row(t, i, false, false))}</span>;
  if (z === "m") {
    if (v)
      return (
        <MSplit
          left={<Val v={v} s={s} z="m" />}
          right={<span className="flex min-w-0 flex-col gap-1">{items.slice(0, 3).map((t, i) => row(t, i, false, false))}</span>}
        />
      );
    return <span className="flex w-full min-w-0 flex-col gap-1.5">{items.slice(0, 3).map((t, i) => row(t, i, true, true))}</span>;
  }
  const list = (n: number, fill = false) => (
    <span className={`flex w-full flex-col divide-y divide-[var(--ink-4)] ${fill ? "min-h-0 flex-1" : ""}`}>
      {items.slice(0, n).map((t, i) => (
        <span key={t} className={`flex items-center ${fill ? "flex-1 py-1" : "h-9"}`}>
          {row(t, i, true, true)}
        </span>
      ))}
    </span>
  );
  if (v) return <LTop top={<Val v={v} s={s} z={items.length > 4 ? "m" : "l"} />} foot={list(items.length > 4 ? 4 : items.length)} />;
  return <span className="flex h-full w-full min-w-0 flex-col">{list(6, true)}</span>;
}

// Deep enough for the 7px type label on each to read on its colour.

/* ---------- Charts ---------- */

export function UpDown({ v, s, z }: { v: string; s: string; z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col">
        <span className="flex items-baseline gap-1">
          <ArrowDown16Regular className="h-4 w-4 shrink-0 self-center text-[var(--accent)]" aria-hidden />
          <span className={`${T.d24} ${T.ink}`}>{v}</span>
          <span className={`${T.label} ${T.ink2}`}>Mb/s</span>
        </span>
        <span className={`${T.label} ${T.ink2} ${T.num} mt-1 flex items-center gap-1`}>
          <ArrowUp16Regular className="h-3.5 w-3.5 shrink-0" aria-hidden /> {s} Mb/s up
        </span>
      </span>
    );
  const big = z === "l";
  const col = (label: string, val: string, seed: number, down: boolean) => (
    <span className="flex min-w-0 flex-col">
      <span className={`${T.cap} ${T.ink2} flex items-center gap-1`}>
        {down ? <ArrowDown16Regular className="h-3.5 w-3.5" aria-hidden /> : <ArrowUp16Regular className="h-3.5 w-3.5" aria-hidden />}
        {label}
      </span>
      <span className="flex items-baseline gap-1">
        <span className={`${big ? T.d32 : T.d24} ${T.ink}`}>{val}</span>
        <span className={`${T.label} ${T.ink2}`}>Mb/s</span>
      </span>
      <Spark seed={seed} h={big ? 72 : 20} n={big ? 20 : 14} className="mt-1.5" tone={down ? "var(--accent)" : "rgb(var(--ink-rgb) / 0.55)"} />
    </span>
  );
  const cols = (
    <span className="grid w-full grid-cols-2 gap-5">
      {col("Download", v, 3, true)}
      {col("Upload", s, 10, false)}
    </span>
  );
  if (!big) return cols;
  return (
    <LTop
      top={cols}
      foot={
        <Stats
          items={[
            ["Ping", "12 ms"],
            ["Network", "Home 5G"],
            ["Today", "3.2 GB"],
          ]}
        />
      }
    />
  );
}

/* ---------- Converters ---------- */

function Field({ unit, v, big, on }: { unit: string; v: string; big?: boolean; on?: boolean }) {
  return (
    <span className={`flex min-w-0 flex-1 flex-col rounded-[8px] px-3 ${big ? "py-2.5" : "py-2"} ${on ? "bg-[var(--chip)] shadow-[inset_0_0_0_1.5px_var(--accent)]" : "bg-[var(--chip)]"}`}>
      <span className={`${T.cap} ${T.ink2} truncate`}>{unit}</span>
      <span className={`${big ? T.d32 : T.d24} ${T.ink} truncate`}>{v}</span>
    </span>
  );
}

export function ConvKind({ v, s, a, b, d, z }: { v: string; s: string; a?: string; b?: string; d?: Detail; z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col">
        <span className={`${T.d24} ${T.ink} truncate`}>{s}</span>
        <span className={`${T.label} ${T.ink2} truncate`}>from {v}</span>
      </span>
    );
  const pair = (big: boolean) => (
    <span className="flex w-full min-w-0 items-center gap-2">
      <Field unit={a ?? "From"} v={v} big={big} />
      <ArrowSwap16Regular className={`h-4 w-4 shrink-0 ${T.ink2}`} aria-hidden />
      <Field unit={b ?? "To"} v={s} big={big} on />
    </span>
  );
  if (z === "m") return pair(false);
  // The L card is no wider than M, so the pair keeps the M size and L adds the detail rows.
  return <LTop top={pair(false)} foot={d && <KV d={d} n={3} />} />;
}

/* ---------- Events ---------- */

export function JoinButton({ v, big, children }: { v: string; big?: boolean; children?: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] font-semibold text-[var(--accent-ink)] ${big ? "h-8 px-3.5" : "h-7 px-3"} ${T.label}`}>
      {children}
      {v}
    </span>
  );
}

/* ---------- Text ---------- */

export function NoteKind({ v, more, z }: { v: string; more?: string[]; z: Z }) {
  if (z === "s") return <span className={`${T.row} ${T.ink} line-clamp-3`}>{v}</span>;
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 flex-col gap-1.5">
        <span className={`${T.title} ${T.ink} line-clamp-2`}>{v}</span>
        <span className={`${T.cap} ${T.ink2}`}>Edited 10:42</span>
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className={`${T.d18} ${T.ink}`}>{v}</span>
      {more && (
        <span className={`mt-3 flex flex-col gap-1.5 ${T.row} ${T.ink}`}>
          {more.map((l) => (
            <span key={l} className="flex min-w-0 items-start gap-2">
              <span className="mt-[7px] block h-1 w-1 shrink-0 rounded-full bg-[rgb(var(--ink-rgb)/0.6)]" />
              <span className="min-w-0">{l}</span>
            </span>
          ))}
        </span>
      )}
      <span className={`${T.cap} ${T.ink2} mt-auto`}>Edited 10:42, saved on this PC</span>
    </span>
  );
}

/* ---------- Counters ---------- */

/* ---------- Reading ---------- */

export type Story = [string, string, string];

