/**
 * What the scripted cursor does in each chapter. Each step names its target
 * (a data-demo attribute on the stage) and clicks it the way a visitor would;
 * a step whose target is missing or covered is skipped by the controller.
 * The only things that happen without a click are what the real app does on
 * its own: a reminder arriving.
 */

import type { Dispatch } from "react";
import type { DemoApi } from "@/lib/demo";
import type { ChapterId, TourAction } from "./model";

type Step = (api: DemoApi, dispatch: Dispatch<TourAction>) => Promise<unknown>;

/** A Control Center tile, found by its label inside the open panel. */
const ccTile = (label: string) => () => document.querySelector(`#tour [data-demo="cc"] [aria-label="${label}"]`);

export const CHAPTER_SCRIPTS: Record<ChapterId, Step[]> = {
  dock: [
    async (api) => {
      await api.wait(500);
      // Along the dock from Start across the apps: they grow under the cursor.
      await api.glideOver("dock", { x: 0.05, y: 0.55 }, { x: 0.5, y: 0.55 }, 1700, "dock sweep");
      await api.wait(300);
      api.leave();
    },
    (api) => api.click("w-weather", { beat: 2400, label: "open weather" }),
    (api) => api.click("w-weather", { beat: 600, label: "close weather" }),
  ],
  island: [
    (api) => api.wait(400),
    (api) => api.click("w-music", { beat: 2000, label: "play music" }),
    (api) => api.click("w-timer", { beat: 2000, label: "start focus timer" }),
    async (api, dispatch) => {
      api.act(() => dispatch({ type: "note" }), "reminder arrives");
      await api.wait(1500);
    },
    (api) => api.click("snooze", { beat: 1500, label: "snooze reminder" }),
  ],
  scenes: [
    (api) => api.wait(500),
    (api) => api.click("skey-2", { beat: 2600, label: "Alt + 2" }),
    (api) => api.click("skey-5", { beat: 2600, label: "Alt + 5" }),
    (api) => api.click("skey-6", { beat: 2600, label: "Alt + 6" }),
    (api) => api.click("skey-0", { beat: 1600, label: "Alt + 0" }),
  ],
  edit: [
    (api) => api.wait(400),
    (api) => api.click("edit", { beat: 1000, label: "edit" }),
    (api) => api.click("tray-app-obsidian", { beat: 900, label: "add Obsidian" }),
    (api) => api.click("tray-widget-clock", { beat: 1000, label: "add Clock" }),
    (api) => api.click("done", { beat: 1400, label: "done" }),
  ],
  control: [
    (api) => api.wait(400),
    (api) => api.click("status", { beat: 1100, label: "open Control Center" }),
    (api) => api.click(ccTile("Do not disturb"), { beat: 1100, label: "Do not disturb" }),
    (api) => api.click(ccTile("Night light"), { beat: 1600, label: "Night light" }),
    (api) => api.click(ccTile("Night light"), { beat: 800, label: "Night light off" }),
    (api) => api.click("status", { beat: 1000, label: "close Control Center" }),
  ],
};
