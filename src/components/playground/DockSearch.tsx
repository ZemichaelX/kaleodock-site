"use client";

import { KitNote24 } from "@/components/icons/kitset/KitNote24";
import { KitSearch20 } from "@/components/icons/kitset/KitSearch20";
import { KitSearch24 } from "@/components/icons/kitset/KitSearch24";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { AppIcon } from "@/components/icons";
import { edit } from "@/lib/editMode";
import { APP_LABELS, type AppId } from "@/lib/scenes";

/**
 * Round 15: search in the dock (Figma 392:21335 and 392:21241). The field opens
 * in place, from the Search button over the app icons (they fade out), with Esc
 * on its right. The results sit right on the field, in the same glass with a
 * raised frost, as one shape: the panel's lower part wraps the field and it opens
 * upward, since the dock is on the bottom edge. Arrow keys move the selection,
 * Enter opens it, Ctrl+Enter searches the web, Esc closes and gives focus back to
 * the Search button. Sample results only: nothing leaves the page.
 */

type Row = { kind: "app"; id: AppId; name: string } | { kind: "file"; name: string; where: string } | { kind: "web"; name: string };

/** Sample files (Fieldnote, the site's sample company). */
const FILES = [
  { name: "fieldnote-brand.fig", where: "Downloads" },
  { name: "fig-export-notes.md", where: "Documents" },
  { name: "fieldnote-roadmap.pdf", where: "Documents" },
  { name: "launch-checklist.md", where: "Desktop" },
  { name: "wallpaper-ideas.png", where: "Pictures" },
  { name: "studio-invoice-11.pdf", where: "Downloads" },
];

const ALL_APPS = Object.keys(APP_LABELS) as AppId[];

function results(q: string, dockApps: AppId[]): { group: string; rows: Row[] }[] {
  const t = q.trim().toLowerCase();
  if (!t) return [{ group: "Apps", rows: dockApps.slice(0, 3).map((id) => ({ kind: "app" as const, id, name: APP_LABELS[id] })) }];
  const apps = ALL_APPS.filter((id) => APP_LABELS[id].toLowerCase().includes(t))
    .sort((a, b) => Number(!APP_LABELS[a].toLowerCase().startsWith(t)) - Number(!APP_LABELS[b].toLowerCase().startsWith(t)))
    .slice(0, 2)
    .map((id) => ({ kind: "app" as const, id, name: APP_LABELS[id] }));
  const files = FILES.filter((f) => f.name.includes(t))
    .slice(0, 3)
    .map((f) => ({ kind: "file" as const, ...f }));
  const out: { group: string; rows: Row[] }[] = [];
  if (apps.length) out.push({ group: "Apps", rows: apps });
  if (files.length) out.push({ group: "Files", rows: files });
  out.push({ group: "Web", rows: [{ kind: "web", name: `Search the web for “${q.trim()}”` }] });
  return out;
}

