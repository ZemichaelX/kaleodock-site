"use client";

/**
 * The Scene desk in "Seven moods. One key." (Figma component set "Scenes desk",
 * 142:5808): one desk per Scene, its glass wallpaper, the Island in the Scene's
 * moment, the alert pill where the Scene holds alerts, four widgets (M and two S
 * on the left, L on the right) and the dock. Device=Phone (358 x 520) drops the
 * pill and the L widget. Round 24b: the dock is the hero's (dock/DockFace), so the
 * phone desk shows the hero's phone dock.
 *
 * Its own chunk (MoodsSection loads it as the section comes near). Round 25: the frame
 * is always at the desk's aspect (16:9, 358:520 on phones), sized in CSS to the stage's
 * room (moods.css). The desk is drawn at the frame's size from its design width up (1024,
 * 358 on phones), anchored like a desktop (the widgets on the right, the Island centred,
 * the dock along the bottom edge), and narrower frames draw it at the design width and
 * scale it down by transform, so the dock is always inside the frame. All glass is CSS:
 * the WebGL panes belong to the hero.
 */

import { AnimatePresence, motion } from "framer-motion";
import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { IslandBig } from "@/components/hero/Island";
import { IslandShell } from "@/components/kit/IslandShell";
import { DockFace } from "@/components/dock/DockFace";
import { SCENE_BY_ID } from "@/lib/scenes";
import type { DockItem } from "@/lib/dockSetup";
import { preloadWalls } from "@/components/sections/showcase/deskKit";
import { MOOD_IDS, MOOD_PILL, MOOD_TONE, moodTone, moodVars, moodWall, moodWallId, type MoodId } from "./tone";
import { DeskWallImg } from "@/components/sections/wallpapers/DeskWallImg";
import { legUnder } from "@/lib/deskLegibility";
import * as W from "./widgets";

/** Each Scene's four widgets: M, S, S (left column) and L (right). */
const DESK: Record<MoodId, [() => ReactNode, () => ReactNode, () => ReactNode, () => ReactNode]> = {
  focus: [W.FocusM, W.TodosS, W.NoteS, W.CalendarL],
  game: [W.NowPlayingM, W.BatteryS, W.NoteS, W.CpuL],
  stream: [W.ClockM, W.NetworkS, W.TimerS, W.CpuL],
  chill: [W.WeatherM, W.HeadphonesS, W.ScreenTimeS, W.NowPlayingL],
  night: [W.ClockM, W.KeepAwakeS, W.BatteryS, W.WeatherL],
  code: [W.PullRequestsM, W.DevServersS, W.CiS, W.CpuL],
  create: [W.NowPlayingM, W.ColourS, W.FocusS, W.ClipboardL],
};


/**
 * Design widths: the phone desk is 358 (Figma). The desktop desk is 1280 x 720 in
 * Figma; it is anchored (widgets right, Island and dock centred), so it holds from
 * 1024 up and lays out at real size there; narrower frames draw it at 1024, scaled.
 */
const DESK_MIN = 1024;
const PHONE_W = 358;

const EASE = [0.2, 0.8, 0.2, 1] as const;

type Box = { w: number; h: number; scale: number };

