import { KitCheck20 } from "@/components/icons/kitset/KitCheck20";
import { KitTimer20 } from "@/components/icons/kitset/KitTimer20";
import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { SysGlyph } from "@/components/SysGlyph";
import type { CSSProperties, ReactNode } from "react";
import { AppIcon } from "@/components/icons";
import { APP_LABELS, type AppId } from "@/lib/scenes";

/**
 * Round 15: the Island's six states, one type scale (Figma 392:21586). Every
 * state is 44 tall with radius 22, 6px in on the left and 16 on the right, a
 * 32px leading circle (radius 16) 10px from the text. The circle holds the
 * album art, or a 20px glyph on the accent's soft tint (accent at 18%); Timer
 * done fills it with the accent mark and a checkmark. Title is Text/Title
 * (Funnel Sans SemiBold 14/18, -0.5%), the line under it Text/Caption (Medium
 * 11/14, +1%) in ink/secondary. Timer done carries a Dismiss button 6px in on
 * three sides (h32, px14, radius 16, so it is concentric), gap 12, 6px padding
 * all round.
 *
 * Only the v1 states exist: Music (or paused), Timer, Timer done, Charging,
 * App launched, Do not disturb. The pieces below are shared by the hero's
 * Island, the Everyday stack, the Try it desk and the Moods desk.
 */

/** The figures the Figma states show. */
export const ISLAND_COPY = {
  music: { title: "Low Tide Study", caption: "Mara Ilse" },
  timer: { title: "18:24", caption: "of 25 min, round 2" },
  done: { title: "Timer done", caption: "Pasta, 20 min" },
  charging: { title: "82%", caption: "Full at 23:10" },
  dnd: { title: "Do not disturb", caption: "Until you turn it off" },
} as const;

/** 20px glyphs for the leading circle (Kitset's 20 px drawings). */
const G = { width: 20, height: 20 } as const;
export const TimerGlyph = () => <KitTimer20 style={G} />;
/** Round 32: the system states use Kaleo's Regular glyphs (charging at 82%, the nearest 10; do not disturb). */
export const ChargeGlyph = () => <SysGlyph set="reg20" name="battery-charging-80" />;
export const DndGlyph = () => <SysGlyph set="reg20" name="bell-off" />;
export const DoneGlyph = () => <KitCheck20 style={G} />;

/** The 32px leading circle: a glyph on the accent's soft tint, or (mark) on the accent itself. */
export function MomentLead({ children, mark = false }: { children: ReactNode; mark?: boolean }) {
  return (
    <span className={`isl-lead island-lead grid h-8 w-8 shrink-0 place-items-center rounded-full ${mark ? "is-mark" : ""}`} data-lead aria-hidden>
      {children}
    </span>
  );
}

/** Text/Title over Text/Caption. */
export function MomentText({ title, caption, sr }: { title: ReactNode; caption: ReactNode; sr?: string }) {
  return (
    <span className="flex min-w-0 flex-col text-left">
      <span className="isl-title t-title truncate text-[var(--ink)] tabular-nums">{title}</span>
      <span className="isl-cap t-caption truncate text-[var(--ink-2)] tabular-nums">
        {caption}
        {sr && <span className="sr-only">{sr}</span>}
      </span>
    </span>
  );
}

