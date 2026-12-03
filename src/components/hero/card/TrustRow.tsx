import { ArrowUndo16Regular, Desktop16Regular, Payment16Regular, ShieldCheckmark16Regular, type FluentIcon } from "@fluentui/react-icons";

/** The plain facts under the CTAs (docs/decisions.md), each with a small Fluent glyph. */
const TRUST: [FluentIcon, string][] = [
  [Payment16Regular, "One payment"],
  [Desktop16Regular, "Windows 10 and 11"],
  [ShieldCheckmark16Regular, "14-day refund"],
  [ArrowUndo16Regular, "Close it and your taskbar is back"],
];

export function TrustRow({ className = "" }: { className?: string }) {
  return (
    // Phones: two columns. From md: one quiet line.
    <ul className={`hc-trust grid grid-cols-2 gap-x-3 gap-y-2 text-[12px] leading-[16px] md:flex md:flex-wrap md:items-center md:gap-x-4 md:gap-y-1 min-[100rem]:text-[13px] ${className}`} aria-label="In short">
      {TRUST.map(([Icon, t]) => (
        <li key={t} className="flex items-start gap-1.5 md:items-center">
          <Icon className="hc-trust-icon mt-px shrink-0 md:mt-0" style={{ width: 14, height: 14 }} aria-hidden />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}
