import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * Round 14: the widget kit for the home sections (Figma page "Widgets"): sizes
 * S 164 x 164, M 344 x 164 and L 344 x 344, padding 12 (S) and 16 (M, L), radii
 * 24 and 28, the Clear/Surface glass (.kg in globals.css) and its chips. The
 * tone (dark or light glass, ink and accent) comes from the scope around it
 * (teaser/tone.ts). docs/claude/widget-layout-rules.md has the layout rules.
 */

export type KSize = "S" | "M" | "L";
export const KSIZE: Record<KSize, { w: number; h: number; pad: number; r: number }> = {
  S: { w: 164, h: 164, pad: 12, r: 24 },
  M: { w: 344, h: 164, pad: 16, r: 28 },
  L: { w: 344, h: 344, pad: 16, r: 28 },
};

/** A widget's glass card at its Figma size. Content lays itself out inside the padding. */
export function KCard({
  size,
  label,
  className = "",
  style,
  children,
  as: Tag = "section",
}: {
  size: KSize;
  label: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  as?: ElementType;
}) {
  const k = KSIZE[size];
  return (
    <Tag role="group" aria-label={label} className={`kg relative flex shrink-0 flex-col overflow-hidden ${className}`} style={{ width: k.w, height: k.h, padding: k.pad, borderRadius: k.r, ...style }}>
      {children}
    </Tag>
  );
}

/** The header row: a 16px glyph and a Text/Label title, at most one chip on the right. */
export function KHead({ icon, title, chip, accent = false }: { icon?: ReactNode; title: ReactNode; chip?: ReactNode; accent?: boolean }) {
  return (
    <div className="flex w-full shrink-0 items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-1.5">
        {icon && (
          <span className="grid h-4 w-4 shrink-0 place-items-center text-[var(--ink)] [&>*]:h-4 [&>*]:w-4" aria-hidden>
            {icon}
          </span>
        )}
        <span className={`t-label truncate ${accent ? "text-[var(--accent-text)]" : "text-[var(--ink-2)]"}`}>{title}</span>
      </span>
      {chip}
    </div>
  );
}

export type ChipTone = "neutral" | "up" | "down" | "accent";

/** Figma Chip: 22 tall, a 6px dot or a 12px glyph, then a Text/Label. Never bare text. */
export function KChip({ tone = "neutral", icon, children, dot = !icon }: { tone?: ChipTone; icon?: ReactNode; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`kchip is-${tone} t-label relative inline-flex h-[22px] w-fit shrink-0 items-center gap-[5px] whitespace-nowrap rounded-full pl-[7px] pr-[9px]`}>
      {dot && <span className="kchip-dot h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden />}
      {icon && (
        <span className="grid h-3 w-3 shrink-0 place-items-center [&>*]:h-3 [&>*]:w-3" aria-hidden>
          {icon}
        </span>
      )}
      <span className="kchip-text">{children}</span>
    </span>
  );
}

/** A thin progress track (fill/track) with a fill. */
export function KBar({ value, color = "var(--accent)", h = 6, className = "" }: { value: number; color?: string; h?: number; className?: string }) {
  return (
    <span className={`relative block w-full overflow-hidden rounded-full bg-[var(--kt-track)] ${className}`} style={{ height: h }} aria-hidden>
      <span className="absolute inset-y-0 left-0 block rounded-full" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} />
    </span>
  );
}

/**
 * A service logo from public/logos (svgl and Simple Icons, as the catalogue
 * uses them). One-colour marks are a mask in the glass's ink; colour marks
 * are shown as they are. Decorative: the name is always in text nearby.
 */
export function KLogo({ src, mono = false, size = 16 }: { src: string; mono?: boolean; size?: number }) {
  if (mono) return <span className="kt-logo-mono inline-block shrink-0" style={{ width: size, height: size, ["--logo" as string]: `url(${src})` }} aria-hidden />;
  // eslint-disable-next-line @next/next/no-img-element -- a tiny local SVG
  return <img src={src} alt="" aria-hidden width={size} height={size} className="inline-block shrink-0 object-contain" style={{ width: size, height: size }} draggable={false} />;
}

/** A small round glass button (32, or 40 for the main control). */
export function KRound({ size = 32, label, onClick, primary = false, pressed, children }: { size?: number; label: string; onClick?: () => void; primary?: boolean; pressed?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`kround grid shrink-0 place-items-center rounded-full ${primary ? "is-primary" : ""}`}
      style={{ width: size, height: size }}
    >
      {children}
    </button>
  );
}
