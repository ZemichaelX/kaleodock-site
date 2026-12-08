"use client";

import { Desktop16Regular, Dismiss16Regular, Document16Regular, Pin16Regular, PinOff16Regular } from "@fluentui/react-icons";
import { useSyncExternalStore, type MouseEvent as ReactMouseEvent, type RefObject } from "react";
import { AppIcon } from "@/components/icons";
import { dock, getSetup, layoutOf } from "@/lib/dockSetup";
import { edit } from "@/lib/editMode";
import { APP_LABELS, SCENE_BY_ID, type AppId, type SceneId } from "@/lib/scenes";
import type { Edge } from "@/lib/dockSetup";
import { Flyout, openFlyout } from "./Flyout";
import { APP_STATE, DESKTOP_RUNNING, RECENT, windowsOf, type Win } from "./sample";
import { flyoutStore, flyouts, useFlyoutOpen } from "./store";

/**
 * Round 16: the dock's app parts (Figma "Dock - taskbar parts"): window previews
 * on hover over a running app (464:27495), the app's right-click menu
 * (464:27614), and badges, progress and attention on its icon (464:27671). One
 * preview and one menu exist for the whole dock; an icon points them at itself
 * (a small store), so no icon carries a flyout of its own. Sample windows only.
 */

/* ---------- Which app the preview or menu is for, and which apps run ---------- */

type Target = { app: AppId; el: HTMLElement | null; index: number };
let target: Target | null = null;
const anchor: RefObject<HTMLElement | null> = {
  get current() {
    return target?.el ?? null;
  },
} as RefObject<HTMLElement | null>;
const targetListeners = new Set<() => void>();
function setTarget(t: Target | null) {
  target = t;
  targetListeners.forEach((fn) => fn());
}
function useTarget() {
  return useSyncExternalStore(
    (cb) => {
      targetListeners.add(cb);
      return () => targetListeners.delete(cb);
    },
    () => target,
    () => null,
  );
}

/** Apps closed from their menu, per Scene (a "New window" or a click opens them again). */
let closed: Record<string, true> = {};
const runListeners = new Set<() => void>();
function setClosed(key: string, on: boolean) {
  const next = { ...closed };
  if (on) next[key] = true;
  else delete next[key];
  closed = next;
  runListeners.forEach((fn) => fn());
}
export function useClosedApps() {
  return useSyncExternalStore(
    (cb) => {
      runListeners.add(cb);
      return () => runListeners.delete(cb);
    },
    () => closed,
    () => closed,
  );
}
/** The Scene's running apps (the Desktop Scene's from Figma 466:28317), less any closed from their menu. */
export function runningApps(scene: SceneId, shut: Record<string, true>): AppId[] {
  const base = scene === "desktop" ? DESKTOP_RUNNING : SCENE_BY_ID[scene].open;
  return base.filter((a) => !shut[`${scene}:${a}`]);
}
/** Badge, progress and attention for an icon (the Desktop Scene's sample). */
export function appState(scene: SceneId, app: AppId) {
  return scene === "desktop" ? APP_STATE[app] : undefined;
}

/* ---------- Hooks for an app icon ---------- */

let hoverTimer = 0;
let leaveTimer = 0;

/** What an app icon in the dock does for its preview and menu. */
export function appIconHandlers(app: AppId, index: number, running: boolean) {
  const show = (el: HTMLElement) => {
    window.clearTimeout(leaveTimer);
    window.clearTimeout(hoverTimer);
    if (!running) return;
    // Figma: over an app icon for 400 ms.
    hoverTimer = window.setTimeout(() => {
      const cur = flyoutStore.get();
      if (cur && cur !== "app-preview") return;
      setTarget({ app, el, index });
      flyouts.open("app-preview");
    }, 400);
  };
  const hide = () => {
    window.clearTimeout(hoverTimer);
    window.clearTimeout(leaveTimer);
    leaveTimer = window.setTimeout(() => flyouts.close("app-preview"), 220);
  };
  const menu = (el: HTMLElement, byKey: boolean) => {
    window.clearTimeout(hoverTimer);
    setTarget({ app, el, index });
    openFlyout("app-menu", byKey);
  };
  return {
    /** On the icon's slot, which magnification never moves (the glyph moves inside it), so hover holds steady. */
    slot: {
      onPointerEnter: (e: { currentTarget: HTMLElement; pointerType: string }) => e.pointerType === "mouse" && show(e.currentTarget),
      onPointerLeave: hide,
    },
    button: {
      onPointerDown: () => {
        window.clearTimeout(hoverTimer);
        flyouts.close("app-preview");
      },
      onContextMenu: (e: ReactMouseEvent<HTMLElement>) => {
        e.preventDefault();
        menu(e.currentTarget, e.detail === 0 && e.button !== 2);
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        // The Menu key and Shift + F10 open the app's menu, as on Windows.
        if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
          e.preventDefault();
          menu(e.currentTarget, true);
        }
      },
    },
  };
}

