import type { TrayPlan } from "./SystemTray";

/**
 * The full bottom dock's collapse rules when it is tight (not phones, not while editing),
 * shared by the hero (playground/Dock.tsx, fitBottom) and every other dock
 * (DockFace.tsx, fitFull). Round 34 (owner): the real dock never scrolls its apps, so widgets
 * give way first and every app stays in view. In this order, while the dock is too wide:
 *
 *   1. widgets after the fifth (the 1920-only ones) go, from the end;
 *   2. the Calendar goes, whole (round 32, owner: it shows the next event or nothing; the
 *      clock already shows the date). Its place is not given to another widget;
 *   3. Now playing drops its label (cover and pause);
 *   4. the other widgets go, from the end. From 1280 wide (`wide`) the tray's language and
 *      privacy rank above them (round 32: at 1366 x 768 every Scene keeps the language tile);
 *      below 1280 they go before the widgets;
 *   5. only then, when even no widgets and the smallest tray leave no room, apps leave the view
 *      from the end.
 *
 * Room left gives back the language and privacy, then the full tiles. The Clock never goes.
 */
export function collapseDock<T extends { id: string }>({
  apps,
  widgets,
  appsW,
  chipW,
  trayW,
  inner,
  plan0,
  wide,
  fullTiles,
}: {
  /** How many apps the dock has. */
  apps: number;
  /** Its widgets in order (at most MAX_WIDGETS_IN_DOCK). */
  widgets: T[];
  /** The apps group's width with k apps (Start and Search included). */
  appsW: (k: number) => number;
  /** A chip's width as drawn, compact or not. */
  chipW: (id: string, slim: boolean) => number;
  /** The tray group's width for a plan. */
  trayW: (p: TrayPlan) => number;
  /** The room inside the dock. */
  inner: number;
  /** The tray's smallest plan (tiles as icons, no language or privacy). */
  plan0: TrayPlan;
  wide: boolean;
  fullTiles: TrayPlan["tiles"];
}) {
  let list = widgets;
  let a = Math.min(8, apps);
  let n = list.length;
  const slim = new Set<string>();
  const rowW = () => (n ? list.slice(0, n).reduce((t, w) => t + chipW(w.id, slim.has(w.id)), 0) + 6 * (n - 1) : 0);
  // Separators sit in the middle of the group gaps; each gap needs 16px.
  const need = (p: TrayPlan) => appsW(a) + rowW() + trayW(p) + (n ? 2 * 16 + 2 : 16 + 1);
  const fits = (p: TrayPlan) => need(p) <= inner;
  const extras: TrayPlan = { ...plan0, extras: true };
  // From 1280 the language and privacy rank above the widgets, so the steps aim to keep them.
  const target = wide ? extras : plan0;

  while (!fits(target) && n > 5) n--;
  if (!fits(target) && list.slice(0, n).some((w) => w.id === "calendar")) {
    list = list.filter((w) => w.id !== "calendar");
    n--;
  }
  if (!fits(target) && list.slice(0, n).some((w) => w.id === "nowplaying")) slim.add("nowplaying");
  // From 1280 the widgets give way to the language and privacy; below it, after them.
  while (!fits(target) && n > 0) n--;
  while (!fits(plan0) && n > 0) n--;
  // The last resort: no widgets and the smallest tray, and the apps still don't fit.
  while (!fits(plan0) && a > 1) a--;

  let plan = plan0;
  if (fits(extras)) plan = extras;
  const full: TrayPlan = { ...plan, tiles: fullTiles };
  if (fits(full)) plan = full;
  return { a, n, list, slim, plan, dropped: list !== widgets };
}
