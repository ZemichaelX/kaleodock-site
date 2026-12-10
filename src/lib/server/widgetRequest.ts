import "server-only";
import { IS_PRODUCTION } from "@/lib/paddle";
import { SUPPORT_EMAIL } from "@/lib/site";
import { WIDGET_REQUEST_LIMITS, type WidgetRequestField } from "@/lib/widgetRequest";
import { db } from "./db";

export type WidgetRequest = { widget: string; service: string | null; why: string | null; email: string | null };

/** A reasonable email: something@something.tld, no spaces, at most 254 characters. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Trims, folds runs of blank lines, and drops control characters other than newlines. */
function clean(v: unknown): string {
  if (typeof v !== "string") return "";
  return v
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Checks the form's four fields. What it shows is required; service, why and email are
 * optional (Figma, Request a widget form), and email must look like one when given.
 */
export function parseWidgetRequest(body: unknown): { ok: true; value: WidgetRequest } | { ok: false; fields: Partial<Record<WidgetRequestField, "required" | "too_long" | "invalid">> } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const widget = clean(b.widget);
  const service = clean(b.service).replace(/\s+/g, " ");
  const why = clean(b.why);
  const email = clean(b.email);
  const fields: Partial<Record<WidgetRequestField, "required" | "too_long" | "invalid">> = {};
  if (!widget) fields.widget = "required";
  else if (widget.length > WIDGET_REQUEST_LIMITS.widget) fields.widget = "too_long";
  if (service.length > WIDGET_REQUEST_LIMITS.service) fields.service = "too_long";
  if (why.length > WIDGET_REQUEST_LIMITS.why) fields.why = "too_long";
  if (email && (email.length > WIDGET_REQUEST_LIMITS.email || !EMAIL.test(email))) fields.email = "invalid";
  if (Object.keys(fields).length) return { ok: false, fields };
  return { ok: true, value: { widget, service: service || null, why: why || null, email: email ? email.toLowerCase() : null } };
}

/** Stores one request and returns its ID. */
export async function storeWidgetRequest(r: WidgetRequest): Promise<string> {
  const { rows } = await db().query<{ id: string }>("insert into widget_requests (widget, service, why, email) values ($1, $2, $3, $4) returning id", [r.widget, r.service, r.why, r.email]);
  return rows[0].id;
}

/**
 * Tells support about a new request through a Loops transactional email (LOOPS_API_KEY and
 * the template's ID, LOOPS_WIDGET_REQUEST_EMAIL_ID; template: emails/widget-request.html).
 * Without both it does nothing: the request is in the database either way. Returns whether
 * an email was sent. Throws when Loops refuses or doesn't answer in time.
 */
export async function sendWidgetRequestEmail(id: string, r: WidgetRequest): Promise<boolean> {
  const apiKey = process.env.LOOPS_API_KEY;
  const transactionalId = process.env.LOOPS_WIDGET_REQUEST_EMAIL_ID;
  if (!apiKey || !transactionalId) return false;
  // Local tests point this at a mock (never in production).
  const base = (!IS_PRODUCTION && process.env.KD_TEST_LOOPS_API) || "https://app.loops.so";
  const res = await fetch(`${base}/api/v1/transactional`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `widget-request-${id}`,
    },
    body: JSON.stringify({
      transactionalId,
      email: SUPPORT_EMAIL,
      dataVariables: {
        requestId: id,
        widget: r.widget,
        service: r.service ?? "Not given",
        why: r.why ?? "Not given",
        replyTo: r.email ?? "No email left",
      },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok && res.status !== 409) throw new Error(`Loops transactional ${res.status}`);
  return true;
}
