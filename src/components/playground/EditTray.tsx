"use client";

import { ArrowCounterclockwise16Regular, Checkmark16Regular, Copy16Regular } from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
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
function EdgeGlyph({ edge }: { edge: Edge }) {
  const bar = edge === "bottom" ? { x: 5, y: 11, w: 8, h: 2 } : edge === "left" ? { x: 3, y: 4, w: 2, h: 7 } : { x: 13, y: 4, w: 2, h: 7 };
  return (
    <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden>
      <rect x="1" y="1.5" width="16" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <rect {...bar} rx="1" fill="currentColor" />
    </svg>
  );
}

/* ---------- Tray tiles ---------- */

function TrayTile({ item, inDock, touch, children, label }: { item: DockItem; inDock: boolean; touch: boolean; children: ReactNode; label?: string }) {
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
    <button
      type="button"
      aria-label={`${name}${inDock ? ", in the dock" : ""}. ${item.k === "widget" && !touch ? "Enter adds it to the dock, Shift and Enter puts it on the desktop." : "Adds it to the dock."}`}
      aria-disabled={inDock}
      className={`tray-tile group relative flex shrink-0 touch-none flex-col items-center gap-1.5 rounded-[12px] p-1.5 ${inDock ? "is-in" : ""} ${inDock && item.k === "widget" ? "can-drag" : ""}`}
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
      {children}
      {label && <span className="max-w-[72px] truncate text-[11.5px] font-medium leading-[14px] text-[var(--tray-ink-2)]">{label}</span>}
      {inDock && (
        <span className="tray-check absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full" aria-hidden>
          <Checkmark16Regular style={{ width: 10, height: 10 }} />
        </span>
      )}
    </button>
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

export function EditTray() {
  const { editing } = useEdit();
  const { scene, setScene, style, setStyle, reduced } = useScene();
  const setup = useSetup();
  const touch = useMedia("(max-width: 767px)");
  // Keep clear of a dock on the left or right edge.
  const side = !touch && setup.edge !== "bottom" ? setup.edge : null;
  const sideInset = DOCK_SIZES[setup.size].bar + 24;
  const ref = useRef<HTMLDivElement>(null);
  const layout = layoutOf(setup, scene.id);
  const has = (k: DockItem["k"], id: string) => layout.items.some((i) => i.k === k && i.id === id);

  // The dock sits on top of the tray; tell it how tall the tray is.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!editing || !el) return;
    zones.tray = el;
    const set = () => document.documentElement.style.setProperty("--tray-h", `${el.offsetHeight}px`);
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
        <Segmented<Edge>
          label="Edge"
          value={setup.edge}
          onChange={(v) => dock.setEdge(v)}
          options={[
            { id: "bottom", label: <EdgeGlyph edge="bottom" />, title: "Bottom" },
            { id: "left", label: <EdgeGlyph edge="left" />, title: "Left" },
            { id: "right", label: <EdgeGlyph edge="right" />, title: "Right" },
          ]}
        />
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
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-medium text-[var(--tray-ink-2)]">Scene</span>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Scene">
          {ALL_SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={scene.id === s.id}
              aria-label={s.name}
              title={s.name}
              onClick={() => setScene(s.id)}
              className={`scene-swatch h-7 w-7 rounded-[8px] ${scene.id === s.id ? "is-on" : ""}`}
              style={{ background: wallpaperCss(s) }}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {editing && (
        <motion.div
          key="tray"
          ref={ref}
          role="dialog"
          aria-modal="false"
          aria-labelledby="tray-title"
          data-lenis-prevent
          style={{ left: side === "left" ? sideInset : 12, right: side === "right" ? sideInset : 12 }}
          className="edit-tray fixed bottom-3 z-[60] mx-auto max-h-[min(58svh,520px)] max-w-[1040px] overflow-y-auto rounded-[16px] p-4 md:max-h-none md:overflow-visible md:p-5"
          initial={{ y: reduced ? 0 : "105%", opacity: reduced ? 0 : 1 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduced ? 0 : "105%", opacity: reduced ? 0 : 1, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }}
          transition={{ type: "spring", stiffness: 320, damping: 34 }}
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
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--tray-ink-3)]">Apps</h3>
              <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-1">
                {TRAY_APPS.map((id) => (
                  <TrayTile key={id} item={{ k: "app", id }} inDock={has("app", id)} touch={touch}>
                    <AppIcon app={id} size={36} />
                    <span className="sr-only">{APP_LABELS[id]}</span>
                  </TrayTile>
                ))}
              </div>
              <h3 className="mt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--tray-ink-3)]">Widgets</h3>
              <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-1">
                {TRAY_WIDGETS.map((id) => (
                  <TrayTile key={id} item={{ k: "widget", id }} inDock={has("widget", id)} touch={touch} label={WIDGET_NAMES[id]}>
                    <span className="pointer-events-none">
                      <WidgetTile id={id} size={40} still />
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
    </AnimatePresence>
  );
}
