"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

/**
 * A page that failed to render (launch check: the site had a 404 page but nothing for a
 * runtime error). Same card as the 404, inside the root layout, with Try again and a way home.
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="experience min-h-screen bg-[var(--page)] px-5 pb-24 pt-28 text-[var(--page-ink)] md:pt-36" data-tone="light">
      <div className="mx-auto max-w-[560px] rounded-[16px] p-6 pt-8 md:p-10 md:pt-12 [background:color-mix(in_srgb,var(--page-ink)_5%,transparent)] [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--page-ink)_9%,transparent)]">
        <h1 className="font-display text-[36px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[48px]">Something broke on this page.</h1>
        <p className="mt-3 max-w-[40ch] text-[16px] leading-[25px] text-[var(--page-ink-2)]">
          Try again. If it keeps happening, write to <a href={SUPPORT_MAILTO} className="underline underline-offset-2">{SUPPORT_EMAIL}</a>.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn-primary inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold">
            Try again
          </button>
          <Link href="/" className="inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold text-[var(--page-ink)] [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--page-ink)_18%,transparent)]">
            Back to the site
          </Link>
        </div>
      </div>
    </main>
  );
}
