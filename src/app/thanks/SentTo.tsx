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
export function SentTo() {
  const email = useSyncExternalStore(
    () => () => {},
    readEmail,
    () => null,
  );
  return (
    <p>
      {email ? (
        <>
          It&rsquo;s on its way to <strong className="font-semibold">{email}</strong>, in an email from Kaleo Dock a few minutes after Paddle&rsquo;s receipt.
        </>
      ) : (
        <>It&rsquo;s on its way to the email address you used at checkout, a few minutes after Paddle&rsquo;s receipt.</>
      )}
    </p>
  );
}
