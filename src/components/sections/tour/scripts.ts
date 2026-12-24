/**
 * What the scripted cursor does in each chapter. Each step names its target
 * (a data-demo attribute on the stage) and clicks it the way a visitor would;
 * a step whose target is missing or covered is skipped by the controller.
 * The only things that happen without a click are what the real app does on
 * its own: the focus timer finishing (Timer done).
 */

import type { Dispatch } from "react";
import type { DemoApi } from "@/lib/demo";
import type { ChapterId, TourAction } from "./model";

type Step = (api: DemoApi, dispatch: Dispatch<TourAction>) => Promise<unknown>;

/** A Control Center tile, found by its label inside the open panel. */
const ccTile = (label: string) => () => document.querySelector(`#try [data-demo="cc"] [aria-label="${label}"]`);

export const CHAPTER_SCRIPTS: Record<ChapterId, Step[]> = {
  island: [
    (api) => api.wait(400),
    (api) => api.click("w-music", { beat: 2000, label: "play music" }),
    (api) => api.click("w-timer", { beat: 2000, label: "start focus timer" }),
    // Round 14: opening an app shows App launched for a moment (the caption's "the app you just opened").
    // Phones keep two apps in the dock (round 15), so there it opens Spotify.
    (api) => api.click(() => document.querySelector('#try [data-demo="app-discord"]') ?? document.querySelector('#try [data-demo="app-spotify"]'), { beat: 2600, label: "open an app" }),
    async (api, dispatch) => {
      api.act(() => dispatch({ type: "note" }), "timer done");
      await api.wait(1500);
    },
    (api) => api.click("dismiss", { beat: 1500, label: "dismiss timer done" }),
  ],
  scenes: [
    (api) => api.wait(500),
    (api) => api.click("skey-2", { beat: 2600, label: "Alt + 2" }),
    (api) => api.click("skey-5", { beat: 2600, label: "Alt + 5" }),
    // Round 14: the chapter opens on Code, so it goes home with Alt + 0 and ends back on Code.
    (api) => api.click("skey-0", { beat: 2200, label: "Alt + 0" }),
    (api) => api.click("skey-6", { beat: 1600, label: "Alt + 6" }),
  ],
  // As the caption says (truth check, row 2): right-click the dock, choose Widgets, add one.
  // The app opens its dock menu on Start or the empty glass; the cursor right-clicks Start.
  edit: [
    (api) => api.wait(400),
    (api) => api.click(() => document.querySelector('#try [data-demo="dock"] [data-face="start"]'), { beat: 900, label: "right-click the dock", right: true }),
    (api) => api.click("menu-widgets", { beat: 1000, label: "Widgets" }),
    (api) => api.click("tray-widget-clock", { beat: 1000, label: "add Clock" }),
    (api) => api.click("done", { beat: 1400, label: "done" }),
  ],
  control: [
    (api) => api.wait(400),
    (api) => api.click("status", { beat: 1100, label: "open Control Center" }),
    (api) => api.click(ccTile("Do not disturb"), { beat: 1100, label: "Do not disturb" }),
    (api) => api.click(ccTile("Warm screen"), { beat: 1600, label: "Warm screen" }),
    (api) => api.click(ccTile("Warm screen"), { beat: 800, label: "Warm screen off" }),
    (api) => api.click("status", { beat: 1000, label: "close Control Center" }),
  ],
};
