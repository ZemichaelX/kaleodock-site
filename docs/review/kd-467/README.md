# KD-467: four fixes for the home page before launch

The brief: docs/four-fixes.md on branch orchestrator/four-fixes (4b8495f5). Nothing here is merged
before the owner's own yes. Pictures: before (main, 06fa239) on the left, after on the right, the
clock pinned to Sat 26 Dec 2026, 21:27 in New York (en-US), the nav hidden so it covers no title.

## 1. "Light on your PC": the made-up chart is gone

- The four bars (Chrome, Spotify, Discord and Kaleo Dock with invented figures) are gone for good, with
  PROCS, ProcessReadout, TRACK and the .lw-track styles. "An illustration, not a measurement." went
  with them, and the lead lost "These are our promises, not benchmarks." and its phone version.
- The card is built for Kaleo Dock's own figures: CPU when idle, memory when idle, time from start to
  dock on screen, and under them "Measured on a [PC], Windows 11, Kaleo Dock 1.0, 10 minutes with the
  dock in sight and nothing clicked, all its processes counted." They go into `MEASURED` in
  src/components/sections/MoreSections.tsx when the core chat sends them. Until then it is `null` and
  the card shows only "Under 1%, CPU when idle", no bars. No figure was put in.
- Layout (a): the figures large across the width, the four promises in a row below (four columns
  from 1280, two from 768, one on phones).

Figures about speed, CPU, memory or battery that read as a fact about the app, site-wide:

