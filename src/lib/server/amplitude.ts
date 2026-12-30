import "server-only";
import { createHash } from "node:crypto";
import { IS_PRODUCTION } from "@/lib/paddle";

/**
 * Amplitude, in the EU, from our server only (30 Dec, owner). Never the IP address: the field isn't
 * sent, so Amplitude has only our server's. Best effort: one try, 4 seconds, and a failure is a line in
 * the log, never an error for a visitor or for Paddle.
 */
export type AmplitudeEvent = {
  event_type: string;
  device_id: string;
  insert_id: string;
  time: number;
  session_id?: number;
  country?: string;
  event_properties?: Record<string, string | number>;
  user_properties?: Record<string, string | number>;
};

/** The Free plan takes at most 10 events per request. */
const PER_REQUEST = 10;

export async function sendToAmplitude(events: AmplitudeEvent[]): Promise<void> {
  const key = process.env.AMPLITUDE_API_KEY;
  if (!key || !events.length) return;
  const base = (!IS_PRODUCTION && process.env.KD_TEST_AMPLITUDE_API) || "https://api.eu.amplitude.com";
  for (let i = 0; i < events.length; i += PER_REQUEST) {
    try {
      const res = await fetch(`${base}/2/httpapi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: key, events: events.slice(i, i + PER_REQUEST) }),
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) {
        // Its own reason (a wrong key, a bad field), short and without the key it repeats back.
        const why = ((await res.json().catch(() => null)) as { error?: unknown } | null)?.error;
        console.error(`[count] Amplitude answered ${res.status}: ${String(why ?? "no reason").replaceAll(key, "(key)").slice(0, 160)}`);
      }
    } catch (err) {
      console.error("[count] Amplitude didn't answer:", err instanceof Error ? err.name : "unknown error");
    }
  }
}

/** An order as a number nobody can turn back into Paddle's: it only keeps a repeated notice from counting twice. */
const once = (what: string, id: string) => createHash("sha256").update(`count:${what}:${id}`).digest("hex").slice(0, 32);

/** What our server knows by itself: a sale, a refund, a license email that didn't go out. */
export function serverEvent(name: "Purchase Completed" | "Purchase Refunded" | "Key Email Failed", id: string, visit: string | null, props: Record<string, string | number> = {}): AmplitudeEvent {
  return { event_type: name, device_id: visit ?? `order-${once("order", id)}`, insert_id: once(name, id), time: Date.now(), event_properties: props };
}

/** Paddle's total in whole money: its smallest unit is a cent for USD and a whole yen for JPY. */
export function money(total: number, currency = "USD"): { total: number; currency: string } {
  let digits = 2;
  try {
    digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    // Not a currency code: as cents.
  }
  return { total: total / 10 ** digits, currency };
}
