import { AlertOff16Regular, BatteryCharge20Regular, Pause16Filled, Timer16Regular, WeatherMoon16Regular } from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { Waveform } from "@/components/hero/widgets";
import { AppIcon } from "@/components/icons";
import { APP_LABELS, type AppId } from "@/lib/scenes";

/**
 * Round 14: the Island's moments as Figma draws them (Island 121:124): 44 tall,
 * 6px in on the left and 16 on the right, a 32px lead (the cover, or a round
 * accent-tinted slot with a glyph), Text/Title over Text/Caption or a Display S
 * value with a Text/Label. Only the five v1 states: now playing (or paused),
 * the timer (and Timer done), charging, an app launched, Do Not Disturb.
 */

/** The 32px round lead: a glyph on the accent's soft tint. */
export function MomentLead({ children, plain = false }: { children: ReactNode; plain?: boolean }) {
  return (
    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${plain ? "" : "bg-[var(--accent-soft)] text-[var(--accent-text)]"}`} data-lead aria-hidden>
      {children}
    </span>
  );
}

/** The song's cover, the painted Low Tide Study. */
export function MomentArt() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/painted/hero/low-tide-study.webp" alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-[10px] object-cover" data-lead draggable={false} />;
}

export function MomentMusic({ title = "Low Tide Study", artist = "Mara Ilse", paused = false }: { title?: string; artist?: string; paused?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 whitespace-nowrap">
      <MomentArt />
      <span className="flex min-w-0 flex-col text-left">
        <span className="t-title truncate text-[var(--ink)]">{title}</span>
        <span className="t-caption truncate text-[var(--ink-2)]">
          {artist}
          {paused && <span className="sr-only">, paused</span>}
        </span>
      </span>
      {paused ? (
        <Pause16Filled style={{ width: 16, height: 16 }} className="shrink-0 text-[var(--ink)]" aria-hidden />
      ) : (
        <Waveform bars={7} height={16} className="kt-wave ml-0.5 shrink-0" />
      )}
    </span>
  );
}

export function MomentValue({ lead, value, label }: { lead: ReactNode; value: ReactNode; label: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 whitespace-nowrap">
      <MomentLead>{lead}</MomentLead>
      <span className="t-d-s tabular-nums text-[var(--ink)]">{value}</span>
      <span className="t-label truncate text-[var(--ink-2)]">{label}</span>
    </span>
  );
}

export const TimerGlyph = () => <Timer16Regular style={{ width: 16, height: 16 }} />;
export const ChargeGlyph = () => <BatteryCharge20Regular style={{ width: 20, height: 20 }} />;
export const DndGlyph = ({ moon = false }: { moon?: boolean }) => (moon ? <WeatherMoon16Regular style={{ width: 16, height: 16 }} /> : <AlertOff16Regular style={{ width: 16, height: 16 }} />);

/** App launched: the app's icon in the lead slot, its name over "Launched". */
export function MomentApp({ app }: { app: AppId }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 whitespace-nowrap">
      <MomentLead plain>
        <AppIcon app={app} size={22} />
      </MomentLead>
      <span className="flex min-w-0 flex-col text-left">
        <span className="t-title truncate text-[var(--ink)]">{APP_LABELS[app]}</span>
        <span className="t-caption text-[var(--ink-2)]">Launched</span>
      </span>
    </span>
  );
}

/** A still Island pill on its own glass (the Everyday card's stack). */
export function IslandPill({ children, tight = false, className = "" }: { children: ReactNode; tight?: boolean; className?: string }) {
  return (
    <div className={`kg flex h-11 items-center rounded-[22px] pl-1.5 ${tight ? "pr-2" : "pr-4"} ${className}`}>
      {children}
    </div>
  );
}
