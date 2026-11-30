"use client";

import {
  AgendaCard,
  BatteryCard,
  ClockCard,
  CpuCard,
  ForecastCard,
  MetersCard,
  MonthCard,
  NetworkCard,
  NowPlayingCard,
  PomodoroCard,
  TodosCard,
  WeatherNowCard,
  WorldClockCard,
} from "@/components/widgets/cards";
import { wallpaperCss } from "@/lib/scenes";
import { useScene } from "@/lib/state";

/** Grid placement: 12 columns on desktop, 6 on tablets, 1 on phones. */
const CELLS: { el: React.ReactNode; span: string }[] = [
  { el: <ClockCard />, span: "md:col-span-3 lg:col-span-3" },
  { el: <WeatherNowCard />, span: "md:col-span-6 lg:col-span-5" },
  { el: <PomodoroCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <MonthCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <AgendaCard />, span: "md:col-span-3 lg:col-span-4 lg:row-span-2" },
  { el: <NowPlayingCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <TodosCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <CpuCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <ForecastCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <WorldClockCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <MetersCard />, span: "md:col-span-3 lg:col-span-4" },
  { el: <NetworkCard />, span: "md:col-span-3 lg:col-span-6" },
  { el: <BatteryCard />, span: "md:col-span-3 lg:col-span-6" },
];

export function WidgetsSection() {
  const { scene } = useScene();
  return (
    <section id="widgets" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-16">
        <h2 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[var(--page-ink)] md:text-[48px]">Widgets that earn their spot.</h2>
        <p className="max-w-[36em] text-[16px] leading-[25px] text-[var(--page-ink-2)]">
          Live widgets sit in the dock next to your apps, in one strip. Each Scene picks up to four. These ones work: start the timer, tick a task, pause the music.
        </p>
      </div>

      <div className="widgets-panel relative mt-10 overflow-hidden rounded-[16px] p-3 md:p-5" style={{ background: wallpaperCss(scene) }}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-6 lg:grid-cols-12 lg:gap-4">
          {CELLS.map((c, i) => (
            <div key={i} className={`flex min-w-0 ${c.span}`}>
              <div className="flex w-full">{c.el}</div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-4 max-w-[60em] text-[12.5px] leading-[19px] text-[var(--page-ink-3)]">
        Clock, calendar and weather are live. Weather is for Addis Ababa, so the site never asks for your location; data by{" "}
        <a href="https://open-meteo.com/" className="underline underline-offset-2 hover:text-[var(--page-ink)]">
          Open-Meteo.com
        </a>
        . A website can&rsquo;t read your PC, so CPU, memory, network and battery show sample data here. In the app they show your own.
      </p>
    </section>
  );
}
