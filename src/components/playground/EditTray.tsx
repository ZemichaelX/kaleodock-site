"use client";

import { measureSoon } from "@/lib/heroLegibility";
import { KitAdd12 } from "@/components/icons/kitset/KitAdd12";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitRotateLeft16 } from "@/components/icons/kitset/KitRotateLeft16";
import { memo, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AppIcon } from "@/components/icons";
import { WIDGET_NAMES, WidgetTile } from "@/components/widgets/Widgets";
import { MAX_WIDGETS_IN_DOCK, OFFERED_WIDGETS, TRAY_APPS, applyDecoded, decodeSetup, dock, encodeSetup, getSetup, layoutOf, useSetup, type BatteryStyle, type DockItem, type DockShape, type DockSize, type Edge } from "@/lib/dockSetup";
import { beginDrag, edit, useEditing, zones } from "@/lib/editMode";
import { ALL_SCENES, APP_LABELS, GLASS_STYLES, wallpaperCss, type SceneId } from "@/lib/scenes";
import { getActiveSceneId, useMedia, useScene } from "@/lib/state";
import { DOCK_BOTTOM, DOCK_TOP, TRAY_GAP } from "@/lib/trayHeight";
import { whenIdle } from "@/lib/idle";
import { applyDrop, itemName } from "./drop";
import { SEL_INK, SelectedPill } from "@/components/ui/Selected";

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
            className={`relative flex h-7 min-w-[34px] items-center justify-center rounded-[8px] px-2 text-[12px] font-semibold ${
              value === o.id ? SEL_INK : "text-[var(--tray-ink)] hover:bg-[var(--tray-chip)]"
            }`}
          >
            {/* Round 25b: the pill sits under its option at once (sliding, it left the option's light ink on bare glass as the tray opened). */}
            {/* Round 25c: the site's one selected style (ui/Selected.tsx). */}
            {value === o.id && <SelectedPill radius={8} />}
            <span className="relative flex items-center">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Round 16 (Figma 475:30120, Dock placement setting): Position (Bottom, Top,
 * Left, Right) and Shape (Full width, Pill), as mini screens with a bar on the
 * edge, a label under each, and one line on what the choice does. The pill
 * works on the top and bottom edges. Arrow keys move within a group (radios).
 */
const PLACE_NOTE: Record<string, string> = {
  bottom: "The default. Every tile at full size.",
  top: "Panels open downward. The Island moves under the dock.",
  left: "Widgets fold into small tiles. Panels open toward the screen.",
  right: "Widgets fold into small tiles. Panels open toward the screen.",
  pill: "Apps, Focus, clock and battery. The rest waits in the tray menu.",
};

function MiniScreen({ bar }: { bar: { x: number; y: number; width: number; height: number } }) {
  return (
    <svg width="44" height="28" viewBox="0 0 44 28" aria-hidden>
      <rect className="edge-frame" x="1" y="1" width="42" height="26" rx="4" />
      <rect className="edge-bar" {...bar} rx="1.5" />
    </svg>
  );
}

