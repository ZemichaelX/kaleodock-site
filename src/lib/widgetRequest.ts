/**
 * Request a widget (round 25): what the form on /widgets and POST /api/widget-request share.
 * The field names are the API's JSON keys; `website` is the honeypot (a hidden input people
 * never fill in).
 */
export type WidgetRequestField = "widget" | "service" | "why" | "email";

/** Longest accepted answer per field, in characters (the form stops typing at these). */
export const WIDGET_REQUEST_LIMITS: Record<WidgetRequestField, number> = { widget: 500, service: 120, why: 1000, email: 254 };

/** The /widgets hash that opens the form (the band carries this ID too). */
export const WIDGET_REQUEST_HASH = "request-a-widget";

export type WidgetRequestReply =
  | { ok: true }
  | { ok: false; error: "invalid_request"; fields?: Partial<Record<WidgetRequestField, "required" | "too_long" | "invalid">> }
  | { ok: false; error: "rate_limited" | "unavailable" };