| Where | What it says |
|---|---|
| src/components/sections/MoreSections.tsx (card) | "Under 1%, CPU when idle" (the brief's own). The title no longer makes the claim: "It stays light on your PC" (owner, 26 Dec). |
| src/components/sections/Sections.tsx:31 | Pricing, What's included: "Under 1% CPU when idle" |
| src/components/sections/Sections.tsx:138 | FAQ "Will it slow down my games?": "It uses under 1% CPU when idle and steps aside when a game goes fullscreen." |
| src/components/sections/MoreSections.tsx:257 | Set up, the install mock: "About 30 seconds" |
| src/components/sections/MoreSections.tsx:330 | Set up, step 2: "About 30 seconds, and nothing in Windows changes." |
| src/app/thanks/BeforeLaunch.tsx:16 | "installs in about 30 seconds" |
| src/content/docs/hidden-icons.mdx:35 | "They come back within about half a minute." (after Explorer restarts) |
| src/content/docs/do-not-disturb.mdx:38 | "Kaleo Dock tries again after a minute, up to three times." (behaviour, not speed) |
| src/content/docs/scenes-with-apps.mdx:40 | "A Scene that went off waits a minute before the same app brings it back." (behaviour) |

None changed here except the Light section; the list is for the owner to decide.

## 2. Section titles and leads

No full stop after a section title, except the hero and "Pay once. Keep it." So "Set up in a
minute", "Try on a wallpaper" and "109 widgets at launch, 225 designed" lost theirs too. Links, ids
and the nav are unchanged. Every title is at most two lines at 1440 (measured at 1920, 1440, 1024 and
768) and at most three at 390 and 320; the long ones get 26ch instead of 18ch (SectionHeader `wide`).

| Section | Title, old | Title, new | Lead |
|---|---|---|---|
| #scenes | Seven moods. One key. | Change the whole desk with one key | Rewritten: "A Scene sets the wallpaper, the dock, the widgets, the accent colour and Do not disturb together. Set any of them to switch on by app or by time." (was "...changes ... in one press", the title's "one key" again) |
| #compare | Before and after. | One desktop, before and after Kaleo Dock | Rewritten (wide): "Windows as it ships on the left. Kaleo Dock in the Chill Scene on the right: its wallpaper, the Island and widgets. Drag to compare. Quit Kaleo Dock any time and the taskbar is back, even if it crashes." (was "Your desktop ... The same desktop ...", the title's "one desktop" again). Phone lead unchanged. |
| #try | Try it. | Try the dock here before you install it | Rewritten (wide): "One desk, four chapters. Pick one and watch, or click anything on the desk yourself." (was "four things to try"). Phone lead unchanged. |
| #everyday | Useful every day. | The things you check all day, one click away | Rewritten: "The Island shows what is happening now. Timers, a note and Control Center sit in the dock." (was "...the small tools you reach for all day one click away"; the phone keeps the first sentence) |
| #more | More than a taskbar. | It does your taskbar's job, then a lot more | Rewritten: "Search, the tray, notifications and window previews, plus Scenes, the Island and Control Center. All of it in one dock." (was "What you use the taskbar for, then the parts it never had.") |
| #styles | Four kinds of glass. | Choose the glass: Clear, Prism, Frost or Solid | Rewritten: "The dock and the Island take the finish you pick. Try one here and the whole page switches to it." (was "come in four finishes") |
| #light | Light on your PC. | It stays light on your PC (owner, 26 Dec, in place of "It uses under 1% of your CPU when idle", which said what the card says) | "Kaleo Dock sits on top of Windows and stays out of the way." ("These are our promises, not benchmarks." removed, per the brief) |
| #faq | Questions. | What to know before you buy | Rewritten: "Short answers on the price, the trial, licenses, games and Windows." (was "about buying, using and trusting Kaleo Dock") |

The owner said yes to all eight titles on 26 Dec at 19:34, with "It stays light on your PC"; the wording is final.

Layouts: (a) Light: while no measured figures are in, the one figure on the left and the four promises on the right (from 1024; stacked below); with the three figures the wide card comes back, the promises in a row below. (b) Before and after: title and lead centred over the slider. (c) What to
know before you buy: it already was a left column that stays in view (sticky from 1024) with the
questions on the right, so it is left as it was.

Not changed: the Scenes card in "It does your taskbar's job" still reads "Seven moods. One key changes
the wallpaper, ..." (a card line, not a section title).

## 3. The Island and Control Center cards

From 1024 up the two cards share their rows (CSS subgrid): the headings in one row, the pictures in
the next, one 24 px gap in both, the same 20 px corner. Below 1024 one column, unchanged.
scripts/check-every-cards.mjs measures it in CI (tour-walls job): at 1920, 1440, 1366, 1280 and 1024 the
cards, headings and pictures start at the same top and the pictures end at the same bottom, to the
pixel, with the same radius; at 768 and 390 they stack.

Now: 7 sizes, 0 failing. On the old layout it fails as the brief measured: picture tops 8 px apart at
1920, 1440, 1366 and 1280, 32 px at 1024, radius 20 and 16.

## 4. The hero clock is the visitor's own

- In the hero (the clock card, the dock, the Island, the clock and calendar flyouts, every Scene) and in
  the dock in "Try the dock here", the time and date are the visitor's own, in 12 or 24 hours as their
  system's locale has it (state.tsx: RealClock, useClock, useHour12). Below the hero every picture keeps
  the sample moment (Sat 5 Dec, 21:27): the Scenes desks (SampleClock: desktop mounts them in the
  hero's tree), Before and after, the Island stack.
- Server and first paint: the clock parts keep their space and show nothing until the first client
  tick (no wrong time, no width change, no hydration warning). In 12 hours the dock's clock reads "7:15 PM" (a word space
  before "PM", as in the app) and its tile is 137 px, so "12:58 PM | WED 30 DEC" has 8 px each side as the
  24-hour face has in 118.42. <head> marks 12-hour systems (html[data-h12]) before the first paint, so the
  tile has that width from the first frame; the dock's plan is the same as on main for both ways of writing
  the time (the server can't know which), and the 18 px come out of the free space between the dock's
  groups: at 1366 and 1440 that space is 4 px in 12 hours (8 on main). Below 1280 the compact clock (the
  time alone) keeps its 68.62 px: the dock has no free space at 1024. Every other time in the hero and in
  Try the dock here follows the visitor's hours: the alarm, the next event, the update notification, Do not
  disturb's "Quiet until", the Today card.
- The city is gone from the clock card; in 12 hours "AM"/"PM" sits where it was. The sunset bar is now
  the day so far, with no sun times: "Day so far" and "4h 33m to midnight". The weather card stays the
  New York sample, its icon by the visitor's hour (day 06:00 to 18:00). "Alarm 07:00" stays. The
  calendar chip's next event is counted from the real time; the calendar flyout shows the visitor's
  month, today and ISO week (six rows when the month needs them). The battery's "Full at 23:10" is now
  "1 h 43 min to full". In the hero, the Clock widget (if added to the dock) says "Local time" with no
  sample chip and no New York sun times; its other cities are counted from the real instant.
- Checked: 00:05, 07:30, 13:00 and 23:50 in Tokyo, New York and Addis Ababa, each with a 24 hour
  (en-GB) and a 12 hour (en-US) visitor: 24 of 24 right on the card, the date and the dock, no hydration
  warning; the time the same in all 8 Scene keys; the calendar's today and week right.
- Pictures pin the clock (Playwright page.clock.setFixedTime), so they stay comparable.

![Hero, 12 hours](hero-1440-en-US-after.jpg)
![Hero, 24 hours](hero-1440-en-GB-after.jpg)
![Hero on a phone](hero-390-en-US-after.jpg)

## Before and after

1440 and 390 for every changed section; the cards also at 1024 and 1920.

![](scenes-1440-before-after.jpg)
![](scenes-390-before-after.jpg)
![](compare-1440-before-after.jpg)
![](compare-390-before-after.jpg)
![](try-1440-before-after.jpg)
![](try-390-before-after.jpg)
![](everyday-1920-before-after.jpg)
![](everyday-1440-before-after.jpg)
![](everyday-1024-before-after.jpg)
![](everyday-390-before-after.jpg)
![](more-1440-before-after.jpg)
![](more-390-before-after.jpg)
![](styles-1440-before-after.jpg)
![](styles-390-before-after.jpg)
![](light-1440-before-after.jpg)
![](light-390-before-after.jpg)
![](faq-1440-before-after.jpg)
![](faq-390-before-after.jpg)
![](top-1440-before-after.jpg)
![](top-390-before-after.jpg)
