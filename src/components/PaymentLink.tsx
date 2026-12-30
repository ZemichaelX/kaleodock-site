"use client";

import { useEffect } from "react";
import { openPaymentLink, paymentLinkTransaction } from "@/lib/checkout";

/** Opens the checkout of a Paddle payment link (/?_ptxn=txn_...) once the page is there. */
export function PaymentLink() {
  useEffect(() => {
    const transaction = paymentLinkTransaction(window.location.search);
    if (transaction) void openPaymentLink(transaction);
  }, []);
  return null;
}
