"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

/**
 * The pill under the picked segment of an equal-width group. It moves by
 * transform only (a percentage of its own width, so nothing is measured) on
 * the spring curve. Put it first inside a `relative` track with 2px padding.
 *
 *   <div className="relative grid grid-cols-2 p-[2px]">
 *     <SlidingPill index={unit === "F" ? 0 : 1} count={2} />
 *     ...buttons with `relative z-[1]`
 *   </div>
 */
export function SlidingPill({ index, count, inset = 2, radius = 8, className = "" }: { index: number; count: number; inset?: number; radius?: number; className?: string }) {
  return (
    <span
      className={`wq-seg-pill mo-pill absolute ${className}`}
      style={{
        top: inset,
        bottom: inset,
        left: inset,
        borderRadius: radius,
        width: `calc((100% - ${inset * 2}px) / ${count})`,
        transform: `translateX(${Math.max(0, index) * 100}%)`,
      }}
      aria-hidden
    />
  );
}

export type PillOption<V extends string> = { value: V; label: string; icon?: ReactNode; aria?: string };

/**
 * A segmented control (radio group) with a sliding pill: Speakers or
 * Headphones, °F or °C, Today or Week. Looks like the widgets'
 * SegmentedControl; arrow keys move between segments.
 *
 *   <PillGroup label="Units" options={[{ value: "f", label: "°F" }, { value: "c", label: "°C" }]} value={u} onChange={setU} />
 */
export function PillGroup<V extends string>({
  options,
  value,
  onChange,
  label,
  height = 28,
  className = "",
  stop = true,
}: {
  options: PillOption<V>[];
  value: V;
  onChange: (v: V) => void;
  label: string;
  height?: 28 | 32;
  className?: string;
  /** Keep clicks from reaching a draggable or clickable parent. */
  stop?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = options.length;
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (at + d + n) % n;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      onClick={stop ? (e) => e.stopPropagation() : undefined}
      onPointerDown={stop ? (e) => e.stopPropagation() : undefined}
      className={`wq-seg relative grid shrink-0 rounded-[10px] p-[2px] ${height === 32 ? "h-8" : "h-7"} ${className}`}
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
    >
      <SlidingPill index={at} count={n} />
      {options.map((o, i) => {
        const on = i === at;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.aria}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`wq-seg-btn mo-seg-btn relative z-[1] flex min-w-0 items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-semibold leading-[16px] ${on ? "is-on" : ""}`}
          >
            {o.icon && <span className="grid shrink-0 place-items-center">{o.icon}</span>}
            <span className="truncate">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
