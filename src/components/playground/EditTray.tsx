"use client";

import { TRAY_GAP, editLift, setTrayHeight, trayHeightMv } from "@/lib/trayHeight";
import { ArrowCounterclockwise16Regular, Checkmark16Regular, Copy16Regular } from "@fluentui/react-icons";
import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AppIcon } from "@/components/icons";
import { WIDGET_NAMES, WidgetTile } from "@/components/widgets/Widgets";
import { DOCK_SIZES, TRAY_APPS, TRAY_WIDGETS, applyDecoded, decodeSetup, dock, encodeSetup, getSetup, layoutOf, useSetup, type DockItem, type DockSize, type Edge } from "@/lib/dockSetup";
import { beginDrag, edit, useEdit, zones } from "@/lib/editMode";
import { ALL_SCENES, APP_LABELS, GLASS_STYLES, wallpaperCss } from "@/lib/scenes";
import { useMedia, useScene } from "@/lib/state";
import { applyDrop, itemName } from "./drop";

/* ---------- Small controls ---------- */

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <span id={id} className="text-[12px] font-medium text-[var(--tray-ink-2)]">
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="seg flex rounded-[12px] p-0.5">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            title={o.title}
            aria-label={o.title}
            onClick={() => onChange(o.id)}
            className={`relative flex h-7 min-w-[34px] items-center justify-center rounded-[8px] px-2 text-[12px] font-semibold transition-colors ${
              value === o.id ? "text-[var(--accent-ink)]" : "text-[var(--tray-ink)] hover:bg-[var(--tray-chip)]"
            }`}
          >
            {value === o.id && <motion.span layoutId={`${id}-on`} className="absolute inset-0 rounded-[8px] bg-[var(--accent)]" transition={{ type: "spring", stiffness: 480, damping: 36 }} />}
            <span className="relative flex items-center">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** A tiny screen with the dock drawn on one edge. */
/**
 * Where the dock sits, as three mini screens: a monitor outline with a small
 * filled bar on the bottom, left or right edge. No top: the Island lives there.
 */
