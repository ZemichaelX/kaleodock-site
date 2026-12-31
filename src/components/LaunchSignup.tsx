"use client";

import { KitCash16 } from "@/components/icons/kitset/KitCash16";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitMail16 } from "@/components/icons/kitset/KitMail16";
import { useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { mountAllSections } from "@/components/DeferredSection";
import { count, triedNow } from "@/lib/count";
import { LAUNCH_PRICE_TEXT, PRICE_LINE } from "@/lib/pricing";
import { LOOPS_FORM_URL, signupOpen } from "@/lib/launch";
import { scrollToEl, scrollToY } from "@/lib/smoothScroll";

/**
 * The launch email signup (round 13): the main call to action until launch.
 *
 * One form for the hero, Pricing and the footer. It posts straight to the Loops
 * form endpoint (form-encoded: email, userGroup=waitlist, source), so there is
 * no backend and nothing else loads. Without NEXT_PUBLIC_LOOPS_FORM_URL it
 * renders nothing, and neither do the buttons that lead to it.
 *
 * The address goes to Loops and nowhere else. The site counts that a signup was sent or refused
 * (lib/count.ts), never the address.
 */

export type SignupSource = "hero" | "pricing" | "footer";
/** What the form sits on: the hero's glass card, the page (Pricing), or the dark footer panel. */
export type SignupSurface = "glass" | "page" | "footer";

const COPY = {
  label: "Get the launch email",
  button: "Notify me",
  sending: "Sending",
  helper: `One email when it’s out, with the ${LAUNCH_PRICE_TEXT} launch price. No spam.`,
  success: "You’re on the list. We’ll email you once, at launch.",
  error: "That didn’t go through. Try again in a moment.",
  empty: "Enter your email address first.",
  invalid: "That doesn’t look like an email address. Check it and try again.",
};

/** Something@something.tld, no spaces: the server has the final say. */
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;

/** Signed up in this tab: every form on the page shows the thank-you, not just the one used. */
let done = false;
const subs = new Set<() => void>();
function markDone() {
  done = true;
  subs.forEach((fn) => fn());
}
const useDone = () =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => done,
    () => false,
  );

/** Where the visit came from, when the link says so (?ref= or utm_source=); else the section. */
function sourceOf(section: SignupSource) {
  try {
    const q = new URLSearchParams(window.location.search);
    const ref = (q.get("ref") || q.get("utm_source") || "").trim().slice(0, 64);
    return ref || section;
  } catch {
    return section;
  }
}

type State = { kind: "idle" } | { kind: "sending" } | { kind: "error" } | { kind: "empty" } | { kind: "invalid" };

