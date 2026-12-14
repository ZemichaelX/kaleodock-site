import { NextResponse } from "next/server";
import { allow, callerOf } from "@/lib/server/rateLimit";
import { parseWidgetRequest, sendWidgetRequestEmail, storeWidgetRequest } from "@/lib/server/widgetRequest";
import type { WidgetRequestReply } from "@/lib/widgetRequest";

/**
 * POST /api/widget-request (round 25): "Request a widget" on /widgets.
 *
 *   in   { widget, service?, why?, email?, website? }   JSON, at most 16 KB
 *   200  { ok: true }                                    stored (and support emailed, when set up)
 *   400  { ok: false, error: "invalid_request", fields? } fields: widget required/too_long,
 *                                                        service/why too_long, email invalid
 *   429  { ok: false, error: "rate_limited" }            5 per caller address per 10 minutes
 *   500  { ok: false, error: "unavailable" }             the database didn't take it
 *
 * `website` is a honeypot: when it's filled in, the answer is the same 200 and nothing is
 * stored or sent. After the row is stored, support gets a Loops email if
 * LOOPS_WIDGET_REQUEST_EMAIL_ID is set; a Loops failure is logged and the request still
 * succeeds. Nothing a person wrote is logged, and there is no way to read requests back.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_CALLER = 5;
const WINDOW_MS = 10 * 60_000;
const MAX_BYTES = 16_000;

function reply(status: number, body: WidgetRequestReply) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!allow(`widget-request:ip:${callerOf(req)}`, PER_CALLER, Date.now(), WINDOW_MS)) return reply(429, { ok: false, error: "rate_limited" });
  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BYTES) return reply(400, { ok: false, error: "invalid_request" });
    body = JSON.parse(raw);
  } catch {
    return reply(400, { ok: false, error: "invalid_request" });
  }
  // The honeypot: a bot filled the hidden field. Same answer, nothing kept.
  const trap = (body as { website?: unknown } | null)?.website;
  if (typeof trap === "string" && trap.trim()) return reply(200, { ok: true });

  const parsed = parseWidgetRequest(body);
  if (!parsed.ok) return reply(400, { ok: false, error: "invalid_request", fields: parsed.fields });

  let id: string;
  try {
    id = await storeWidgetRequest(parsed.value);
  } catch (err) {
    console.error("[widget-request] store failed", err instanceof Error ? err.message : "unknown error");
    return reply(500, { ok: false, error: "unavailable" });
  }
  try {
    await sendWidgetRequestEmail(id, parsed.value);
  } catch (err) {
    // Stored already: the request counts. Only the notification is lost.
    console.error(`[widget-request] ${id} stored, email to support failed`, err instanceof Error ? err.message : "unknown error");
  }
  return reply(200, { ok: true });
}
