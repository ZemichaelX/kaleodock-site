"use client";

import { Add16Regular, ArrowRight16Regular, ArrowUp16Regular, Desktop16Regular, Dismiss20Regular, PanelBottom20Regular, PlugConnected16Regular } from "@fluentui/react-icons";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { MiniIcon } from "@/components/sections/CatalogMini";
import { BrandLogo, hasLogo } from "@/components/sections/catalog/BrandLogo";
import { addHref } from "@/components/sections/catalog/addLink";
import { addFromCatalog, openPlayground } from "@/components/sections/catalog/addToDock";
import { SIZE_PX, WIDGET_NAMES, WidgetCard, type WSize } from "@/components/widgets/Widgets";
import { getSetup, layoutOf, MAX_WIDGETS_IN_DOCK } from "@/lib/dockSetup";
import { SCENE_BY_ID, wallpaperCss } from "@/lib/scenes";
import { lockScroll } from "@/lib/smoothScroll";
import { useSceneOptional } from "@/lib/state";
import { NOT_AFFILIATED, type CatalogWidget, type WidgetShape } from "@/lib/widgetCatalog";
import { PreviewFace, SOON_CHIP, tintStyle } from "./WallCard";

/** Catalogue shapes as the app's sizes: s, m, w are Small, Medium and Large. */
export const SHAPE_SIZE: Record<WidgetShape, WSize> = { s: "S", m: "M", w: "L" };
const SIZE_SHAPE: Record<WSize, WidgetShape> = { S: "s", M: "m", L: "w" };
const SIZE_NAME: Record<WSize, string> = { S: "Small", M: "Medium", L: "Large" };

/**
 * A modal's plumbing: focus moves in and is trapped, Escape closes, page
 * scrolling stops, and focus goes back to the widget that opened it.
 */
export function useDialog(open: boolean, onClose: () => void, panel: RefObject<HTMLElement | null>, returnTo: RefObject<HTMLElement | null>) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const back = returnTo.current;
    lockScroll(true);
    const first = panel.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panel.current;
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const list = [...panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
      if (!list.length) return;
      const i = list.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && (i <= 0 || i === -1)) {
        e.preventDefault();
        list[list.length - 1].focus();
      } else if (!e.shiftKey && (i === list.length - 1 || i === -1)) {
        e.preventDefault();
        list[0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      lockScroll(false);
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [open, panel, returnTo]);
}

/** Scales a fixed-size widget down to fit a narrow stage. */
function useFit(box: RefObject<HTMLElement | null>, width: number) {
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setFit(Math.min(1, (e.contentRect.width - 4) / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [box, width]);
  return fit;
}

/** The widget large, on a wallpaper: the six really work here, the rest show their preview. */
function Stage({ w, size }: { w: CatalogWidget; size: WSize }) {
  const ctx = useSceneOptional();
  const scene = ctx?.scene ?? SCENE_BY_ID.focus;
  const box = useRef<HTMLDivElement>(null);
  const px = w.family ? SIZE_PX[size] : null;
  const shape = SIZE_SHAPE[size];
  // Catalogue previews at 168px cells: 168, 348 by 168, 348 square.
  const width = px ? px.w : shape === "s" ? 168 : 348;
  const fit = useFit(box, width);
  return (
    <div ref={box} className="wstage" style={{ background: wallpaperCss(scene) }}>
      {px && w.family ? (
        <div className="wstage-item" style={{ ...tintStyle(w), width: px.w, height: px.h, "--fit": fit } as CSSProperties}>
          <WidgetCard id={w.family} size={size} />
        </div>
      ) : (
        <div className={`wstage-item wcard wcard-${shape} is-static ${w.launch ? "" : "is-soon"}`} style={{ ...tintStyle(w), "--fit": fit } as CSSProperties}>
          <PreviewFace w={w} shape={shape} live />
        </div>
      )}
    </div>
  );
}

function SizePicker({ size, onSize, name }: { size: WSize; onSize: (s: WSize) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={`${name} size`} className="wsize flex gap-1 rounded-[12px] p-1">
      {(["S", "M", "L"] as WSize[]).map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={size === s}
          tabIndex={size === s ? 0 : -1}
          onClick={() => onSize(s)}
          onKeyDown={(e) => {
            const order: WSize[] = ["S", "M", "L"];
            const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const next = order[(order.indexOf(size) + d + 3) % 3];
            onSize(next);
            (e.currentTarget.parentElement?.querySelector(`[data-size="${next}"]`) as HTMLElement | null)?.focus();
          }}
          data-size={s}
          className="wsize-btn flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[8px] text-[12.5px] font-semibold"
        >
          <span className={`wsize-glyph wsize-glyph-${s}`} aria-hidden />
          {SIZE_NAME[s]}
        </button>
      ))}
    </div>
  );
}

