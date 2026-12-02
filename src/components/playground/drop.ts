"use client";

import { SIZE_PX, WIDGET_NAMES } from "@/components/widgets/Widgets";
import { dock, MAX_WIDGETS_IN_DOCK, type DockItem } from "@/lib/dockSetup";
import { edit, type DragSource, type DropTarget } from "@/lib/editMode";
import { APP_LABELS, type SceneId } from "@/lib/scenes";

export function itemName(i: DockItem) {
  return i.k === "app" ? APP_LABELS[i.id] : `${WIDGET_NAMES[i.id]} widget`;
}

/** Where the pointer holds a widget that is new to the desktop. */
export const NEW_GRAB = { dx: SIZE_PX.M.w / 2, dy: 24 };

function added(r: "ok" | "duplicate" | "full", name: string) {
  if (r === "duplicate") edit.say(`${name} is already in the dock.`);
  else if (r === "full") edit.say(`The dock holds up to ${MAX_WIDGETS_IN_DOCK} widgets. Put this one on the desktop.`);
  else edit.say(`Added ${name}.`);
  return r === "ok";
}

/** Applies a finished drag to the setup. */
export function applyDrop(scene: SceneId, src: DragSource, t: DropTarget, x: number, y: number) {
  if (!t) return;
  if (t.kind === "dock") {
    if (src.from === "tray") added(dock.insert(scene, src.item, t.index), itemName(src.item));
    else if (src.from === "dock") {
      dock.move(scene, src.index, t.index);
      edit.say(`Moved ${itemName(src.item)} to position ${t.index + 1}.`);
    } else {
      const item = { k: "widget" as const, id: src.id };
      if (added(dock.insert(scene, item, t.index), itemName(item))) dock.removeOverlay(scene, src.uid);
    }
    return;
  }
  if (t.kind === "desktop") {
    if (src.from === "overlay") {
      dock.moveOverlay(scene, src.uid, t.x - src.dx, t.y - src.dy);
      return;
    }
    if (src.item.k !== "widget") return;
    dock.addOverlay(scene, src.item.id, t.x - NEW_GRAB.dx, t.y - NEW_GRAB.dy, "M");
    if (src.from === "dock") dock.remove(scene, src.index);
    edit.say(`${WIDGET_NAMES[src.item.id]} is on the desktop.`);
    return;
  }
  // Dropped away from the dock and desktop: remove it.
  if (src.from === "dock") {
    dock.remove(scene, src.index);
    edit.poof(x, y);
    edit.say(`Removed ${itemName(src.item)}.`);
  } else if (src.from === "overlay") {
    dock.removeOverlay(scene, src.uid);
    edit.poof(x, y);
    edit.say(`Removed ${WIDGET_NAMES[src.id]} from the desktop.`);
  }
}
