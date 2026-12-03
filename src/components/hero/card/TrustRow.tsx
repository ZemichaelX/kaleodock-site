/** The plain facts under the CTAs (docs/decisions.md): one quiet line, set apart by small dots. */
const TRUST = ["One payment", "14-day refund", "Windows 10 and 11"];

export function TrustRow({ className = "" }: { className?: string }) {
  return (
    <ul className={`hc-trust flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] leading-[18px] min-[100rem]:text-[13px] ${className}`} aria-label="In short">
      {TRUST.map((t, i) => (
        <li key={t} className="flex items-center gap-2 whitespace-nowrap">
          {i > 0 && <span className="hc-trust-dot h-[3px] w-[3px] shrink-0 rounded-full" aria-hidden />}
          {t}
        </li>
      ))}
    </ul>
  );
}
