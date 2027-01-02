"use client";

import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitArrowRight16 } from "@/components/icons/kitset/KitArrowRight16";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import { KitLink16 } from "@/components/icons/kitset/KitLink16";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitSun16 } from "@/components/icons/kitset/KitSun16";
import { AnimatePresence, motion, useMotionValue, animate } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { FrameIcon } from "@/components/widgets/frame/FrameFace";
import { BrandLogo, hasLogo } from "@/components/sections/catalog/BrandLogo";
import { addHref } from "@/components/sections/catalog/addLink";
import { tintStyle } from "@/lib/widgetTint";
import { useDialog } from "./useDialog";
import { BEHAVIOURS, DetailProvider, SLOSH, useDetail } from "@/components/widgets/detail/context";
import { useMedia, useReducedMotion } from "@/lib/state";
import { CATALOG_SIZES, NOT_AFFILIATED, SIZE_LABEL, SIZE_PX, WIDGET_CATALOG, type CatalogSize, type CatalogWidget } from "@/lib/widgetCatalog";
import { WidgetFace } from "./WidgetFace";
import { FaceStateProvider, faceStates } from "@/components/widgets/frame/faceState";
import { SEL_GROUP } from "@/components/ui/Selected";
import { LAUNCHED } from "@/lib/launch";

/** The one sample-data line, everywhere a widget is shown large. */
export const SAMPLE_LINE = `Sample numbers. ${NOT_AFFILIATED}`;

type Tone = "light" | "dark";
type Glass = "clear" | "prism" | "frost" | "solid";
/** Why the other glasses are off for Paused and Done (Design is drawing them). */
const CLEAR_ONLY = "Paused and Done come in Clear for now.";
const GLASSES: [Glass, string][] = [
  ["clear", "Clear"],
  ["prism", "Prism"],
  ["frost", "Frost"],
  ["solid", "Solid"],
];
/** The stage's wallpaper per tone (Figma Detail 1440: the dawn lake on Light, the galaxy on Dark Frost). */
const WALL: Record<Tone, string> = { light: "/sections/widget-detail/light.webp", dark: "/painted/space/06.webp" };
/** Phone stage heights (Figma Detail 390: 264 for M, 424 for L; S keeps its true size). */
const PHONE_STAGE: Record<CatalogSize, number> = { S: 272, M: 264, L: 424 };

/**
 * A segmented switch as a radio group (arrow keys move and pick). `wide` stretches
 * the segments to the row (the phone sheet); `icons` puts a glyph before a label.
 */
