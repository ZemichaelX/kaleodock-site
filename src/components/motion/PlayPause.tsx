"use client";

import { Pause16Filled, Pause20Filled, Pause24Filled, Play16Filled, Play20Filled, Play24Filled } from "@fluentui/react-icons";

/**
 * Play and Pause (Fluent, filled) in one slot. Toggling turns one out and the
 * other in: a quarter turn, a scale from 0.6 and a crossfade, on the spring
 * curve (CSS transitions, transform and opacity only). The glyph set is
 * picked by size, so the strokes stay crisp.
 *
 *   <button aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
 *     <PlayPause playing={playing} size={16} />
 *   </button>
 */
export function PlayPause({ playing, size = 16, className = "" }: { playing: boolean; size?: number; className?: string }) {
  const [Play, Pause] = size <= 16 ? [Play16Filled, Pause16Filled] : size <= 20 ? [Play20Filled, Pause20Filled] : [Play24Filled, Pause24Filled];
  const g = { width: size, height: size };
  return (
    <span className={`mo-pp relative inline-block shrink-0 ${className}`} style={g} data-playing={playing ? "" : undefined} aria-hidden>
      <span className="mo-pp-play absolute inset-0 grid place-items-center">
        <Play style={g} />
      </span>
      <span className="mo-pp-pause absolute inset-0 grid place-items-center">
        <Pause style={g} />
      </span>
    </span>
  );
}