/** The row every state shares: 10px gaps (12 when it carries a button). */
function Row({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <span className={`flex min-w-0 items-center whitespace-nowrap ${wide ? "gap-3" : "gap-2.5"}`}>{children}</span>;
}

/** The song's cover in the round 32px slot. */
export function MomentArt({ src = "/painted/hero/low-tide-study-s.webp", art }: { src?: string; art?: ReactNode }) {
  if (art)
    return (
      <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full" data-lead aria-hidden>
        {art}
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-full object-cover" data-lead draggable={false} />;
}

/** Figma's 7-bar waveform: 2.5 wide, 2 apart, the drawn heights (of 16) at rest; the bars breathe while it plays. */
const WAVE = [6.4, 12.8, 8.8, 16, 10.4, 13.6, 7.2];
export function IslandWave({ playing = true }: { playing?: boolean }) {
  return (
    <span className={`isl-wave flex h-4 shrink-0 items-center gap-[2px] ${playing ? "" : "is-paused"}`} aria-hidden>
      {WAVE.map((h, i) => (
        <span
          key={i}
          className="isl-wave-bar block h-4 w-[2.5px] rounded-[1.25px]"
          data-loop
          style={{ "--s": h / 16, animationDelay: `${-((i * 137) % 900)}ms`, animationDuration: `${760 + ((i * 53) % 420)}ms` } as CSSProperties}
        />
      ))}
    </span>
  );
}

/** State=Music: art, title over artist, the waveform (or a pause glyph when paused). */
export function MomentMusic({
  title = ISLAND_COPY.music.title,
  artist = ISLAND_COPY.music.caption,
  paused = false,
  art,
}: {
  title?: string;
  artist?: string;
  paused?: boolean;
  art?: ReactNode;
}) {
  return (
    <Row>
      <MomentArt art={art} />
      <MomentText title={title} caption={artist} sr={paused ? ", paused" : undefined} />
      {paused ? <KitPauseSolid16 style={{ width: 16, height: 16 }} className="shrink-0 text-[var(--ink)]" aria-hidden /> : <IslandWave />}
    </Row>
  );
}

/** A glyph state: the soft circle, title over caption (Timer, Charging, Do not disturb). */
export function MomentValue({ lead, value, label }: { lead: ReactNode; value: ReactNode; label: ReactNode }) {
  return (
    <Row>
      <MomentLead>{lead}</MomentLead>
      <MomentText title={value} caption={label} />
    </Row>
  );
}

/** State=Timer: "18:24" over "of 25 min, round 2". */
export function MomentTimer({ value = ISLAND_COPY.timer.title, caption = ISLAND_COPY.timer.caption }: { value?: string; caption?: string }) {
  return <MomentValue lead={<TimerGlyph />} value={value} label={caption} />;
}

/** State=Charging. */
export function MomentCharging() {
  return <MomentValue lead={<ChargeGlyph />} value={ISLAND_COPY.charging.title} label={ISLAND_COPY.charging.caption} />;
}

/** State=Do not disturb. */
export function MomentDnd({ caption = ISLAND_COPY.dnd.caption }: { caption?: string }) {
  return <MomentValue lead={<DndGlyph />} value={ISLAND_COPY.dnd.title} label={caption} />;
}

/**
 * State=Timer done: the accent circle with a checkmark, "Timer done" over
 * "Pasta, 20 min", and Dismiss. Sits in a tight Island (6px padding all round).
 */
export function MomentTimerDone({ onDismiss, caption = ISLAND_COPY.done.caption, demo }: { onDismiss?: () => void; caption?: string; demo?: string }) {
  return (
    <Row wide>
      <MomentLead mark>
        <DoneGlyph />
      </MomentLead>
      <MomentText title={ISLAND_COPY.done.title} caption={caption} />
      <button type="button" data-demo={demo} onClick={onDismiss} className="isl-dismiss isl-title t-title h-8 shrink-0 rounded-2xl px-3.5 text-[var(--ink)]">
        Dismiss
      </button>
    </Row>
  );
}

/** State=App launched: the app's logo in the soft circle, its name over "Launched". */
export function MomentApp({ app }: { app: AppId }) {
  return (
    <Row>
      <MomentLead>
        <AppIcon app={app} size={20} />
      </MomentLead>
      <MomentText title={APP_LABELS[app]} caption="Launched" />
    </Row>
  );
}

/** A still Island on its own glass (the Everyday stack): 44 tall, 6 in on the left, 16 on the right (6 all round when tight). */
export function IslandPill({ children, tight = false, className = "" }: { children: ReactNode; tight?: boolean; className?: string }) {
  return <div className={`kg flex h-11 items-center rounded-[22px] pl-1.5 ${tight ? "pr-1.5" : "pr-4"} ${className}`}>{children}</div>;
}