function EdgePicker({ value, onChange }: { value: Edge; onChange: (e: Edge) => void }) {
  const id = useId();
  const options: { id: Edge; title: string }[] = [
    { id: "bottom", title: "Bottom" },
    { id: "left", title: "Left" },
    { id: "right", title: "Right" },
  ];
  return (
    <div className="flex items-center justify-between gap-3">
      <span id={id} className="text-[12px] font-medium text-[var(--tray-ink-2)]">
        Edge
      </span>
      <div role="radiogroup" aria-labelledby={id} className="flex gap-1.5">
        {options.map((o) => {
          const on = value === o.id;
          const bar = o.id === "bottom" ? { x: 12, y: 21.5, width: 20, height: 3 } : o.id === "left" ? { x: 5, y: 7, width: 3, height: 13 } : { x: 36, y: 7, width: 3, height: 13 };
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`Dock on the ${o.title.toLowerCase()} edge`}
              title={o.title}
              onClick={() => onChange(o.id)}
              className={`edge-screen grid h-10 w-[52px] place-items-center rounded-[8px] ${on ? "is-on" : ""}`}
            >
              <svg width="44" height="32" viewBox="0 0 44 32" aria-hidden>
                {/* Screen, then a small stand */}
                <rect className="edge-frame" x="1.5" y="1.5" width="41" height="26" rx="3" />
                <rect className="edge-stand" x="18" y="28.5" width="8" height="2" rx="1" />
                <rect className="edge-bar" {...bar} rx="1.5" />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Tray tiles ---------- */

function TrayTile({ item, inDock, touch, children, label, index }: { item: DockItem; inDock: boolean; touch: boolean; children: ReactNode; label: string; index: number }) {
  const { reduced } = useScene();
  const { scene } = useScene();
  const name = itemName(item);
  const add = (where: "dock" | "desktop") => {
    if (where === "desktop" && item.k === "widget") {
      const d = zones.desktop?.getBoundingClientRect();
      const n = layoutOf(getSetup(), scene.id).overlays.length;
      dock.addOverlay(scene.id, item.id, (d ? d.width / 2 - 176 : 120) + n * 24, 120 + n * 24, "M");
      edit.say(`${WIDGET_NAMES[item.id]} is on the desktop.`);
      return;
    }
    const r = dock.insert(scene.id, item);
    edit.say(r === "ok" ? `Added ${name}.` : r === "duplicate" ? `${name} is already in the dock.` : "The dock holds up to 4 widgets.");
  };
  return (
    <motion.button
      variants={reduced ? undefined : TILE_IN}
      custom={index}
      type="button"
      aria-label={`${name}${inDock ? ", in the dock" : ""}. ${item.k === "widget" && !touch ? "Enter adds it to the dock, Shift and Enter puts it on the desktop." : "Adds it to the dock."}`}
      aria-disabled={inDock}
      className={`tray-tile group relative flex min-h-[76px] shrink-0 touch-none flex-col items-center justify-center gap-1.5 rounded-[12px] px-1 pb-2 pt-2.5 ${inDock ? "is-in" : ""} ${inDock && item.k === "widget" ? "can-drag" : ""}`}
      onPointerDown={(e) => {
        // Apps live in the dock once; a widget can also go on the desktop.
        if (touch || (inDock && item.k === "app")) return;
        beginDrag(e, { from: "tray", item }, { onDrop: (t, x, y) => applyDrop(scene.id, { from: "tray", item }, t, x, y), onTap: () => !inDock && add("dock") });
      }}
      onClick={(e) => {
        // Taps on touch screens and keyboard presses (detail 0) add the item.
        if (inDock) return;
        if (touch || e.detail === 0) add("dock");
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.shiftKey && item.k === "widget") {
          e.preventDefault();
          add("desktop");
        }
      }}
    >
      <span className="tray-glyph">{children}</span>
      <span className="line-clamp-2 max-w-full px-0.5 text-center text-[11.5px] font-medium leading-[13px] text-[var(--tray-ink-2)]">{label}</span>
      {inDock && (
        <span className="tray-check absolute right-1.5 top-1.5 grid h-[18px] w-[18px] place-items-center rounded-full" aria-hidden>
          <Checkmark16Regular style={{ width: 11, height: 11 }} />
        </span>
      )}
    </motion.button>
  );
}

/* The tray rises after the dock lifts; its tiles follow in a quick stagger. */
/*
 * The tray rises from just below the screen with the same spring the dock uses
 * to lift, starting at the same moment, so the two move as one panel; on Done
 * they go back down together. Transform and opacity only.
 */
const TRAY_IN = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.016, delayChildren: 0.12 } },
};

const TILE_IN = {
  hidden: { opacity: 0, y: 10, scale: 0.92 },
  shown: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 420, damping: 28 } },
  gone: { opacity: 0, transition: { duration: 0.1 } },
};

function TrayLabel({ title, note, className = "" }: { title: string; note?: string; className?: string }) {
  return (
    <div className={`flex items-baseline gap-2 ${className}`}>
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--tray-ink-2)]">{title}</h3>
      {note && <span className="text-[11.5px] text-[var(--tray-ink-3)]">{note}</span>}
    </div>
  );
}

/* ---------- Setup code ---------- */

