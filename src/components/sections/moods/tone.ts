import { deskSrc, thumbSrc } from "@/lib/wallImages";
import type { CSSProperties } from "react";
import { SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import { chipPairs } from "@/lib/accent";

export type MoodId = Exclude<SceneId, "desktop">;

/**
 * Each Scene desk's colours, from the Figma component set "Scenes desk" (142:5808).
 * The desk's widgets take the wallpaper's tone (light glass and dark ink on Focus,
 * Chill and Create; dark glass and light ink on the rest); the accent comes in
 * four strengths: mark (bars, rings, the waveform), base (filled buttons), text
 * (accent labels, AA on the glass) and soft (a tinted well).
 */
export const MOOD_TONE: Record<MoodId, { tone: "light" | "dark"; mark: string; base: string; text: string; soft: string; onBase: string }> = {
  focus: { tone: "light", mark: "#1F7A6B", base: "#1F7A6B", text: "#0F4A41", soft: "rgb(31 122 107 / 0.2)", onBase: "#F4F1EA" },
  game: { tone: "dark", mark: "#FF9B82", base: "#FF5A36", text: "#FF9B82", soft: "rgb(255 90 54 / 0.2)", onBase: "#16181B" },
  stream: { tone: "dark", mark: "#C6F24E", base: "#C6F24E", text: "#C6F24E", soft: "rgb(156 199 47 / 0.2)", onBase: "#16181B" },
  chill: { tone: "light", mark: "#D8542F", base: "#D8542F", text: "#742610", soft: "rgb(216 84 47 / 0.2)", onBase: "#16181B" },
  night: { tone: "dark", mark: "#FFD99A", base: "#F2B45A", text: "#FFD99A", soft: "rgb(242 180 90 / 0.2)", onBase: "#16181B" },
  code: { tone: "dark", mark: "#CFC8FF", base: "#8B7CF6", text: "#CFC8FF", soft: "rgb(139 124 246 / 0.22)", onBase: "#F4F1EA" },
  create: { tone: "light", mark: "#E8558B", base: "#E8558B", text: "#92264D", soft: "rgb(232 85 139 / 0.2)", onBase: "#16181B" },
};

/** The accent as it reads on the dark section (the Scene cards' ring and name, the header keys). */
export const MOOD_ON_DARK: Record<MoodId, string> = {
  focus: "#7FD8C6",
  game: "#FF9B82",
  stream: "#C6F24E",
  chill: "#F5A487",
  night: "#FFD99A",
  code: "#CFC8FF",
  create: "#F59BBE",
};

/** The desk's CSS variables (tone tokens come from the md-tone-* class, globals.css). */
export function moodVars(id: MoodId): CSSProperties {
  const t = MOOD_TONE[id];
  return {
    "--md-mark": t.mark,
    "--md-base": t.base,
    "--md-text": t.text,
    "--md-soft": t.soft,
    "--md-on-base": t.onBase,
    // The shared pieces (the Island's waveform and lead) read --accent.
    "--accent": t.mark,
    // Round 22 accent/chip: the Scene's chip on a light desk; on a dark desk chips wear the mark.
    "--kd-accent-chip": t.tone === "dark" ? t.mark : SCENE_BY_ID[id].chipLight,
    "--kd-accent-on": t.tone === "dark" ? "#16181B" : SCENE_BY_ID[id].onChip,
    // Round 25c: both tones' pairs, for the tone tokens inside the desk (tone.css).
    ...chipPairs(SCENE_BY_ID[id], t.tone === "dark" ? { chip: t.mark, on: "#16181B" } : undefined),
    // Round 25c: the desk's own accent/hi, so its selected pieces (accent/tile on the dark tone) stay its Scene's.
    "--kd-accent-hi": t.mark,
  } as CSSProperties;
}

export const moodTone = (id: MoodId) => `md-tone-${MOOD_TONE[id].tone}`;

/** The pill on the left of the desk, where the Scene holds alerts (Figma). */
// Truth check (Lane 5, rows 5 and 6): only Stream and Night start with Do not disturb on, and
// Night holds alerts until you leave it (a time is a setting, not the default).
export const MOOD_PILL: Partial<Record<MoodId, string>> = {
  stream: "Alerts stay off your screen",
  night: "Holds alerts until you leave",
};

export const MOOD_IDS: MoodId[] = ["focus", "game", "stream", "chill", "night", "code", "create"];

export const moodName = (id: MoodId) => SCENE_BY_ID[id].name;

/** Round 17: each Scene's own wallpaper (the owner's pack, lib/wallImages.ts). */
export const moodWallId = (id: MoodId) => SCENE_BY_ID[id].image!;
/** Its desk file for this screen (client only: picked in script, like the desk shows it). */
export const moodWall = (id: MoodId) => deskSrc(moodWallId(id));
/** Its 480 x 300 thumbnail (the Scene cards), WebP; the AVIF twin is moodThumbAvif. */
export const moodThumb = (id: MoodId) => thumbSrc(moodWallId(id));
export const moodThumbAvif = (id: MoodId) => thumbSrc(moodWallId(id), "avif");
