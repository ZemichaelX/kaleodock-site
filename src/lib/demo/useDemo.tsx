"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { DemoController, type DemoApi } from "./controller";
import type { DemoEvent, DemoStatus } from "./machine";

export type Demo = {
  /** The demo root: input inside it stops the script; the cursor layer covers it. */
  rootRef: RefObject<HTMLDivElement | null>;
  /** Cursor layer ref (pass to <DemoCursor>). */
  layerRef: (el: HTMLDivElement | null) => void;
  /** The machine's status: draw the play/pause button from this alone. */
  status: DemoStatus;
  /** Send the machine an event (userPause, userPlay, chapterSelect). */
  send: (e: DemoEvent) => void;
};

/**
 * Wires a DemoController to a section: the root element, the cursor layer, and
 * `ready` (the stage is mounted and motion isn't reduced). Visibility, the tab,
 * input and the idle timer are the controller's own. `script` and `reset` can
 * change every render; the latest ones are used.
 */
export function useDemo({
  name,
  ready,
  script,
  reset,
  stageRef,
}: {
  name: string;
  ready: boolean;
  script: (api: DemoApi) => Promise<void>;
  reset: () => void;
  /** What must be 40% in view to play, when the root holds more than the desk (controls, a caption). */
  stageRef?: RefObject<HTMLElement | null>;
}): Demo {
  const rootRef = useRef<HTMLDivElement>(null);
  const [ctl] = useState(() => new DemoController({ name, script, reset }));
  const m = useSyncExternalStore(ctl.subscribe, ctl.getSnapshot, ctl.getSnapshot);
  // The latest script and reset, without re-creating the controller.
  useEffect(() => {
    ctl.setOptions({ name, script, reset });
  }, [ctl, name, script, reset]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    ctl.attach(root, root.closest("section"), stageRef?.current ?? root);
    return () => ctl.dispose();
  }, [ctl, stageRef]);

  useEffect(() => {
    ctl.setReady(ready);
  }, [ctl, ready]);

  const layerRef = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return ctl.setCursor(null);
      const body = el.querySelector<HTMLElement>("[data-cursor-body]");
      const arrow = el.querySelector<HTMLElement>("[data-cursor-arrow]");
      const ripple = el.querySelector<HTMLElement>("[data-cursor-ripple]");
      ctl.setCursor(body && arrow && ripple ? { body, arrow, ripple } : null);
    },
    [ctl],
  );

  return { rootRef, layerRef, status: m.status, send: ctl.send };
}