function SetupCode() {
  const { scene, style, setScene, setStyle } = useScene();
  const setup = useSetup();
  const code = encodeSetup(scene.id, style, setup);
  const [copied, setCopied] = useState(false);
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");
  const inputId = useId();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard blocked: the code is on screen to copy by hand.
    }
    setCopied(true);
    edit.say("Setup code copied.");
    window.setTimeout(() => setCopied(false), 1600);
  };
  const load = () => {
    const d = decodeSetup(paste);
    if (!d) {
      setError("That code doesn't look right. It starts with KD1.");
      return;
    }
    setError("");
    applyDecoded(d);
    setScene(d.scene);
    setStyle(d.style);
    setPaste("");
    edit.say("Setup loaded.");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <output className="code-field flex h-9 min-w-0 flex-1 items-center truncate rounded-[12px] px-3 font-mono text-[12.5px] tabular-nums text-[var(--tray-ink)]" aria-label="Your setup code">
          {code}
        </output>
        <button type="button" onClick={copy} className="tray-btn flex h-9 shrink-0 items-center gap-1.5 rounded-[12px] px-3 text-[12.5px] font-semibold">
          {copied ? <Checkmark16Regular style={{ width: 15, height: 15 }} /> : <Copy16Regular style={{ width: 15, height: 15 }} />}
          {copied ? "Copied" : "Copy setup code"}
        </button>
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          Paste a setup code
        </label>
        <input
          id={inputId}
          value={paste}
          onChange={(e) => {
            setPaste(e.target.value);
            setError("");
          }}
          placeholder="Paste a code to load it"
          spellCheck={false}
          autoComplete="off"
          className="code-field h-9 min-w-0 flex-1 rounded-[12px] px-3 font-mono text-[12.5px] text-[var(--tray-ink)] placeholder:font-sans placeholder:text-[var(--tray-ink-3)]"
        />
        <button type="submit" disabled={!paste.trim()} className="tray-btn h-9 shrink-0 rounded-[12px] px-3 text-[12.5px] font-semibold disabled:opacity-45">
          Load
        </button>
      </form>
      <p className={`text-[11.5px] leading-[16px] ${error ? "text-[var(--tray-error)]" : "text-[var(--tray-ink-3)]"}`} role={error ? "alert" : undefined}>
        {error || "Coming to the app: Kaleo Dock will import the same code."}
      </p>
    </div>
  );
}

/* ---------- The tray ---------- */

const REDUCED_IN = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.15 } },
  gone: { opacity: 0, transition: { duration: 0.12 } },
};

