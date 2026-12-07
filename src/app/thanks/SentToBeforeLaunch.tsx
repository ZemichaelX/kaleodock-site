"use client";

import { useSyncExternalStore } from "react";
import { CHECKOUT_STORAGE_KEY } from "@/lib/checkout";

function readEmail(): string | null {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_STORAGE_KEY);
    return raw ? ((JSON.parse(raw) as { email?: string | null }).email ?? null) : null;
  } catch {
    return null;
  }
}

/** Names the address Paddle collected, when the checkout saved it in this tab. */
export function SentToBeforeLaunch() {
  const email = useSyncExternalStore(
    () => () => {},
    readEmail,
    () => null,
  );
  return (
    <p className="mt-5 max-w-[34em] text-[18px] leading-[28px] text-[var(--page-ink-2)]">
      Your payment went through.{" "}
      {email ? (
        <>
          Your license key is on its way to <strong className="font-semibold text-[var(--page-ink)]">{email}</strong>.
        </>
      ) : (
        <>Your license key is on its way to the email address you used at checkout.</>
      )}
    </p>
  );
}
