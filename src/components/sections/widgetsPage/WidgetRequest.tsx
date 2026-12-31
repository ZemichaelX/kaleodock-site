"use client";

import { count } from "@/lib/count";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitBulb16 } from "@/components/icons/kitset/KitBulb16";
import { KitCheckCircle32 } from "@/components/icons/kitset/KitCheckCircle32";
import { KitClose20 } from "@/components/icons/kitset/KitClose20";
import { KitCloseCircle16 } from "@/components/icons/kitset/KitCloseCircle16";
import { KitCloudOff16 } from "@/components/icons/kitset/KitCloudOff16";
import { KitMail16 } from "@/components/icons/kitset/KitMail16";
import { KitRefresh16 } from "@/components/icons/kitset/KitRefresh16";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitUpload16 } from "@/components/icons/kitset/KitUpload16";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useMedia, useReducedMotion } from "@/lib/state";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";
import { WIDGET_REQUEST_HASH, WIDGET_REQUEST_LIMITS, type WidgetRequestField, type WidgetRequestReply } from "@/lib/widgetRequest";
import { useDialog } from "./useDialog";
import "./widgetRequest.css";

/*
 * Request a widget (round 25; Figma section "Request a widget": form 656:53580, Site and
 * Phone surfaces; entries 657:53159). Two ways in on /widgets: the band at the end of the
 * page and the search's No results card. The form opens as a centred dialog from 768px and
 * as a bottom sheet on phones. Requests go to POST /api/widget-request; there is no public
 * list and no counts anywhere.
 */

type Phase = "edit" | "sending" | "sent" | "failed" | "offline";
type Draft = Record<WidgetRequestField, string>;
type Errors = Partial<Record<WidgetRequestField, string>>;

