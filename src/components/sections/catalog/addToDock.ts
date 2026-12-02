"use client";

import { WIDGET_NAMES } from "@/components/widgets/Widgets";
import { dock, MAX_WIDGETS_IN_DOCK } from "@/lib/dockSetup";
import { edit } from "@/lib/editMode";
import type { SceneId } from "@/lib/scenes";
import { scrollToY } from "@/lib/smoothScroll";
import type { CatalogWidget } from "@/lib/widgetCatalog";

/**
 * "Add to dock" from the catalogue: puts the widget's playground stand-in in
 * the current Scene's dock, goes back up to the hero and opens edit mode so
 * the tray shows. A full dock is reported to the caller and nothing moves.
 */
export function addFromCatalog(scene: SceneId, w: CatalogWidget): "ok" | "duplicate" | "full" | "none" {
  if (!w.family || !w.launch) return "none";
  const r = dock.insert(scene, { k: "widget", id: w.family });
  if (r === "full") {
    edit.say(`The dock holds up to ${MAX_WIDGETS_IN_DOCK} widgets.`);
    return r;
  }
  const as = WIDGET_NAMES[w.family];
  const label = as === w.name ? `the ${as} widget` : `${w.name}, shown here as the ${as} widget,`;
  openPlayground(r === "ok" ? `Added ${label} to the dock.` : `${as} is already in the dock.`);
  return r;
}

/**
 * Scrolls to the top, then starts edit mode. Edit mode freezes page
 * scrolling, so it waits until the page has arrived (1.8s at most).
 */
export function openPlayground(message?: string) {
  const start = () => {
    edit.start();
    if (message) edit.say(message);
  };
  if (window.scrollY <= 1) {
    start();
    return;
  }
  scrollToY(0);
  const t0 = performance.now();
  const wait = () => {
    const there = window.scrollY <= 1;
    if (there || performance.now() - t0 > 1800) {
      if (!there) scrollToY(0, { immediate: true });
      start();
      return;
    }
    requestAnimationFrame(wait);
  };
  requestAnimationFrame(wait);
}
