import { ArrowCounterclockwise16Regular } from "@fluentui/react-icons";

/**
 * Round 24 (Figma "Refund note", 637:46766): shown next to every Get the app button.
 * L ("14-day refund, no reason needed") beside or under the big button, S ("14-day refund")
 * in the nav. Site/Small (14/20), the context's secondary ink; set --refund-ink to override.
 */
export function RefundNote({ size = "L", className = "" }: { size?: "L" | "S"; className?: string }) {
  return (
    <p className={`refund-note t-small inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap ${className}`}>
      <ArrowCounterclockwise16Regular className="shrink-0" aria-hidden />
      {size === "S" ? "14-day refund" : "14-day refund, no reason needed"}
    </p>
  );
}
