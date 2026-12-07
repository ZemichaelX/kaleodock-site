import { LAUNCH_PRICE_TEXT } from "@/lib/pricing";

/**
 * The price inside a Buy button: "$6.99" with a small "Launch price" label
 * above it. `className` sets the chip's background for the button it sits in.
 */
export function PriceChip({ className = "" }: { className?: string }) {
  return (
    <span className={`flex flex-col items-start rounded-[8px] px-2 py-[3px] leading-none ${className}`}>
      <span className="text-[11px] font-medium leading-[14px] opacity-80">Launch price</span>
      <span className="mt-[1px] text-[14px] font-semibold leading-[18px] tabular-nums">{LAUNCH_PRICE_TEXT}</span>
    </span>
  );
}
