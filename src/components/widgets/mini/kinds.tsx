"use client";

/**
 * The generic preview kinds: one reading, a ring, a meter, a toggle, a list,
 * a chart. Each kind is drawn three times, not scaled: S shows the one
 * reading, M adds one line of context, L adds the detail (the `d` rows,
 * `opts`, or a chart).
 */

import { ArrowDown16Regular, ArrowSwap16Regular, ArrowUp16Regular, Checkmark12Filled, Stop16Filled } from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { T } from "@/components/widgets/ui";
import { BAD, Badge, Bar, Bars, Cap, Dot, OK, Ring, Spark, Stats, TRACK, Toggle, Val, wave, type Z } from "./parts";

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

export function RingKind({ p, v, s, d, z }: { p: number; v: string; s?: string; d?: Detail; z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 items-center gap-3">
        <Ring p={p} v={v} d={64} />
        {s && <span className={`${T.label} ${T.ink2} min-w-0`}>{s}</span>}
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-4">
        <Ring p={p} v={v} d={76} />
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          {s && <span className={`${T.title} ${T.ink} truncate`}>{s}</span>}
          {d && <KVSmall d={d} />}
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col items-center">
      <span className="flex min-h-0 w-full flex-1 items-center justify-center pb-2">
        <Ring p={p} v={v} d={128} sub={s} />
      </span>
      {d && (
        <span className="w-full pt-3">
          <Stats items={d.slice(0, 3)} />
        </span>
      )}
    </span>
  );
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

const SCALE = "bg-[linear-gradient(90deg,#4FBF8A,#E8C547,#E8833A,#D8452F,#8E4FD0)]";

function ScaleBar({ p, h }: { p: number; h: number }) {
  return (
    <span className={`relative block w-full rounded-full ${SCALE}`} style={{ height: h }}>
      <span
        className="absolute top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F6F3EC] shadow-[0_0_0_1.5px_var(--ink),0_1px_3px_rgb(0_0_0/0.3)]"
        style={{ left: `${Math.min(97, Math.max(3, p * 100))}%`, width: h + 6, height: h + 6 }}
      />
    </span>
  );
}

export function ScaleKind({ p, v, s, d, z }: { p: number; v: string; s?: string; d?: Detail; z: Z }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-2.5">
        <Val v={v} s={s} z="s" />
        <ScaleBar p={p} h={4} />
      </span>
    );
  const words = (
    <span className={`${T.cap} ${T.ink2} flex w-full justify-between`}>
      <span>Low</span>
      <span>High</span>
      <span>Extreme</span>
    </span>
  );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 flex-col gap-2">
        <Val v={v} s={s} z="m" />
        <ScaleBar p={p} h={6} />
      </span>
    );
  return (
    <LTop
      top={<Val v={v} s={s} z="l" />}
      mid={
        <span className="flex flex-col gap-1.5">
          <ScaleBar p={p} h={8} />
          {words}
        </span>
      }
      foot={d && <Stats items={d.slice(0, 3)} />}
    />
  );
}

