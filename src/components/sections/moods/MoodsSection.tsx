"use client";

import { KitApps16 } from "@/components/icons/kitset/KitApps16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { motion, motionValue, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type ComponentType, type Ref } from "react";
import { ScrollRow } from "@/components/kit/ScrollRow";
import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { SECTION_DARK, SectionHeader } from "@/components/sections/SectionHeader";
import { warmSceneWall } from "@/lib/heroWalls";
import { SCENES } from "@/lib/scenes";
import { sectionScene } from "@/lib/sectionWalls";
import { SampleClock, useIsActiveScene, useMedia, useScene, useSceneFlags } from "@/lib/state";
import { MoodKeys } from "./MoodKeys";
import { MOOD_ON_DARK, moodName, moodThumb, moodThumbAvif, moodWallId, type MoodId } from "./tone";
import { DeskWallImg } from "@/components/sections/wallpapers/DeskWallImg";
import { ThumbImg } from "@/components/sections/wallpapers/ThumbImg";
import { wallpaperCss, SCENE_BY_ID } from "@/lib/scenes";
import "./moods.css";

/** The section's copy (Figma 123:185 / 127:1188). The lead is shorter on phones. */
export const moodsCopy = {
  title: "Change the whole desk with one key",
  lead: "A Scene sets the wallpaper, the dock, the widgets, the accent colour and Do not disturb together. Set any of them to switch on by app or by time.",
  leadPhone: "A Scene sets the wallpaper, the dock, the widgets, the accent colour and Do not disturb together.",
};

const DONE = motionValue(1);

type DeskProps = { id: MoodId; phone: boolean; reduced: boolean };
let DeskChunk: ComponentType<DeskProps> | null = null;
const loadDesk = () =>
  import("./MoodsDesk").then((m) => {
    DeskChunk = m.MoodsDesk;
    return m.MoodsDesk;
  });

/**
 * A Scene card (Figma "Scene key" 121:139 on the dark page): the Scene's ribbons
 * wallpaper with its "Alt N" chip, the name under it. The Scene on the desk wears
 * a 2.5px ring and its name in the accent. A click switches the Scene, page-wide,
 * as Alt + its number does. On short screens the same card is a compact chip (moods.css):
 * a small thumbnail, the name and its key.
 */
function SceneCard({ s, i, shown, progress }: { s: (typeof SCENES)[number]; i: number; shown: boolean; progress?: MotionValue<number> }) {
  const { setScene, demo } = useSceneFlags();
  const active = useIsActiveScene(s.id);
  const p = progress ?? DONE;
  const y = useTransform(p, [0.3 + i * 0.04, 0.75 + i * 0.025], [32, 0]);
  const opacity = useTransform(p, [0.3 + i * 0.04, 0.65 + i * 0.025], [0, 1]);
  const id = s.id as MoodId;
  return (
    <motion.li className="md-card-li shrink-0" style={progress ? { y, opacity } : undefined}>
      <button
        type="button"
        onClick={() => setScene(s.id)}
        // Phone visitor pass (24 Dec): on a phone these cards are the Scene keys (the hero has none
        // there), so a touch starts the Scene's file, as pointing at a hero key does (heroWalls.ts).
        onPointerEnter={() => warmSceneWall(s.id)}
        onFocus={() => warmSceneWall(s.id)}
        aria-pressed={active}
        className={`md-card group relative flex w-full flex-col gap-2.5 text-left ${shown ? "is-on" : ""}`}
        style={{ ["--card-accent" as string]: MOOD_ON_DARK[id] }}
      >
        <span className="md-card-img relative block w-full overflow-hidden rounded-[14px]">
          <ThumbImg src={moodThumb(id)} avif={moodThumbAvif(id)} alt="" width={480} height={300} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
          <span className="md-card-kbd absolute flex items-center gap-1 rounded-[8px] px-2 py-1" data-tone="dark" aria-hidden>
            <span className="t-caption text-[var(--ink-2)]">Alt</span>
            <span className="t-title text-[var(--ink)]">{s.key}</span>
          </span>
        </span>
        <span className="md-card-name font-display text-[18px] font-semibold leading-[22px] tracking-[-0.01em]">{s.name}</span>
        {/* The name reads from the card's own text ("Focus") plus this line, so it holds what's on screen (WCAG 2.5.3). */}
        {/* The card is `relative` so this absolute line stays inside the scrolling row (else it widened phones to 904px). */}
        <span className="sr-only">{demo ? " scene" : ` scene, Alt + ${s.key}`}</span>
        <span className="md-card-key t-caption tabular-nums" aria-hidden>
          {s.key}
        </span>
      </button>
    </motion.li>
  );
}

/**
 * The desk's frame: 16:9 from 640 up, the phone desk's 358:520 below, as large as the
 * stage's room under the selector allows (moods.css, all CSS: nothing measures it).
 */
