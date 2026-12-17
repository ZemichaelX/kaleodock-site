"use client";

import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { KitPauseSolid20 } from "@/components/icons/kitset/KitPauseSolid20";
import { KitPauseSolid24 } from "@/components/icons/kitset/KitPauseSolid24";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitPlaySolid20 } from "@/components/icons/kitset/KitPlaySolid20";
import { KitPlaySolid24 } from "@/components/icons/kitset/KitPlaySolid24";

/**
 * Play and Pause (Kitset, solid) in one slot. Toggling turns one out and the
 * other in: a quarter turn, a scale from 0.6 and a crossfade, on the spring
 * curve (CSS transitions, transform and opacity only). The glyph set is
 * picked by size, so the strokes stay crisp.
 *
 *   <button aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
 *     <PlayPause playing={playing} size={16} />
 *   </button>
 */
export function PlayPause({ playing, size = 16, className = "" }: { playing: boolean; size?: number; className?: string }) {
  const [Play, Pause] = size <= 16 ? [KitPlaySolid16, KitPauseSolid16] : size <= 20 ? [KitPlaySolid20, KitPauseSolid20] : [KitPlaySolid24, KitPauseSolid24];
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
