"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { lockScroll } from "@/lib/smoothScroll";

/**
 * A modal's plumbing: focus moves in and is trapped, Escape closes, page
 * scrolling stops, and focus goes back to the widget that opened it.
 */
export function useDialog(open: boolean, onClose: () => void, panel: RefObject<HTMLElement | null>, returnTo: RefObject<HTMLElement | null>) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  // Round 2F: Escape and the focus trap in a layout effect, so the dialog listens from the frame it
  // first paints in. The scroll lock and the way back stay in a passive effect: run during the
  // commit (a layout cleanup), the focus back to the opener did not take (a11y check, Request a widget).
  useLayoutEffect(() => {
    if (!open) return;
    const first = panel.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panel.current;
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const list = [...panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
      if (!list.length) return;
      const i = list.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && (i <= 0 || i === -1)) {
        e.preventDefault();
        list[list.length - 1].focus();
      } else if (!e.shiftKey && (i === list.length - 1 || i === -1)) {
        e.preventDefault();
        list[0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, panel]);
  useEffect(() => {
    if (!open) return;
    const back = returnTo.current;
    lockScroll(true);
    return () => {
      lockScroll(false);
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [open, returnTo]);
}