/* ---------- The preview and the menu ---------- */

function Thumb({ kind }: { kind: Win["kind"] }) {
  // A plain sketch of the window, in off-whites (Figma: light thumbnails on the Light tone, dark on Dark).
  const rows = kind === "list" ? 5 : kind === "code" ? 6 : 3;
  return (
    <span className={`td-thumb relative block h-[124px] w-full overflow-hidden rounded-[4px] is-${kind}`} aria-hidden>
      {kind === "docs" && <span className="td-thumb-side absolute bottom-3 left-3 top-3 w-[30%] rounded-[2px]" />}
      <span className={`absolute inset-y-3 right-3 flex flex-col gap-2 ${kind === "docs" ? "left-[40%]" : "left-3"}`}>
        {Array.from({ length: rows }, (_, i) => (
          <span key={i} className="td-thumb-line block h-2 rounded-[2px]" style={{ width: `${[70, 90, 55, 80, 60, 75][i]}%` }} />
        ))}
        {(kind === "page" || kind === "canvas") && (
          <span className="mt-1 flex gap-2">
            <span className="td-thumb-box block h-9 flex-1 rounded-[2px]" />
            <span className="td-thumb-box block h-9 flex-1 rounded-[2px]" />
          </span>
        )}
      </span>
    </span>
  );
}

