import fs from "node:fs";
import path from "node:path";

/**
 * The real app logos in public/icons (svgl.app), picked up at build time, plus an
 * <app>-on-dark version where a single-colour logo needs one on dark backgrounds.
 * The home page passes the map to SceneProvider; pages without one (/wallpapers,
 * /thanks) pass it to their dock pictures (IconSetProvider, round 25).
 */
const APPS = ["chrome", "vscode", "spotify", "discord", "steam", "obs", "notion", "figma", "obsidian", "epic", "xbox", "twitch", "youtube", "netflix", "ytmusic", "firefox"];

function pick(files: string[], name: string, exts: string[]) {
  for (const ext of exts) {
    const f = files.find((x) => x.toLowerCase() === `${name}.${ext}`);
    if (f) return f;
  }
  return undefined;
}

export function appIconMap(): Record<string, string> {
  let files: string[] = [];
  try {
    files = fs.readdirSync(path.join(process.cwd(), "public", "icons"));
  } catch {
    return {};
  }
  const icons: Record<string, string> = {};
  for (const app of APPS) {
    const f = pick(files, app, ["svg", "png", "webp"]);
    if (f) icons[app] = f;
    const d = pick(files, `${app}-on-dark`, ["svg", "png", "webp"]);
    if (d) icons[`${app}-on-dark`] = d;
  }
  return icons;
}
