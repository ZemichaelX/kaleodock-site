"use client";

import { SCENES } from "@/lib/scenes";
import { useSceneFlags, useActiveSceneId } from "@/lib/state";
import { MOOD_ON_DARK, moodName, type MoodId } from "./tone";
import { SEL } from "@/components/ui/Selected";
import { warmSceneWall } from "@/lib/heroWalls";

/**
 * The Scene keys beside the section header (Figma 123:190, "Scene key" on a dark
 * page): the Scene on the desk as an accent pill, then 1 to 7 with each Scene's
 * dot, the one on the desk in a well, and "Alt + key". Each number switches the
 * Scene, as Alt + its number does anywhere on the page.
 */
export function MoodKeys({ shown }: { shown: MoodId }) {
  const { setScene, demo } = useSceneFlags();
  const active = useActiveSceneId();
  return (
    <div className="md-keys flex h-[46px] items-center gap-1 rounded-[16px] py-1.5 pl-1.5 pr-3">
      <span className="md-keys-name t-title flex h-[30px] items-center rounded-[11px] px-3" style={{ background: MOOD_ON_DARK[shown] }} aria-hidden>
        {moodName(shown)}
      </span>
      <div role="group" aria-label="Scenes" className="flex items-center gap-1">
        {SCENES.map((s) => {
          const on = s.id === shown;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setScene(s.id)}
              // Phone visitor pass (24 Dec): these are a phone's Scene keys (the hero has none there), so a
              // touch starts the Scene's file, as pointing at a hero key does (heroWalls.ts).
              onPointerEnter={() => warmSceneWall(s.id)}
              onFocus={() => warmSceneWall(s.id)}
              aria-pressed={active === s.id}
              title={s.name}
              className={`md-key t-title relative flex h-8 w-[30px] flex-col items-center justify-center gap-[3px] rounded-[9px] tabular-nums ${on ? `is-on ${SEL}` : ""}`}
            >
              <span className="leading-[18px]">{s.key}</span>
              <span className="sr-only">{demo ? ` ${s.name} scene` : ` ${s.name} scene, Alt + ${s.key}`}</span>
              <span className="h-[5px] w-[5px] rounded-full" style={{ background: s.accent }} aria-hidden />
            </button>
          );
        })}
      </div>
      {!demo && (
        <span className="t-caption pl-1 text-[var(--ink-2)]" aria-hidden>
          Alt + key
        </span>
      )}
    </div>
  );
}
