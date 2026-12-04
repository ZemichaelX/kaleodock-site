"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { DemoController, type DemoApi, type DemoState } from "./controller";

export type Demo = {
  /** The demo root: input inside it stops the script; the cursor layer covers it. */
  rootRef: RefObject<HTMLDivElement | null>;
  /** Cursor layer ref (pass to <DemoCursor>). */
  layerRef: (el: HTMLDivElement | null) => void;
  state: DemoState;
  /** Play the script again from now (after a chapter pick), dropping any hold. */
  restart: () => void;
};

/**
 * Wires a DemoController to a section: the root element, the cursor layer, and
 * whether autoplay is allowed (`enabled`: motion not reduced and not paused).
 * `script` and `reset` can change every render; the latest ones are used.
 */
export function useDemo({ name, enabled, script, reset }: { name: string; enabled: boolean; script: (api: DemoApi) => Promise<void>; reset: () => void }): Demo {
  const rootRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<DemoState>("off");
  const [ctl] = useState(() => new DemoController({ name, script, reset, onState: setState }));
  // The latest script and reset, without re-creating the controller.
  useEffect(() => {
    ctl.setOptions({ name, script, reset, onState: setState });
  }, [ctl, name, script, reset]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    ctl.attach(root, root.closest("section"));
    return () => ctl.dispose();
  }, [ctl]);

  useEffect(() => {
    ctl.setEnabled(enabled);
  }, [ctl, enabled]);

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

  const restart = useCallback(() => ctl.restart(), [ctl]);

  return { rootRef, layerRef, state, restart };
}
