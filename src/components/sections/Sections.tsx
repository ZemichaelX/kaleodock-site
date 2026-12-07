"use client";

import { LAUNCH_PRICE_TEXT, LAUNCH_WINDOW_TEXT, PRICE_LINE } from "@/lib/pricing";
import { LaunchSignup } from "@/components/LaunchSignup";
import { LAUNCHED } from "@/lib/launch";
import { Checkmark12Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useId, useState } from "react";
import { BuyButton, CheckoutNote, TrialButton } from "@/components/BuyButton";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { KAI_BOX, KAI_FOOT, Kai } from "@/components/brand/Kai";
import { moodOf } from "@/components/brand/SceneKai";
import { SCENE_COUNT } from "@/lib/scenes";
import { useScene, useSceneFlags } from "@/lib/state";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

/** Kai on the FAQ's "still stuck" line, in the current Scene's mood. */
function StuckKai() {
  const { scene } = useScene();
  const size = 48;
  const h = (size * KAI_BOX.h) / KAI_BOX.w;
  return (
    <span className="shrink-0" style={{ marginBottom: -h * KAI_FOOT }}>
      <Kai mood={moodOf(scene.id)} size={size} />
    </span>
  );
}

const INCLUDED = [
  "7-day free trial with every feature",
  "Lifetime license for up to 3 PCs",
  "All future updates, major versions too",
  "Windows 10 and 11",
  "No account and no telemetry",
  "Under 1% CPU when idle",
  "Steps aside in fullscreen games",
  "Never modifies Windows. Close it and your taskbar is back",
  "Installs in about 30 seconds",
];

