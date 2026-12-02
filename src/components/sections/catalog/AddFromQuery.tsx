"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { loadSetup, MAX_WIDGETS_IN_DOCK } from "@/lib/dockSetup";
import { useScene } from "@/lib/state";
import { WIDGET_CATALOG } from "@/lib/widgetCatalog";
import { addFromCatalog, openPlayground } from "./addToDock";

/**
 * The home page end of "Add to dock" on /widgets: /?add=<widget> (clock,
 * weather, nowplaying, calendar, system or pomodoro) adds that playground
 * widget to the current Scene's dock and opens edit mode, once, then drops
 * the parameter from the address. Anything else is ignored.
 */
export function AddFromQuery() {
  const params = useSearchParams();
  const add = params.get("add");
  const { scene } = useScene();
  const sceneRef = useRef(scene.id);
  useEffect(() => {
    sceneRef.current = scene.id;
  }, [scene.id]);
  const done = useRef<string | null>(null);

  useEffect(() => {
    if (!add || done.current === add) return;
    done.current = add;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("add");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore: the address is a convenience
    }
    const w = WIDGET_CATALOG.find((x) => x.family === add && x.launch);
    if (!w) return;
    loadSetup();
    // Let the hero settle first; edit mode freezes scrolling.
    window.setTimeout(() => {
      if (addFromCatalog(sceneRef.current, w) === "full") openPlayground(`The dock holds up to ${MAX_WIDGETS_IN_DOCK} widgets. Drag one out to make room for ${w.name}.`);
    }, 600);
  }, [add]);

  return null;
}