const EMPTY: Draft = { widget: "", service: "", why: "", email: "" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ERROR_TEXT: Record<WidgetRequestField, Record<string, string>> = {
  widget: { required: "Say what it should show.", too_long: `Keep it under ${WIDGET_REQUEST_LIMITS.widget} characters.` },
  service: { too_long: `Keep it under ${WIDGET_REQUEST_LIMITS.service} characters.` },
  why: { too_long: `Keep it under ${WIDGET_REQUEST_LIMITS.why} characters.` },
  email: { invalid: "Check the address, or leave it empty." },
};

/** The secondary site button (Figma Site button 121:20): a soft well with a hairline. */
function RequestButton({ onOpen, full = false }: { onOpen: (el: HTMLElement) => void; full?: boolean }) {
  return (
    <button type="button" className={`wrq-site-btn ${full ? "is-full" : ""}`} onClick={(e) => onOpen(e.currentTarget)} aria-haspopup="dialog">
      <KitBulb16 aria-hidden />
      Request a widget
    </button>
  );
}

/** The band at the end of /widgets (Figma Band 657:53109, Band phone 657:53121). The hash link lands here. */
export function RequestBand({ onOpen }: { onOpen: (el: HTMLElement) => void }) {
  return (
    <section id={WIDGET_REQUEST_HASH} className="wrq-band" aria-labelledby="wrq-band-title">
      <span className="wrq-badge" aria-hidden>
        <KitBulb16 />
      </span>
      <div className="wrq-band-copy">
        <h2 id="wrq-band-title" className="wrq-band-title">
          Can’t find the widget you want?
        </h2>
        <p className="wrq-band-line">
          Tell us what it should show and which app it comes from. We read every request<span className="wrq-wide"> and use them to choose what to build next</span>.
        </p>
      </div>
      <RequestButton onOpen={onOpen} />
    </section>
  );
}

/** The search's No results card (Figma No results 657:53133, No results phone 657:53146). */
export function RequestNoResults({ query, onOpen }: { query: string; onOpen: (el: HTMLElement) => void }) {
  return (
    <div className="wrq-none">
      <span className="wrq-badge is-search" aria-hidden>
        <KitSearch16 />
      </span>
      <p className="wrq-none-title">No widgets match{query ? ` “${query}”` : ""}</p>
      <p className="wrq-none-line">Try a shorter word, or a category like Health or Travel.</p>
      <span className="h-1" aria-hidden />
      <p className="wrq-none-ask">Can’t find it? Request it.</p>
      <RequestButton onOpen={onOpen} full />
    </div>
  );
}

function Field({
  id,
  name,
  label,
  optional,
  error,
  children,
}: {
  id: string;
  name: WidgetRequestField;
  label: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="wrq-field" data-field={name}>
      <label htmlFor={id} className="wrq-label">
        <span>{label}</span>
        {optional && <span className="wrq-optional">Optional</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="wrq-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** An inline notice at the top of the form (Figma Notice 651:47091): Error (send failed) or Warning (offline). */
function Notice({ tone, icon, title, line, children }: { tone: "down" | "warn"; icon: ReactNode; title: string; line: string; children: ReactNode }) {
  return (
    <div className={`wrq-notice is-${tone}`} role="alert">
      <span className="wrq-notice-icon" aria-hidden>
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="wrq-notice-title">{title}</p>
        <p className="wrq-notice-line">{line}</p>
        <div className="wrq-notice-actions">{children}</div>
      </div>
    </div>
  );
}

function EmailInstead() {
  return (
    <a href={SUPPORT_MAILTO} className="wrq-btn is-well">
      <KitMail16 aria-hidden />
      Email {SUPPORT_EMAIL} instead
    </a>
  );
}

/**
 * The form and its six states (Empty, Filled, Sending, Sent, Failed, Offline). What was
 * written stays through Failed and Offline; Send stays off until "What should it show?" has
 * something in it, while sending, and while offline.
 */
function RequestForm({ draft, setDraft, wide, onDone }: { draft: Draft; setDraft: (d: Draft) => void; wide: boolean; onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>("edit");
  const [errors, setErrors] = useState<Errors>({});
  const trap = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const doneBtn = useRef<HTMLButtonElement>(null);
  const uid = useId();
  const ids: Record<WidgetRequestField, string> = { widget: `${uid}-widget`, service: `${uid}-service`, why: `${uid}-why`, email: `${uid}-email` };

  // Offline while the form is open: say so and keep the draft; back online, carry on.
  useEffect(() => {
    const off = () => setPhase((p) => (p === "edit" || p === "failed" ? "offline" : p));
    const on = () => setPhase((p) => (p === "offline" ? "edit" : p));
    if (!navigator.onLine) off();
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, []);

  useEffect(() => {
    if (phase === "sent") doneBtn.current?.focus({ preventScroll: true });
  }, [phase]);

  const set = (k: WidgetRequestField) => (e: { target: { value: string } }) => {
    setDraft({ ...draft, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };

  const send = useCallback(async () => {
    const email = draft.email.trim();
    const local: Errors = {};
    if (!draft.widget.trim()) local.widget = ERROR_TEXT.widget.required;
    if (email && !EMAIL.test(email)) local.email = ERROR_TEXT.email.invalid;
    if (Object.keys(local).length) {
      setErrors(local);
      form.current?.querySelector<HTMLElement>(`[data-field="${Object.keys(local)[0]}"] .wrq-input`)?.focus();
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setPhase("offline");
      return;
    }
    setPhase("sending");
    let res: Response;
    try {
      res = await fetch("/api/widget-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widget: draft.widget, service: draft.service, why: draft.why, email, website: trap.current?.value ?? "" }),
      });
    } catch {
      // No answer at all: the network, not the server.
      setPhase(navigator.onLine ? "failed" : "offline");
      return;
    }
    const body = (await res.json().catch(() => null)) as WidgetRequestReply | null;
    if (res.ok && body?.ok) {
      setDraft(EMPTY);
      setPhase("sent");
      count("Widget Requested");
      return;
    }
    if (res.status === 400 && body && !body.ok && body.error === "invalid_request" && body.fields) {
      const next: Errors = {};
      for (const [k, v] of Object.entries(body.fields) as [WidgetRequestField, string][]) next[k] = ERROR_TEXT[k][v] ?? "Check this answer.";
      setErrors(next);
      setPhase("edit");
      return;
    }
    setPhase("failed");
  }, [draft, setDraft]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (phase === "sending" || phase === "offline") return;
    void send();
  };

  if (phase === "sent")
    return (
      <div className="wrq-form">
        <div className="wrq-head is-sent" role="status">
          <KitCheckCircle32 className="wrq-sent-icon" aria-hidden />
          <h2 id="wrq-title" className="wrq-sent-title">
            Request sent. Thanks.
          </h2>
          <p className="wrq-sub">
            We read every request and use them to choose what to build next. We can’t promise every widget, and there’s no public list. If you left an email, any reply comes from {SUPPORT_EMAIL}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button ref={doneBtn} type="button" className="wrq-btn is-accent" onClick={onDone}>
            Done
          </button>
          <button
            type="button"
            className="wrq-btn is-well"
            onClick={() => {
              setDraft(EMPTY);
              setErrors({});
              setPhase("edit");
              requestAnimationFrame(() => document.getElementById(ids.widget)?.focus());
            }}
          >
            <KitAdd16 aria-hidden />
            Request another
          </button>
        </div>
      </div>
    );

  const busy = phase === "sending";
  const canSend = !!draft.widget.trim() && phase !== "sending" && phase !== "offline";
  const describe = (k: WidgetRequestField) => (errors[k] ? `${ids[k]}-error` : undefined);

  return (
    <form ref={form} className="wrq-form" onSubmit={onSubmit} noValidate aria-busy={busy || undefined}>
      <div className="wrq-head">
        <h2 id="wrq-title" className="wrq-title">
          Request a widget
        </h2>
        <p className="wrq-sub">Tell us what you’d like on your desk. Three short answers is plenty.</p>
      </div>
      {phase === "failed" && (
        <Notice tone="down" icon={<KitCloseCircle16 />} title="Couldn’t send your request." line="What you wrote is still here.">
          <button type="button" className="wrq-btn is-accent" onClick={() => void send()}>
            <KitRefresh16 aria-hidden />
            Retry
          </button>
          <EmailInstead />
        </Notice>
      )}
      {phase === "offline" && (
        <Notice tone="warn" icon={<KitCloudOff16 />} title="You’re offline." line="What you wrote stays here. Send it once you’re back online, or email us.">
          <EmailInstead />
        </Notice>
      )}
      <div className={`wrq-fields ${busy ? "is-busy" : ""}`}>
        <Field id={ids.widget} name="widget" label="What should it show?" error={errors.widget}>
          <textarea
            id={ids.widget}
            className="wrq-input is-tall"
            value={draft.widget}
            onChange={set("widget")}
            placeholder="For example: my next three flights, or today’s tide times"
            maxLength={WIDGET_REQUEST_LIMITS.widget}
            required
            aria-required="true"
            aria-invalid={!!errors.widget || undefined}
            aria-describedby={describe("widget")}
            readOnly={busy}
            data-autofocus={wide || undefined}
          />
        </Field>
        <Field id={ids.service} name="service" label="Which service or app?" optional error={errors.service}>
          <input
            id={ids.service}
            className="wrq-input"
            value={draft.service}
            onChange={set("service")}
            placeholder="For example: Strava, a website, or an app on this PC"
            maxLength={WIDGET_REQUEST_LIMITS.service}
            autoComplete="off"
            aria-invalid={!!errors.service || undefined}
            aria-describedby={describe("service")}
            readOnly={busy}
          />
        </Field>
        <Field id={ids.why} name="why" label="Why does it help you?" optional error={errors.why}>
          <textarea
            id={ids.why}
            className="wrq-input is-mid"
            value={draft.why}
            onChange={set("why")}
            placeholder="What would you do with it?"
            maxLength={WIDGET_REQUEST_LIMITS.why}
            aria-invalid={!!errors.why || undefined}
            aria-describedby={describe("why")}
            readOnly={busy}
          />
        </Field>
        <Field id={ids.email} name="email" label="Email for a reply" optional error={errors.email}>
          <input
            id={ids.email}
            type="email"
            inputMode="email"
            className="wrq-input"
            value={draft.email}
            onChange={set("email")}
            placeholder="you@example.com"
            maxLength={WIDGET_REQUEST_LIMITS.email}
            autoComplete="email"
            spellCheck={false}
            aria-invalid={!!errors.email || undefined}
            aria-describedby={describe("email")}
            readOnly={busy}
          />
        </Field>
        {/* Honeypot: people never see or reach it; bots that fill every field do. */}
        <div className="wrq-trap" aria-hidden>
          <label>
            Website
            <input ref={trap} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
      </div>
      <div className={`wrq-foot ${wide ? "" : "is-stacked"}`}>
        <p className="wrq-note">Sends what you write here, only when you press Send.</p>
        <button type="submit" className={`wrq-btn is-accent ${wide ? "" : "is-full"}`} disabled={!canSend} aria-disabled={!canSend || undefined}>
          <KitUpload16 aria-hidden />
          {busy ? "Sending…" : "Send request"}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {busy ? "Sending your request" : ""}
      </p>
    </form>
  );
}

const noop = () => () => {};

/**
 * The dialog (1440: centred, close in the top-right) and the bottom sheet (390: grabber and
 * close). The draft lives here, so closing and opening again keeps what was written until
 * it's sent. `prefill` is the search that found nothing: it lands in "Which service or app?"
 * when that field is empty (Figma: "strava" on the No results card, "Strava" in the form).
 */
export function WidgetRequestDialog({ open, prefill, onClose, returnTo }: { open: boolean; prefill: string; onClose: () => void; returnTo: RefObject<HTMLElement | null> }) {
  const panel = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [session, setSession] = useState(0);
  const wide = useMedia("(min-width: 768px)", true);
  const reduced = useReducedMotion();
  useDialog(open, onClose, panel, returnTo);
  const host = useSyncExternalStore(
    noop,
    () => document.querySelector<HTMLElement>(".experience") ?? document.body,
    () => null,
  );

  // Each opening starts a fresh form state (the draft itself carries over).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSession((s) => s + 1);
      if (prefill && !draft.service.trim()) setDraft({ ...draft, service: prefill });
    }
  }

  const downOutside = useRef(false);
  if (!host) return null;
  const t = reduced ? { duration: 0 } : { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] as const };
  const out = reduced ? { duration: 0 } : { duration: 0.16, ease: [0.4, 0, 1, 1] as const };
  const close = (
    <button type="button" className="wrq-x" onClick={onClose} aria-label="Close" data-autofocus={wide ? undefined : true}>
      <KitClose20 aria-hidden />
    </button>
  );
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="wrq-scrim"
          className="wrq-scrim"
          data-lenis-prevent
          onPointerDown={(e) => {
            downOutside.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (downOutside.current && e.target === e.currentTarget) onClose();
            downOutside.current = false;
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: out }}
          transition={t}
        >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wrq-title"
            tabIndex={-1}
            className="wrq"
            data-lenis-prevent
            initial={wide ? { opacity: 0, scale: 0.98, y: 8 } : { opacity: 0, y: 48 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={wide ? { opacity: 0, scale: 0.98, y: 8, transition: out } : { opacity: 0, y: 48, transition: out }}
            transition={t}
          >
            <div className="wrq-top">
              {!wide && <span className="wrq-spacer" aria-hidden />}
              {!wide && <span className="wrq-grab" aria-hidden />}
              {close}
            </div>
            <RequestForm key={session} draft={draft} setDraft={setDraft} wide={wide} onDone={onClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}
