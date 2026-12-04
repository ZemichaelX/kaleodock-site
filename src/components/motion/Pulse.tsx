"use client";

import { useState } from "react";

/**
 * A ring that swells out of a glyph and fades, once, each time `on` turns
 * true (300ms, transform and opacity). Nothing on mount. Put it inside the
 * glyph's `relative` slot; it inherits the text colour.
 *
 *   <span className="relative grid place-items-center">
 *     <Bluetooth20Filled />
 *     <Pulse on={s.bt} size={28} />
 *   </span>
 */
export function Pulse({ on, size = 28, delay = 0 }: { on: boolean; size?: number; /** Seconds. */ delay?: number }) {
  const [st, setSt] = useState({ on, gen: 0 });
  if (st.on !== on) setSt({ on, gen: on ? st.gen + 1 : st.gen });
  if (!on || st.gen === 0) return null;
  return (
    <span
      key={st.gen}
      className="mo-pulse pointer-events-none absolute left-1/2 top-1/2 block rounded-full"
      style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, animationDelay: `${delay}s` }}
      aria-hidden
    />
  );
}
