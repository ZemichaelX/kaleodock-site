"use client";

import { WeatherMoon24Filled } from "@fluentui/react-icons";
import { Battery820Regular, Speaker220Regular, Wifi120Regular } from "@fluentui/react-icons";
import { useEffect } from "react";
import { IslandLive } from "@/components/hero/Island";
import { WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { StartGlyph } from "@/components/icons";
import { WidgetTile } from "@/components/widgets/Widgets";
import { SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import {
  DOCK_BOTTOM,
  DeskLayer,
  DeskWidgets,
  DockApp,
  DockGlyph,
  DockSep,
  DockSlot,
  ICON,
  IslandMorph,
  Keys,
  SCENE_APPS,
  SCENE_WIDGETS,
  StageDock,
  Swap,
  Wallpaper,
  preloadWalls,
  type Box,
  type WallSources,
} from "./deskKit";

/** Dock widget slots keep one width across Scenes, so a switch never shifts the dock. */
const SLOT_W = [0, 1].map((i) => Math.max(...Object.values(SCENE_WIDGETS).map((v) => WIDGET_WIDTH[v.dock[i]])));

/** The Island's first beat after a switch: the Scene's name and its keys. */
function Hello({ scene }: { scene: SceneId }) {
  const s = SCENE_BY_ID[scene];
  return (
    <span className="flex items-center gap-2.5">
      {scene === "desktop" ? (
        <StartGlyph size={16} />
      ) : scene === "night" ? (
        <WeatherMoon24Filled primaryFill="var(--accent)" style={{ width: 18, height: 18 }} />
      ) : (
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
      )}
      <span className="font-semibold text-[var(--ink)]">{s.name}</span>
      <Keys keys={["Alt", String(s.key)]} />
    </span>
  );
}

/** The status glyphs at the dock's end, as on any Windows desk. */
function Status() {
  const g = { width: 18, height: 18 };
  return (
    <DockSlot className="flex h-10 items-center gap-2 px-2 text-[var(--ink)]">
      <span className="flex items-center gap-2" aria-hidden>
        <Wifi120Regular style={g} />
        <Speaker220Regular style={g} />
        <Battery820Regular style={g} />
      </span>
    </DockSlot>
  );
}

/**
 * The showcase desk: wallpaper, desktop widgets, the Island and the dock for
 * one Scene. Every part re-dresses itself when the Scene changes.
 */
export function ShowcaseStage({ box, scene, hello, reduced, walls }: { box: Box; scene: SceneId; hello: boolean; reduced: boolean; walls: WallSources }) {
  const { size } = box;
  const apps = SCENE_APPS[scene].slice(0, size === "lg" ? 7 : size === "md" ? 5 : 4);
  const widgets = SCENE_WIDGETS[scene].dock;
  const tiles = size === "sm";

  // Decode every Scene's wallpaper in idle time, the loop's first.
  useEffect(() => preloadWalls([walls.focus, walls.game, walls.chill, walls.night, walls.stream, walls.code, walls.create]), [walls]);

  return (
    <DeskLayer box={box}>
      <Wallpaper scene={scene} srcs={walls} reduced={reduced} />
      <DeskWidgets scene={scene} size={size} reduced={reduced} top={size === "sm" ? 64 : 72} />

      <div className="absolute inset-x-0 top-3 z-20 flex justify-center">
        <IslandMorph
          k={hello ? `${scene}:hello` : `${scene}:live`}
          scene={scene}
          reduced={reduced}
          render={(k) => {
            const [id, kind] = k.split(":") as [SceneId, string];
            return kind === "hello" ? <Hello scene={id} /> : <IslandLive scene={id} compact={size !== "lg"} />;
          }}
        />
      </div>

      <div className="absolute inset-x-0 z-10 flex justify-center" style={{ bottom: DOCK_BOTTOM }}>
        <StageDock scene={scene} reduced={reduced}>
          <DockGlyph kind="start" />
          {size !== "sm" && <DockGlyph kind="search" />}
          <DockSep />
          {apps.map((a, i) => (
            <DockApp key={`a${i}`} app={a} scene={scene} reduced={reduced} open={SCENE_BY_ID[scene].open.includes(a)} demo={`app-${i}`} />
          ))}
          <DockSep />
          {widgets.map((w, i) => (
            <DockSlot key={`w${i}`}>
              {tiles ? (
                <Swap k={w} reduced={reduced}>
                  <WidgetTile id={w} size={ICON} still />
                </Swap>
              ) : (
                <span inert className="widget-chip grid place-items-center overflow-hidden rounded-[12px]" style={{ width: SLOT_W[i], height: ICON }}>
                  <Swap k={w} reduced={reduced}>
                    <span className="block" style={{ width: WIDGET_WIDTH[w], height: ICON }}>
                      <Widget id={w} scene={scene} />
                    </span>
                  </Swap>
                </span>
              )}
            </DockSlot>
          ))}
          {size === "lg" && (
            <>
              <DockSep />
              <Status />
            </>
          )}
        </StageDock>
      </div>
    </DeskLayer>
  );
}
