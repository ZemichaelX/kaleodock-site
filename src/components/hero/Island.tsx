"use client";

import { useCallback, useSyncExternalStore, type ReactNode } from "react";
import { IslandShell, ISLAND_H as SHELL_H } from "@/components/kit/IslandShell";
import { MomentApp, MomentCharging, MomentDnd, MomentMusic, MomentTimer, MomentTimerDone } from "@/components/sections/teaser/island";
import { engine } from "@/lib/glass/engine";
import { type SceneId } from "@/lib/scenes";
import { useLaggedScene, useScene } from "@/lib/state";
import { AlbumArt, useMusic, usePomodoro } from "./widgets";

/**
 * The hero's Island (round 15, Figma Island 392:21586 and the motion spec
 * 392:21289): 44 tall, radius 22, one type scale for its six states. The
 * glass and its 3-slice morph live in kit/IslandShell; the states in
 * sections/teaser/island.
 */
export const ISLAND_H = SHELL_H;

export type IslandState = "music" | "timer" | "done" | "charging" | "app" | "dnd";
const STATES: IslandState[] = ["music", "timer", "done", "charging", "app", "dnd"];

/** Each Scene's own moment (docs/claude/site-rebuild-handoff.md, section 3; v1 states only). */
function sceneState(scene: SceneId): IslandState {
  switch (scene) {
    case "focus":
    case "create":
      return "timer";
    case "stream":
    case "night":
      return "dnd";
    default:
      return "music";
  }
}

/**
 * `?island=music|timer|done|charging|app|dnd` holds the hero's Island on one
 * state (for review screenshots and the morph strips); harmless and client-only.
 */
/** Re-read on history moves, and on a "kd-island" event (a review script swaps the state with replaceState). */
function subscribeForced(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener("kd-island", cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener("kd-island", cb);
  };
}
function readForced(): IslandState | null {
  try {
    const v = new URLSearchParams(window.location.search).get("island") as IslandState | null;
    return v && STATES.includes(v) ? v : null;
  } catch {
    // no URL: the Scene decides
    return null;
  }
}
function useForcedState(): IslandState | null {
  return useSyncExternalStore(subscribeForced, readForced, () => null);
}

type Moment = { key: string; node: ReactNode; tight?: boolean };

/** The Island's moment for a Scene (or a held state). Reads the shared music and focus stores. */
function useMoment(scene: SceneId, held: IslandState | null = null): Moment {
  const m = useMusic();
  const p = usePomodoro();
  const state = held ?? sceneState(scene);
  switch (state) {
    case "timer": {
      const round = Math.min(4, Math.max(1, p.session));
      return { key: "timer", node: <MomentTimer value={p.label} caption={p.running ? `of 25 min, round ${round}` : "of 25 min, paused"} /> };
    }
    case "done":
      return { key: "done", node: <MomentTimerDone />, tight: true };
    case "charging":
      return { key: "charging", node: <MomentCharging /> };
    case "app":
      return { key: "app", node: <MomentApp app="discord" /> };
    case "dnd":
      // Night holds alerts until the morning; Stream (and the Figma state) until 22:00.
      return { key: `dnd:${scene === "night" ? "night" : "day"}`, node: <MomentDnd caption={scene === "night" ? "Until 07:00" : undefined} /> };
    default:
      return {
        key: `music:${m.index}`,
        node: <MomentMusic title={m.track.title} artist={m.track.artist} paused={!m.playing} art={m.index === 0 ? undefined : <AlbumArt track={m.index} size={32} radius={16} />} />,
      };
  }
}

/** The Island's moment for a Scene, without the glass (the Moods desk and Before/After put it on their own). */
export function IslandBig({ scene }: { scene: SceneId }) {
  return <>{useMoment(scene).node}</>;
}

/**
 * The real Island at the top of the hero desktop. It hugs its moment: the
 * moment's natural width is measured (a ResizeObserver, never per frame) and
 * the 3-slice glass springs to it. Numbers keep fixed room (tabular), so a
 * ticking value never resizes it. The WebGL engine refracts the wallpaper under
 * an invisible pane that follows the glass.
 */
export function Island({ deskWidth, onPillClick }: { deskWidth: number; onPillClick?: () => void }) {
  const { reduced } = useScene();
  // Round 15: its own commit, two frames after the page's (the Scene switch's long task).
  const scene = useLaggedScene(2);
  const held = useForcedState();
  const moment = useMoment(scene.id, held);
  const pane = useCallback((el: HTMLElement) => engine.register(el, "desktop", { shadow: 0 }), []);
  const kick = useCallback(() => engine.kick(120), []);
  return (
    <IslandShell
      momentKey={moment.key}
      reduced={reduced}
      tight={moment.tight}
      maxWidth={Math.max(160, deskWidth - 24)}
      className="island island-big"
      onClick={moment.tight ? undefined : onPillClick}
      ariaLabel={moment.tight ? undefined : "Kaleo Dock Island, back to top"}
      pane={pane}
      onMorph={kick}
    >
      {moment.node}
    </IslandShell>
  );
}
