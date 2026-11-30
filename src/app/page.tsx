import fs from "node:fs";
import path from "node:path";
import { Experience } from "@/components/Experience";
import { SCENES, type SceneId } from "@/lib/scenes";

/**
 * Real assets are picked up at build time:
 * - public/icons/<app>.svg|png (chrome, vscode, spotify, discord, steam, obs, notion, figma)
 * - public/wallpapers/<scene>.avif|webp|jpg (focus, game, stream, chill, night)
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
  for (const app of ["chrome", "vscode", "spotify", "discord", "steam", "obs", "notion", "figma"]) {
    const f = pick(iconFiles, app, ["svg", "png", "webp"]);
    if (f) icons[app] = f;
  }
  const wallFiles = listDir("wallpapers");
  const wallpapers: Partial<Record<SceneId, string>> = {};
  for (const s of SCENES) {
    const f = pick(wallFiles, s.id, ["avif", "webp", "jpg", "png"]);
    if (f) wallpapers[s.id] = `/wallpapers/${f}`;
  }
  return <Experience icons={icons} wallpapers={wallpapers} />;
}
