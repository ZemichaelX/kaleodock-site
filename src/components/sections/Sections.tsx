"use client";

import { Checkmark12Filled } from "@fluentui/react-icons";
import Link from "next/link";
import { BuyButton, CheckoutNote, TrialButton } from "@/components/BuyButton";
import { useScene } from "@/lib/state";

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
    <section id="pricing" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <div className="pricing-panel grid gap-10 rounded-[16px] p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:p-12">
        <div>
          <h2 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[var(--page-ink)] md:text-[48px]">Pay once. Keep it.</h2>
          <p className="mt-6 flex items-baseline gap-3">
            <span className="font-display text-[72px] font-medium leading-none tracking-[-0.03em] text-[var(--page-ink)] tabular-nums md:text-[96px]">$6.99</span>
            <span className="text-[15px] text-[var(--page-ink-2)]">one time, tax included</span>
          </p>
          <p className="mt-4 max-w-[28em] text-[15px] leading-[23px] text-[var(--page-ink-2)]">
            Try every feature free for 7 days first. If you buy and it isn&rsquo;t for you, ask for a refund within 14 days and you&rsquo;ll get it.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <BuyButton
              theme={scene.ink === "dark" ? "light" : "dark"}
              className="btn-primary inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold"
            >
              Buy Kaleo Dock
            </BuyButton>
            <TrialButton className="btn-page-ghost inline-flex h-12 items-center rounded-[12px] px-5 text-[15px] font-semibold">
              Download free trial
            </TrialButton>
          </div>
          <CheckoutNote className="mt-3 max-w-[28em] text-[13.5px] font-medium text-[var(--page-ink)]" />
          <p className="mt-3 text-[12.5px] text-[var(--page-ink-3)]">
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

const FAQ = [
  {
    q: "Does Kaleo Dock change Windows?",
    a: "No. It runs on top of Windows and never modifies it. Close Kaleo Dock and your normal taskbar is back.",
  },
  {
    q: "Which versions of Windows does it run on?",
    a: "Windows 10 and Windows 11.",
  },
  {
    q: "Will it slow down my games?",
    a: "It uses under 1% CPU when idle and steps aside when a game goes fullscreen.",
  },
  {
    q: "Do I need an account?",
    a: "No. There's no account and no telemetry.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes. Every feature is free for 7 days from the day you install. When the trial ends, buy a license or activate one you already have. If you buy and change your mind, you have 14 days to ask for a refund.",
  },
  {
    q: "How many PCs can I use it on?",
    a: "One license works on up to 3 PCs.",
  },
  {
    q: "Do I get updates?",
    a: "Yes. A license includes all future updates, major versions too.",
  },
  {
    q: "What is a Scene?",
    a: "A saved setup for one kind of work or play. Switching Scenes changes the wallpaper, dock layout, widgets, accent colour and Do Not Disturb at once. Use Alt + 1 to 5, or let it switch by app or time of day.",
  },
  {
    q: "Can I design my own themes?",
    a: "Theme Studio and shareable setup codes are coming later.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <h2 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[var(--page-ink)] md:text-[48px]">Questions</h2>
        <div className="divide-y divide-[var(--page-line)] border-y border-[var(--page-line)]">
          {FAQ.map((f) => (
            <details key={f.q} className="faq group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-semibold text-[var(--page-ink)]">
                {f.q}
                <span className="faq-plus relative h-3.5 w-3.5 shrink-0" aria-hidden />
              </summary>
              <p className="mt-3 max-w-[40em] text-[15.5px] leading-[24px] text-[var(--page-ink-2)]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
