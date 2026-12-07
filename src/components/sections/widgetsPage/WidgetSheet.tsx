"use client";

import { Add16Regular, ArrowRight16Regular, Desktop16Regular, Dismiss16Regular, Link16Regular } from "@fluentui/react-icons";
import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { MiniIcon } from "@/components/sections/CatalogMini";
import { BrandLogo, hasLogo } from "@/components/sections/catalog/BrandLogo";
import { addHref } from "@/components/sections/catalog/addLink";
import { tintStyle } from "@/components/sections/wall/WallCard";
import { useDialog } from "@/components/sections/wall/WidgetDetail";
import { CATALOG_SIZES, NOT_AFFILIATED, SIZE_LABEL, SIZE_PX, type CatalogSize, type CatalogWidget } from "@/lib/widgetCatalog";
import { WidgetFace } from "./WidgetFace";

/** The one sample-data line, everywhere a widget is shown large. */
export const SAMPLE_LINE = `Sample numbers. ${NOT_AFFILIATED}`;

/** The size picker: Small, Medium, Large as equal segments (radio group, arrow keys move). */
function SizeSeg({ size, onSize, name }: { size: CatalogSize; onSize: (s: CatalogSize) => void; name: string }) {
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = CATALOG_SIZES[(CATALOG_SIZES.indexOf(size) + d + 3) % 3];
    onSize(next);
    (e.currentTarget.parentElement?.querySelector(`[data-size="${next}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={`${name} size`} className="wpg-seg is-wide">
      {CATALOG_SIZES.map((s) => (
        <button key={s} type="button" role="radio" aria-checked={size === s} tabIndex={size === s ? 0 : -1} data-size={s} onClick={() => onSize(s)} onKeyDown={key} className="t-label font-semibold">
          {SIZE_LABEL[s]}
        </button>
      ))}
    </div>
  );
}

/** The widget large on a wallpaper, scaled down only when the stage is narrower than the widget. */
function Stage({ w, size, onClose }: { w: CatalogWidget; size: CatalogSize; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const px = SIZE_PX[size];
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const room = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      // The preview keeps --stage-inset clear on each side (16px on phones, as in Figma Detail 390).
      const inset = parseFloat(cs.getPropertyValue("--stage-inset")) || 6;
      setFit(Math.min(1, (el.clientWidth - inset * 2) / px.w, room / px.h));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [px.w, px.h]);
  return (
    <div ref={box} className="wpg-stage" data-size={size}>
      <div className="wpg-stage-item" style={{ width: px.w, height: px.h, "--fit": fit } as CSSProperties}>
        <div className="wpg-card is-static" data-size={size} style={tintStyle(w)}>
          <WidgetFace w={w} size={size} live />
        </div>
      </div>
      <button type="button" onClick={onClose} data-autofocus aria-label="Close" className="wpg-x">
        <Dismiss16Regular aria-hidden />
      </button>
    </div>
  );
}

/**
 * Everything about one widget (Figma, Widgets - Detail): the widget large on
 * a wallpaper with a 32px glass X in its corner, the category and launch
 * status, the line, the size picker, where it lives and what it needs, the
 * services it names, and what to do next. A side panel on desktop, a bottom
 * sheet with a grab handle on phones. Closes with the X, Esc or a click on
 * the dimmed page; focus goes back to the card.
 */
export function WidgetSheet({ w, size, onClose, returnTo, onMore }: { w: CatalogWidget | null; size?: CatalogSize; onClose: () => void; returnTo: RefObject<HTMLElement | null>; onMore: (w: CatalogWidget) => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useDialog(!!w, onClose, panel, returnTo);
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
  if (!w) return null;
  const host = document.querySelector<HTMLElement>(".experience") ?? document.body;
  return createPortal(
    <div className="wpg-scrim" onPointerDown={onDown} onClick={onScrim} data-lenis-prevent>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="wpg-sheet-title" tabIndex={-1} className="wpg-sheet" data-lenis-prevent>
        <span className="wpg-grab" aria-hidden />
        <SheetBody key={w.name} w={w} start={size ?? w.size} onClose={onClose} onMore={onMore} />
      </div>
    </div>,
    host,
  );
}

function SheetBody({ w, start, onClose, onMore }: { w: CatalogWidget; start: CatalogSize; onClose: () => void; onMore: (w: CatalogWidget) => void }) {
  const [size, setSize] = useState<CatalogSize>(start);
  const brands = (w.brands ?? []).filter(hasLogo);
  return (
    <>
      <Stage w={w} size={size} onClose={onClose} />
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-2 t-label font-semibold text-[var(--kd-ink-secondary)]">
            <MiniIcon name={w.name} className="h-4 w-4 shrink-0" />
            {w.category}
          </span>
          <span className={`wpg-status t-caption font-semibold ${w.launch ? "is-launch" : ""}`}>{w.launch ? "At launch" : "Coming soon"}</span>
        </div>
        <h2 id="wpg-sheet-title" className="t-h3 text-[var(--kd-ink-primary)]">
          {w.name}
        </h2>
      </div>
      <p className="t-body text-[var(--kd-ink-secondary)]">{w.line}</p>
      <SizeSeg size={size} onSize={setSize} name={w.name} />
      <dl className="wpg-facts">
        <div>
          <dt>
            <Desktop16Regular aria-hidden /> Where it lives
          </dt>
          <dd>{w.lives === "desktop" ? "On the desktop" : w.lives === "dock" ? "In the dock" : "In the dock or on the desktop"}</dd>
        </div>
        <div>
          <dt>
            <Link16Regular aria-hidden /> What it needs
          </dt>
          <dd>{w.needs ?? "Nothing to sign in to"}</dd>
        </div>
      </dl>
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
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
        {w.launch && w.family ? (
          <Link href={addHref(w.family)} className="wpg-action is-accent t-small font-semibold" aria-label={`Add ${w.name} to the dock on the home page`}>
            <Add16Regular aria-hidden /> Add to dock
          </Link>
        ) : (
          <span className="wpg-action t-small font-semibold">{w.launch ? "In the app at launch" : "Coming soon"}</span>
        )}
        <button
          type="button"
          className="wpg-more t-small font-semibold"
          onClick={() => {
            onClose();
            onMore(w);
          }}
        >
          More {w.category.toLowerCase()} widgets <ArrowRight16Regular aria-hidden />
        </button>
      </div>
      <p className="wpg-esc t-caption">
        <kbd>Esc</kbd> or click outside to close
      </p>
    </>
  );
}
