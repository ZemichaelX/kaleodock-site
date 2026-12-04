"use client";

import { Airplane20Regular, Battery820Regular, WeatherMoon20Filled, WifiOff20Regular } from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { Panel, volumeGlyph, volumePreset } from "@/components/sections/control/Panel";
import { BatterySaverGlyph, IconSwap, PRESETS, WifiGlyph, type Preset } from "@/components/motion";
import { dimness, summary, warmth } from "@/components/sections/control/model";
import { dispatchCC, useCCState } from "@/components/sections/control/store";
import { AppIcon, StartGlyph } from "@/components/icons";
import { wallpaperCss } from "@/lib/scenes";
import { sectionScene } from "@/lib/sectionWalls";
import { useScene } from "@/lib/state";

const SPRING = { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.9 };
const SNAP = { duration: 0 };
const GLYPH = { width: 18, height: 18 };

const NOTES = [
  { title: "Radios", body: "Wi-Fi, Bluetooth and Airplane mode. Airplane mode turns both radios off and puts them back after." },
  { title: "Sound", body: "Volume, Speakers or Headphones, and a mic mute for when a call starts." },
  { title: "Screen", body: "Brightness, and Night light to warm the screen after dark." },
  { title: "At a glance", body: "The dock shows what is on: a moon for Do not disturb, a leaf for Battery saver." },
];

const POP: Preset = { from: { opacity: 0, scale: 0.6 }, to: { opacity: 0, scale: 0.6 } };
const AT_REST = { opacity: 1, scale: 1, x: 0, rotate: 0 };

/**
 * A glyph that appears in, or leaves, the status cluster, by preset: the
 * plane glides in from the left and out to the right, the moon rotates in.
 * Its slot FLIPs (position only) while the others make room.
 */
function Indicator({ k, dep, reduced, preset = POP, children }: { k: string; dep: string; reduced: boolean; preset?: Preset; children: ReactNode }) {
  return (
    <motion.span
      key={k}
      layout="position"
      layoutDependency={dep}
      className="grid h-[18px] w-[18px] place-items-center"
      initial={preset.from}
      animate={AT_REST}
      exit={reduced ? { opacity: 0, transition: SNAP } : preset.to}
      transition={reduced ? SNAP : SPRING}
    >
      {children}
    </motion.span>
  );
}

