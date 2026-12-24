# What the site says, made true (truth check, 23 December 2026)

Lane 5 looked up all 198 promises of the site in the app (kaleodock-app, `docs/site-claims.md`, branch `lane-5/site-claims`). 65 weren't true as written. This branch changes what the site says; the app is unchanged. Rows 1, 4, 10, 12, 44, 59, 61 and 62 stay as they are, because the app does them now or will with group 4.

Pictures of every change, before (#40) and after (this branch), 1440 and 390, light and dark: branch [claude/truth-check-pictures-1798075042](https://github.com/ZemichaelX/kaleodock-site/tree/claude/truth-check-pictures-1798075042) (its README lists the 17 pictures; it only holds pictures and is never merged).

## Home page

| # | Was | Now |
|---|---|---|
| 3 | Focus: Pomodoro in the Island and the dock, music and weather beside it. | Focus: Pomodoro in the dock, your next event beside it. |
| 5 | Night: Notion and Spotify up front, the Island quiet until 07:00. | Night: Notion and Spotify up front, alerts held until you leave it. |
| 5 | Night's pill on the Seven moods desk: Do not disturb until 07:00 | Holds alerts until you leave |
| 5 | The Island in Stream and Night: Do not disturb, Until 22:00 / Until 07:00 | Do not disturb, Until you turn it off (the app's words) |
| 6 | Focus and Game's pill: Do not disturb is on | (no pill) |
| 7 | Clear: Clean glass that bends the wallpaper at its edges. The default. | Clear: Clear glass that lets your wallpaper through. The default. (True of the hero's glass and the app's.) |
| 8 | Search in the dock: Type to open apps, files and commands without leaving what you do. | Type to open apps, windows and commands, or work out a sum, without leaving what you do. |
| 9 | Tools in the dock: Timer, clipboard history, keep awake, quick notes and more. Each opens from its dock tile. | Start a timer, keep the PC awake or see your note, right on the dock. |
| 2 | Try it, Edit: Press Edit and a tray rises above the dock. Click apps and widgets to add them, then Done. | Add widgets: Right-click the dock and choose Widgets. (The Edit button in the pictures stays: it builds the page's own dock.) |
| 14 | The dock's clock: a card with the next event, London and Tokyo; the calendar with events, busy days and the week number. | No card. The calendar shows the time, the date, the month and the week number. |
| 15 | The wallpaper button in the dock pictures (moods, before and after, /thanks) | Gone from the pictures. **Still in the hero's live dock: see "For you" below.** |
| 23 | Widgets: In the dock next to your apps, or on the desktop. | In the dock or on the desktop. |
| new | Before and after: Close Kaleo Dock any time and the taskbar is back. | Close Kaleo Dock any time and the taskbar is back, even if it crashes. |

## Widgets page

Group lines and the page description:

| # | Was | Now |
|---|---|---|
| 17 | Streaming: ...whether the stream is healthy, without opening OBS... | ...without switching to OBS... |
| 18 | Weather: The hour ahead, the week ahead, UV and wind, for the city you pick. | The hours and days ahead, UV and wind, for the city you pick. |
| 19 | Gaming: ...in the dock and on the desktop while you play. | ...in the dock and on the desktop. |
| 20 | Description: ...gaming, crypto prices, and Builders widgets... | ...gaming, and Builders widgets... |
| 21 | News: Top stories, the feeds you follow... | New stories from the feeds you follow... |
| 22 | Where it lives, 14 large widgets: On the desktop | In the dock or on the desktop (every launch widget has a dock tile) |

Widget lines (the letter is the size the page shows):

| # | Widget | Was | Now |
|---|---|---|---|
| 23 | GitHub streak M | Your contribution graph and streak, next to your apps. | Your contribution graph and streak, right on your desktop. |
| 24 | Dev servers M | Every local server and its port, one click to open. | Dev servers on ports 3000 to 9000, one click to open. |
| 25 | GitHub CI S | The last run on your branch: passing, failing or running. | The last run on your main branch: passing, failing or running. |
| 26 | Netlify deploys S | The last deploy of your site and how long it took. | The last deploy of your site, and how it went. |
| 27 | Clipboard history M | The last things you copied, ready to copy again. | The last texts you copied, ready to copy again. Never saved to disk. |
| 28 | Keep awake S | No sleep until the download is done. | Keeps your PC awake until you stop. |
| 29 | Stopwatch S | Start, lap and stop from the dock. | Start and stop from the dock, take laps on the desktop. |
| 30 | Calculator S | Quick sums, always one click away. | Type a quick sum on your desktop and copy the answer. |
| 31 | Disk space | How full your drives are. (S) | Same sentence, shown at M |
| 32 | Battery health | Your laptop battery's wear and charge cycles. (S) | Same sentence, shown at M |
| 33 | Screenshots M | Your latest captures, one click to copy or open. | Your last screenshot, one click to copy or open. |
| 34 | Commands M | One-click local actions you save, like Empty bin. | One-click actions you pick, like Lock PC or Mute mic. |
| 35 | Clock M | Big, clear time with the date under it. | Big, clear time with the date above it. |
| 36 | Analog clock L | A quiet face for the corner of the dock. | A quiet clock face for a corner of your desktop. |
| 37 | Weather | Now, feels like, and today's high and low. (M) | Same sentence, shown at L |
| 38 | Hourly forecast | The next six hours, hour by hour. (L) | Same sentence, shown at M |
| 39 | 5-day forecast M | Highs and lows for the week ahead. | Highs and lows for today and the next four days. |
| 40 | Month L | The whole month, today marked. | The whole month, today marked, with your calendar's events. Needs: Your calendar, linked in the app |
| 41 | Next event S | What's next and how long until it starts. | What's next, and when it starts. |
| 42 | Week agenda M | Five days of meetings side by side. | Your next seven days of events at a glance. |
| 43 | Time until S | Counts down to a time you set. | Counts down to a date you set. |
| 45 | CPU L | Load over the last minute, per core. | Load over the last minute, and how busy each core is. |
| 46 | Wi-Fi M | Your network and signal, one click to switch. | Your network, its signal and a switch for Wi-Fi. |
| 47 | Recycle Bin | What's in the bin, and empty it. (S) | How full the bin is, and empty it. (M) |
| 48 | Focus timer M | Pomodoro rounds with a ring you can read across the room. | Pomodoro rounds, with a ring that shows the time left. |
| 49 | Quick launcher M | Your four most used apps, one click away. | Your most used apps, and any you add, one click away. |
| 50 | Search M | Search your PC and the web from the dock. | Search apps, files, settings and the web from your desktop. |
| 51 | Currency converter S | Convert between currencies at today's rate. | Convert currencies at the European Central Bank's latest rate. |
| 52 | Latency S | Ping to the server you're on. | Ping to any server you add. Needs: A server's address |
| 53 | Download queue M | Game downloads and how long they'll take. | Steam game downloads and how long they'll take. |
| 54 | Live timer L | How long you've been live. | How long you've been live in OBS. Needs: OBS on this PC |
| 55 | Dropped frames S | Frames lost on the way to your viewers. | Frames OBS lost on the way to your viewers. Needs: OBS on this PC |
| 56 | Mic level S | Your mic level, so you know it's on. | Your mic level in OBS, so you know it's on. Needs: OBS on this PC |
| 57 | Bitrate M | Upload bitrate over time, so drops stand out. | OBS upload bitrate over time, so drops stand out. Needs: OBS on this PC |
| 58 | Recording M | Whether you're recording, and for how long. | Whether OBS is recording, and for how long. Needs: OBS on this PC |
| 60 | Build status M | Passing or failing, without opening the terminal. | Your latest GitHub Actions build, passing or failing. Needs: GitHub sign-in |
| 63 | Time zones L | Where your next trip's clock is at. | The time in other cities, and when to call. |
| 64 | Headlines M | Top stories from the feeds you pick. | The latest stories from the feeds you pick. |
| 65 | Notifications S | Your latest notifications in one place. | How many notifications wait, and from which apps. Needs: Notification access in Windows |

The count: 109 at launch holds only if File shelf and Netlify deploys are in the release. They now sit behind one constant, `IN_RELEASE` in `src/lib/widgetCatalog.ts`. Set either to false and every count on the site follows (108).

## KD Tester, round 1P (24 December)

- Keyboard shortcuts: the Ruler's and the Reference image's shortcuts start off; the guide says to switch them on in the widget.
- Try it: the phone line says "Scenes, the Island, Control Center and widgets" (was "Edit mode").
- Clipboard history L: "Never saved to disk" (was "Stored on this PC").
- Commands and Quick launcher (and Search S): no shortcut keys in the pictures (Ctrl + Alt + K, Alt + Space).
- /widgets search box: "GitHub, Spotify, weather, timers" (was "crypto", which is coming later).

## Docs and changelog

| # | Page | Was | Now |
|---|---|---|---|
| 11 | Keyboard shortcuts | (missing) | New: Win+1 to Win+0 open the first ten apps on the dock. Win+T goes to the apps, Win+B to the tray. Alt+Tab can be Kaleo Dock's own switcher, in Settings, then Keyboard. With the widget out: Ctrl+Alt+M measures with the Ruler, Ctrl+Alt+R hides or shows the Reference image. |
| 13 | Enter your license key | You're all set. Kaleo Dock is active on this PC, and the window shows which of your 3 spots it is. | You're all set. The window shows how many of your 3 PCs are in use. |
| 16 | Changelog | The Island above the dock: ... | The Island at the top of the screen: ... |
| 3, 5 | Scenes and Keyboard shortcuts guides | The Focus and Night lines | Follow the home page (one source) |

## For you

- **Row 15, the hero's live dock.** Its wallpaper button is the site's only way into the wallpaper picker, and /wallpapers' "use it on the desktop" opens that picker through it. The app's dock has no such button (wallpapers will be a page in Settings). Either it stays as the page's own control, like Edit, or it moves out of the dock, say beside the Scene keys. Your call. The pictures (moods, before and after, /thanks) no longer draw it.
- **Three of the ten things the app does well** are now on the site: the taskbar comes back even if Kaleo Dock crashes (home, Before and after), sums in the dock's search (home, More than a taskbar), and clipboard history never saved to disk (Clipboard history).
- **Headlines' picture** still has a "Top stories" chip. That is the app's own label, which Lane 5 flags as the same problem in the app.