/**
 * A fact about the widget: a small caps label, then a 16px Fluent Regular
 * icon in secondary ink beside the 14px answer (icons pair with 13 to 14px text).
 */
function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="py-3">
      <dt className="text-[11px] font-semibold uppercase leading-[14px] tracking-[0.07em] text-[var(--page-ink-3)]">{label}</dt>
      <dd className="mt-1.5 flex items-start gap-2 text-[14px] leading-[20px] text-[var(--page-ink)]">
        <span className="wd-row-icon grid h-5 w-4 shrink-0 place-items-center text-[var(--page-ink-2)]" aria-hidden>
          {icon}
        </span>
        <span className="min-w-0">{children}</span>
      </dd>
    </div>
  );
}

/** Add to dock: straight into the playground on the home page, or a link home from /widgets. */
function DockButton({ w, asLink, onLeave }: { w: CatalogWidget; asLink: boolean; onLeave: () => void }) {
  const ctx = useSceneOptional();
  const [full, setFull] = useState(false);
  if (!w.family) return null;
  const as = WIDGET_NAMES[w.family];
  const label = `Add ${w.name} to the dock${as === w.name ? "" : `, as the ${as} widget`}`;
  const cls = "wd-add flex h-10 items-center justify-center gap-1.5 rounded-[12px] px-4 text-[14px] font-semibold";
  if (asLink || !ctx)
    return (
      <Link href={addHref(w.family)} className={cls} aria-label={`${label} on the home page`}>
        <Add16Regular aria-hidden /> Add to dock
      </Link>
    );
  const scene = ctx.scene.id;
  return (
    <div className="flex flex-col gap-2">
      {full && (
        <p role="status" className="text-[12.5px] leading-[18px] text-[var(--page-ink-2)]">
          The dock holds {MAX_WIDGETS_IN_DOCK} widgets. Make room in the dock editor, then add it.
        </p>
      )}
      <button
        type="button"
        className={cls}
        aria-label={full ? "Open the dock editor to make room" : label}
        onClick={() => {
          const family = w.family!;
          const items = layoutOf(getSetup(), scene).items;
          const inDock = items.some((x) => x.k === "widget" && x.id === family);
          const isFull = !inDock && items.filter((x) => x.k === "widget").length >= MAX_WIDGETS_IN_DOCK;
          if (isFull && !full) {
            setFull(true);
            return;
          }
          // Close first, so the panel's scroll lock is gone before edit mode takes its own.
          onLeave();
          requestAnimationFrame(() => {
            if (isFull) openPlayground(`The dock holds up to ${MAX_WIDGETS_IN_DOCK} widgets. Drag one out to make room for ${w.name}.`);
            else addFromCatalog(scene, w);
          });
        }}
      >
        {full ? <ArrowUp16Regular aria-hidden /> : <Add16Regular aria-hidden />}
        {full ? "Make room" : "Add to dock"}
      </button>
    </div>
  );
}

/**
 * Everything about one widget: the widget large (working, for the six),
 * its sizes, where it can live, what it needs and whether it ships at
 * launch. Used by the home page's panel and the /widgets drawer.
 */