function Seg<T extends string>({ value, onChange, opts, label, className = "" }: { value: T; onChange: (v: T) => void; opts: [T, ReactNode, string?, string?][]; label: string; className?: string }) {
  // The 4th item, a reason, turns an option off (its title says why); arrow keys skip it.
  const on = opts.filter(([, , , off]) => !off);
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = on[(on.findIndex(([k]) => k === value) + d + on.length) % on.length][0];
    onChange(next);
    (e.currentTarget.parentElement?.querySelector(`[data-k="${next}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={`wdv-seg ${SEL_GROUP} ${className}`}>
      {opts.map(([k, l, aria, off]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} aria-label={aria} tabIndex={value === k ? 0 : -1} data-k={k} disabled={!!off} title={off} onClick={() => onChange(k)} onKeyDown={key}>
          {l}
        </button>
      ))}
    </div>
  );
}

const SIZE_OPTS = (long: boolean): [CatalogSize, ReactNode, string?][] => CATALOG_SIZES.map((s) => [s, long ? SIZE_LABEL[s] : s, long ? undefined : SIZE_LABEL[s]]);
const TONE_OPTS = (labels: boolean): [Tone, ReactNode, string?][] => [
  [
    "light",
    <>
      <KitSun16 aria-hidden />
      {labels && "Light"}
    </>,
    labels ? undefined : "Light",
  ],
  [
    "dark",
    <>
      <KitMoon16 aria-hidden />
      {labels && "Dark"}
    </>,
    labels ? undefined : "Dark",
  ],
];

/** The widgets most like this one in its category: the most shared tags first, then catalogue order. */
function related(w: CatalogWidget): CatalogWidget[] {
  const mine = new Set(w.tags);
  const peers = WIDGET_CATALOG.filter((x) => x.category === w.category && x.name !== w.name);
  // Tags every widget in the category carries say nothing about likeness.
  const common = new Set(w.tags.filter((t) => peers.every((x) => x.tags.includes(t))));
  const score = (x: CatalogWidget) => x.tags.filter((t) => mine.has(t) && !common.has(t)).length;
  return peers
    .map((x, i) => ({ x, i, s: score(x) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, 3)
    .map((r) => r.x);
}

/**
 * Picks the widget up (Battery, S and M): the tile follows the pointer, the
 * liquid's tilt follows its speed on the slosh spring (at most 18 degrees), and on
 * release the tile springs back to the middle while the liquid settles. With
 * reduced motion the tile follows and returns at once, and the liquid stays level.
 */
function useSloshDrag(enabled: boolean, reduced: boolean) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const d = useDetail();
  const tilt = d.tilt;
  const start = useRef<{ px: number; py: number; id: number } | null>(null);
  const [held, setHeld] = useState(false);
  // Held or springing back: each frame the liquid aims for the tile's speed.
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!moving || !tilt) return;
    let id = 0;
    const step = () => {
      // Moving right, the liquid lags behind: its surface rises at the back (a clockwise turn).
      tilt.set(Math.max(-SLOSH.max, Math.min(SLOSH.max, x.getVelocity() * 0.02)));
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(id);
      tilt.set(0);
    };
  }, [moving, tilt, x]);
  if (!enabled) return { x, y, held: false, handlers: {} };
  const handlers = {
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest(".wdv-ctl")) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      x.stop();
      y.stop();
      start.current = { px: e.clientX - x.get(), py: e.clientY - y.get(), id: e.pointerId };
      setHeld(true);
      setMoving(true);
    },
    onPointerMove: (e: RPointerEvent<HTMLDivElement>) => {
      const s = start.current;
      if (!s || s.id !== e.pointerId) return;
      x.set(e.clientX - s.px);
      y.set(e.clientY - s.py);
    },
    onPointerUp: (e: RPointerEvent<HTMLDivElement>) => {
      if (!start.current || start.current.id !== e.pointerId) return;
      start.current = null;
      setHeld(false);
      if (reduced) {
        x.set(0);
        y.set(0);
        setMoving(false);
        return;
      }
      animate(y, 0, { type: "spring", stiffness: 300, damping: 30 });
      animate(x, 0, {
        type: "spring",
        stiffness: 300,
        damping: 30,
        onComplete: () => setMoving(false),
      });
    },
  };
  return { x, y, held, handlers: { ...handlers, onPointerCancel: handlers.onPointerUp } };
}

/**
 * The widget at its true size on the wallpaper, scaled down uniformly only when
 * the stage is smaller (one factor, never stretched). Centred in the stage above
 * the control bar on desktop, in the whole stage on phones.
 */
function Stage({
  w,
  size,
  tone,
  glass,
  wide,
  reduced,
  controls,
  corner,
  faceState,
  note,
}: {
  w: CatalogWidget;
  size: CatalogSize;
  tone: Tone;
  glass: Glass;
  wide: boolean;
  reduced: boolean;
  controls: ReactNode;
  corner: ReactNode;
  /** The state picked with the State switch, for widgets that have states (faceState.tsx). */
  faceState?: string;
  /** A short line after the scale (why some glass options are off). */
  note?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const px = SIZE_PX[size];
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      // Desktop: 16 clear on each side, the bar's 66 at the bottom. Phone: 23 on the sides (Figma's 90%), 52 above and below for the switches.
      const room = wide ? { w: el.clientWidth - 32, h: el.clientHeight - 66 - 32 } : { w: el.clientWidth - 46, h: el.clientHeight - 104 };
      setFit(Math.max(0.2, Math.min(1, room.w / px.w, room.h / px.h)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [px.w, px.h, wide]);
  const b = BEHAVIOURS[w.name];
  const slosh = useSloshDrag(!!b?.slosh && size !== "L", reduced);
  const pct = Math.round(fit * 100);
  const scale = pct >= 100 ? (wide ? "Actual size at 100% scaling" : "Actual size") : `${pct}% of actual size`;
  return (
    <div ref={box} className="wdv-stage" data-tone={tone} data-size={size} style={{ "--wall": `url(${WALL[tone]})`, height: wide ? undefined : PHONE_STAGE[size] } as CSSProperties}>
      <div className="wdv-center">
        <motion.div className="wdv-item" style={{ width: px.w, height: px.h, scale: fit, x: slosh.x, y: slosh.y }} data-held={slosh.held ? "" : undefined} data-drag={b?.slosh && size !== "L" ? "" : undefined} {...slosh.handlers}>
          <div key={size} className="wpg-card is-static wdv-card" data-size={size} data-tone={tone} data-glass={glass} style={tintStyle(w)}>
            <FaceStateProvider value={faceState}>
              <WidgetFace w={w} size={size} live />
            </FaceStateProvider>
          </div>
        </motion.div>
      </div>
      <p className="wdv-scale">
        {wide && <span className="wdv-scale-dot" aria-hidden />}
        {scale}
        {note && (
          <>
            <span aria-hidden>·</span>
            <span>{note}</span>
          </>
        )}
      </p>
      {corner}
      {controls}
    </div>
  );
}

/**
 * Everything about one widget (Figma, Widgets - Detail 449:24557 and 449:66557):
 * the widget at its true S, M or L size on a wallpaper, with S/M/L, Light/Dark and
 * the glass under it; the category and launch status, the line, what to try, where
 * it lives and what it needs, the services it names, more like it, and what to do
 * next. A centred dialog at 1440, a bottom sheet with a grab handle on phones.
 * Closes with the X, Esc or a click on the dimmed page; focus goes back to the card.
 * The widget works with sample data (../../widgets/detail), and everything resets
 * when it closes or switches widget.
 */
export function WidgetSheet({
  w,
  size,
  onClose,
  returnTo,
  onMore,
  onSwitch,
}: {
  w: CatalogWidget | null;
  size?: CatalogSize;
  onClose: () => void;
  returnTo: RefObject<HTMLElement | null>;
  onMore: (w: CatalogWidget) => void;
  /** Opens another widget's detail in place (More like this). */
  onSwitch?: (w: CatalogWidget) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useDialog(!!w, onClose, panel, returnTo);
  const reduced = useReducedMotion();
  const wide = useMedia("(min-width: 768px)", true);
  const host = useSyncExternalStore(
    noop,
    () => document.querySelector<HTMLElement>(".experience") ?? document.body,
    () => null,
  );
  // Close on a click that starts and ends on the dimmed page (closing on press would let the release click what's underneath).
  const downOutside = useRef(false);
  const onDown = useCallback((e: React.PointerEvent) => {
    downOutside.current = e.target === e.currentTarget;
  }, []);
  const onScrim = useCallback(
    (e: React.MouseEvent) => {
      if (downOutside.current && e.target === e.currentTarget) onClose();
      downOutside.current = false;
    },
    [onClose],
  );
  if (!host) return null;
  // In over 220 ms, out quicker (160 ms); with reduced motion, at once.
  const t = reduced ? { duration: 0 } : { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] as const };
  const out = reduced ? { duration: 0 } : { duration: 0.16, ease: [0.4, 0, 1, 1] as const };
  return createPortal(
    <AnimatePresence>
      {w && (
        <motion.div key="scrim" className="wdv-scrim" onPointerDown={onDown} onClick={onScrim} data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: out }} transition={t}>
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wdv-title"
            tabIndex={-1}
            className="wdv"
            data-lenis-prevent
            initial={wide ? { opacity: 0, scale: 0.98, y: 8 } : { opacity: 0, y: 48 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={wide ? { opacity: 0, scale: 0.98, y: 8, transition: out } : { opacity: 0, y: 48, transition: out }}
            transition={t}
          >
            <SheetBody key={w.name} w={w} start={size ?? w.size} wide={wide} reduced={reduced} onClose={onClose} onMore={onMore} onSwitch={onSwitch} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}

const noop = () => () => {};

function Facts({ w }: { w: CatalogWidget }) {
  return (
    <dl className="wpg-facts wdv-facts">
      <div>
        <dt>
          <KitMonitor16 aria-hidden /> Where it lives
        </dt>
        <dd>{w.lives === "desktop" ? "On the desktop" : w.lives === "dock" ? "In the dock" : "In the dock or on the desktop"}</dd>
      </div>
      <div>
        <dt>
          <KitLink16 aria-hidden /> What it needs
        </dt>
        <dd>{w.needs ?? "Nothing to sign in to"}</dd>
      </div>
    </dl>
  );
}

function Brands({ w }: { w: CatalogWidget }) {
  const brands = (w.brands ?? []).filter(hasLogo);
  return (
    <div className="flex flex-col gap-1">
      {brands.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 t-label text-[var(--kd-ink-secondary)]">
          {brands.map((b) => (
            <span key={b} className="inline-flex items-center gap-1.5">
              <BrandLogo brand={b} className="h-4 w-4" />
              {b}
            </span>
          ))}
        </p>
      )}
      <p className="t-caption text-[var(--kd-ink-secondary)]">{SAMPLE_LINE}</p>
    </div>
  );
}

function Actions({ w, onClose, onMore }: { w: CatalogWidget; onClose: () => void; onMore: (w: CatalogWidget) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {w.launch && w.family ? (
        <Link href={addHref(w.family)} className="wpg-action is-accent t-small font-semibold" aria-label={`Add ${w.name} to the dock on the home page`}>
          <KitAdd16 aria-hidden /> Add to dock
        </Link>
      ) : (
        <span className="wdv-note t-small font-semibold">{w.launch ? (LAUNCHED ? "In the app" : "In the app at launch") : "Coming soon"}</span>
      )}
      <button
        type="button"
        className="wpg-more t-small font-semibold"
        onClick={() => {
          onClose();
          onMore(w);
        }}
      >
        More {w.category.toLowerCase()} widgets <KitArrowRight16 aria-hidden />
      </button>
    </div>
  );
}

function SheetBody({
  w,
  start,
  wide,
  reduced,
  onClose,
  onMore,
  onSwitch,
}: {
  w: CatalogWidget;
  start: CatalogSize;
  wide: boolean;
  reduced: boolean;
  onClose: () => void;
  onMore: (w: CatalogWidget) => void;
  onSwitch?: (w: CatalogWidget) => void;
}) {
  const [size, setSize] = useState<CatalogSize>(start);
  const [tone, setTone] = useState<Tone>("light");
  const [glass, setGlass] = useState<Glass>("clear");
  // Widgets with states (Export progress, Live timer): a State switch; a state Design drew only at
  // some sizes falls back to the first one at the others.
  const states = faceStates(w.name, size);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const faceState = states.some((s) => s.id === picked) ? picked : states[0]?.id;
  // Design has drawn Paused and Done in Clear only so far: those states show Clear, and the other
  // glass options are off with the reason, until Prism, Frost and Solid are in (the pick is kept).
  const clearOnly = !!states.find((s) => s.id === faceState)?.clearOnly;
  const shownGlass: Glass = clearOnly ? "clear" : glass;
  const glassOpts: [Glass, ReactNode, string?, string?][] = GLASSES.map(([k, l]) => [k, l, undefined, clearOnly && k !== "clear" ? CLEAR_ONLY : undefined]);
  const stateSeg = (full: boolean) =>
    states.length > 1 && <Seg<string> value={faceState!} onChange={setPicked} opts={states.map((s) => [s.id, s.label])} label={`${w.name} state`} className={full ? "is-full" : ""} />;
  const b = BEHAVIOURS[w.name];
  const more = useMemo(() => related(w), [w]);

  // Opened in place from More like this, the row that was clicked is gone: focus the close button.
  useEffect(() => {
    const a = document.activeElement;
    if (!a || a === document.body) document.querySelector<HTMLElement>(".wdv [data-autofocus]")?.focus({ preventScroll: true });
  }, []);

  // S, M and L switch size, unless the visitor is typing.
  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select") || t.isContentEditable)) return;
      const k = e.key.toUpperCase();
      if (k === "S" || k === "M" || k === "L") {
        e.preventDefault();
        setSize(k);
      }
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, []);

  const head = (
    <div className="flex items-center gap-2">
      <span className="flex items-center gap-2 t-label font-semibold text-[var(--kd-ink-secondary)]">
        <FrameIcon name={w.name} className="h-4 w-4 shrink-0" />
        {w.category}
      </span>
      <span className={`wpg-status t-caption font-semibold ${w.launch ? "is-launch" : ""}`}>{w.launch ? (LAUNCHED ? "In the app" : "At launch") : "Coming soon"}</span>
    </div>
  );
  const title = (
    <div className="flex flex-col gap-3">
      <h2 id="wdv-title" className="wdv-h2">
        {w.name}
      </h2>
      <p className="wdv-line">{w.line}</p>
    </div>
  );
  const hint = b?.hint ?? "Switches and tabs on the widget work, and its buttons show their pressed state.";

  if (!wide)
    return (
      <DetailProvider name={w.name} reduced={reduced}>
        <span className="wpg-grab" aria-hidden />
        <Stage
          w={w}
          size={size}
          tone={tone}
          glass={shownGlass}
          wide={false}
          reduced={reduced}
          faceState={faceState}
          note={clearOnly ? CLEAR_ONLY : undefined}
          corner={
            <button type="button" onClick={onClose} data-autofocus aria-label="Close" className="wdv-x is-glass">
              <KitClose16 aria-hidden />
            </button>
          }
          controls={<Seg<Tone> value={tone} onChange={setTone} opts={TONE_OPTS(false)} label="Tone" className="is-glass is-tone" />}
        />
        <div className="flex flex-col gap-2">
          {head}
          <h2 id="wdv-title" className="wdv-h2">
            {w.name}
          </h2>
        </div>
        <p className="wdv-line">{w.line}</p>
        <Seg<CatalogSize> value={size} onChange={setSize} opts={SIZE_OPTS(true)} label={`${w.name} size`} className="is-full" />
        <Seg<Glass> value={shownGlass} onChange={setGlass} opts={glassOpts} label="Glass" className="is-full" />
        {stateSeg(true)}
        <p className="t-label text-[var(--kd-ink-secondary)]">{b?.tap ?? "Tap the widget to try it. Nothing here touches your PC."}</p>
        <Facts w={w} />
        <Brands w={w} />
        <div className="h-2" aria-hidden />
        <Actions w={w} onClose={onClose} onMore={onMore} />
      </DetailProvider>
    );

  return (
    <DetailProvider name={w.name} reduced={reduced}>
      <Stage
        w={w}
        size={size}
        tone={tone}
        glass={shownGlass}
        wide
        reduced={reduced}
        faceState={faceState}
        note={clearOnly ? CLEAR_ONLY : undefined}
        corner={null}
        controls={
          <div className="wdv-bar is-glass">
            <Seg<CatalogSize> value={size} onChange={setSize} opts={SIZE_OPTS(false)} label={`${w.name} size`} />
            <Seg<Tone> value={tone} onChange={setTone} opts={TONE_OPTS(true)} label="Tone" />
            <Seg<Glass> value={shownGlass} onChange={setGlass} opts={glassOpts} label="Glass" />
            {stateSeg(false)}
          </div>
        }
      />
      <div className="wdv-info">
        <div className="flex items-center gap-2">
          {head}
          <button type="button" onClick={onClose} data-autofocus aria-label="Close" className="wdv-x ml-auto">
            <KitClose16 aria-hidden />
          </button>
        </div>
        {title}
        <div className="wdv-try">
          <p className="wdv-try-title">Try it here</p>
          <ul>
            <li>{hint}</li>
            <li>Switch size, tone and glass under the widget. Nothing here touches your PC.</li>
            <li>Sample numbers. They reset when you close this.</li>
          </ul>
        </div>
        <Facts w={w} />
        <Brands w={w} />
        {more.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="t-label text-[var(--kd-ink-secondary)]">More like this</p>
            <ul className="wdv-more">
              {more.map((m) => (
                <li key={m.name}>
                  <button type="button" onClick={() => onSwitch?.(m)} disabled={!onSwitch}>
                    <FrameIcon name={m.name} size={20} className="h-5 w-5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{m.name}</span>
                    <span className={`wpg-status t-caption font-semibold ${m.launch ? "is-launch" : ""}`}>{m.launch ? (LAUNCHED ? "In the app" : "At launch") : "Soon"}</span>
                    <KitArrowRight16 aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex-1" aria-hidden />
        <Actions w={w} onClose={onClose} onMore={onMore} />
        <p className="wdv-esc t-caption">
          <kbd>Esc</kbd> or click outside to close. S, M and L keys switch size.
        </p>
      </div>
    </DetailProvider>
  );
}
