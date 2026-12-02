"use client";

import { Add16Regular, ArrowUp16Regular } from "@fluentui/react-icons";
import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { MiniBody, MiniIcon } from "@/components/sections/CatalogMini";
import { WIDGET_NAMES } from "@/components/widgets/Widgets";
import { MAX_WIDGETS_IN_DOCK } from "@/lib/dockSetup";
import { useScene } from "@/lib/state";
import { SHAPE_LABEL, type CatalogWidget } from "@/lib/widgetCatalog";
import { addFromCatalog, openPlayground } from "./addToDock";
import { AddAsLink, addHref } from "./addLink";

function describeTile(w: CatalogWidget) {
  return `${w.name}, ${SHAPE_LABEL[w.shape].toLowerCase()} widget${w.launch ? "" : ", coming soon"}`;
}

/** The hover action: Add to dock, a quiet note, or nothing for Coming soon. */
function Action({ w, feature }: { w: CatalogWidget; feature?: boolean }) {
  const asLink = useContext(AddAsLink);
  if (!w.launch) return null;
  if (!w.family) return <span className={`cat-note ${feature ? "" : "w-full justify-center"}`}>In the app at launch</span>;
  if (asLink) {
    const as = WIDGET_NAMES[w.family];
    return (
      <Link
        href={addHref(w.family)}
        onClick={(e) => e.stopPropagation()}
        className={`cat-add flex h-8 items-center justify-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-semibold ${feature ? "" : "w-full"}`}
        aria-label={`Add ${w.name} to the dock on the home page${as === w.name ? "" : `, as the ${as} widget`}`}
      >
        <Add16Regular aria-hidden />
        Add to dock
      </Link>
    );
  }
  return <DockAction w={w} feature={feature} />;
}

/** Add to dock, straight into the playground on this page. */
function DockAction({ w, feature }: { w: CatalogWidget; feature?: boolean }) {
  const { scene } = useScene();
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const t = window.setTimeout(() => setFull(false), 6000);
    return () => window.clearTimeout(t);
  }, [full]);

  if (!w.family) return null;
  const as = WIDGET_NAMES[w.family];
  return (
    <span className={`flex min-w-0 flex-col gap-1.5 ${feature ? "items-end" : "w-full"}`}>
      {full && (
        <span role="status" className="cat-full text-[11.5px] font-medium leading-[14px]">
          The dock holds {MAX_WIDGETS_IN_DOCK} widgets.
        </span>
      )}
      {/* One button for both states, so focus stays put when the label changes. */}
      <button
        type="button"
        className={`cat-add flex h-8 items-center justify-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-semibold ${feature ? "" : "w-full"}`}
        aria-label={full ? "Open the dock editor to make room" : `Add ${w.name} to the dock${as === w.name ? "" : `, as the ${as} widget`}`}
        onClick={(e) => {
          e.stopPropagation();
          if (full) {
            setFull(false);
            openPlayground(`The dock holds up to ${MAX_WIDGETS_IN_DOCK} widgets. Drag one out to make room.`);
            return;
          }
          if (addFromCatalog(scene.id, w) === "full") setFull(true);
        }}
      >
        {full ? <ArrowUp16Regular aria-hidden /> : <Add16Regular aria-hidden />}
        {full ? "Make room" : "Add to dock"}
      </button>
    </span>
  );
}

const SOON = "catalog-soon shrink-0 rounded-[6px] px-1.5 py-0.5 text-[10px] font-semibold leading-[12px]";

function Title({ w, big, tag = true }: { w: CatalogWidget; big?: boolean; tag?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <MiniIcon name={w.name} className={`cat-icon shrink-0 ${big ? "h-[18px] w-[18px]" : "h-4 w-4"}`} />
      <span className={`truncate font-semibold text-[var(--page-ink)] ${big ? "text-[15px] leading-[19px]" : "text-[12.5px] leading-[16px]"}`}>{w.name}</span>
      {!w.launch && tag && <span className={`${SOON} ml-auto`}>Coming soon</span>}
    </span>
  );
}

/** One preview in the masonry, at the widget's real shape. */
export function CatalogTile({ w, open, onOpen }: { w: CatalogWidget; open: boolean; onOpen: () => void }) {
  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={describeTile(w)}
      onClick={onOpen}
      className={`cat-tile cat-${w.shape} ${w.launch ? "" : "is-soon"} ${open ? "is-open" : ""}`}
    >
      <div className="cat-face flex h-full flex-col overflow-hidden rounded-[12px]">
        <div className="px-3 pt-2.5">
          <Title w={w} tag={w.shape !== "s"} />
        </div>
        <div className={`cat-body flex min-h-0 min-w-0 flex-1 px-3.5 pt-1.5 ${!w.launch && w.shape === "s" ? "pb-8" : "pb-3"} ${w.shape === "w" ? "items-stretch" : "items-center"}`} aria-hidden>
          <MiniBody name={w.name} z={w.shape} />
        </div>
        {/* Small tiles have no room beside the name: the tag sits at the foot. */}
        {!w.launch && w.shape === "s" && <span className={`${SOON} absolute bottom-2.5 left-3`}>Coming soon</span>}
        {w.launch && (
          <div className="cat-action">
            <Action w={w} />
          </div>
        )}
      </div>
    </div>
  );
}

/** A featured pick: bigger, with a one-line note and the action always shown. */
export function FeaturedCard({ w }: { w: CatalogWidget }) {
  return (
    <div role="group" tabIndex={0} aria-label={describeTile(w)} className={`cat-feature ${w.launch ? "" : "is-soon"}`}>
      <div className="cat-feature-face flex h-full flex-col rounded-[16px]">
        <div className="cat-body flex h-[164px] min-w-0 items-center px-5 pt-4" aria-hidden>
          <MiniBody name={w.name} z="m" />
        </div>
        <div className="flex flex-1 flex-col items-start justify-end gap-3 px-5 pb-4 pt-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1 self-stretch lg:self-auto">
            <Title w={w} big />
            {w.featured && <p className="line-clamp-2 min-h-[34px] text-[12.5px] leading-[17px] text-[var(--page-ink-2)]">{w.featured}</p>}
          </div>
          {w.launch && (
            <div className="shrink-0">
              <Action w={w} feature />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