function DeskFrame({ id, phone, reduced }: DeskProps) {
  const box = useRef<HTMLDivElement>(null);
  const [Desk, setDesk] = useState<ComponentType<DeskProps> | null>(() => DeskChunk);
  useEffect(() => {
    if (Desk) return;
    const el = box.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        void loadDesk().then((C) => alive && setDesk(() => C));
      },
      { rootMargin: "150% 0px 150% 0px" },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [Desk]);
  return (
    <div
      ref={box}
      className="md-frame relative shrink-0 overflow-hidden rounded-[20px] sm:rounded-[28px]"
      // Round 25c: a picture of a desk in the dark section; under the nav it is light and dark at
      // once, so the nav takes its Light guard here (lib/navBand.ts "mixed").
      data-band="mixed"
      style={{ background: wallpaperCss(SCENE_BY_ID[id], "blur") }}
      role="img"
      aria-label={`The ${moodName(id)} Scene's desk: its wallpaper, the Island, widgets and dock`}
    >
      {Desk ? (
        <LiveScope margin="40%">
          <Desk id={id} phone={phone} reduced={reduced} />
        </LiveScope>
      ) : (
        // Until the desk's code is in: the Scene's wallpaper, so the frame never shows empty.
        <DeskWallImg id={moodWallId(id)} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  );
}

/**
 * "Seven moods. One key." (Figma 123:185 at 1440, 127:1188 at 390): the header
 * with the Scene keys on the right, then the stage (seven Scene cards and the Scene's
 * desk, one viewport tall below the nav, so the whole desk and its dock fit the screen),
 * and a footer line with how Scenes switch on their own. The desk follows the Scene
 * picked anywhere (the cards, the keys, Alt + 1 to 7); with no Scene on (Alt + 0)
 * it shows its own, Game, as the Figma frame does.
 */
export function MoodsSection({ progress, sectionRef }: { progress?: MotionValue<number>; sectionRef?: Ref<HTMLElement> }) {
  const { scene, reduced } = useScene();
  const shown = sectionScene(scene, "moods").id as MoodId;
  const wide = useMedia("(min-width: 1024px)");
  const phone = !useMedia("(min-width: 640px)", true);
  // KD-467: a picture below the hero keeps the sample moment, though desktop mounts it in the hero's tree.
  return (
    <SampleClock>
    <section id="scenes" ref={sectionRef} className={`relative ${SECTION_DARK}`} data-tone="dark" aria-labelledby="scenes-title">
      <SectionHeader
        id="scenes-title"
        className="md-head"
        wide
        title={moodsCopy.title}
        sub={
          <>
            <span className="md:hidden">{moodsCopy.leadPhone}</span>
            <span className="max-md:hidden">{moodsCopy.lead}</span>
          </>
        }
        aside={wide ? <MoodKeys shown={shown} /> : undefined}
      />
      {/* Round 25: the stage, one viewport tall below the nav: the selector, then the desk fitted to the rest (moods.css). */}
      <div className="md-stage">
        <ScrollRow
          as="ul"
          label="Scenes"
          items="Scenes"
          active={shown}
          className="md-cards-row -mx-[var(--site-pad)] lg:mx-0"
          rowClassName="md-cards gap-3 px-[var(--site-pad)] pb-1 lg:grid lg:grid-cols-7 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0"
          // Round 25c: a row of wallpaper pictures in the dark section: "mixed" for the nav (Light).
          rowProps={{ "data-band": "mixed" }}
        >
          {SCENES.map((s, i) => (
            <SceneCard key={s.id} s={s} i={i} shown={s.id === shown} progress={progress} />
          ))}
        </ScrollRow>
        <div className="md-desk-area">
          <DeskFrame id={shown} phone={phone} reduced={reduced} />
        </div>
      </div>
      <div className="md-foot mt-6 flex flex-col gap-4 md:mt-10 lg:flex-row lg:items-center lg:justify-between">
        <p className="t-small text-[var(--page-ink-2)] md:text-[16px] md:leading-6">
          <span className="md:hidden">Alt and a number switch the whole desk. Tap a Scene above to preview it here.</span>
          <span className="max-md:hidden">Alt and a number switch the whole desk. Alt + 0 brings your plain desktop back.</span>
        </p>
        <span className="flex shrink-0 gap-2 whitespace-nowrap max-md:hidden">
          <span className="md-pill t-label flex items-center gap-1.5 rounded-full py-1.5 pl-2.5 pr-3">
            <KitApps16 style={{ width: 16, height: 16 }} aria-hidden />
            Switches by app
          </span>
          <span className="md-pill t-label flex items-center gap-1.5 rounded-full py-1.5 pl-2.5 pr-3">
            <KitClock16 style={{ width: 16, height: 16 }} aria-hidden />
            Switches by time
          </span>
        </span>
      </div>
    </section>
    </SampleClock>
  );
}
