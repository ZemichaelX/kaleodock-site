import Link from "next/link";
import { EdgeKai } from "@/components/brand/LostKai";
import { PageShell } from "@/components/PageShell";
import { SCENES, SCENE_COUNT } from "@/lib/scenes";
import { SentToBeforeLaunch } from "./SentToBeforeLaunch";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";


const STEPS = [
  {
    title: "Check your email",
    body: "Paddle sends your receipt. Your license key follows in a separate email from Kaleo Dock within a few minutes.",
  },
  {
    title: "Install Kaleo Dock",
    body: "It runs on Windows 10 and 11 and installs in about 30 seconds. Then open Kaleo Dock, go to Settings, then License, and choose Enter license key.",
  },
  {
    title: `Press Alt + 1 to ${SCENE_COUNT}`,
    body: `Switch between ${SCENES.slice(0, -1).map((s) => s.name).join(", ")} and ${SCENES[SCENES.length - 1].name}. Each Scene changes the wallpaper, dock, widgets and Do not disturb at once.`,
  },
];

/**
 * /thanks as it is on the live site before launch (checkout round): production keeps
 * showing this until LAUNCHED is true. Delete this file and SentToBeforeLaunch.tsx
 * after launch.
 */
export function ThanksBeforeLaunch({ purchase }: { purchase: boolean }) {
  if (!purchase)
    return (
      <PageShell>
        <div className="mx-auto max-w-[760px]">
          <h1 className="font-display text-[44px] font-medium leading-[1.02] tracking-[-0.025em] md:text-[72px] [text-wrap:balance]">Looking for your download?</h1>
          <p className="mt-5 max-w-[34em] text-[18px] leading-[28px] text-[var(--page-ink-2)]">
            After checkout, this page says where your license key went. The email you get from us has it too.
          </p>
          <p className="mt-6 max-w-[34em] text-[16px] leading-[25px] text-[var(--page-ink-2)]">
            Bought it and lost the email? Write to{" "}
            <a href={SUPPORT_MAILTO} className="text-[var(--page-ink)] underline underline-offset-4">
              {SUPPORT_EMAIL}
            </a>{" "}
            and we&rsquo;ll send your key again.
          </p>
          <p className="mt-6">
            <Link href="/" className="text-[16px] text-[var(--page-ink)] underline underline-offset-4">
              Back to Kaleo Dock
            </Link>
          </p>
        </div>
      </PageShell>
    );
  return (
    <PageShell>
      <div className="mx-auto max-w-[760px]">
        <h1 className="font-display text-[44px] font-medium leading-[1.02] tracking-[-0.025em] md:text-[72px] [text-wrap:balance]">
          Thanks. Kaleo Dock is yours.
        </h1>
        <SentToBeforeLaunch />
        {/* Kai cheers from the top edge of the steps card. */}
        <div className="relative mt-16 rounded-[16px] p-6 md:p-8 [background:color-mix(in_srgb,var(--page-ink)_5%,transparent)] [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--page-ink)_9%,transparent)]">
          <EdgeKai mood="chill" act="cheering" size={72} />
          <ol className="grid gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[44px_1fr] gap-4">
                <span
                  className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--kd-accent-chip)] font-display text-[18px] font-medium text-[var(--kd-accent-on)]"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <div>
                  <h2 className="font-display text-[22px] font-medium tracking-[-0.015em]">
                    {s.title}
                  </h2>
                  <p className="mt-1 max-w-[36em] text-[16px] leading-[25px] text-[var(--page-ink-2)]">
                    {s.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-6 rounded-[16px] p-6 text-[15px] leading-[23px] text-[var(--page-ink-2)] [background:color-mix(in_srgb,var(--page-ink)_5%,transparent)]">
          <p>
            <strong className="font-semibold text-[var(--page-ink)]">
              No key after 15 minutes?
            </strong>{" "}
            Check your spam folder first, then write to{" "}
            <a href={SUPPORT_MAILTO} className="text-[var(--page-ink)] underline underline-offset-4">
              {SUPPORT_EMAIL}
            </a>{" "}
            with the order number from your Paddle receipt.
          </p>
          <p className="mt-3">
            Changed your mind? You can get a full refund within 14 days. The{" "}
            <Link
              href="/refund"
              className="text-[var(--page-ink)] underline underline-offset-4"
            >
              refund policy
            </Link>{" "}
            explains how.
          </p>
        </div>
        <Link
          href="/"
          className="btn-primary mt-10 inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold"
        >
          Back to the site
        </Link>
      </div>
    </PageShell>
  );
}