export function ControlCenter() {
  const { scene, style, reduced } = useScene();
  // One state with the dock's quick-settings panel (control/store.ts).
  const s = useCCState();
  const dispatch = dispatchCC;
  const [open, setOpen] = useState(false);
  // The panel is in the server HTML with the hidden attribute until it first opens.
  const [opened, setOpened] = useState(false);
  if (open && !opened) setOpened(true);
  const panelId = useId();

  const screenRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const focusOnOpen = useRef(false);
  const autoDone = useRef(false);

  // Opens by itself once, the first time the desktop is mostly in view, so the section is never empty.
  const seen = useInView(screenRef, { amount: 0.6 });
  useEffect(() => {
    if (!seen || autoDone.current) return;
    const t = window.setTimeout(
      () => {
        autoDone.current = true;
        setOpen(true);
      },
      reduced ? 0 : 450,
    );
    return () => window.clearTimeout(t);
  }, [seen, reduced]);

  // Opened by hand: focus moves to the first tile once the panel is there.
  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    firstRef.current?.focus();
  }, [open]);

  const toggle = () => {
    autoDone.current = true;
    focusOnOpen.current = !open;
    setOpen(!open);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !open) return;
    e.preventDefault();
    e.stopPropagation();
    close(true);
  };
  // A click on the wallpaper closes the panel, as on the desktop.
  const onScreenDown = (e: PointerEvent) => {
    if (open && !wrapRef.current?.contains(e.target as Node)) close(false);
  };

  // Only glyphs that come and go change the dock's width; slider moves never re-measure.
  const dep = `${scene.id}${+s.airplane}${+s.dnd}`;
  const T = reduced ? SNAP : SPRING;
  const vol = volumeGlyph(s);
  const wifiOn = s.wifi;
  const panelGlass = style === "solid" ? "is-solid" : "is-frost";

  return (
    <section id="control" className={SECTION}>
      <div className="grid gap-x-14 gap-y-8 [grid-template-areas:'head'_'screen'_'notes'] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'head_screen'_'notes_screen']">
        <SectionHeader
          className="!mb-0 [grid-area:head]"
          title="Control Center."
          sub="Your quick settings, one click from the dock. Everything on this desktop works, so try a few."
        />

        <ul className="divide-y divide-[var(--page-line)] border-y border-[var(--page-line)] [grid-area:notes] lg:self-start">
          {NOTES.map((n) => (
            <li key={n.title} className="grid gap-1 py-4 sm:grid-cols-[132px_1fr] sm:gap-6">
              <h3 className="font-display text-[18px] font-medium leading-[24px] tracking-[-0.01em] text-[var(--page-ink)]">{n.title}</h3>
              <p className="max-w-[58ch] text-[15px] leading-[23px] text-[var(--page-ink-2)]">{n.body}</p>
            </li>
          ))}
        </ul>

        <div className="min-w-0 [grid-area:screen] lg:self-center">
          <div
            ref={screenRef}
            data-has-dock
            className="cc-screen relative h-[520px] w-full overflow-hidden rounded-[16px] sm:h-[540px] lg:h-[560px] min-[100rem]:h-[600px]"
            style={{ background: wallpaperCss(sectionScene(scene, "control")) }}
            onPointerDown={onScreenDown}
          >
            <div className="absolute inset-x-0 bottom-3 flex justify-center px-3 sm:bottom-[22px]">
              <div ref={wrapRef} className="relative" onKeyDown={onKey}>
                {/* The scene's own dock. Its glass FLIPs (transform only) when a glyph comes or goes. */}
                <div data-own-dock className="relative flex h-12 items-center gap-1 px-1.5 sm:h-14 sm:gap-1.5 sm:px-2">
                  <motion.span layout layoutDependency={dep} transition={T} className="demo-glass is-clear absolute inset-0 block" style={{ borderRadius: 16 }} aria-hidden />
                  <motion.span layout="position" layoutDependency={dep} transition={T} className="relative grid h-9 w-9 place-items-center sm:h-10 sm:w-10" aria-hidden>
                    <StartGlyph size={22} />
                  </motion.span>
                  <motion.span layout="position" layoutDependency={dep} transition={T} className="relative mx-0.5 h-6 w-px bg-[var(--ink-4)]" aria-hidden />
                  {scene.apps.map((a, n) => (
                    <motion.span
                      key={a}
                      layout="position"
                      layoutDependency={dep}
                      transition={T}
                      className={`relative h-9 w-9 place-items-center sm:h-10 sm:w-10 ${n >= 3 ? "hidden sm:grid" : "grid"}`}
                      aria-hidden
                    >
                      <AppIcon app={a} size={28} />
                    </motion.span>
                  ))}
                  <motion.span layout="position" layoutDependency={dep} transition={T} className="relative mx-0.5 h-6 w-px bg-[var(--ink-4)]" aria-hidden />

                  <motion.button
                    ref={buttonRef}
                    type="button"
                    layout="position"
                    layoutDependency={dep}
                    transition={T}
                    onClick={toggle}
                    aria-expanded={open}
                    aria-controls={panelId}
                    aria-label={summary(s)}
                    className="cc-status relative grid h-9 rounded-[12px] text-[var(--ink)] sm:h-10"
                    data-open={open ? "" : undefined}
                  >
                    <motion.span layout layoutDependency={dep} transition={T} className="cc-status-bg absolute inset-0 block" style={{ borderRadius: 12 }} aria-hidden />
                    <span className="relative flex items-center gap-2 px-2.5" aria-hidden>
                      <AnimatePresence initial={false} mode="popLayout">
                        {s.airplane && (
                          <Indicator key="air" k="air" dep={dep} reduced={reduced} preset={PRESETS.glide}>
                            <Airplane20Regular style={GLYPH} />
                          </Indicator>
                        )}
                        <Indicator key="wifi" k="wifi" dep={dep} reduced={reduced}>
                          {/* Wi-Fi coming back fills its bars one by one. */}
                          <IconSwap k={wifiOn ? "on" : "off"} size={18}>
                            {wifiOn ? <WifiGlyph on variant="regular" size={18} appear /> : <WifiOff20Regular style={GLYPH} />}
                          </IconSwap>
                        </Indicator>
                        <Indicator key="vol" k="vol" dep={dep} reduced={reduced}>
                          <IconSwap k={vol.key} preset={volumePreset(vol.key)} size={18}>
                            <vol.Icon style={GLYPH} />
                          </IconSwap>
                        </Indicator>
                        <Indicator key="bat" k="bat" dep={dep} reduced={reduced}>
                          {/* Battery saver grows its leaf. */}
                          <IconSwap k={s.saver ? "saver" : "bat"} size={18}>
                            {s.saver ? <BatterySaverGlyph on variant="regular" size={18} appear /> : <Battery820Regular style={GLYPH} />}
                          </IconSwap>
                        </Indicator>
                        {s.dnd && (
                          <Indicator key="dnd" k="dnd" dep={dep} reduced={reduced} preset={PRESETS.rotate}>
                            <WeatherMoon20Filled style={GLYPH} />
                          </Indicator>
                        )}
                      </AnimatePresence>
                    </span>
                  </motion.button>
                </div>

                {/*
                  The panel rises from the dock, above the status glyphs. It is
                  rendered with the section and only shown or hidden, so opening
                  it (by hand or the first time it scrolls in) mounts nothing:
                  CSS moves opacity and transform, and visibility hides it.
                  Until its first open it also carries the hidden attribute, so
                  the server HTML never shows it, with or without JS.
                */}
                <div
                  id={panelId}
                  role="dialog"
                  aria-label="Control Center"
                  hidden={!opened}
                  inert={!open}
                  data-open={open ? "" : undefined}
                  className={`cc-panel demo-glass ${panelGlass} absolute bottom-[calc(100%+10px)]`}
                  style={{ borderRadius: 16 }}
                >
                  <Panel s={s} dispatch={dispatch} firstRef={firstRef} />
                </div>
              </div>
            </div>

            {/* Night light and brightness act on the whole screen, as plain overlays. */}
            <span className="cc-overlay pointer-events-none absolute inset-0 block bg-[#FF9440]" style={{ opacity: warmth(s) }} aria-hidden />
            <span className="cc-overlay pointer-events-none absolute inset-0 block bg-[#08090B]" style={{ opacity: dimness(s) }} aria-hidden />
          </div>
        </div>
      </div>
    </section>
  );
}
