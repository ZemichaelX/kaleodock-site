"use client";

/**
 * An on/off switch. The knob slides on the spring curve and the track's
 * accent fill crossfades in (CSS: transform and opacity, no JS per frame).
 * The knob grows a little under the cursor and stretches while pressed, as
 * on Windows 11.
 *
 *   <Switch checked={awake} onChange={setAwake} label="Keep awake" />
 */
export function Switch({
  checked,
  onChange,
  label,
  size = "md",
  disabled = false,
  className = "",
  stop = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** The accessible name, when no visible label is tied to it. */
  label?: string;
  /** md is 40x20, sm is 32x16. */
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  /** Keep the click from reaching a draggable or clickable parent. */
  stop?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      data-on={checked ? "" : undefined}
      onClick={(e) => {
        if (stop) e.stopPropagation();
        onChange(!checked);
      }}
      onPointerDown={stop ? (e) => e.stopPropagation() : undefined}
      className={`mo-switch is-${size} ${className}`}
    >
      <span className="mo-switch-on" aria-hidden />
      <span className="mo-switch-knob" aria-hidden>
        <span className="mo-switch-dot" />
      </span>
    </button>
  );
}

/**
 * The same switch, drawn: for a control that is already a button (a Control
 * Center tile) or a preview. It animates the same way when `on` changes.
 */
export function SwitchMark({ on, size = "sm", className = "" }: { on: boolean; size?: "sm" | "md"; className?: string }) {
  return (
    <span className={`mo-switch is-mark is-${size} ${className}`} data-on={on ? "" : undefined} aria-hidden>
      <span className="mo-switch-on" />
      <span className="mo-switch-knob">
        <span className="mo-switch-dot" />
      </span>
    </span>
  );
}