export function AppFlyouts({ edge, reduced, scene }: { edge: Edge; reduced: boolean; scene: SceneId }) {
  const t = useTarget();
  const previewOpen = useFlyoutOpen("app-preview");
  const shut = useClosedApps();
  const app = t?.app;
  const name = app ? APP_LABELS[app] : "";
  const wins = app ? windowsOf(app, scene, name) : [];
  const running = app ? runningApps(scene, shut).includes(app) : false;
  const pinned = app ? layoutOf(getSetup(), scene).items.some((i) => i.k === "app" && i.id === app) : false;
  const hoverKeep = {
    onPointerEnter: () => window.clearTimeout(leaveTimer),
    onPointerLeave: () => {
      leaveTimer = window.setTimeout(() => flyouts.close("app-preview"), 220);
    },
  };
  const closeApp = () => {
    if (!app) return;
    setClosed(`${scene}:${app}`, true);
    flyouts.close();
    edit.say(`${name} closed.`);
  };
  return (
    <>
      <Flyout id="app-preview" anchor={anchor} edge={edge} align="center" label={`${name} windows`} reduced={reduced} className="rounded-[20px] p-2">
        {previewOpen && app && (
          <div className="td-previews flex max-w-[calc(4*216px)] gap-2 overflow-x-auto overscroll-contain" {...hoverKeep}>
            {wins.map((w) => (
              <div key={w.id} className="td-wincard group relative flex w-[216px] shrink-0 flex-col gap-2 rounded-[14px] p-2" onAuxClick={(e) => e.button === 1 && closeApp()}>
                <span className="flex items-center gap-2 pr-6">
                  <AppIcon app={app} size={16} />
                  <span className="truncate text-[12px] font-semibold leading-4 text-[var(--ink)]">{w.title}</span>
                </span>
                <Thumb kind={w.kind} />
                <button type="button" aria-label={`Close ${w.title}`} onClick={closeApp} className="td-x td-wincard-x absolute right-2 top-1.5 grid h-6 w-6 place-items-center rounded-full">
                  <Dismiss16Regular aria-hidden style={{ width: 14, height: 14 }} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Flyout>
      <Flyout id="app-menu" anchor={anchor} edge={edge} align="center" role="menu" label={`${name} menu`} reduced={reduced} width={256} className="rounded-[20px] p-2">
        {app && (
          <div className="flex flex-col">
            {RECENT[app] && (
              <>
                <span className="t-caption px-3 pb-1 pt-2 text-[var(--ink-2)]">Recent</span>
                {RECENT[app]!.map((f) => (
                  <button key={f} type="button" role="menuitem" onClick={() => flyouts.close()} className="td-row flex items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[12.5px] font-medium leading-4 text-[var(--ink)]">
                    <Document16Regular aria-hidden style={{ width: 16, height: 16 }} />
                    <span className="truncate">{f}</span>
                  </button>
                ))}
                <span className="td-line mx-3 my-1.5" aria-hidden />
              </>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setClosed(`${scene}:${app}`, false);
                flyouts.close();
              }}
              className="td-row flex items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[12.5px] font-medium leading-4 text-[var(--ink)]"
            >
              <Desktop16Regular aria-hidden style={{ width: 16, height: 16 }} />
              <span className="flex-1">New window</span>
              <span className="t-caption text-[var(--ink-2)]">Ctrl + N</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                flyouts.close();
                if (pinned && t) {
                  const i = layoutOf(getSetup(), scene).items.findIndex((x) => x.k === "app" && x.id === app);
                  if (i >= 0) dock.remove(scene, i);
                  edit.say(`${name} unpinned.`);
                } else if (app) {
                  dock.insert(scene, { k: "app", id: app });
                  edit.say(`${name} pinned.`);
                }
              }}
              className="td-row flex items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[12.5px] font-medium leading-4 text-[var(--ink)]"
            >
              {pinned ? <PinOff16Regular aria-hidden style={{ width: 16, height: 16 }} /> : <Pin16Regular aria-hidden style={{ width: 16, height: 16 }} />}
              {pinned ? "Unpin from dock" : "Pin to dock"}
            </button>
            {running && (
              <>
                <span className="td-line mx-3 my-1.5" aria-hidden />
                <button type="button" role="menuitem" onClick={closeApp} className="td-row flex items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[12.5px] font-medium leading-4 text-[var(--ink)]">
                  <Dismiss16Regular aria-hidden style={{ width: 16, height: 16 }} />
                  <span className="flex-1">{wins.length > 1 ? `Close all ${wins.length} windows` : "Close window"}</span>
                  {wins.length === 1 && <span className="t-caption text-[var(--ink-2)]">Alt + F4</span>}
                </button>
              </>
            )}
          </div>
        )}
      </Flyout>
    </>
  );
}

/* ---------- Badge, progress and attention on an icon (inside its scaled glyph box) ---------- */

export function AppMarks({ scene, app, box, running }: { scene: SceneId; app: AppId; box: number; running: boolean }) {
  const st = running ? appState(scene, app) : undefined;
  if (!st) return null;
  const k = box / 44;
  return (
    <>
      {st.attention && <span className="td-attn absolute rounded-[12px]" style={{ inset: 0 }} aria-hidden />}
      {st.badge ? (
        <span className="td-badge absolute grid place-items-center" style={{ top: 4 * k, right: 2 * k, height: 16 * k, minWidth: 16 * k, borderRadius: 8 * k, fontSize: 11 * k, padding: `0 ${4 * k}px` }} aria-hidden>
          {st.badge > 99 ? "99+" : st.badge}
        </span>
      ) : null}
      {st.progress !== undefined && (
        <span className="td-progress absolute left-1/2 block overflow-hidden rounded-full" style={{ bottom: 3 * k, width: 24 * k, height: 3 * k, marginLeft: -12 * k }} aria-hidden>
          <span className="block h-full w-full origin-left rounded-full" style={{ transform: `scaleX(${st.progress})` }} />
        </span>
      )}
    </>
  );
}

/** What a screen reader hears about an icon's state. */
export function appStateLabel(scene: SceneId, app: AppId, running: boolean) {
  const st = running ? appState(scene, app) : undefined;
  const bits = [running ? "running" : "", st?.badge ? `${st.badge} new` : "", st?.progress !== undefined ? `${Math.round(st.progress * 100)}% done` : "", st?.attention ? "needs attention" : ""].filter(Boolean);
  return bits.length ? `, ${bits.join(", ")}` : "";
}

export function useRunningApps(scene: SceneId) {
  const shut = useClosedApps();
  return runningApps(scene, shut);
}