export function EditTray() {
  const { editing } = useEdit();
  const { scene, setScene, style, setStyle, reduced } = useScene();
  const setup = useSetup();
  const touch = useMedia("(max-width: 767px)");
  // Keep clear of a dock on the left or right edge.
  const side = !touch && setup.edge !== "bottom" ? setup.edge : null;
  const sideInset = DOCK_SIZES[setup.size].bar + 24;
  const ref = useRef<HTMLDivElement>(null);
  // Below the screen by its own height, minus however far the dock has lifted.
  // After Done the tray stays mounted while the shared spring carries it down.
  const [lifting, setLifting] = useState(false);
  useMotionValueEvent(editLift, "change", (v) => setLifting(v > 0.5));
  // Before the tray has been measured once, keep it well below the screen.
  const trayY = useTransform([trayHeightMv, editLift], ([h, lift]: number[]) => (h ? Math.max(0, h + TRAY_GAP - lift) : 2000));
  const layout = layoutOf(setup, scene.id);
  const has = (k: DockItem["k"], id: string) => layout.items.some((i) => i.k === k && i.id === id);

  // The dock sits on top of the tray; tell it how tall the tray is.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!editing || !el) return;
    zones.tray = el;
    const set = () => {
      document.documentElement.style.setProperty("--tray-h", `${el.offsetHeight}px`);
      setTrayHeight(el.offsetHeight);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      zones.tray = null;
      document.documentElement.style.removeProperty("--tray-h");
    };
  }, [editing]);

  // Focus the tray when it opens, so keyboard users land in it.
  useEffect(() => {
    if (editing) ref.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [editing]);

  const controls = (
    <div className="flex flex-col gap-2.5">
      {!touch && (
        <EdgePicker value={setup.edge} onChange={(v) => dock.setEdge(v)} />
      )}
      {!touch && (
        <Segmented<DockSize>
          label="Size"
          value={setup.size}
          onChange={(v) => dock.setSize(v)}
          options={[
            { id: "S", label: "S", title: "Small" },
            { id: "M", label: "M", title: "Medium" },
            { id: "L", label: "L", title: "Large" },
          ]}
        />
      )}
      <Segmented
        label="Style"
        value={style}
        onChange={setStyle}
        options={GLASS_STYLES.map((g) => ({ id: g.id, label: g.id === "solid" ? "Solid" : g.label }))}
      />
      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-medium text-[var(--tray-ink-2)]">Scene</span>
        <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="Scene">
          {ALL_SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={scene.id === s.id}
              aria-label={s.name}
              title={s.name}
              onClick={() => setScene(s.id)}
              className={`scene-swatch aspect-square w-full max-w-9 rounded-[8px] ${scene.id === s.id ? "is-on" : ""}`}
              style={{ background: wallpaperCss(s) }}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {(editing || lifting) && (
        <motion.div
          key="tray"
          ref={ref}
          role="dialog"
          aria-modal="false"
          aria-labelledby="tray-title"
          data-lenis-prevent
          style={{ left: side === "left" ? sideInset : 12, right: side === "right" ? sideInset : 12, y: reduced ? 0 : trayY }}
          className="edit-tray fixed bottom-3 z-[60] mx-auto max-h-[min(58svh,520px)] max-w-[1040px] origin-bottom overflow-y-auto rounded-[16px] p-4 md:max-h-none md:overflow-visible md:p-5"
          variants={reduced ? REDUCED_IN : TRAY_IN}
          initial="hidden"
          animate="shown"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="tray-title" tabIndex={-1} className="font-display text-[20px] font-medium leading-[24px] tracking-[-0.01em] text-[var(--tray-ink)] outline-none">
                Build your dock
              </h2>
              <p className="mt-1 text-[13px] leading-[18px] text-[var(--tray-ink-2)]">
                {touch
                  ? "Tap to add. Long-press an item in the dock to remove it."
                  : "Drag apps and widgets into the dock, or widgets onto the desktop. Drag out to remove. Arrow keys reorder."}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  dock.reset(scene.id);
                  edit.say("Dock reset.");
                }}
                className="tray-btn flex h-9 items-center gap-1.5 rounded-[12px] px-3 text-[12.5px] font-semibold"
              >
                <ArrowCounterclockwise16Regular style={{ width: 15, height: 15 }} />
                <span className="max-sm:sr-only">Reset</span>
              </button>
              <button type="button" onClick={() => edit.stop()} className="btn-primary h-9 rounded-[12px] px-4 text-[13px] font-semibold">
                Done
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_300px] md:gap-6">
            <div className="min-w-0">
              <TrayLabel title="Apps" note={`${layout.items.filter((i) => i.k === "app").length} in the dock`} />
              <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(70px,1fr))] gap-1.5">
                {TRAY_APPS.map((id, i) => (
                  <TrayTile key={id} item={{ k: "app", id }} inDock={has("app", id)} touch={touch} label={APP_LABELS[id]} index={i}>
                    <AppIcon app={id} size={34} />
                  </TrayTile>
                ))}
              </div>
              <TrayLabel className="mt-5" title="Widgets" note="Up to 4 in the dock, any number on the desktop" />
              <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(86px,1fr))] gap-1.5">
                {TRAY_WIDGETS.map((id, i) => (
                  <TrayTile key={id} item={{ k: "widget", id }} inDock={has("widget", id)} touch={touch} label={WIDGET_NAMES[id]} index={TRAY_APPS.length + i}>
                    <span className="pointer-events-none">
                      <WidgetTile id={id} size={38} still />
                    </span>
                  </TrayTile>
                ))}
              </div>
            </div>
            <div className="flex min-w-0 flex-col gap-4 md:border-l md:border-[var(--tray-line)] md:pl-6">
              {controls}
              <SetupCode />
            </div>
          </div>
        </motion.div>
      )}
    </>
  );
}
