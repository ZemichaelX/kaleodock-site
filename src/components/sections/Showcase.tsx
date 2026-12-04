"use client";

import { Pause16Filled, Play16Filled } from "@fluentui/react-icons";
import { Activity, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { DESK_FRAME, SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { BAR, DOCK_BOTTOM, useStageBox, wallSources } from "@/components/sections/showcase/deskKit";
import { ShowcaseStage } from "@/components/sections/showcase/ShowcaseStage";
import { DemoCursor, offersPause, useDemo, useLazyMount, type DemoApi } from "@/lib/demo";
import { SCENES, SCENE_BY_ID, wallpaperCss, type SceneId } from "@/lib/scenes";
import { LiveContext, useSceneFlags } from "@/lib/state";
import type { Gallery } from "@/lib/wallpaperGallery";

/** The loop the demo plays: your desktop, then four Scenes, then back. */
const LOOP: SceneId[] = ["desktop", "focus", "game", "chill", "night"];

/** What the desk shows in each Scene, said in the words on screen. */
const CAPTION: Record<SceneId, string> = {
  desktop: "Your desktop with Kaleo Dock: the dock along the bottom, the Island up top, widgets on the desk. Alt + 0 brings you back here.",
  focus: "Alt + 1, Focus: a calm wallpaper, and the focus timer in the Island and on the desk.",
  game: "Alt + 2, Game: a dark desk, frame rate in the Island, your launchers in the dock, system load on the desk.",
  stream: "Alt + 3, Stream: how long you've been live in the Island, OBS and Twitch first in the dock.",
  chill: "Alt + 4, Chill: warm colours, music in the Island and on the desk, the weather in the dock.",
  night: "Alt + 5, Night: a dim wallpaper, warm glass and a quiet Island until 07:00.",
  code: "Alt + 6, Code: your branch and CPU in the Island, editor and terminal first in the dock.",
  create: "Alt + 7, Create: an export in progress in the Island, Figma and your board first in the dock.",
};

const DWELL = 3400;
const HELLO_MS = 1500;

/**
 * "Your desk, with Kaleo Dock": the wallpaper, the dock, the Island and
 * widgets, one Scene at a time. A scripted cursor presses the Scene keys
 * under the desk; anyone can press them too, and gets the same switch.
 *
 * Light by design: the desk mounts in idle time once it is within a screen of
 * the viewport and sleeps (React Activity) when it is further away. Live
 * readings tick through the shared clock (LiveScope), and the demo stops
 * whenever the desk is off screen or the tab is hidden.
 */
export function ShowcaseSection({ wallpapers = {}, gallery = {} }: { wallpapers?: Partial<Record<SceneId, string>>; gallery?: Gallery }) {
  const { reduced } = useSceneFlags();
  const [frameRef, box] = useStageBox(560);
  const [scene, setScene] = useState<SceneId>("desktop");
  const [hello, setHello] = useState(false);
  const current = useRef(scene);
  // The mountains belong to the hero; the showcase's desktop step shows a light
  // glass painting instead (the desktop's ink is dark), and Stream's is not in the loop.
  const walls = useMemo(() => {
    const w = wallSources(wallpapers, gallery);
    const glass = gallery.glass?.find((p) => !p.hidden && p.tone === "light")?.full;
    return glass ? { ...w, desktop: glass } : w;
  }, [wallpapers, gallery]);

  const [near, mounted, seen] = useLazyMount(frameRef);

  // The Island says which Scene it is for a moment, then shows that Scene's live moment.
  useEffect(() => {
    if (!hello) return;
    const t = window.setTimeout(() => setHello(false), reduced ? 900 : HELLO_MS);
    return () => window.clearTimeout(t);
  }, [hello, scene, reduced]);

  const pick = useCallback((id: SceneId) => {
    current.current = id;
    setScene(id);
    setHello(true);
  }, []);

  const script = useCallback(
    async (api: DemoApi) => {
      await api.wait(DWELL);
      const i = LOOP.indexOf(current.current);
      const next = LOOP[(i + 1) % LOOP.length];
      const ok = await api.click(`key-${next}`, { beat: 700 });
      if (!ok) {
        // The keys under the desk are below the fold: switch the way the app does, with Alt + its number
        // (the Island names the Scene and shows the keys). A covered key is simply skipped.
        const key = document.querySelector(`#showcase [data-demo="key-${next}"]`)?.getBoundingClientRect();
        if (!key || key.top < window.innerHeight) return;
        api.act(() => pick(next), `Alt + ${SCENE_BY_ID[next].key}`);
        await api.wait(900);
      }
      // Show the dock once a loop: glide along it, and it grows under the cursor.
      if (next === "game") {
        await api.wait(500);
        await api.glideOver("dock", { x: 0.08, y: 0.5 }, { x: 0.62, y: 0.5 }, 1500, "dock sweep");
        api.leave();
      }
      await api.rest({ x: 0.58, y: 0.34 });
    },
    [pick],
  );

  // A clean state: nothing to undo, every state here is a Scene. Off the loop, start it over.
  const reset = useCallback(() => {
    setHello(false);
    if (!LOOP.includes(current.current)) {
      current.current = "desktop";
      setScene("desktop");
    }
  }, []);

  // When the script plays is the demo machine's call (src/lib/demo/machine.ts); the button only sends it events.
  const { rootRef, layerRef, status, send } = useDemo({ name: "showcase", ready: mounted && !reduced, script, reset, stageRef: frameRef });
  const showsPause = offersPause(status);

  const s = SCENE_BY_ID[scene];
  const strip = box ? (BAR + DOCK_BOTTOM + 8) * box.scale : 86;

  return (
    <section id="showcase" className={SECTION}>
      {/* Header and desk sit on the site container: one left edge, the full width (see SectionHeader.tsx). */}
      <div>
      <SectionHeader title="Your desk, with Kaleo Dock." sub="One key re-dresses the whole desk: wallpaper, dock, widgets and the Island. Press a Scene under the desk and watch it change." />
      <div ref={rootRef} className="relative">
        <div
          ref={frameRef}
          data-has-dock
          role="group"
          aria-label={`Kaleo Dock on a Windows desktop, ${s.name === "Your desktop" ? "your desktop" : `${s.name} scene`}`}
          className={`relative aspect-[4/5] w-full overflow-hidden rounded-[16px] shadow-[0_30px_70px_-34px_rgb(0_0_0/0.55)] sm:aspect-[16/10] ${DESK_FRAME}`}
          style={{ background: wallpaperCss(SCENE_BY_ID.desktop) }}
        >
          <Activity mode={near ? "visible" : "hidden"}>
            <LiveContext.Provider value={seen}>{mounted && box && <ShowcaseStage box={box} scene={scene} hello={hello} reduced={reduced} walls={walls} />}</LiveContext.Provider>
          </Activity>
          {/* A fixed strip over the desk's dock, so the site's own dock steps aside for it (see useTuck). */}
          <div data-own-dock className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: strip }} aria-hidden />
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <div role="group" aria-label="Scenes" className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            <SceneKey id="desktop" label="Desktop" active={scene === "desktop"} onPick={pick} />
            <span className="mx-1 h-5 w-px bg-[var(--page-line)]" aria-hidden />
            <span className="mr-0.5 hidden text-[13px] font-medium text-[var(--page-ink-2)] md:inline">Alt +</span>
            {SCENES.map((x) => (
              <SceneKey key={x.id} id={x.id} label={x.name} digit={x.key} active={scene === x.id} onPick={pick} />
            ))}
          </div>
          {!reduced && (
            <button
              type="button"
              data-demo-control
              onClick={() => send({ type: showsPause ? "userPause" : "userPlay" })}
              aria-label={showsPause ? "Pause the desk demo" : "Play the desk demo"}
              className="btn-page-ghost grid h-9 w-9 shrink-0 place-items-center rounded-[12px]"
            >
              {showsPause ? <Pause16Filled /> : <Play16Filled />}
            </button>
          )}
        </div>
        <p className="mt-3 min-h-[46px] max-w-[66ch] text-[15.5px] leading-[23px] text-[var(--page-ink)]" aria-live="polite">
          {CAPTION[scene]}
        </p>
        {!reduced && mounted && <DemoCursor layerRef={layerRef} />}
      </div>
      </div>
    </section>
  );
}

/** A Scene key under the desk: Alt + its digit, or Desktop for Alt + 0. */
function SceneKey({ id, label, digit, active, onPick }: { id: SceneId; label: string; digit?: number; active: boolean; onPick: (id: SceneId) => void }) {
  const s = SCENE_BY_ID[id];
  return (
    <button
      type="button"
      data-demo={`key-${id}`}
      onClick={() => onPick(id)}
      aria-pressed={active}
      aria-label={digit ? `${label} scene, Alt + ${digit}` : "Your desktop, Alt + 0"}
      title={digit ? `${label} (Alt + ${digit})` : "Your desktop (Alt + 0)"}
      className={`dm-key flex h-9 min-w-8 items-center justify-center gap-1.5 rounded-[12px] px-2 text-[13px] font-semibold sm:px-2.5 ${active ? "is-on" : ""}`}
      style={{ "--k": s.accent, "--k-ink": s.accentInk } as CSSProperties}
    >
      {digit ? (
        <>
          <span className="tabular-nums">{digit}</span>
          <span className="hidden lg:inline">{label}</span>
        </>
      ) : (
        <>
          <span className="tabular-nums sm:hidden">0</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      )}
    </button>
  );
}