export function DockSearch({
  open,
  onClose,
  returnTo,
  left,
  width,
  dockApps,
  reduced,
  down = false,
}: {
  open: boolean;
  onClose: () => void;
  /** The Search button: focus goes back to it on Esc. */
  returnTo: RefObject<HTMLElement | null>;
  /** The field's left edge and width inside the apps group (from the Search button over the app icons). */
  left: number;
  width: number;
  dockApps: AppId[];
  reduced: boolean;
  /** Round 16: a dock on the top edge: the results open downward (the field on top, the panel's upper 56px wraps it). */
  down?: boolean;
}) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();
  const groups = useMemo(() => results(q, dockApps), [q, dockApps]);
  const rows = groups.flatMap((g) => g.rows);
  const at = Math.min(sel, rows.length - 1);

  // Opening: a fresh query and the field takes focus.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQ("");
      setSel(0);
    }
  }
  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);

  // A press outside the field and its results closes it (focus stays where it went).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || returnTo.current?.contains(t)) return;
      onClose();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, onClose, returnTo]);

  const close = (refocus: boolean) => {
    onClose();
    if (refocus) requestAnimationFrame(() => returnTo.current?.focus({ preventScroll: true }));
  };
  const run = (r: Row | undefined) => {
    if (!r) return;
    edit.say(r.kind === "app" ? `Opened ${r.name}.` : r.kind === "file" ? `Opened ${r.name} from ${r.where}.` : `${r.name}.`);
    close(true);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      const n = rows.length;
      setSel((at + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        if (q.trim()) run(rows.find((r) => r.kind === "web"));
      } else run(rows[at]);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Home" || e.key === "End") {
      // Caret keys stay in the field (the dock's toolbar keys don't take them).
      e.stopPropagation();
    }
  };

  const t = reduced ? { duration: 0.12 } : { type: "spring" as const, stiffness: 420, damping: 34 };
  let index = -1;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={box}
          key="search"
          className={`dock-search absolute z-40 ${down ? "is-down" : ""}`}
          style={{ left, width, bottom: 0, top: 0 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0.1 : 0.14 } }}
          transition={{ duration: reduced ? 0.12 : 0.16 }}
        >
          {/* The results and the field are one shape: the panel's lower 56px wraps the field. */}
          <motion.div
            data-tone="light"
            className="dock-search-panel gc-surface gc-raised absolute inset-x-0 bottom-0 flex flex-col gap-0.5 px-2 pb-[56px] pt-2"
            initial={reduced ? false : { opacity: 0, y: down ? -8 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={t}
          >
            <div id={listId} role="listbox" aria-label="Search results" className="flex flex-col gap-0.5">
              {groups.map((g) => (
                <div key={g.group} role="group" aria-label={g.group} className="flex flex-col gap-0.5">
                  <span className="t-caption block pb-1 pl-2.5 pt-2 text-[var(--ink-2)]" aria-hidden>
                    {g.group}
                  </span>
                  {g.rows.map((r) => {
                    index++;
                    const i = index;
                    const on = i === at;
                    return (
                      <button
                        key={`${r.kind}:${r.name}`}
                        id={`${listId}-${i}`}
                        type="button"
                        role="option"
                        aria-selected={on}
                        tabIndex={-1}
                        onPointerMove={() => setSel(i)}
                        onClick={() => run(r)}
                        className={`dock-search-row flex items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left ${on ? "is-on" : ""}`}
                      >
                        <span className="grid h-6 w-6 shrink-0 place-items-center text-[var(--ink)]">
                          {r.kind === "app" ? <AppIcon app={r.id} size={24} /> : r.kind === "file" ? <KitNote24 /> : <KitSearch24 />}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[14px] font-medium leading-[18px] text-[var(--ink)]">{r.name}</span>
                        <span className="shrink-0 whitespace-nowrap text-[12px] leading-4 text-[var(--ink-2)]">
                          {r.kind === "file" ? r.where : r.kind === "web" ? "Ctrl Enter" : on ? "Enter" : "App"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <span className="dock-search-join absolute inset-x-3 bottom-[44px] h-px" aria-hidden />
          </motion.div>
          {/* The field: on the dock's own glass, in the dock's ink. */}
          <label className="dock-search-field relative flex h-11 items-center gap-2 rounded-b-[14px] pl-3 pr-1.5">
            <KitSearch20 className="shrink-0 text-[var(--ink)]" style={{ width: 18, height: 18 }} aria-hidden />
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSel(0);
              }}
              onKeyDown={onKey}
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={rows.length ? `${listId}-${at}` : undefined}
              aria-label="Search apps, files and the web"
              placeholder="Search"
              spellCheck={false}
              autoComplete="off"
              className="dock-search-input min-w-0 flex-1 bg-transparent text-[15px] font-medium leading-5 text-[var(--ink)] outline-none"
            />
            <button type="button" onClick={() => close(true)} className="dock-search-esc t-caption shrink-0 rounded-[8px] px-2 py-1 text-[var(--ink-2)]" aria-label="Close search">
              Esc
            </button>
          </label>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
