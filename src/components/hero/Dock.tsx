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
import { music } from "@/lib/widgetState";
import { SCENE_TRACK, WIDGET_WIDTH, Widget } from "./widgets";

const BASE = 36;
const MAX = 50;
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
    if (!reduced) controls.start({ y: [0, -10, 0, -3, 0], transition: { duration: 0.55, ease: "easeOut" } });
    onClick?.();
  };

  const inner = (
    <>
      <motion.span className="pointer-events-none absolute bottom-0 left-1/2 grid place-items-center" style={{ width: BOX, height: BOX, x: "-50%", scale, originY: 1 }} animate={controls}>
        {children}
      </motion.span>
      <span className="dock-tip pointer-events-none absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-[8px] px-2 py-1 text-[12px] font-medium">
        {label}
      </span>
      {dot && <span className="absolute -bottom-[6px] left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-[var(--ink)] opacity-70" aria-hidden />}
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
  return <span className={`mx-1 mb-[6px] h-6 w-px shrink-0 self-end bg-[var(--ink-4)] ${className}`} aria-hidden />;
}

const SITE = [
  { label: "Scenes", href: "#scenes" },
  { label: "Widgets", href: "#widgets" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

function SiteGroup() {
  return (
    <nav aria-label="Site" className="site-group -mb-[2px] hidden h-10 shrink-0 items-center gap-0.5 self-end rounded-[12px] px-1 xl:flex">
      <a href="#top" aria-label="Kaleo Dock, back to top" className="grid h-8 w-8 place-items-center rounded-[8px] hover:bg-[var(--chip)]">
        <KaleoMark size={20} />
      </a>
      {SITE.map((s) => (
        <a key={s.href} href={s.href} className="rounded-[8px] px-2 py-1.5 text-[12.5px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--chip)]">
          {s.label}
        </a>
      ))}
    </nav>
  );
}

function SiteMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative -mb-[2px] shrink-0 self-end xl:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Site menu"
        onClick={() => setOpen((o) => !o)}
        className="site-group grid h-10 w-10 place-items-center rounded-[12px]"
      >
        <KaleoMark size={22} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Site"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="menu-sheet absolute bottom-[calc(100%+12px)] left-1/2 w-[196px] -translate-x-1/2 rounded-[16px] p-1.5"
          >
            {SITE.map((s) => (
              <a key={s.href} href={s.href} onClick={() => setOpen(false)} className="block rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
                {s.label}
              </a>
            ))}
            <BuyButton onOpened={() => setOpen(false)} theme="dark" className="mt-1 block rounded-[12px] bg-[var(--accent)] px-3 py-2.5 text-[14px] font-semibold text-[var(--accent-ink)]">
              Buy for $6.99
            </BuyButton>
            <TrialButton onClick={() => setOpen(false)} className="mt-1 block rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
              Download free trial
            </TrialButton>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Which widget slots show at which width. Keeps the dock inside the screen. */
const WIDGET_VIS = ["flex", "hidden sm:flex", "hidden xl:flex", "hidden min-[1400px]:flex"];
/** Which app slots show at which width. */
const APP_VIS = ["flex", "flex", "hidden sm:flex", "hidden lg:flex", "hidden xl:flex"];

export function Dock({ scrolled }: { scrolled: boolean }) {
  const { scene, reduced, mode } = useScene();
  const mouseX = useMotionValue(Infinity);
  const bar = useRef<HTMLDivElement>(null);
  useGlass(bar, "dock", { tint: 0.07, shadow: 0.18 });

  // The dock's music widget shows the scene's track.
  useEffect(() => music.select(SCENE_TRACK[scene.id]), [scene.id]);

  return (
    <>
      <GlassCanvas layer="dock" className="fixed inset-x-0 bottom-0 z-40 h-[120px] w-full" />
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3">
        <motion.div
          ref={bar}
          layout
          transition={{ layout: { type: "spring", stiffness: 260, damping: 30 } }}
          onLayoutAnimationStart={() => engine.kick(600)}
          onMouseMove={(e) => mouseX.set(e.clientX)}
          onMouseLeave={() => mouseX.set(Infinity)}
          className="dock glass pointer-events-auto relative flex h-[56px] max-w-full items-end gap-1 px-2 pb-[10px]"
          style={{ borderRadius: 16 }}
          aria-label="Dock"
          role="toolbar"
        >
          <span className={`dock-backdrop pointer-events-none absolute inset-0 -z-10 rounded-[inherit] ${scrolled || mode === "css" ? "is-on" : ""}`} aria-hidden />

          <div className="hidden items-end gap-1 sm:flex">
            <DockIcon mouseX={mouseX} label="Start">
              <StartGlyph size={30} />
            </DockIcon>
            <DockIcon mouseX={mouseX} label="Search">
              <span className="grid h-[42px] w-[42px] place-items-center rounded-[12px] bg-[var(--chip)]">
                <Search24Regular style={{ width: 24, height: 24, color: "var(--ink)" }} />
              </span>
            </DockIcon>
            <DockIcon mouseX={mouseX} label="File Explorer" dot className="hidden md:block">
              <ExplorerGlyph size={38} />
            </DockIcon>
            <DockIcon mouseX={mouseX} label="Settings" className="hidden md:block">
              <Settings48Color style={{ width: 38, height: 38 }} />
            </DockIcon>
          </div>
          <Separator className="hidden sm:block" />

          <div className="flex items-end gap-1">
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
                    <AppIcon app={app} size={42} />
                  </DockIcon>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <Separator />
          <SiteGroup />
          <SiteMenu />

          <motion.div layout="position" className="widget-strip -mb-[4px] ml-0.5 flex h-11 shrink-0 items-stretch self-end overflow-hidden rounded-[12px]">
            <AnimatePresence mode="popLayout" initial={false}>
              {scene.widgets.slice(0, 4).map((w, i) => (
                <motion.div
                  key={`${scene.id}-${w}`}
                  layout="position"
                  className={`${WIDGET_VIS[i]} widget-slot relative shrink-0 overflow-hidden max-sm:max-w-[168px]`}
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