export function LaunchSignup({
  source,
  surface,
  className = "",
  align = "start",
  priceLine = false,
}: {
  source: SignupSource;
  surface: SignupSurface;
  className?: string;
  align?: "start" | "center";
  /** Round 14 (Figma "Launch signup"): a divider and the price line under the field. */
  priceLine?: boolean;
}) {
  const id = useId();
  const signedUp = useDone();
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  if (!signupOpen) return null;

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy.current) return; // a second press while the first is on its way does nothing
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    // The honeypot: people never see it, bots fill it. Look done, send nothing.
    if (String(data.get("website") ?? "") !== "") {
      markDone();
      return;
    }
    if (!email) {
      setState({ kind: "empty" });
      count("Signup Failed", { reason: "empty" });
      input.current?.focus();
      return;
    }
    if (!EMAIL.test(email)) {
      setState({ kind: "invalid" });
      count("Signup Failed", { reason: "invalid" });
      input.current?.focus();
      return;
    }
    busy.current = true;
    setState({ kind: "sending" });
    try {
      const res = await fetch(LOOPS_FORM_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email, userGroup: "waitlist", source: sourceOf(source) }).toString(),
      });
      const json = (await res.json().catch(() => null)) as { success?: boolean } | null;
      if (!res.ok || json?.success === false) throw new Error(String(res.status));
      markDone();
      setState({ kind: "idle" });
      count("Signup Submitted", { place: source, tried_scene: triedNow() });
    } catch {
      setState({ kind: "error" });
      count("Signup Failed", { reason: "refused" });
    } finally {
      busy.current = false;
    }
  };

  const center = align === "center";
  const sending = state.kind === "sending";
  const bad = state.kind === "empty" || state.kind === "invalid";
  const msg = signedUp ? COPY.success : state.kind === "error" ? COPY.error : state.kind === "empty" ? COPY.empty : state.kind === "invalid" ? COPY.invalid : COPY.helper;
  const btn = surface === "footer" ? "footer-btn-primary" : "btn-primary";

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      data-launch-form={source}
      data-surface={surface}
      className={`ls relative w-full max-w-[460px] ${center ? "md:mx-auto md:text-center" : ""} ${className}`}
      aria-busy={sending || undefined}
    >
      <label htmlFor={`${id}-email`} className={`ls-label block text-[13.5px] font-semibold leading-[18px] ${signedUp ? "sr-only" : ""}`}>
        {COPY.label}
      </label>
      {/* The helper (and any alert) between the label and the field: read before typing, and
          higher on the hero card, where the glass is lighter than at its foot (AA on every Scene). */}
      <p id={`${id}-msg`} role={signedUp ? undefined : "status"} aria-live="polite" className={`ls-msg mt-1 text-[12.5px] leading-[18px] ${bad || state.kind === "error" ? "is-alert" : ""} ${signedUp ? "sr-only" : ""}`}>
        {signedUp ? "" : msg}
      </p>
      {signedUp ? (
        <p className="ls-done mt-2 flex items-center gap-2.5 rounded-[12px] px-4 text-left text-[14.5px] font-semibold leading-[20px] max-md:py-3 md:h-12" role="status">
          <span className="ls-done-mark grid h-6 w-6 shrink-0 place-items-center rounded-full" aria-hidden>
            <KitCheck16 style={{ width: 14, height: 14 }} />
          </span>
          {COPY.success}
        </p>
      ) : (
        <>
          <div className="mt-3 flex gap-2 max-[359px]:flex-col">
            <span className="ls-field relative flex min-w-0 flex-1">
            <KitMail16 className="ls-field-icon pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
            <input
              ref={input}
              id={`${id}-email`}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Your email"
              required
              aria-invalid={bad || undefined}
              aria-describedby={`${id}-msg`}
              disabled={sending}
              onChange={() => bad && setState({ kind: "idle" })}
              className="ls-input h-12 min-w-0 flex-1 rounded-[12px] pl-[42px] pr-4 text-[16px] leading-[24px]"
            />
            </span>
            <button type="submit" disabled={sending} className={`${btn} ls-btn inline-flex h-12 shrink-0 items-center justify-center rounded-[12px] px-5 text-[15px] font-semibold`}>
              {sending ? COPY.sending : COPY.button}
            </button>
          </div>
          {priceLine && (
            <p className="ls-price mt-[14px] flex items-start gap-2 border-t pt-[14px] text-[14px] leading-[20px]">
              <KitCash16 className="mt-[2px] shrink-0" aria-hidden />
              {PRICE_LINE}
            </p>
          )}
          {/* The honeypot: off screen, out of the tab order, hidden from assistive tech. */}
          <div className="ls-hp" aria-hidden>
            <label>
              Website
              <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>
        </>
      )}
    </form>
  );
}

/**
 * Every Get the app button until launch: "Get the launch email".
 * It focuses the hero's form when that one is on screen; otherwise it brings
 * Pricing's form into view (the footer's off the home page) and focuses it.
 */
export function LaunchButton({ className = "", onClick, icon, target = "nearest" }: { className?: string; onClick?: () => void; icon?: ReactNode; /** Round 14: "hero" always goes back up to the hero's form (Set up in a minute, per the handoff). */ target?: "nearest" | "hero" }) {
  if (!signupOpen) return null;
  return (
    // A button, not a #link: the page's in-page link handler would take the click and skip the focus.
    <button
      type="button"
      className={className}
      onClick={async () => {
        onClick?.();
        const field = (f: Element | null) => f?.querySelector<HTMLInputElement>("input[name=email]") ?? null;
        const hero = document.querySelector('[data-launch-form="hero"]');
        const r = hero?.getBoundingClientRect();
        if (hero && r && r.top >= 0 && r.bottom <= window.innerHeight && !hero.closest("[inert]")) {
          field(hero)?.focus();
          return;
        }
        if (target === "hero" && hero) {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          scrollToY(0);
          window.setTimeout(() => field(hero)?.focus({ preventScroll: true }), reduced ? 0 : 1100);
          return;
        }
        await mountAllSections();
        const form = document.querySelector('[data-launch-form="pricing"]') ?? document.querySelector('[data-launch-form="footer"]');
        if (!form) return;
        const h = form.getBoundingClientRect().height;
        scrollToEl(form, -Math.max(84, (window.innerHeight - h) / 2));
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // Focus once the scroll has landed (no jump: preventScroll).
        window.setTimeout(() => field(form)?.focus({ preventScroll: true }), reduced ? 0 : 1100);
      }}
    >
      {icon}
      Get the launch email
    </button>
  );
}
