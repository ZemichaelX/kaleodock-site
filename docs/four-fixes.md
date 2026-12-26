# Four fixes for the home page before launch (KD-467)

The owner asked for these on 26 Dec at 18:08. One PR into main, nothing merged before his own yes. Lines marked "new" go live only after he has seen them. The core chat checked every point on the code at fee63f72 first; the figures below are measured.

## 1. "Light on your PC": the made-up chart goes
Chrome, Spotify and Discord stand there with invented figures next to ours, under "An illustration, not a measurement." A comparison with named apps needs proof, so the four bars go for good, whatever we measure.
- Build the card for real figures of Kaleo Dock alone: CPU when idle, memory when idle, time from start to dock on screen. Under them one small line in this form: "Measured on a [PC model, chip, memory], Windows 11, Kaleo Dock 1.0, 10 minutes with the dock in sight and nothing clicked, all its processes counted."
- The core chat measures on a real laptop and sends the figures. Until they are there, the card shows only "Under 1% CPU when idle" and no bars. Never put a figure in that you were not sent.
- The lead under the title loses "These are our promises, not benchmarks." and its phone version. Remove PROCS, ProcessReadout, TRACK and their styles if nothing else uses them.
- Look through the whole site for the same kind of thing: any figure about speed, CPU, memory or battery that reads like a fact about the app. List what you find, with file and line.

## 2. Section titles
Twelve section titles, nearly all a short fragment with a full stop. These stay: the hero, "109 widgets at launch, 225 designed", "Try on a wallpaper", "Set up in a minute", "Pay once. Keep it."
| Now | New |
|---|---|
| Seven moods. One key. | Change the whole desk with one key |
| Before and after. | One desktop, before and after Kaleo Dock |
| Try it. | Try the dock here before you install it |
| Useful every day. | The things you check all day, one click away |
| More than a taskbar. | It does your taskbar's job, then a lot more |
| Four kinds of glass. | Choose the glass: Clear, Prism, Frost or Solid |
| Light on your PC. | It uses under 1% of your CPU when idle |
| Questions. | What to know before you buy |
- No full stop after a section title. Two exceptions: the hero and "Pay once. Keep it."
- Read each lead after its new title: it must not say the same again. Rewrite the lead where it does, and list those too.
- No title over two lines at 1440 or three at 390. Widen the 18ch limit in SectionHeader for the long ones.
- Links, ids and the nav stay as they are.
Layouts: only three sections change shape, the rest stays. (a) Light on your PC: the measured figures large, side by side across the width, the four promises in a row below. (b) Before and after: title and lead centred over the slider. (c) What to know before you buy: title and lead in a left column that stays in view, the questions on the right; if it is already so, leave it and say so. No new effects, no small label above a title, no numbered sections, nothing clipped.

## 3. Island and Control Center cards
Measured: the text blocks are equally high, but the first card has a 24 px gap and the second 16 px. The pictures start 8 px apart at 1920, 1440, 1366 and 1280, and 32 px apart at 1024, where the Island's text takes three lines and the other two.
- One gap for both, and the two pictures share a row (subgrid), so a longer text can never push one down. Same corner radius for both pictures too (now 20 and 16).
- Tops and bottoms equal to the pixel at 1920, 1440, 1366, 1280 and 1024. Below 1024 one column, unchanged. Add a check to CI that measures it.

## 4. Hero clock
Today every clock starts at 21:27 on Sat 5 Dec, New York. That was our own decision, so that all sample data agrees. In the hero it no longer holds: the date is in the past and it looks broken.
- In the hero (clock card, dock, Island, the clock and calendar flyouts, in every Scene) show the visitor's own time and date, in 12 or 24 hours as their system has it.
- The server and the first paint must not show a wrong time: keep the space, put the time in right after the page starts, no jump in width, no hydration warning.
- What contradicts it: the city name on the clock card goes. "4h 58m since sunset" and the sunrise line need a place, and we never ask for one: the bar becomes the day so far, with no sun times. The weather card stays a sample for New York, with an icon that is right by day and by night. "Alarm 07:00" may stay. Anything counted from 21:27 (next event, "Break at", "Full at") is counted from the real time instead, or shows how long is left.
- Try it at 00:05, 07:30, 13:00 and 23:50, in Tokyo, New York and Addis Ababa, in every Scene, and with a visitor whose system uses AM and PM.
- Below the hero the pictures keep their fixed moment. A dock a visitor can use there (Try the dock here) shows the real time as well.
- Tests and screenshots set the clock to a fixed time, so pictures stay comparable.

## To hand over
- Before and after of every changed section at 1440 and 390, and the cards also at 1024 and 1920.
- The list of titles and leads, old and new.
- The app's try build has the machines first tonight: push when it is ready, but start the long checks only once the app's runs are through. #55 stays its own PR.