export function ToggleKind({ v, on, s, opts, z }: { v: string; on: boolean; s?: string; opts?: [string, boolean | string][]; z: Z }) {
  const state = s ?? (on ? "On" : "Off");
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col items-start gap-2">
        <Toggle on={on} label={v} />
        <span className="flex min-w-0 flex-col">
          <span className={`${T.title} ${T.ink}`}>{v}</span>
          <span className={`${T.label} ${T.ink2}`}>{state}</span>
        </span>
      </span>
    );
  const head = (
    <span className="flex w-full min-w-0 items-center justify-between gap-3">
      <Val v={v} s={state} z="m" />
      <Toggle on={on} big label={v} />
    </span>
  );
  if (z === "m") return head;
  return (
    <LTop
      top={head}
      foot={
        opts && (
          <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
            {opts.slice(0, 3).map(([k, x]) => (
              <span key={k} className={`flex h-10 min-w-0 items-center justify-between gap-3 ${T.row}`}>
                <span className={`${T.ink} truncate`}>{k}</span>
                {typeof x === "boolean" ? <Toggle on={x} label={k} /> : <span className={`${T.ink2} ${T.num} shrink-0`}>{x}</span>}
              </span>
            ))}
          </span>
        )
      }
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
const EXT: Record<string, string> = { docx: "#2C64BC", xlsx: "#1A7244", pptx: "#B5431F", txt: "#5E636A", zip: "#8A6417", pdf: "#B3361F", url: "#6553D4" };
const extOf = (n: string) => (n.includes(".") ? n.split(".").pop()! : "url");

function FileGlyph({ name, big }: { name: string; big?: boolean }) {
  const c = EXT[extOf(name)] ?? "#7A7F87";
  return (
    <span className={`relative block shrink-0 rounded-[3px] ${big ? "h-7 w-[22px]" : "h-4 w-3"}`} style={{ background: c }}>
      <span className={`absolute right-0 top-0 block rounded-bl-[3px] bg-[rgb(246_243_236/0.55)] ${big ? "h-2 w-2" : "h-1.5 w-1.5"}`} />
      {big && <span className="absolute inset-x-0 bottom-1 text-center text-[7px] font-bold uppercase leading-none text-[#F6F3EC]">{extOf(name) === "url" ? "web" : extOf(name)}</span>}
    </span>
  );
}

export function FilesKind({ items, z }: { items: [string, string][]; z: Z }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-2">
        {items.slice(0, 2).map(([n]) => (
          <span key={n} className={`flex min-w-0 items-center gap-2 ${T.label}`}>
            <FileGlyph name={n} />
            <span className={`${T.ink} truncate`}>{n}</span>
          </span>
        ))}
      </span>
    );
  if (z === "m")
    return (
      <span className="grid w-full grid-cols-3 gap-2">
        {items.slice(0, 3).map(([n, meta]) => (
          <span key={n} className="flex min-w-0 flex-col items-start gap-2 rounded-[8px] bg-[var(--chip)] p-2">
            <FileGlyph name={n} big />
            <span className="flex w-full min-w-0 flex-col">
              <span className={`${T.label} ${T.ink} truncate font-semibold`}>{n}</span>
              <span className={`${T.cap} ${T.ink2} truncate`}>{meta}</span>
            </span>
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col divide-y divide-[var(--ink-4)]">
      {items.slice(0, 4).map(([n, meta]) => (
        <span key={n} className="flex min-w-0 flex-1 items-center gap-3 py-1">
          <FileGlyph name={n} big />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`${T.row} ${T.ink} truncate font-semibold`}>{n}</span>
            <span className={`${T.label} ${T.ink2} truncate`}>{meta}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

/* ---------- Charts ---------- */

export function SparkKind({ v, s, seed, cores, d, z }: { v: string; s?: string; seed: number; cores?: boolean; d?: Detail; z: Z }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-1.5">
        <Val v={v} z="s" />
        <Spark seed={seed} h={30} />
      </span>
    );
  if (z === "m") return <MSplit align="items-end" left={<Val v={v} s={s} z="m" />} right={<Spark seed={seed} n={18} h={56} />} />;
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <Val v={v} s={s} z="l" />
      <span className="mt-3 flex min-h-0 flex-1 items-center">
        <Spark seed={seed} n={28} grid h={84} />
      </span>
      {cores ? (
        <span className="mt-3 grid grid-cols-8 gap-1.5">
          {wave(seed + 3, 8).map((y, i) => (
            <span key={i} className="flex flex-col items-center gap-1">
              <span className="relative block h-7 w-full overflow-hidden rounded-[4px]" style={{ background: TRACK }}>
                <span className="absolute inset-x-0 bottom-0 bg-[var(--accent)]" style={{ height: `${Math.round(y * 80)}%` }} />
              </span>
              <span className={`${T.cap} ${T.ink2} ${T.num}`}>{i + 1}</span>
            </span>
          ))}
        </span>
      ) : d ? (
        <span className="mt-3">
          <Stats items={d.slice(0, 3)} />
        </span>
      ) : (
        <span className="mt-1.5">
          <Cap right="now">60 s ago</Cap>
        </span>
      )}
    </span>
  );
}

/** Bars mirrored round a centre line, for audio. */
function Wave({ seed, n, h }: { seed: number; n: number; h: number }) {
  return (
    <span className="flex w-full items-center justify-between" style={{ height: h }}>
      {wave(seed, n).map((y, i) => (
        <span key={i} className="block w-[3px] rounded-full bg-[var(--accent)]" style={{ height: `${Math.round(Math.max(0.14, y) * 100)}%`, opacity: 0.5 + y * 0.5 }} />
      ))}
    </span>
  );
}

export function WaveKind({ seed, v, s, d, z }: { seed: number; v: string; s?: string; d?: Detail; z: Z }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-1.5">
        {/[a-z]{3}/i.test(v) ? <span className={`${T.title} ${T.ink}`}>{v}</span> : <Val v={v} z="s" />}
        <Wave seed={seed} n={18} h={32} />
      </span>
    );
  if (z === "m") return <MSplit left={<Val v={v} s={s} z="m" />} right={<Wave seed={seed} n={26} h={56} />} />;
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <Val v={v} s={s} z="l" />
      <span className="mt-3 flex flex-1 items-center">
        <Wave seed={seed} n={44} h={84} />
      </span>
      {d && (
        <span className="mt-3">
          <Stats items={d.slice(0, 3)} />
        </span>
      )}
    </span>
  );
}

function BatteryGlyph({ p, w, h }: { p: number; w: number; h: number }) {
  const low = p < 0.2;
  return (
    // The nub sits outside the body, so a 4px right margin keeps it inside the card's padding line.
    <span className="relative mr-1 block shrink-0 rounded-[5px] p-[2.5px] shadow-[inset_0_0_0_1.5px_rgb(var(--ink-rgb)/0.5)]" style={{ width: w, height: h }}>
      <span className="block h-full rounded-[3px]" style={{ width: `${Math.round(p * 100)}%`, background: low ? BAD : "var(--accent)" }} />
      <span className="absolute -right-[4px] top-1/2 block w-[3px] -translate-y-1/2 rounded-r-[2px] bg-[rgb(var(--ink-rgb)/0.5)]" style={{ height: h * 0.4 }} />
    </span>
  );
}

export function BatteryKind({ p, s, d, z }: { p: number; s?: string; d?: Detail; z: Z }) {
  const pct = `${Math.round(p * 100)}%`;
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-2">
        <BatteryGlyph p={p} w={44} h={20} />
        <Val v={pct} s={s} z="s" />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-5">
        <BatteryGlyph p={p} w={76} h={34} />
        <Val v={pct} s={s} z="m" />
      </span>
    );
  return (
    <LTop
      top={
        <span className="flex items-end justify-between gap-3">
          <Val v={pct} s={s} z="l" />
          <span className="pb-2">
            <BatteryGlyph p={p} w={88} h={40} />
          </span>
        </span>
      }
      mid={<Bars seed={11} n={12} h={56} labels={["", "", "", "", "", "", "", "", "", "", "", "Now"]} />}
      foot={d && <Stats items={d.slice(0, 3)} />}
    />
  );
}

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

export function EventKind({ v, s, when, d, z }: { v: string; s: string; when?: string; d?: Detail; z: Z }) {
  const bar = <span className="w-[3px] shrink-0 self-stretch rounded-full bg-[var(--accent)]" />;
  if (z === "s")
    return (
      <span className="flex min-w-0 gap-2.5">
        {bar}
        <Val v={v} s={s} z="s" />
      </span>
    );
  const head = (
    <span className="flex w-full min-w-0 gap-3">
      {bar}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`${T.d24} ${T.ink} truncate`}>{v}</span>
        <span className={`${T.label} ${T.ink2} truncate`}>{when ? `${when}, ${s}` : s}</span>
      </span>
    </span>
  );
  if (z === "m") return head;
  return (
    <LTop
      top={head}
      foot={
        d && (
          <span className="flex flex-col gap-1.5">
            <Cap>Later today</Cap>
            <KV d={d} n={3} />
          </span>
        )
      }
    />
  );
}

export function JoinButton({ v, big, children }: { v: string; big?: boolean; children?: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] font-semibold text-[var(--accent-ink)] ${big ? "h-8 px-3.5" : "h-7 px-3"} ${T.label}`}>
      {children}
      {v}
    </span>
  );
}

export function ButtonKind({ v, s, when, d, z }: { v: string; s: string; when?: string; d?: Detail; z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col items-start gap-2">
        <span className="flex min-w-0 max-w-full flex-col">
          <span className={`${T.title} ${T.ink} truncate`}>{s}</span>
          {when && <span className={`${T.label} ${T.ink2} truncate`}>{when}</span>}
        </span>
        <JoinButton v={v} />
      </span>
    );
  const head = (
    <span className="flex w-full min-w-0 items-center gap-3">
      <span className="w-[3px] shrink-0 self-stretch rounded-full bg-[var(--accent)]" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`${T.d24} ${T.ink} truncate`}>{s}</span>
        {when && <span className={`${T.label} ${T.ink2} truncate`}>{when}</span>}
      </span>
      <JoinButton v={v} big />
    </span>
  );
  if (z === "m") return head;
  const people = ["#E8558B", "#4F8BE0", "#F2B45A", "#4FBF8A"];
  return (
    <LTop
      top={head}
      mid={
        <span className="flex items-center gap-3">
          <span className="flex">
            {people.map((c, i) => (
              <span key={c} className={`block h-8 w-8 rounded-full shadow-[0_0_0_2px_var(--wq-ring,rgb(var(--ink-rgb)/0.08))] ${i ? "-ml-2" : ""}`} style={{ background: c }} />
            ))}
          </span>
          <span className={`${T.label} ${T.ink2}`}>4 people, 2 in the call</span>
        </span>
      }
      foot={d && <KV d={d} n={2} />}
    />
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

export function CodeKind({ v, dot, s, more, hist, z }: { v: string; dot?: string; s?: string; more?: string[]; hist?: [string, string][]; z: Z }) {
  const chip = (size: "s" | "m" | "l") => (
    <span className={`flex min-w-0 max-w-full items-center gap-2 rounded-[8px] bg-[var(--chip)] ${size === "l" ? "h-14 px-4" : size === "m" ? "h-11 px-3" : "h-8 px-2.5"}`}>
      {dot && <span className={`block shrink-0 rounded-[4px] ${size === "s" ? "h-3.5 w-3.5" : size === "m" ? "h-5 w-5" : "h-6 w-6"}`} style={{ background: dot }} />}
      <span className={`${T.ink} truncate font-mono ${size === "l" ? "text-[24px] leading-[30px]" : size === "m" ? "text-[18px] leading-[24px]" : "text-[12px] leading-[16px]"}`}>{v}</span>
    </span>
  );
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col items-start gap-1.5">
        {chip("s")}
        {s && <span className={`${T.label} ${T.ink2} max-w-full truncate`}>{s}</span>}
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 flex-col items-start gap-2">
        {chip("m")}
        {s && <span className={`${T.label} ${T.ink2} max-w-full truncate`}>{s}</span>}
      </span>
    );
  if (!more)
    return (
      <LTop
        top={
          <span className="flex min-w-0 flex-col items-start gap-2">
            {chip("l")}
            {s && <span className={`${T.label} ${T.ink2} max-w-full truncate`}>{s}</span>}
          </span>
        }
        foot={
          <span className="flex flex-col gap-1.5">
            <Cap right="Ctrl Shift C">Recent</Cap>
            <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
              {(hist ?? []).map(([code, note]) => (
                <span key={code} className={`flex h-8 min-w-0 items-center gap-2 ${T.row}`}>
                  {dot && <span className="block h-3 w-3 shrink-0 rounded-[3px]" style={{ background: code }} />}
                  <span className={`${T.ink} min-w-0 flex-1 truncate font-mono text-[12.5px]`}>{code}</span>
                  <span className={`${T.ink2} shrink-0`}>{note}</span>
                </span>
              ))}
            </span>
          </span>
        }
      />
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className="flex min-h-0 w-full flex-1 flex-col gap-1 overflow-hidden rounded-[8px] bg-[var(--chip)] px-3 py-2.5 font-mono text-[13px] leading-[22px]">
        {more.slice(0, 8).map((l, i) => (
          <span key={i} className={`truncate whitespace-pre ${l.startsWith(">") || l.startsWith("{") || l.startsWith("}") || l.startsWith(":") ? T.ink : T.ink2}`}>
            {l === "> _" ? (
              <>
                {"> "}
                <span className="inline-block h-3.5 w-[7px] translate-y-[2px] bg-[var(--accent)]" />
              </>
            ) : (
              l
            )}
          </span>
        ))}
      </span>
      {s && (
        <span className="mt-3">
          <Cap right={v}>{s}</Cap>
        </span>
      )}
    </span>
  );
}

export function RecKind({ v, s, z }: { v: string; s?: string; z: Z }) {
  const dot = (d: number) => (
    <span className="grid shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1.5px_#D8452F]" style={{ width: d, height: d }}>
      <span className="live-dot block rounded-full bg-[#D8452F]" style={{ width: d / 2, height: d / 2 }} />
    </span>
  );
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex items-center gap-2">
          {dot(16)}
          <span className={`${T.label} ${T.ink2} font-semibold`}>Recording</span>
        </span>
        <span className={`${T.d24} ${T.ink}`}>{v}</span>
      </span>
    );
  const head = (
    <span className="flex w-full min-w-0 items-center gap-3">
      {dot(20)}
      <Val v={v} s={s ?? "Recording"} z="m" />
      <span className="ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-[var(--chip)]">
        <Stop16Filled className={`h-4 w-4 ${T.ink}`} aria-hidden />
      </span>
    </span>
  );
  if (z === "m") return head;
  return (
    <LTop
      top={head}
      mid={<Wave seed={6} n={44} h={64} />}
      foot={
        <Stats
          items={[
            ["Format", "MP4"],
            ["Size", "412 MB"],
            ["Audio", "Mic, PC"],
          ]}
        />
      }
    />
  );
}

export function StatusKind({ v, s, d, z }: { v: string; s?: string; d?: Detail; z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col items-start gap-2">
        <Badge c={OK} v={v} />
        {s && <span className={`${T.label} ${T.ink2} max-w-full truncate`}>{s}</span>}
      </span>
    );
  const head = (
    <span className="flex w-full min-w-0 items-center justify-between gap-3">
      <Val v={v} s={s} z="m" />
      <Dot c={OK} ring size={10} />
    </span>
  );
  if (z === "m") return head;
  return (
    <LTop
      top={head}
      foot={
        d && (
          <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
            {d.slice(0, 4).map(([k, t]) => (
              <span key={k} className={`flex h-8 min-w-0 items-center gap-2 ${T.row}`}>
                <Dot c={OK} />
                <span className={`${T.ink} min-w-0 flex-1 truncate font-mono text-[12px]`}>{k}</span>
                <span className={`${T.ink2} ${T.num} shrink-0`}>{t}</span>
              </span>
            ))}
          </span>
        )
      }
    />
  );
}

/* ---------- Counters ---------- */

export function CupsKind({ p, z }: { p: number; z: Z }) {
  const cup = (i: number, w: number, h: number) => (
    <span
      key={i}
      className="block shrink-0 rounded-b-[4px] rounded-t-[2px]"
      style={{ width: w, height: h, background: i < p ? "var(--accent)" : "transparent", boxShadow: i < p ? undefined : "inset 0 0 0 1.5px rgb(var(--ink-rgb) / 0.35)" }}
    />
  );
  const row = (w: number, h: number, gap: number) => <span className="flex" style={{ gap }}>{Array.from({ length: 8 }, (_, i) => cup(i, w, h))}</span>;
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-2">
        <Val v={`${p} of 8`} z="s" />
        {row(11, 20, 4)}
      </span>
    );
  if (z === "m") return <MSplit left={<Val v={`${p} of 8`} s="glasses today" z="m" />} right={row(14, 30, 5)} />;
  return (
    <LTop
      top={<Val v={`${p} of 8`} s="glasses today, next at 14:00" z="l" />}
      mid={row(28, 48, 8)}
      foot={<Bars seed={19} n={7} h={40} labels={["M", "T", "W", "T", "F", "S", "S"]} hi={2} />}
    />
  );
}

/** A thermostat: an open arc with the set point on it. */
function Dial({ v, d, p = 0.62 }: { v: string; d: number; p?: number }) {
  const sw = d >= 120 ? 10 : 7;
  const r = (d - sw) / 2;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;
  const size = d >= 120 ? T.d48 : d >= 76 ? T.d24 : T.d18;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <svg width={d} height={d} className="absolute inset-0" aria-hidden>
        <g transform={`rotate(135 ${d / 2} ${d / 2})`}>
          <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={TRACK} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${arc} ${c}`} />
          <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke="#E8833A" strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${arc * p} ${c}`} />
        </g>
      </svg>
      <span className={`${size} ${T.ink} relative`}>{v}</span>
    </span>
  );
}

export function DialKind({ v, z }: { v: string; z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 items-center gap-3">
        <Dial v={v} d={64} />
        <span className="flex min-w-0 flex-col">
          <span className={`${T.title} ${T.ink}`}>Heating</span>
          <span className={`${T.label} ${T.ink2}`}>Now 68°</span>
        </span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-4">
        <Dial v={v} d={80} />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={`${T.title} ${T.ink}`}>Heating to {v}</span>
          <span className={`${T.label} ${T.ink2}`}>Living room is 68°, about 20 min</span>
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col items-center">
      <Dial v={v} d={156} />
      <span className={`${T.label} ${T.ink2} -mt-4`}>Heating, now 68°</span>
      <span className="mt-auto grid w-full grid-cols-3 gap-1 rounded-[10px] bg-[var(--chip)] p-[2px]">
        {["Heat", "Cool", "Off"].map((m, i) => (
          <span key={m} className={`grid h-7 place-items-center rounded-[8px] ${T.label} font-semibold ${i === 0 ? "bg-[var(--wq-pill,rgb(253_251_246))] text-[var(--ink)] shadow-[0_1px_2px_rgb(0_0_0/0.14)]" : T.ink2}`}>
            {m}
          </span>
        ))}
      </span>
    </span>
  );
}

/* ---------- Reading ---------- */

export type Story = [string, string, string];

function Thumb({ i, w, h }: { i: number; w: number; h: number }) {
  const g = ["linear-gradient(135deg,#F2B45A,#D8452F)", "linear-gradient(135deg,#5E97E0,#1F3A6B)", "linear-gradient(135deg,#4FBF8A,#1F7A6B)", "linear-gradient(135deg,#C9B8F2,#6B4FD0)"][i % 4];
  return <span className="block shrink-0 rounded-[6px]" style={{ width: w, height: h, background: g }} />;
}

export function StoriesKind({ items, z }: { items: Story[]; z: Z }) {
  if (z === "s") {
    const [t, src, when] = items[0];
    return (
      <span className="flex min-w-0 flex-col gap-1">
        <span className={`${T.row} ${T.ink} line-clamp-3 font-semibold`}>{t}</span>
        <span className={`${T.cap} ${T.ink2} truncate`}>
          {src}, {when}
        </span>
      </span>
    );
  }
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 flex-col gap-2.5">
        {items.slice(0, 2).map(([t, src, when], i) => (
          <span key={t} className="flex min-w-0 items-center gap-3">
            <Thumb i={i} w={32} h={32} />
            <span className="flex min-w-0 flex-col">
              <span className={`${T.row} ${T.ink} truncate font-semibold`}>{t}</span>
              <span className={`${T.cap} ${T.ink2} truncate`}>
                {src}, {when}
              </span>
            </span>
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col divide-y divide-[var(--ink-4)]">
      {items.slice(0, 4).map(([t, src, when], i) => (
        <span key={t} className="flex min-w-0 flex-1 items-center gap-3 py-1">
          <Thumb i={i} w={44} h={40} />
          <span className="flex min-w-0 flex-col">
            <span className={`${T.row} ${T.ink} font-semibold`}>{t}</span>
            <span className={`${T.cap} ${T.ink2} truncate`}>
              {src}, {when}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

export function QuoteKind({ z }: { z: Z }) {
  const q = "The best way out is always through.";
  const who = "Robert Frost";
  const mark = (size: string) => <span className={`font-display ${size} block leading-none text-[var(--accent)]`} aria-hidden>&ldquo;</span>;
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-1">
        <span className={`${T.row} ${T.ink} line-clamp-3 font-semibold`}>{q}</span>
        <span className={`${T.cap} ${T.ink2}`}>{who}</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 gap-3">
        {mark("h-8 text-[48px]")}
        <span className="flex min-w-0 flex-col gap-1">
          <span className={`${T.d18} ${T.ink}`}>{q}</span>
          <span className={`${T.label} ${T.ink2}`}>{who}</span>
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      {mark("h-12 text-[72px]")}
      <span className={`${T.d32} ${T.ink} mt-2`}>{q}</span>
      <span className={`${T.label} ${T.ink2} mt-auto`}>{who}, A Servant to Servants, 1914</span>
    </span>
  );
}

