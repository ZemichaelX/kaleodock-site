"use client";

import { LaunchSignup } from "@/components/LaunchSignup";
import { useLaunched } from "@/lib/useLaunched";
import { usePrice } from "@/components/PriceProvider";
import { KitHelp20 } from "@/components/icons/kitset/KitHelp20";
import { KitAdd20 } from "@/components/icons/kitset/KitAdd20";
import { KitCheck12 } from "@/components/icons/kitset/KitCheck12";
import { KitLightning16 } from "@/components/icons/kitset/KitLightning16";
import { KitMinus20 } from "@/components/icons/kitset/KitMinus20";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { CheckoutNote } from "@/components/BuyButton";
import { TrialActions } from "@/components/TrialActions";
import { SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { BLUR } from "@/lib/paintedBlur";
import { SCENE_COUNT } from "@/lib/scenes";
import { useScene, useSceneFlags } from "@/lib/state";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

/* ---------- Pay once. Keep it. (Figma 125:1128 / 128:1583; after launch 283:47074 / 283:47193) ---------- */

/** What a license includes (Figma); `phone` marks the five the phone card lists. */
const INCLUDED: { text: string; phone?: true }[] = [
  { text: "One payment, no subscription", phone: true },
  { text: "Lifetime license for up to 3\u00a0PCs" },
  { text: "All future updates, major versions too", phone: true },
  { text: "Windows 10 and 11", phone: true },
  { text: "No account and no telemetry", phone: true },
  { text: "Under 1% CPU when idle" },
  { text: "Steps aside in fullscreen games" },
  { text: "14-day refund, no reason needed", phone: true },
];

/** The free trial (FAQ "Is there a free trial?"), a line of its own on the price card. */
const TRIAL = { text: "7-day free trial, no card" };

function Included({ items, className = "" }: { items: typeof INCLUDED; className?: string }) {
  return (
    <ul className={`flex flex-col gap-2.5 md:gap-3.5 ${className}`}>
      {items.map(({ text }) => (
        <li key={text} className="flex items-center gap-2.5 text-[14px] leading-5 text-[var(--page-ink)] md:gap-3 md:text-[16px] md:leading-6">
          <span className="lw-check grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full md:h-5 md:w-5" aria-hidden>
            <KitCheck12 style={{ width: 11, height: 11 }} />
          </span>
          {text}
        </li>
      ))}
    </ul>
  );
}

export function PricingSection() {
  const { scene } = useScene();
  const launched = useLaunched();
  const price = usePrice();
  return (
    <section id="pricing" className={`${SECTION_LIGHT} lw`} data-tone="light">
      <SectionHeader
        className="!mb-8 md:!mb-12"
        title="Pay once. Keep it."
        sub={
          <>
            <span className="md:hidden">Every feature in one payment. Ask for a refund within 14 days if it is not for you.</span>
            <span className="max-md:hidden">Every feature, all future updates, up to 3&nbsp;PCs. If it is not for you, ask for a refund within 14 days.</span>
          </>
        }
      />
      {/* The painted backdrop (Figma 125:1132), its blur placeholder under it until it loads. */}
      <div className="pricing-panel lw-price-panel relative flex flex-col gap-10 overflow-hidden rounded-[28px] p-3 md:rounded-[32px] md:p-12 xl:flex-row xl:items-center xl:gap-14" style={{ backgroundImage: `url("${BLUR.pricing}")` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- one decorative painting, lazy; the blur placeholder is the container's background */}
        <img src="/painted/backdrop/pricing.webp" alt="" width={1920} height={1200} loading="lazy" decoding="async" className="pointer-events-none absolute inset-0 h-full w-full object-cover" aria-hidden />
        <div className="lw-price-card relative flex w-full flex-col items-start gap-5 rounded-[20px] p-6 md:max-w-[520px] md:gap-6 md:rounded-[24px] md:p-9 xl:w-[520px] xl:shrink-0">
          <span className="lw-pill t-label inline-flex items-center gap-1.5 rounded-[8px] py-1 pl-2 pr-2.5">
            <KitLightning16 aria-hidden />
            {price.chipLabel}
          </span>
          <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 md:gap-x-3">
            <span className="lw-price tabular-nums text-[var(--page-ink)]">{price.amountText}</span>
            <span className="text-[14px] leading-5 text-[var(--page-ink-2)] md:text-[19px] md:leading-7 md:tracking-[-0.005em]">once, tax included</span>
          </p>
          {/* The regular price, never struck through (it has not been charged), and no countdown. */}
          <p className="t-body text-pretty tabular-nums text-[var(--page-ink-2)]">{price.line} One license covers up to 3&nbsp;PCs.</p>
          {/* Round 2G (KD Tester, the office worker): what v1 doesn't do, beside the price, not only in the FAQ. */}
          <p className="t-small text-pretty text-[var(--page-ink-2)]">
            The dock runs on your main screen. Docks on every screen and unread numbers on app icons are on the{" "}
            <Link href="/roadmap" className="underline decoration-[var(--page-line)] underline-offset-4 hover:decoration-[var(--page-ink)]">
              Roadmap
            </Link>
            , as free updates.
          </p>
          {/* Round 25 (owner, docs/decisions.md 2026-12-10): the trial, on the card at every width. */}
          <Included items={[TRIAL]} className="max-md:hidden" />
          <Included items={[TRIAL, ...INCLUDED.filter((x) => x.phone)]} className="md:hidden" />
          {launched ? (
            // Round 31 (Figma Trial actions "Stack", the card's layout): Download free, then Buy.
            <div className="flex w-full flex-col gap-3">
              <TrialActions layout="stack" theme={scene.ink === "dark" ? "light" : "dark"} className="lw-refund" />
              <CheckoutNote className="t-small w-full text-center font-medium text-[var(--page-ink)]" />
            </div>
          ) : (
            <LaunchSignup source="pricing" surface="page" className="lw-signup !max-w-none" />
          )}
          <p className="text-pretty text-[11px] font-medium leading-[14px] tracking-[0.01em] text-[var(--page-ink-2)] md:text-[14px] md:font-normal md:leading-5 md:tracking-normal">
            Checkout by Paddle, who handle payment, tax and{" "}
            <Link href="/refund" className="underline decoration-[var(--page-line)] underline-offset-4 hover:decoration-[var(--page-ink)]">
              refunds
            </Link>
            .
          </p>
        </div>
        <Included items={INCLUDED} className="relative max-md:hidden xl:flex-1" />
      </div>
    </section>
  );
}

/* ---------- Questions. (Figma 125:1193 / 128:1632) ---------- */

type QA = { q: string; a: string };

/** Figma's seven first, in its order; then the rest of the answers the site already gave. */
function questions(priceLine: string, amount: string): QA[] {
  return [

  { q: "Does Kaleo Dock change Windows?", a: "It runs on top of Windows and doesn't patch it. Settings you change through it, like dark mode, stay the way you set them. Quit Kaleo Dock and your normal taskbar is back." },
  { q: "What does it cost?", a: `${priceLine} You pay once, tax included. No subscription and no renewals.` },
  // Round 25 (owner): the 7-day trial is back.
  { q: "Is there a free trial?", a: `Yes, 7 days with every feature, no card needed. After that, buy once for ${amount}.` },
  { q: "How many PCs can I use it on?", a: "One license works on up to 3\u00a0PCs." },
  // Round 33 (owner): three answers, facts from decisions.md (license window, install, v1 scope).
  {
    q: "How do I move my license to a new PC?",
    a: "One license covers 3\u00a0PCs. On the old PC, go to Settings > License > Release this PC to free its spot. Uninstalling frees it too when you're online. If the old PC is gone, email support@kaleodock.com and we'll free it.",
  },
  { q: "Do I get updates?", a: "Yes. A license includes all future updates, major versions too." },
  { q: "Will it slow down my games?", a: "It uses under 1% CPU when idle and steps aside when a game goes fullscreen." },
  // Round 2G (KD Tester, the player; facts from app lane 4, read from the app's code): what it does
  // beside a game, and no promise about any anti-cheat, which nobody has tested.
  {
    q: "What about games with anti-cheat?",
    a: "Kaleo Dock puts no code into games or other apps, never reads their memory, has no driver and needs no admin rights. Its dock steps back when a game fills the screen. Like other taskbar tools, it listens to the keyboard for the Windows-key shortcuts, and to the mouse while window previews are open. It also reads a small patch of the screen when something of its own shows, like a menu, a notification or the Island, to pick light or dark text. Some anti-cheat software looks at things like these. We haven't tested any anti-cheat, so we can't say how a given game will treat it. Try it with your games during the free trial.",
  },
  { q: "Can I get a refund?", a: "Yes. Ask within 14 days of buying and you get a full refund, no reason needed. After that, requests are looked at case by case." },
  { q: "Do I need an account?", a: "No. There's no account to create." },
  {
    q: "What is a Scene?",
    a: `A saved setup for one kind of work or play. Switching Scenes changes the wallpaper, dock layout, widgets, accent colour and Do not disturb at once. If you switch Do not disturb yourself, it stays as you left it. A change Kaleo makes for a Scene or a Smart moment is put back when that ends or Kaleo quits. Use Alt + 1 to ${SCENE_COUNT}, or let it switch by app or time of day.`,
  },
  { q: "Which versions of Windows does it run on?", a: "Windows 10 and Windows 11." },
  { q: "Does it work with more than one monitor?", a: "The dock runs on your main screen in v1. Docks on every screen come in a free update." },
  {
    q: "What does the app need access to?",
    a: "No admin rights. It installs for your user only. It runs on top of Windows and doesn't patch it, and quitting brings the Windows taskbar straight back. The bell lists Windows' notifications only if you turn on notification access, and your calendar comes only through an iCal link you paste.",
  },
  {
    q: "Can I move or hide the dock?",
    a: "Yes. Put it on any screen edge, in one of three sizes. It can also hide itself, always or only when a window is in the way, and slides back when you reach for it.",
  },
  {
    q: "What does it send over the internet?",
    a: "No telemetry. The app checks your license, sending your license key and an anonymous device ID. It checks for updates at most once a day, sending nothing about you or your PC beyond what any download sends. You can turn that off in Settings. The first time you pick one of the extra wallpapers, the app downloads it from GitHub Releases. GitHub sees what any download shows it, like your IP address. We get nothing. Widgets you turn on talk to their own service. Weather sends only your approximate location, to MET Norway (api.met.no). If you paste a calendar link, the app downloads it straight from your calendar’s server, and nothing goes to us.",
  },
  { q: "Can I design my own themes?", a: "Theme Studio is coming later. So is importing setup codes from the Build your dock playground on this page." },
  ];
}

function Row({ item, open, onToggle }: { item: QA; open: boolean; onToggle: () => void }) {
  const { reduced } = useSceneFlags();
  const id = useId();
  const Icon = open ? KitMinus20 : KitAdd20;
  return (
    <div className="border-b border-[var(--page-line)]">
      <h3>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={onToggle}
          className={`lw-faq-q group flex w-full items-center justify-between gap-6 pt-5 text-left text-[var(--page-ink)] ${reduced ? "" : "transition-[padding] duration-200 motion-reduce:transition-none"} ${open ? "pb-2.5" : "pb-5"}`}
        >
          <span className="transition-colors group-hover:text-[var(--mark-text)]">{item.q}</span>
          <Icon className="h-5 w-5 shrink-0" aria-hidden />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-a`}
            role="region"
            aria-labelledby={`${id}-q`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <p className="t-body pb-5 pr-10 text-[var(--page-ink-2)]">{item.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stuck({ className = "" }: { className?: string }) {
  return (
    <p className={`t-body flex items-center gap-2.5 text-[var(--page-ink-2)] max-md:text-[14px] max-md:leading-5 ${className}`}>
      <span className="shrink-0 max-md:hidden" aria-hidden>
        <KitHelp20 className="block h-[18px] w-[18px]" />
      </span>
      <span>
        Still stuck?{" "}
        <a href={SUPPORT_MAILTO} className="underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--page-ink)] hover:decoration-[var(--page-ink)]">
          {SUPPORT_EMAIL}
        </a>
      </span>
    </p>
  );
}

export function FaqSection() {
  const { line: priceLine, amountText } = usePrice();
  const QUESTIONS = useMemo(() => questions(priceLine, amountText), [priceLine, amountText]);
  const [open, setOpen] = useState<string | null>(QUESTIONS[0].q);
  return (
    <section id="faq" className={`${SECTION_LIGHT} lw`} data-tone="light">
      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-20">
        {/* Round 25: sticks where anchors land, 16px under the nav (76 + 16). */}
        <div className="lg:sticky lg:top-[92px] lg:w-[440px] lg:shrink-0">
          <SectionHeader className="!mb-6 max-lg:!mb-8 [&_h2]:max-w-none" title="What to know before you buy" sub="Short answers on the price, the trial, licenses, games and Windows." />
          <Stuck className="max-lg:hidden" />
        </div>
        <div className="min-w-0 flex-1">
          {QUESTIONS.map((item) => (
            <Row key={item.q} item={item} open={open === item.q} onToggle={() => setOpen((o) => (o === item.q ? null : item.q))} />
          ))}
          <Stuck className="mt-8 lg:hidden" />
        </div>
      </div>
    </section>
  );
}
