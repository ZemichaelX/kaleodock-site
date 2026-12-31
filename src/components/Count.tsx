"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { countPage, startCounting } from "@/lib/count";

/** Counts the visit and its pages (lib/count.ts). Draws nothing, and does nothing without a key. */
export function Count() {
  const path = usePathname();
  useEffect(() => startCounting(), []);
  useEffect(() => {
    countPage();
  }, [path]);
  return null;
}
