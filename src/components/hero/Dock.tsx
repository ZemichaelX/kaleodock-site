"use client";

import { Search24Regular, Settings48Color } from "@fluentui/react-icons";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GlassCanvas, useGlass } from "@/components/glass";
import { BuyButton, TrialButton } from "@/components/BuyButton";
import { AppIcon, ExplorerGlyph, KaleoMark, StartGlyph } from "@/components/icons";
import { engine } from "@/lib/glass/engine";
import { APP_LABELS } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { WIDGET_WIDTH, Widget } from "./widgets";

const BASE = 46;
const MAX = 64;
const BOX = MAX; // icons render at max size and scale down, so they stay crisp

function DockIcon({
  mouseX,
  label,
  dot,
  onClick,
  href,
  className = "",
  children,
}: {
  mouseX: MotionValue<number>;
  label: string;
  dot?: boolean;
  onClick?: () => void;
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useScene();
  const controls = useAnimationControls();
  const dist = useTransform(mouseX, (x) => {
    const b = ref.current?.getBoundingClientRect();
    if (!b || !Number.isFinite(x)) return 999;
    return x - (b.left + b.width / 2);
  });
  const target = useTransform(dist, [-150, 0, 150], [BASE, reduced ? BASE : MAX, BASE]);
  const size = useSpring(target, { mass: 0.1, stiffness: 190, damping: 15 });
  const scale = useTransform(size, (s) => s / BOX);

  useEffect(() => size.on("change", () => engine.kick(90)), [size]);

  const bounce = () => {
    if (!reduced) controls.start({ y: [0, -14, 0, -5, 0], transition: { duration: 0.6, ease: "easeOut" } });
    onClick?.();
  };

  const inner = (
    <>
      <motion.span className="pointer-events-none absolute bottom-0 left-1/2 grid place-items-center" style={{ width: BOX, height: BOX, x: "-50%", scale, originY: 1 }} animate={controls}>
        {children}
      </motion.span>
      <span className="dock-tip pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 text-[12px] font-medium">
        {label}
      </span>
      {dot && <span className="absolute -bottom-[9px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[var(--ink)] opacity-70" aria-hidden />}
    </>
  );

  return (
    <motion.div ref={ref} layout="position" className={`dock-item relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      {href ? (
        <a href={href} aria-label={label} className="group absolute inset-0" onClick={bounce}>
          {inner}
        </a>
      ) : (
        <button type="button" aria-label={label} className="group absolute inset-0" onClick={bounce}>
          {inner}
        </button>
      )}
    </motion.div>
  );
}

function Separator({ className = "" }: { className?: string }) {
  return <span className={`mx-1.5 mb-[9px] h-8 w-px shrink-0 self-end bg-[var(--ink-4)] ${className}`} aria-hidden />;
}

const SITE = [
  { label: "Scenes", href: "#scenes" },
  { label: "Widgets", href: "#widgets" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

function SiteGroup() {
  return (
    <nav aria-label="Site" className="site-group mb-2 hidden h-12 shrink-0 items-center gap-0.5 rounded-[16px] px-1.5 xl:flex">
      <a href="#top" aria-label="Kaleo Dock, back to top" className="grid h-9 w-9 place-items-center rounded-[11px] hover:bg-[var(--chip)]">
        <KaleoMark size={24} />
      </a>
      {SITE.map((s) => (
        <a key={s.href} href={s.href} className="rounded-[10px] px-2.5 py-2 text-[13px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--chip)]">
          {s.label}
        </a>
      ))}
    </nav>
  );
}

function SiteMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative mb-2 shrink-0 xl:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Site menu"
        onClick={() => setOpen((o) => !o)}
        className="site-group grid h-12 w-12 place-items-center rounded-[16px]"
      >
        <KaleoMark size={26} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Site"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="menu-sheet absolute bottom-[calc(100%+14px)] left-1/2 w-[188px] -translate-x-1/2 rounded-2xl p-1.5"
          >
            {SITE.map((s) => (
              <a key={s.href} href={s.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 text-[14px] font-semibold text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
                {s.label}
              </a>
            ))}
            <BuyButton onOpened={() => setOpen(false)} theme="dark" className="mt-1 block rounded-xl bg-[var(--accent)] px-3 py-2.5 text-[14px] font-semibold text-[var(--accent-ink)]">
              Buy for $6.99
            </BuyButton>
            <TrialButton onClick={() => setOpen(false)} className="mt-1 block rounded-xl px-3 py-2.5 text-[14px] font-semibold text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
              Download free trial
            </TrialButton>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Which widget slots show at which width. Keeps the dock inside the screen. */
const WIDGET_VIS = ["flex", "hidden sm:flex", "hidden min-[1420px]:flex", "hidden min-[1420px]:flex"];
/** Which app slots show at which width. */
const APP_VIS = ["flex", "flex", "hidden sm:flex", "hidden lg:flex"];

export function Dock({ scrolled }: { scrolled: boolean }) {
  const { scene, reduced, mode } = useScene();
  const mouseX = useMotionValue(Infinity);
  const bar = useRef<HTMLDivElement>(null);
  useGlass(bar, "dock", { tint: 0.07, shadow: 0.26 });

  return (
    <>
      <GlassCanvas layer="dock" className="fixed inset-x-0 bottom-0 z-40 h-[150px] w-full" />
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3">
        <motion.div
          ref={bar}
          layout
          transition={{ layout: { type: "spring", stiffness: 260, damping: 30 } }}
          onLayoutAnimationStart={() => engine.kick(600)}
          onMouseMove={(e) => mouseX.set(e.clientX)}
          onMouseLeave={() => mouseX.set(Infinity)}
          className="dock glass pointer-events-auto relative flex h-[80px] max-w-full items-end gap-1 px-2.5 pb-2"
          style={{ borderRadius: 26 }}
          aria-label="Dock"
          role="toolbar"
        >
          <span className={`dock-backdrop pointer-events-none absolute inset-0 -z-10 rounded-[inherit] ${scrolled || mode === "css" ? "is-on" : ""}`} aria-hidden />

          <div className="hidden items-end gap-1 pb-2 sm:flex">
            <DockIcon mouseX={mouseX} label="Start">
              <StartGlyph size={34} />
            </DockIcon>
            <DockIcon mouseX={mouseX} label="Search">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[15px] bg-[var(--chip)]">
                <Search24Regular style={{ width: 30, height: 30, color: "var(--ink)" }} />
              </span>
            </DockIcon>
            <DockIcon mouseX={mouseX} label="File Explorer" dot className="hidden md:flex">
              <ExplorerGlyph size={44} />
            </DockIcon>
            <DockIcon mouseX={mouseX} label="Settings" className="hidden md:flex">
              <Settings48Color style={{ width: 44, height: 44 }} />
            </DockIcon>
            <Separator />
          </div>

          <div className="flex items-end gap-1 pb-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {scene.apps.map((app, i) => (
                <motion.div
                  key={app}
                  layout="position"
                  className={`${APP_VIS[i]} items-end`}
                  initial={{ opacity: 0, y: reduced ? 0 : 16, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: reduced ? 0 : 0.05 * i, type: "spring", stiffness: 380, damping: 26 } }}
                  exit={{ opacity: 0, y: reduced ? 0 : 12, scale: 0.6, transition: { duration: 0.16 } }}
                >
                  <DockIcon mouseX={mouseX} label={APP_LABELS[app]} dot={scene.open.includes(app)}>
                    <AppIcon app={app} size={52} />
                  </DockIcon>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <Separator />
          <SiteGroup />
          <SiteMenu />

          <motion.div layout="position" className="widget-strip ml-1 flex h-16 shrink-0 items-stretch overflow-hidden rounded-[18px]">
            <AnimatePresence mode="popLayout" initial={false}>
              {scene.widgets.slice(0, 4).map((w, i) => (
                <motion.div
                  key={`${scene.id}-${w}`}
                  layout="position"
                  className={`${WIDGET_VIS[i]} widget-slot relative shrink-0 overflow-hidden max-sm:max-w-[176px]`}
                  style={{ width: WIDGET_WIDTH[w] }}
                  initial={{ opacity: 0, y: reduced ? 0 : 14, filter: reduced ? "none" : "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { delay: reduced ? 0 : 0.08 + i * 0.07, duration: 0.36, ease: [0.2, 0.8, 0.2, 1] } }}
                  exit={{ opacity: 0, y: reduced ? 0 : -10, transition: { duration: 0.14 } }}
                >
                  <Widget id={w} scene={scene.id} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}