function useBox(minW: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The frame's size from the observer's own entry: no layout read, on a Scene switch or ever.
    const ro = new ResizeObserver(([e]) => {
      const fw = Math.round(e.contentRect.width);
      const fh = Math.round(e.contentRect.height);
      if (!fw || !fh) return;
      const w = Math.max(fw, minW);
      const scale = fw / w;
      const h = Math.round(fh / scale);
      setBox((b) => (b && b.w === w && b.h === h && Math.abs(b.scale - scale) < 0.001 ? b : { w, h, scale }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [minW]);
  return [ref, box] as const;
}

/**
 * The wallpaper, crossfading on a Scene change. KD-503: `onHalf(id)` runs in the frame the new
 * wallpaper is painted half or more (its layer's opacity, over the last one held whole until then),
 * or when its fade ends (a cut, reduced motion), so what sits on it can change its ink with it.
 */
function Wall({ id, reduced, onHalf }: { id: MoodId; reduced: boolean; onHalf: (id: MoodId) => void }) {
  return (
    <div className="absolute inset-0 isolate" aria-hidden>
      <AnimatePresence initial={false}>
        <motion.div
          key={id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: reduced ? 0 : 0.6, ease: EASE } }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2, delay: reduced ? 0 : 0.6 } }}
          onUpdate={(v) => {
            if (Number(v.opacity) >= 0.5) onHalf(id);
          }}
          onAnimationComplete={() => onHalf(id)}
        >
          <DeskWallImg id={moodWallId(id)} eager className="absolute inset-0 h-full w-full" />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/**
 * The Island: clear glass, 44 tall, hugging the Scene's moment (round 15: the
 * shared 3-slice shell, kit/IslandShell, in the desk's md glass).
 */
function DeskIsland({ id, reduced }: { id: MoodId; reduced: boolean }) {
  return (
    <IslandShell momentKey={id} reduced={reduced} skin="md" className={`island-big md-island ${moodTone(id)}`} style={moodVars(id)}>
      <IslandBig scene={id} />
    </IslandShell>
  );
}

/**
 * Round 24b (C): the dock is the hero's, drawn for this Scene (dock/DockFace): its own
 * apps and widgets from its default dock, laid out for the desk's width as the hero lays
 * itself out for a screen that wide, in the ink the wallpaper behind it calls for.
 * It stays mounted across a Scene switch (outside the content's crossfade, which would
 * mount a second dock), and takes the new Scene in a render of its own, after the desk's.
 * KD-503 (CI on 507e2c8, 390 light, the timer 2.62:1): in the frame the new wallpaper under it
 * is painted half (Wall, onHalf), not at the switch: there the new Scene's ink sat on the last
 * Scene's wallpaper for the fade's first ~100 ms (dark ink on Stream's dark brown, the new
 * wallpaper at 16%).
 */
const DeskDock = memo(function DeskDock({ id, width }: { id: MoodId; width: number }) {
  return <DockFace scene={id} items={DESK_DOCK[id]} phoneTiles={1} width={width} ink={MOOD_TONE[id].tone === "light" ? "dark" : "light"} style={moodVars(id)} />;
});

/**
 * Round 42 (owner): the desk's dock is Figma's Scenes desk (142:5808): the Scene's own apps
 * and its two tiles, in that order, not the hero's wider default dock. Phones keep what fits.
 */
const DESK_DOCK = Object.fromEntries(
  MOOD_IDS.map((id) => {
    const s = SCENE_BY_ID[id];
    return [id, [...s.apps.map((a) => ({ k: "app" as const, id: a })), ...s.widgets.map((w) => ({ k: "widget" as const, id: w }))] as DockItem[]];
  }),
) as Record<MoodId, DockItem[]>;

/** Everything on one Scene's desk but the wallpaper and the Island. */
function DeskContent({ id, phone }: { id: MoodId; phone: boolean }) {
  const [Mw, S1, S2, L] = DESK[id];
  const pill = MOOD_PILL[id];
  const tone = moodTone(id);
  if (phone)
    return (
      <>
        <div className={`absolute left-1/2 top-[76px] flex -translate-x-1/2 flex-col gap-4 ${tone}`} style={moodVars(id)}>
          <Mw />
          <div className="flex gap-4">
            <S1 />
            <S2 />
          </div>
        </div>
      </>
    );
  return (
    <>
      {pill && (
        <div className="absolute left-[39px] top-[95px]" style={moodVars(id)}>
          <W.AlertPill accent="#FF9B82">{pill}</W.AlertPill>
        </div>
      )}
      <div className={`absolute right-[41px] top-[95px] flex gap-4 ${tone}`} style={moodVars(id)}>
        <div className="flex flex-col gap-4">
          <Mw />
          <div className="flex gap-4">
            <S1 />
            <S2 />
          </div>
        </div>
        <L />
      </div>
    </>
  );
}

/**
 * Round 32 (owner): one protection system on the Scene desks too. A widget whose patch of this
 * Scene's wallpaper is mixed (part light, part dark), or of the other tone, takes the guard
 * (data-tone-mix, as on the hero): at 1366 x 768 the Game desk puts a blade's glow behind the
 * Battery widget's title (4.03:1 on clear glass). Read from the file the desk shows
 * (deskLegibility.ts) as the Scene is picked, before its widgets fade in (they start 120 ms
 * later, at opacity 0), so the protection is there first; again when the desk changes size.
 */
function useWidgetGuard(ref: { current: HTMLDivElement | null }, id: MoodId, size: string, settled: number) {
  useEffect(() => {
    let off = false;
    const run = async () => {
      const el = ref.current;
      const img = el ? [...el.querySelectorAll("img")].find((i) => (i.currentSrc || i.src).includes(`/${moodWallId(id)}/`)) : null;
      if (!el || !img) return;
      const ink = MOOD_TONE[id].tone === "dark" ? "light" : "dark";
      for (const w of el.querySelectorAll<HTMLElement>(".md-w")) {
        const leg = await legUnder(img, [w.getBoundingClientRect()]);
        if (off) return;
        if (leg && (leg.mixed || leg.ink !== ink)) w.setAttribute("data-tone-mix", "");
        else w.removeAttribute("data-tone-mix");
      }
    };
    // After the frame that paints the Scene's widgets (still at opacity 0): a task after it, so
    // the read finds a clean layout and forces none (round 17d); once more when their entrance
    // has placed them (they rise 10 px).
    let t0 = 0;
    const raf = requestAnimationFrame(() => {
      t0 = window.setTimeout(() => void run(), 0);
    });
    const t = window.setTimeout(() => void run(), 700);
    return () => {
      off = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(t0);
      window.clearTimeout(t);
    };
  }, [ref, id, size, settled]);
}

export function MoodsDesk({ id, phone, reduced }: { id: MoodId; phone: boolean; reduced: boolean }) {
  const [ref, box] = useBox(phone ? PHONE_W : DESK_MIN);
  // KD-503: the dock's Scene (its ink with it) changes in the frame the new wallpaper is painted
  // half, rendered there (flushSync) so that frame paints it. A Scene passed over before its
  // wallpaper got that far never reaches the dock.
  const [dockId, setDockId] = useState(id);
  const latest = useRef(id);
  const shown = useRef(id);
  useEffect(() => {
    latest.current = id;
  }, [id]);
  const onHalf = useCallback((wall: MoodId) => {
    if (wall !== latest.current || wall === shown.current) return;
    shown.current = wall;
    flushSync(() => setDockId(wall));
  }, []);
  // Once more when the widgets' entrance has really ended (the 700 ms read above can land
  // before it on a busy main thread).
  const [settled, setSettled] = useState(0);
  useWidgetGuard(ref, id, box ? `${box.w}x${box.h}x${box.scale}` : "", settled);

  // The other Scenes' wallpapers decode in idle time, so a switch never waits on one.
  useEffect(() => preloadWalls(MOOD_IDS.map(moodWall)), []);

  return (
    <div ref={ref} className="md-desk absolute inset-0 overflow-hidden" data-tone={MOOD_TONE[id].tone}>
      <Wall id={id} reduced={reduced} onHalf={onHalf} />
      {box && (
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: box.w, height: box.h, transform: box.scale < 0.999 ? `scale(${box.scale})` : undefined }}
        >
          <div className="absolute inset-x-0 flex justify-center" style={{ top: phone ? 16 : 23 }}>
            <DeskIsland id={id} reduced={reduced} />
          </div>
          <AnimatePresence initial={false}>
            <motion.div
              key={id}
              className="absolute inset-0"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.12, ease: EASE } }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2 } }}
              onAnimationComplete={() => setSettled((n) => n + 1)}
            >
              <DeskContent id={id} phone={phone} />
            </motion.div>
          </AnimatePresence>
          <DeskDock id={dockId} width={box.w} />
        </div>
      )}
    </div>
  );
}
