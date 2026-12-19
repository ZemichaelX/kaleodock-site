# Kaleo Dock - Kitset handoff (round 44)

From design-handoff-r44 (design-handoff/kitset-r44: 36 SVGs and mapping.csv). A small add-on to rounds 42 and 43.

- fps (added): a frame-rate readout box with 60. On the FPS counter widget (header, S, M, L) and the Game dock's FPS tile.
- temperature-celsius (added): its 16 px files are their own drawing on a 16 grid with a 1.25 px stroke; 20 and 24 px are the 24 grid drawing. On every °C reading: GPU temperature (Game dock tile, widget, tray glyph), Temperatures, the Fans footer. Readings in °F (Thermostat, Rooms, Weather's Feels like) keep temperature.
- pin-off (replaced): the old off-centre drawing is gone; same name and file name. On the dock's app menu ("Unpin from dock").

Files: line, solid and twotone are copied here as `svg/kitset-<name>-<style>-<size>.svg`. The handoff's duotone files are not used by the site. These files set their paint on the `<svg>` and draw on the 24 grid at 16 and 20 px (except temperature-celsius 16); scripts/kitset/build.mjs reads both and draws strokes at 1.25 px (16) or 1.5 px (20, 24).
