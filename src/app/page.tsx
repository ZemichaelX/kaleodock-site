import fs from "node:fs";
import path from "node:path";
import { Experience } from "@/components/Experience";
import { WallpaperProvider } from "@/components/sections/wallpapers/WallpaperProvider";
import { ALL_SCENES, type SceneId } from "@/lib/scenes";
import { readGallery } from "@/lib/wallpaperGallery.server";

/**
 * Real assets are picked up at build time:
 * - public/icons/<app>.svg|png (logos from svgl.app), plus <app>-on-dark for single-colour dark logos
 * - public/wallpapers/<scene>.avif|webp|jpg (desktop, focus, game, stream, chill, night)
 * - public/hero-art/<name>.jpg|webp|png (game-1, album-1, stream-frame, webcam) for the app windows
 * - public/demo/demo.mp4, which replaces the simulated tour in "See it in action"
 * Anything missing falls back to the coded placeholders.
 */
function listDir(dir: string) {
  try {
    return fs.readdirSync(path.join(process.cwd(), "public", dir));
  } catch {
    return [];
  }
}

function pick(files: string[], name: string, exts: string[]) {
  for (const ext of exts) {
    const f = files.find((x) => x.toLowerCase() === `${name}.${ext}`);
    if (f) return f;
  }
  return undefined;
}

export default function Page() {
  const iconFiles = listDir("icons");
  const icons: Record<string, string> = {};
  for (const app of ["chrome", "vscode", "spotify", "discord", "steam", "obs", "notion", "figma", "obsidian", "epic", "xbox", "twitch", "youtube", "netflix", "ytmusic", "firefox"]) {
    const f = pick(iconFiles, app, ["svg", "png", "webp"]);
    if (f) icons[app] = f;
    // A light-coloured version for dark scenes, when the logo is a single dark colour.
    const d = pick(iconFiles, `${app}-on-dark`, ["svg", "png", "webp"]);
    if (d) icons[`${app}-on-dark`] = d;
  }
  const wallFiles = listDir("wallpapers");
  const wallpapers: Partial<Record<SceneId, string>> = {};
  for (const s of ALL_SCENES) {
    const f = pick(wallFiles, s.id, ["avif", "webp", "jpg", "png"]);
    if (f) wallpapers[s.id] = `/wallpapers/${f}`;
  }
  const artFiles = listDir("hero-art");
  const art: Record<string, string> = {};
  for (const name of ["game-1", "album-1", "stream-frame", "webcam"]) {
    const f = pick(artFiles, name, ["jpg", "jpeg", "webp", "png", "avif"]);
    if (f) art[name] = `/hero-art/${f}`;
  }
  const demoFiles = listDir("demo");
  const demo = demoFiles.find((f) => f.toLowerCase() === "demo.mp4") ? "/demo/demo.mp4" : null;
  // The Wallpapers section's gallery: public/wallpapers/<category>/ when the owner adds
  // images there, otherwise the painted set in public/painted/ (see wallpaperGallery.server.ts).
  // One list for the section and the dock's picker (lib/wallpapers.ts), shared through WallpaperProvider.
  const gallery = readGallery();
  return (
    <WallpaperProvider gallery={gallery}>
      <Experience icons={icons} wallpapers={wallpapers} art={art} demo={demo} gallery={gallery} />
    </WallpaperProvider>
  );
}