export function WidgetDetail({ w, asLink = false, onClose, titleId, stacked = false }: { w: CatalogWidget; asLink?: boolean; onClose: () => void; titleId: string; stacked?: boolean }) {
  const [size, setSize] = useState<WSize>(w.family ? "L" : SHAPE_SIZE[w.shape]);
  const brands = (w.brands ?? []).filter(hasLogo);
  return (
    <div className={`wdetail ${stacked ? "is-stacked" : ""}`}>
      <div className="wdetail-stage">
        <Stage w={w} size={size} />
      </div>
      <div className="wdetail-info flex min-w-0 flex-col">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {/* The card's header, as on every card: 16px icon, 8px, a 13px label (the category here), then the status chip. */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="wd-head flex h-5 items-center gap-2 text-[13px] font-semibold leading-[16px] text-[var(--page-ink-2)]">
                <MiniIcon name={w.name} className="wcard-icon h-4 w-4 shrink-0" />
                {w.category}
              </span>
              <span className={w.launch ? "wd-launch rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold leading-[14px]" : SOON_CHIP}>{w.launch ? "At launch" : "Coming soon"}</span>
            </div>
            <h2 id={titleId} className="mt-2 font-display text-[26px] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--page-ink)] md:text-[30px]">
              {w.name}
            </h2>
          </div>
          <button type="button" onClick={onClose} data-autofocus aria-label="Close" className="wd-close -mr-1 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-[12px]">
            <Dismiss20Regular aria-hidden />
          </button>
        </div>
        <p className="mt-2 text-[15px] leading-[23px] text-[var(--page-ink-2)]">{w.line}</p>
        {w.family && <p className="mt-1 text-[13px] leading-[19px] text-[var(--page-ink-3)]">This one works here: try it.</p>}

        <div className="mt-5">
          <SizePicker size={size} onSize={setSize} name={w.name} />
        </div>

        <dl className="wd-rows mt-3">
          <Row icon={w.lives === "desktop" ? <Desktop16Regular /> : <PanelBottom20Regular className="fi-20at16" />} label="Where it lives">
            {w.lives === "desktop" ? "On the desktop" : w.lives === "dock" ? "In the dock" : "In the dock or on the desktop"}
          </Row>
          <Row icon={<PlugConnected16Regular />} label="What it needs">
            {w.needs ?? "Nothing to sign in to"}
          </Row>
        </dl>

        {brands.length > 0 && (
          <div className="mt-1">
            {/* Logos sit in a 16px box beside 13px names, drawn at 14px like a Fluent glyph's live area. */}
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium leading-[20px] text-[var(--page-ink-2)]">
              {brands.map((b) => (
                <span key={b} className="inline-flex items-center gap-1.5">
                  <BrandLogo brand={b} className="wd-logo h-4 w-4" />
                  {b}
                </span>
              ))}
            </p>
            <p className="mt-1 text-[12px] leading-[18px] text-[var(--page-ink-3)]">Sample numbers. {NOT_AFFILIATED}</p>
          </div>
        )}
        {!brands.length && !w.family && <p className="mt-1 text-[12px] leading-[18px] text-[var(--page-ink-3)]">The preview shows sample numbers.</p>}

        <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
          {w.launch && w.family ? (
            <DockButton w={w} asLink={asLink} onLeave={onClose} />
          ) : (
            <span className="wd-note flex h-10 items-center rounded-[12px] px-3.5 text-[13.5px] font-semibold">{w.launch ? "In the app at launch" : "Coming soon"}</span>
          )}
          {!asLink && (
            <Link href={`/widgets#${w.category.toLowerCase()}`} className="kd-link-arrow flex h-10 items-center gap-1.5 rounded-[12px] text-[13.5px] font-semibold text-[var(--page-ink)]">
              More {w.category.toLowerCase()} widgets <ArrowRight16Regular aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/** A modal shell: the centred glass panel on the home page, a side drawer (bottom sheet on phones) on /widgets. */
export function WidgetDialog({
  w,
  onClose,
  returnTo,
  kind,
  asLink = false,
}: {
  w: CatalogWidget | null;
  onClose: () => void;
  returnTo: RefObject<HTMLElement | null>;
  kind: "panel" | "drawer";
  asLink?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const open = !!w;
  useDialog(open, onClose, panel, returnTo);
  // Close on a click that starts and ends outside the panel (closing on press would let the release click what's underneath).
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
  if (!w) return null;
  const titleId = `wd-title-${kind}`;
  // Rendered at the top of the page's theme root, so it sits above the dock and nav and keeps the Scene's colours.
  const host = document.querySelector<HTMLElement>(".experience") ?? document.body;
  return createPortal(
    <div className={`wdialog wdialog-${kind}`} onPointerDown={onDown} onClick={onScrim} data-lenis-prevent>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="wdialog-box" data-lenis-prevent>
        <WidgetDetail key={w.name} w={w} asLink={asLink} onClose={onClose} titleId={titleId} stacked={kind === "drawer"} />
      </div>
    </div>,
    host,
  );
}
