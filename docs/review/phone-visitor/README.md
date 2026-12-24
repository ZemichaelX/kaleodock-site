# The visitor from X on a phone (24 Dec)

This walk follows someone who taps a link to kaleodock.com in X on a mid-range Android phone. The test phone is a Pixel 5 profile with the CPU 4x slower, on a slow 4G line (1.6 Mbit/s down, 150 ms). It covers 360, 390 and 430 wide, on the launched build.

The worst is first. Clear faults are fixed; matters of taste are left for the owner.

## 1. Home downloads about 1.5 MB before the first scroll (owner's call)

Home takes 1.51 to 1.62 MB before the visitor scrolls. About 600 KB of that is the seven Scene wallpapers, which the idle prefetch fetches so that a Scene switch shows at once. The prefetch runs only when the browser reports a fast connection ("4g"), and Chrome's throttling in this test still reports 4g. A real phone on a weak line reports less, and then gets the wallpapers only when it points at a Scene key.

- **Choice:** keep the instant switch, or on phones fetch a Scene's wallpaper only when its key is touched. That saves about 600 KB, and the first switch on a phone then waits for its file.
- **The rest of home is good:** LCP 1.12 to 1.34 s (the hero's lead line), CLS 0.001, INP 80 to 144 ms.

## 2. /widgets was the heaviest page, and is the slowest (fixed here)

- **Before:** 1.8 to 2.0 MB before the first scroll. Each widget desk set its wallpaper as soon as the page mounted, including the desks far below the first screen.
- **The fix:** each desk now sets its wallpaper only as it nears the screen (`Desk.tsx`). /widgets now takes 974 KB before the first scroll.
- **Still the slowest page:** LCP 1.76 to 2.32 s (the hero picture). CLS 0, INP 32 to 56 ms.

## 3. 15 screens from the top to Pricing at 390 (owner's call)

Home is 12,566 px tall at 390 before Pricing: about 15 phone screens (`home-390-16-screens.jpg`).

- "More than a taskbar" alone is 3,066 px, about 4 screens. A thumb skims it.
- Control Center appears twice on the way down.
- The Download free button is on the first screen and in the bar the whole way, so nobody has to scroll to act.

## 4. The share card is text only (owner's choice: two pictures here)

Every page shares one card today, `share-today-launch.png` (1200 x 630, 456 KB): dark, text only.

The draft, `share-draft-hero.png` (1200 x 630, 616 KB), is the real hero instead: the headline, the Island, the desk widgets and the dock on Four petals. Two things to know:
- It names no price, so nothing has to change at the price switch.
- It can be saved as a JPEG of about 100 KB if he prefers.

## What works

- **The first 2 seconds:** home shows the headline, the lead, Download free and Buy, with the price and the trial line. /download says plainly that the phone can't run Kaleo Dock and offers to send the link to a PC. /widgets shows its headline and counts. See `first-2s-*-390.jpg`.
- **/download:** LCP 1.15 to 1.20 s, CLS 0, INP 24 to 40 ms, 1.02 MB before the first scroll.
- **The share button:** it works in the X, Instagram and Facebook in-app browsers, in all 24 modes tried. Where navigator.share is missing, it copies the link instead.
- **Their own share cards:** /download and /thanks have a title and card of their own (in #43).