function RadioRow<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; title: string; bar: { x: number; y: number; width: number; height: number }; disabled?: string }[]; onChange: (v: T) => void }) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const pick = (i: number) => {
    const o = options[i];
    if (!o || o.disabled) return;
    onChange(o.id);
    refs.current[i]?.focus();
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-[12px] font-medium text-[var(--tray-ink-2)]">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="flex gap-1.5"
        onKeyDown={(e) => {
          const i = options.findIndex((o) => o.id === value);
          const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          e.stopPropagation();
          for (let k = 1; k <= options.length; k++) {
            const j = (i + d * k + options.length) % options.length;
            if (!options[j].disabled) return pick(j);
          }
        }}
      >
        {options.map((o, i) => {
          const on = value === o.id;
          return (
            <button
              key={o.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={o.disabled ? true : undefined}
              tabIndex={on ? 0 : -1}
              title={o.disabled ?? o.title}
              onClick={() => pick(i)}
              className={`edge-pick flex min-w-0 flex-1 flex-col items-center gap-1 ${o.disabled ? "opacity-45" : ""}`}
            >
              <span className={`edge-screen grid h-9 w-full max-w-[60px] place-items-center rounded-[8px] ${on ? "is-on" : ""}`}>
                <MiniScreen bar={o.bar} />
              </span>
              <span className={`text-[11px] leading-[14px] ${on ? "font-semibold text-[var(--tray-ink)]" : "font-medium text-[var(--tray-ink-2)]"}`}>{o.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PlacementPicker() {
  const setup = useSetup();
  const side = setup.edge === "left" || setup.edge === "right";
  const pill = setup.shape === "pill" && !side;
  return (
    <div className="flex flex-col gap-2.5">
      <RadioRow<Edge>
        label="Position"
        value={setup.edge}
        onChange={(v) => dock.setEdge(v)}
        options={[
          { id: "bottom", title: "Bottom", bar: { x: 12, y: 21, width: 20, height: 3 } },
          { id: "top", title: "Top", bar: { x: 12, y: 4, width: 20, height: 3 } },
          { id: "left", title: "Left", bar: { x: 4, y: 7, width: 3, height: 14 } },
          { id: "right", title: "Right", bar: { x: 37, y: 7, width: 3, height: 14 } },
        ]}
      />
      <RadioRow<DockShape>
        label="Shape"
        value={pill ? "pill" : "full"}
        onChange={(v) => dock.setShape(v)}
        options={[
          { id: "full", title: "Full width", bar: { x: 6, y: 21, width: 32, height: 3 } },
          { id: "pill", title: "Pill", bar: { x: 16, y: 21, width: 12, height: 3 }, disabled: side ? "The pill works on the top and bottom edges" : undefined },
        ]}
      />
      <p className="text-[11.5px] leading-[16px] text-[var(--tray-ink-3)]" aria-live="polite">
        {PLACE_NOTE[pill ? "pill" : setup.edge]}
      </p>
    </div>
  );
}

/* ---------- Tray tiles ---------- */

/*
 * A tray tile. It reads the Scene only when it is used (getActiveSceneId), so
 * the tiles never re-render on a Scene switch. Plain fills, no blur or heavy
 * shadow per tile: the panel is the one glass layer.
 */
const TrayTile = memo(function TrayTile({ item, inDock, touch, children, label }: { item: DockItem; inDock: boolean; touch: boolean; children: ReactNode; label: string }) {
  const name = itemName(item);
  const add = (where: "dock" | "desktop") => {
    if (where === "desktop" && item.k === "widget") {
      const d = zones.desktop?.getBoundingClientRect();
      const sid = getActiveSceneId();
      const n = layoutOf(getSetup(), sid).overlays.length;
      dock.addOverlay(sid, item.id, (d ? d.width / 2 - 176 : 120) + n * 24, 120 + n * 24, "M");
      edit.say(`${WIDGET_NAMES[item.id]} is on the desktop.`);
      return;
    }
    const r = dock.insert(getActiveSceneId(), item);
    edit.say(r === "ok" ? `Added ${name}.` : r === "duplicate" ? `${name} is already in the dock.` : `The dock holds up to ${MAX_WIDGETS_IN_DOCK} widgets.`);
  };
  // Round 24b (owner): a tile toggles. One already in the dock comes out of it.
  const remove = () => {
    const sid = getActiveSceneId();
    const i = layoutOf(getSetup(), sid).items.findIndex((x) => x.k === item.k && x.id === item.id);
    if (i < 0) return;
    dock.remove(sid, i);
    edit.say(`Removed ${name}.`);
  };
  const toggle = () => (inDock ? remove() : add("dock"));
  // Apps live in the dock once; a widget in the dock can still go on the desktop.
  const draggable = !(inDock && item.k === "app");
  const pressedBy = useRef("");
  // KD-059: whether this press is beginDrag's (it toggles on a tap), decided when it starts. Read
  // at click time, draggable had already changed with the toggle (an app just added to the dock
  // can't be dragged), so the click toggled it back out: one press, two toggles.
  const tapsInDrag = useRef(false);
  return (
    <button
      type="button"
      aria-label={
        inDock
          ? `${name}, in the dock. ${touch ? "Tap to remove it." : item.k === "widget" ? "Enter removes it, Shift and Enter puts it on the desktop." : "Enter removes it."}`
          : `${name}. ${touch ? "Tap to add, or hold and drag into the dock." : item.k === "widget" ? "Enter adds it to the dock, Shift and Enter puts it on the desktop." : "Enter adds it to the dock."}`
      }
      aria-pressed={inDock}
      // Touch: vertical swipes scroll the tray; a long press picks the tile up.
      className={`tray-tile group relative flex min-h-[76px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[12px] px-1 pb-2 pt-2.5 ${touch ? "touch-pan-y" : "touch-none"} ${inDock ? "is-in" : ""} ${inDock && item.k === "widget" ? "can-drag" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        pressedBy.current = e.pointerType;
        tapsInDrag.current = draggable && e.pointerType !== "touch";
        if (!draggable) return;
        beginDrag(e, { from: "tray", item }, { onDrop: (t, x, y) => applyDrop(getActiveSceneId(), { from: "tray", item }, t, x, y), onTap: toggle });
      }}
      onClick={(e) => {
        // Touch taps, keyboard presses (detail 0) and clicks on a tile that can't be dragged
        // toggle here; other mouse clicks are taps in beginDrag.
        if (e.detail === 0 || pressedBy.current === "touch" || !tapsInDrag.current) toggle();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.shiftKey && item.k === "widget") {
          e.preventDefault();
          add("desktop");
        }
      }}
    >
      <span className="tray-glyph">{children}</span>
      <span className={`line-clamp-2 max-w-full px-0.5 text-center text-[11.5px] leading-[13px] ${inDock ? "font-semibold text-[var(--kd-on-tile)]" : "font-medium text-[var(--tray-ink-2)]"}`}>{label}</span>
      {/* In the dock: the one selected style (solid accent tile) and a small dot. Not in it: a quiet "+" on hover. */}
      {inDock ? <span className="tray-dot absolute right-2 top-2 h-1.5 w-1.5 rounded-full" aria-hidden /> : <KitAdd12 className="tray-plus absolute right-1.5 top-1.5" aria-hidden />}
    </button>
  );
});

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
        {/* Round 24b (owner): a block, so a code longer than the field ends in an ellipsis (the whole code is in the title and is what Copy copies). */}
        <output title={code} className="code-field block h-9 min-w-0 flex-1 truncate rounded-[12px] px-3 font-mono text-[12.5px] leading-9 tabular-nums text-[var(--tray-ink)]" aria-label="Your setup code">
          {code}
        </output>
        <button type="button" onClick={copy} aria-label="Copy setup code" className="tray-btn flex h-9 shrink-0 items-center gap-1.5 rounded-[12px] px-3 text-[12.5px] font-semibold">
          {copied ? <KitCheck16 style={{ width: 15, height: 15 }} /> : <KitCopy16 style={{ width: 15, height: 15 }} />}
          {copied ? "Copied" : "Copy code"}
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

/**
 * The apps and widgets grids, memoised: while the tray is closed they keep the
 * Scene they last showed, so a Scene switch never re-renders the hidden tiles.
 */
const TrayGrids = memo(function TrayGrids({ sceneId, setup, touch }: { sceneId: SceneId; setup: ReturnType<typeof useSetup>; touch: boolean }) {
  const layout = layoutOf(setup, sceneId);
  const has = (k: DockItem["k"], id: string) => layout.items.some((i) => i.k === k && i.id === id);
  return (
    <div className="min-w-0">
      <TrayLabel title="Apps" note={`${layout.items.filter((i) => i.k === "app").length} in the dock`} />
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(70px,1fr))] gap-1.5">
        {TRAY_APPS.map((id) => (
          <TrayTile key={id} item={{ k: "app", id }} inDock={has("app", id)} touch={touch} label={APP_LABELS[id]}>
            <AppIcon app={id} size={34} />
          </TrayTile>
        ))}
      </div>
      <TrayLabel className="mt-5" title="Widgets" note={`Up to ${MAX_WIDGETS_IN_DOCK} in the dock, any number on the desktop`} />
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(86px,1fr))] gap-1.5">
        {OFFERED_WIDGETS.map((id) => (
          <TrayTile key={id} item={{ k: "widget", id }} inDock={has("widget", id)} touch={touch} label={WIDGET_NAMES[id]}>
            <span className="pointer-events-none">
              <WidgetTile id={id} size={38} still />
            </span>
          </TrayTile>
        ))}
      </div>
    </div>
  );
});

const PHONE_MIN = 340;

/**
 * The edit tray is rendered once, hidden, in idle time after load, and opening
 * it is a style change (data-open: opacity and transform on the one panel), not
 * a mount: the Edit click flips the button and shows the tray in its own frame.
 * The dock's own edit state (badges, wiggle) follows in a transition.
 */
export const EditTray = memo(function EditTray({ side, sideInset, top = false, wide = false }: { side: Edge | null; sideInset: number; top?: boolean; wide?: boolean }) {
  const editing = useEditing();
  const [ready, setReady] = useState(false);
  useEffect(() => whenIdle(() => setReady(true), -1), []);
  // Round 15: the tray takes the ink of the wallpaper behind it while it is up.
  useEffect(() => {
    if (editing) measureSoon();
  }, [editing, top, wide]);
  if (!ready && !editing) return null;
  return <TrayPanel open={editing} side={side} sideInset={sideInset} top={top} wide={wide} />;
});

/**
 * Round 16: below a top dock the tray opens downward (and grows from its top);
 * over the pill it takes the full dock's width (the pill is too short for it).
 */
const TrayPanel = memo(function TrayPanel({ open, side, sideInset, top, wide }: { open: boolean; side: Edge | null; sideInset: number; top: boolean; wide: boolean }) {
  const { scene, setScene, style, setStyle } = useScene();
  const setup = useSetup();
  const touch = useMedia("(max-width: 767px)");
  // Round 25c: on the dock's edit-mode height (Dock.tsx --kdock-edit-h), not its live one: the dock
  // takes its edit size a frame after the tray opens, and the tray must not resize once visible.
  const dockH = "var(--kdock-edit-h, var(--kdock-h, 56px))";
  const bottom = side ? `${DOCK_BOTTOM}px` : top ? "auto" : `calc(${dockH} + ${DOCK_BOTTOM + TRAY_GAP}px)`;
  const topAt = top && !side ? `calc(${dockH} + ${DOCK_TOP + TRAY_GAP}px)` : undefined;
  const place = side
    ? { left: side === "left" ? sideInset : 12, right: side === "right" ? sideInset : 12, maxWidth: 1040 }
    : { left: 0, right: 0, width: touch ? `max(var(--kdock-w, ${PHONE_MIN}px), min(100% - 24px, ${PHONE_MIN}px))` : wide ? "calc(100% - 64px)" : "var(--kdock-w, 640px)" };
  const ref = useRef<HTMLDivElement>(null);
  // The grids follow the Scene only while the tray is open.
  const [frozen, setFrozen] = useState(scene.id);
  if (open && frozen !== scene.id) setFrozen(scene.id);
  const gridScene = open ? scene.id : frozen;
  // Hidden (display: none) until it first opens: a closed tray can never be
  // painted, whatever the CSS or JS state. After that it's hidden by CSS, so
  // later opens are a style change only.
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);

  // The tray is a drop zone only while it is open.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!open) return;
    zones.tray = el;
    return () => {
      if (zones.tray === el) zones.tray = null;
    };
  }, [open]);

  // KD-013: on a phone the panel grows up from the dock, which sits at the bottom of the page's
  // first screen, so on a scrolled page its top (the heading and Done) went above the screen by
  // the scrolled distance. While it is open its height is capped at the room between the site
  // menu (8px clear) and its own bottom, read once a frame at most, on scroll and resize;
  // what doesn't fit scrolls inside it (TrayScroll). Desktops keep the room between the dock and
  // the Island (globals.css).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!open || !touch || !el) return;
    let raf = 0;
    // Below the site menu, which is fixed over the top of the screen (--nav-bottom, the room the
    // page keeps for it on anchors): under it, the menu covered "Build your dock" once the page
    // was scrolled 150 to 400px (KD-013).
    const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-bottom")) || 68) + 8;
    // Scrolled so far that the dock nears the menu, there is no room for a panel above it: the
    // panel hides (Edit stays on, the dock keeps its badges and Done) until the page comes back.
    // #40: the panel's bottom from its layout (its containing block and its CSS bottom), not its
    // drawn box: it opens with a slide and a scale, and a room read from that box in the opening
    // commit was off by the slide until something measured again.
    const bottomOf = () => {
      const cb = el.offsetParent as HTMLElement | null;
      const b = parseFloat(getComputedStyle(el).bottom);
      if (!cb || !Number.isFinite(b)) return el.getBoundingClientRect().bottom;
      return cb.getBoundingClientRect().top + cb.clientTop + cb.clientHeight - b;
    };
    const fit = () => {
      raf = 0;
      const room = Math.floor(bottomOf() - top);
      el.style.setProperty("--tray-room", `${Math.max(120, room)}px`);
      el.toggleAttribute("data-no-room", room < 120);
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(fit);
    };
    fit();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    // The dock takes its edit size a frame after the panel opens, which moves the panel's bottom
    // without a scroll or resize: watch the dock and the panel too.
    const ro = new ResizeObserver(later);
    ro.observe(el);
    const bar = el.closest(".dock-layer")?.querySelector(".kdock");
    if (bar) ro.observe(bar);
    // #40: and the hero the dock sits in: a row above it that changes height moves the dock and the
    // panel with no scroll or resize of either (the glass switcher used to leave while editing).
    const hero = el.closest(".hero-track");
    if (hero) ro.observe(hero);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      el.style.removeProperty("--tray-room");
      el.removeAttribute("data-no-room");
    };
  }, [open, touch]);

  // Focus the tray when it opens, so keyboard users land in it.
  useEffect(() => {
    if (open) ref.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [open]);

  // Back to the button that opened the tray, in the commit that closes it (Dock.tsx, EditButton).
  const done = () => edit.stop(true);

  const controls = (
    <div className="flex flex-col gap-2.5">
      {!touch && <PlacementPicker />}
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
      {/* Round 16 (Figma Dock tile/Battery, Style): the battery tile's look. */}
      <Segmented<BatteryStyle>
        label="Battery"
        value={setup.battery}
        onChange={(v) => dock.setBattery(v)}
        options={[
          { id: "liquid", label: "Liquid", title: "Liquid" },
          { id: "ring", label: "Ring", title: "Ring" },
          { id: "dots", label: "Dots", title: "Dots" },
        ]}
      />
      <Segmented
        label="Style"
        value={style}
        onChange={setStyle}
        options={GLASS_STYLES.map((g) => ({ id: g.id, label: g.label }))}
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
              style={{ background: wallpaperCss(s, "swatch") }}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby="tray-title"
      hidden={!opened}
      aria-hidden={open ? undefined : true}
      inert={!open}
      data-open={open ? "" : undefined}
      data-lenis-prevent
      style={{
        ...place,
        bottom,
        top: topAt,
        ["--tray-bottom" as string]: topAt ?? bottom,
      }}
      // Round 24b (owner): the panel fits the room between the Island and the dock; what's taller
      // scrolls inside it, with a fade at an edge that has more (TrayScroll).
      className={`edit-tray @container absolute mx-auto flex flex-col overflow-hidden rounded-[16px] ${topAt ? "is-top origin-top" : "origin-bottom"}`}
    >
      <TrayScroll>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <h2 id="tray-title" tabIndex={-1} className="font-display text-[20px] font-medium leading-[24px] tracking-[-0.01em] text-[var(--tray-ink)] outline-none">
            Build your dock
          </h2>
          <p className="mt-1 text-[13px] leading-[18px] text-[var(--tray-ink-2)]">
            {touch
              ? "Tap to add. Hold an item, then drag it where you want it. The minus removes."
              : "Drag apps and widgets into the dock, or widgets onto the desktop. Drag to reorder, the minus removes, arrow keys move."}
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
            <KitRotateLeft16 style={{ width: 15, height: 15 }} />
            <span className="@max-[440px]:sr-only">Reset</span>
          </button>
          <button type="button" onClick={done} className="btn-primary h-9 rounded-[12px] px-4 text-[13px] font-semibold">
            Done
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-5 @[700px]:grid-cols-[minmax(0,1fr)_280px] @[700px]:gap-6">
        <TrayGrids sceneId={gridScene} setup={setup} touch={touch} />
        <div className="flex min-w-0 flex-col gap-4 @[700px]:border-l @[700px]:border-[var(--tray-line)] @[700px]:pl-6">
          {controls}
          <SetupCode />
        </div>
      </div>
      </TrayScroll>
    </div>
  );
});

/** The panel's content, scrolling inside it when the room is short; a fade marks an edge with more. */
const TRAY_FADE = 12; // globals.css --tray-fade

/**
 * Round 25c (owner): the fade never lies over text where the panel rests. The edge with more
 * would fall wherever the room ends, maybe through a row of labels (light labels on solid
 * selected tiles read 1.5:1 under a fade). So, at rest, the content may start up to its top
 * padding higher (`shift`: only padding scrolls away, no fade at the top for it) and the scroller
 * may end a little higher (`trim`, panel padding below it), the least of both that leaves no text
 * in the bottom band; at the end, the content gets the extra room (`pad`) that leaves none in the
 * top band. Measured after layout (ResizeObserver) in content coordinates; reads no layout of
 * its own, and the values it wrote are taken back out before it measures again.
 */
type Fit = { trim: number; pad: number; shift: number };
const NO_FIT: Fit = { trim: 0, pad: 0, shift: 0 };
function fadeFit(box: HTMLElement, prev: Fit, padTop: number): Fit {
  const r = box.getBoundingClientRect();
  // The panel may be scaled (it opens from 0.985): rects are scaled, the box's sizes are not.
  const k = box.offsetHeight ? r.height / box.offsetHeight : 1;
  const at = (y: number) => (y - r.top) / k - box.clientTop + box.scrollTop;
  const texts: [number, number][] = [];
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue || !n.nodeValue.trim()) continue;
    range.selectNodeContents(n);
    const b = range.getBoundingClientRect();
    if (b.height >= 4 && b.width >= 2) texts.push([at(b.top), at(b.bottom)]);
  }
  const clear = (lo: number, hi: number) => !texts.some(([t, bt]) => bt > lo && t < hi);
  const full = box.scrollHeight - prev.pad;
  const room = box.clientHeight + prev.trim;
  if (full <= room + 2) return NO_FIT;
  let best: Fit | null = null;
  let cost = Infinity;
  for (let trim = 0; trim <= 48; trim++) {
    if (trim * 2 >= cost) break;
    for (let shift = 0; shift <= padTop; shift++) {
      const edge = shift + room - trim;
      if (trim * 2 + shift < cost && clear(edge - TRAY_FADE, edge)) {
        cost = trim * 2 + shift;
        best = { trim, shift, pad: 0 };
      }
    }
  }
  const fit = best ?? { trim: 0, shift: 0, pad: 0 };
  const top = full - (room - fit.trim);
  for (let pad = 0; pad <= 48; pad++) {
    if (clear(top + pad, top + pad + TRAY_FADE)) return { ...fit, pad };
  }
  return fit;
}

function TrayScroll({ children }: { children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ up: false, down: false });
  const fit = useRef<Fit>(NO_FIT);
  useEffect(() => {
    const box = el.current;
    if (!box) return;
    const padTop = parseFloat(getComputedStyle(box).paddingTop) || 0;
    const read = () => {
      // Only the top padding scrolled away hides nothing: no fade for it.
      const up = box.scrollTop > padTop + 1;
      const down = box.scrollTop + box.clientHeight < box.scrollHeight - 2;
      setMore((m) => (m.up === up && m.down === down ? m : { up, down }));
    };
    const size = () => {
      const prev = fit.current;
      const f = fadeFit(box, prev, padTop);
      if (f.trim !== prev.trim || f.pad !== prev.pad) {
        box.style.marginBottom = f.trim ? `${f.trim}px` : "";
        box.style.setProperty("--tray-end-pad", `${f.pad}px`);
      }
      // At rest (nothing scrolled past the padding yet): start where the bottom band is clear.
      if (f.shift !== prev.shift && box.scrollTop <= padTop) box.scrollTop = f.shift;
      fit.current = f;
      read();
    };
    size();
    box.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(size);
    ro.observe(box);
    if (box.firstElementChild) ro.observe(box.firstElementChild);
    return () => {
      box.removeEventListener("scroll", read);
      ro.disconnect();
    };
  }, []);
  return (
    <div ref={el} data-lenis-prevent className="tray-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-5" data-more-up={more.up || undefined} data-more-down={more.down || undefined}>
      <div style={{ paddingBottom: "var(--tray-end-pad, 0px)" }}>{children}</div>
    </div>
  );
}