export function PricingSection() {
  const { scene } = useScene();
  return (
    <section id="pricing" className={SECTION}>
      <SectionHeader
        title="Pay once. Keep it."
        sub={<>Try every feature free for 7 days first. If you buy and it isn&rsquo;t for you, ask for a refund within 14 days and you&rsquo;ll get it.</>}
      />
      <div className="pricing-panel grid gap-10 rounded-[16px] p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:p-10">
        <div className="flex flex-col">
          <span className="launch-tag w-fit rounded-[8px] px-2.5 py-1 text-[12px] font-semibold uppercase tracking-[0.08em]">Launch price</span>
          <p className="mt-3 flex items-baseline gap-3">
            <span className="font-display text-[72px] font-medium leading-none tracking-[-0.03em] text-[var(--page-ink)] tabular-nums md:text-[96px]">{LAUNCH_PRICE_TEXT}</span>
            <span className="text-[15px] text-[var(--page-ink-2)]">one time, tax included</span>
          </p>
          {/* The regular price, never struck through (it has not been charged), and no countdown. */}
          <p className="mt-2 text-[14px] text-[var(--page-ink-2)] tabular-nums">
            {LAUNCH_WINDOW_TEXT.charAt(0).toUpperCase() + LAUNCH_WINDOW_TEXT.slice(1)}.
          </p>
          {LAUNCHED ? (
          <>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <BuyButton
              theme={scene.ink === "dark" ? "light" : "dark"}
              className="btn-primary inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold"
            >
              Buy Kaleo Dock
            </BuyButton>
            <TrialButton className="btn-page-ghost inline-flex h-12 items-center rounded-[12px] px-5 text-[15px] font-semibold">Download free trial</TrialButton>
          </div>
          <CheckoutNote className="mt-3 max-w-[40ch] text-[13.5px] font-medium text-[var(--page-ink)]" />
          </>
          ) : (
            <LaunchSignup source="pricing" surface="page" className="mt-8" />
          )}
          <p className="mt-4 text-[12.5px] text-[var(--page-ink-3)]">
            Checkout by Paddle, who handle payment, tax and refunds. See the{" "}
            <Link href="/refund" className="underline underline-offset-4 hover:text-[var(--page-ink)]">
              refund policy
            </Link>
            .
          </p>
        </div>
        <ul className="space-y-3.5 self-center">
          {INCLUDED.map((t) => (
            <li key={t} className="flex gap-3 text-[15.5px] leading-[23px] text-[var(--page-ink)]">
              <span className="mt-[3px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[8px] bg-[var(--accent)] text-[var(--accent-ink)]">
                <Checkmark12Filled style={{ width: 11, height: 11 }} />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

type QA = { q: string; a: string };

const GROUPS: { title: string; items: QA[] }[] = [
  {
    title: "Buying",
    items: [
      { q: "Is there a free trial?", a: "Yes. Every feature is free for 7 days from the day you install. When the trial ends, buy a license or activate one you already have." },
      { q: "What does it cost?", a: `${PRICE_LINE}. You pay once, tax included. No subscription and no renewals.` },
      { q: "How many PCs can I use it on?", a: "One license works on up to 3 PCs." },
      { q: "Do I get updates?", a: "Yes. A license includes all future updates, major versions too." },
      { q: "Can I get a refund?", a: "Yes. Ask within 14 days of buying and you get a full refund, no reason needed. After that, requests are looked at case by case." },
    ],
  },
  {
    title: "Using it",
    items: [
      {
        q: "What is a Scene?",
        a: `A saved setup for one kind of work or play. Switching Scenes changes the wallpaper, dock layout, widgets, accent colour and Do Not Disturb at once. Use Alt + 1 to ${SCENE_COUNT}, or let it switch by app or time of day.`,
      },
      { q: "Which versions of Windows does it run on?", a: "Windows 10 and Windows 11." },
      { q: "Will it slow down my games?", a: "It uses under 1% CPU when idle and steps aside when a game goes fullscreen." },
      { q: "Can I design my own themes?", a: "Theme Studio is coming later. So is importing setup codes from the Build your dock playground on this page." },
    ],
  },
  {
    title: "Safety",
    items: [
      { q: "Does Kaleo Dock change Windows?", a: "No. It runs on top of Windows and never modifies it. Close Kaleo Dock and your normal taskbar is back." },
      { q: "Do I need an account?", a: "No. There's no account to create." },
      {
        q: "What does it send over the internet?",
        a: "No telemetry. The app only checks your license, sending your license key and an anonymous device ID, and widgets you turn on talk to their own service, such as weather.",
      },
    ],
  },
];

function Row({ item, open, onToggle }: { item: QA; open: boolean; onToggle: () => void }) {
  const { reduced } = useSceneFlags();
  const id = useId();
  return (
    <div className="border-b border-[var(--page-line)]">
      <h4>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={onToggle}
          className="group flex w-full items-center justify-between gap-6 py-4 text-left text-[16.5px] font-semibold leading-[24px] text-[var(--page-ink)]"
        >
          <span className="transition-colors group-hover:text-[var(--accent)]">{item.q}</span>
          <span className="faq-icon relative h-4 w-4 shrink-0" data-open={open || undefined} aria-hidden />
        </button>
      </h4>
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
            <p className="max-w-[60ch] pb-5 pr-10 text-[15.5px] leading-[24px] text-[var(--page-ink-2)]">{item.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FaqSection() {
  const [open, setOpen] = useState<string | null>(GROUPS[0].items[0].q);
  return (
    <section id="faq" className={SECTION}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionHeader className="!mb-0" title="Questions" sub="Short answers about buying, using and trusting Kaleo Dock." />
          {/* Kai stands on the rule under the line, his shadow on it. */}
          <div className="mt-6 flex items-end gap-3 border-b border-[var(--page-line)]">
            <StuckKai />
            <p className="pb-2.5 text-[15px] text-[var(--page-ink-2)]">
              Still stuck?{" "}
              <a href={SUPPORT_MAILTO} className="font-semibold text-[var(--page-ink)] underline decoration-[var(--page-line)] underline-offset-4 hover:decoration-[var(--page-ink)]">
                {SUPPORT_EMAIL}
              </a>
            </p>
          </div>
        </div>
        <div className="space-y-10">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <h3 className="border-b border-[var(--page-line)] pb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-2)]">{g.title}</h3>
              {g.items.map((item) => (
                <Row key={item.q} item={item} open={open === item.q} onToggle={() => setOpen((o) => (o === item.q ? null : item.q))} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
