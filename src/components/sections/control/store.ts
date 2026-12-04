import { useSyncExternalStore } from "react";
import { INITIAL, reduce, type CCAction, type CCState } from "./model";

/**
 * The quick settings, shared: the dock's quick-settings panel and the Control
 * Center section read and change this one state, so turning Wi-Fi off in one
 * shows in the other. Only the components that read it re-render. The tour's
 * scripted demo keeps its own copy, so playing it never changes these.
 */
let state: CCState = INITIAL;
const listeners = new Set<() => void>();

export function dispatchCC(a: CCAction) {
  const next = reduce(state, a);
  if (next === state) return;
  state = next;
  listeners.forEach((fn) => fn());
}

export function useCCState(): CCState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => INITIAL,
  );
}
