import { createContext, useContext, useSyncExternalStore } from "react";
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

/**
 * Round 24b (C): a dock with quick settings of its own (the tour's, which keeps its own
 * copy) gives its tray tiles that state instead, so they show what its panel says.
 */
export const CCStateOverride = createContext<CCState | null>(null);

export function useCCState(): CCState {
  const own = useContext(CCStateOverride);
  const shared = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => INITIAL,
  );
  return own ?? shared;
}
