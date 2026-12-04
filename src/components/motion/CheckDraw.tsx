"use client";

/**
 * A check mark that draws itself, stem then arm, when `done` turns true
 * (stroke-dashoffset, 240ms), and wipes back quickly when it turns false.
 * Mounting already done shows it drawn, with no motion. Inherits the text
 * colour; put it on a filled circle or box for a to-do.
 *
 *   <span className="grid h-4 w-4 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
 *     <CheckDraw done={todo.done} size={12} />
 *   </span>
 */
export function CheckDraw({ done, size = 16, stroke = 2, className = "" }: { done: boolean; size?: number; stroke?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className={`mo-check block shrink-0 ${className}`}
      data-done={done ? "" : undefined}
    >
      <path d="M3.5 8.4 6.6 11.4 12.5 4.8" pathLength={1} stroke="currentColor" strokeWidth={stroke * (16 / size)} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
