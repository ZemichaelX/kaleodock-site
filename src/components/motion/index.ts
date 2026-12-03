/**
 * Micro-interactions: one small, specific motion for every state change, so
 * the motion says what happened. Round 9 (owner review item 10).
 *
 * Rules every primitive keeps:
 * - 150 to 300ms, on a critically damped spring (bounce 0: nothing overshoots).
 *   Framer uses SPRING / SPRING_FAST from ./tokens; CSS uses var(--mo-spring),
 *   the same curve as a linear() easing (globals.css, "Round 9 (motion)").
 * - Transform and opacity only (CheckDraw also moves stroke-dashoffset).
 * - Nothing moves on mount, only on a change.
 * - Reduced motion (prefers-reduced-motion, or [data-reduced] on an ancestor
 *   for the CSS ones): every change is instant.
 *
 * Using them inside widgets (phase 2 applied RollingNumber, PlayPause and the
 * spring pill to the live widgets and the dock widgets):
 *
 * Switch: a toggle with a sliding knob and a crossfading track.
 *   <Switch checked={awake} onChange={setAwake} label="Keep awake" size="sm" />
 *
 * PillGroup: a segmented control whose pill slides (°F/°C, Today/Week).
 * Same look and keyboard behaviour as the widgets' SegmentedControl.
 *   <PillGroup label="Units" value={unit} onChange={setUnit}
 *     options={[{ value: "f", label: "°F" }, { value: "c", label: "°C" }]} />
 * SlidingPill is the pill alone, for a custom track:
 *   <div className="wq-seg relative grid grid-cols-2 p-[2px]"><SlidingPill index={i} count={2} />...</div>
 *
 * RollingNumber: digits roll one by one (timer, prices, counters). Tabular
 * figures, no layout shift, CSS only, one render per change.
 *   <RollingNumber value={left} format={mmss} dir="down" className={T.d48} />
 *   <RollingNumber value={price} format={(n) => `$${n.toFixed(2)}`} />
 *   <RollingNumber value={subs} format={(n) => n.toLocaleString("en-US")} />
 * Pass `still` while a value is scrubbed so it changes without rolling.
 *
 * PlayPause: Play and Pause morph (quarter turn, scale and crossfade).
 *   <IconButton label={playing ? "Pause" : "Play"} onClick={toggle}><PlayPause playing={playing} /></IconButton>
 *
 * CheckDraw: a check that draws itself when a to-do is done.
 *   <span className="grid h-4 w-4 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
 *     <CheckDraw done={item.done} size={12} />
 *   </span>
 *
 * ValueBubble + useValueBubble: a value over a slider's thumb while dragging.
 *   const bubble = useValueBubble();
 *   <span className="relative block h-8">
 *     <input type="range" {...bubble.bind} ... />
 *     <ValueBubble show={bubble.show} p={value / 100} inset={8} lift={26}>{value}</ValueBubble>
 *   </span>
 *
 * IconSwap: a fixed slot whose glyph changes with `k`, old out and new in,
 * by preset: fade, pop, glide (in from the left, out to the right), rotate
 * (the moon), spin (a sun), grow (a leaf, from its base).
 *   <IconSwap k={state} preset="pop" size={16}>{glyphFor(state)}</IconSwap>
 *
 * StateGlyph: an always-mounted glyph that shows or hides with `on` by
 * preset (enter from `from`, leave toward `to`), with an optional delay for
 * sequences.
 *   <StateGlyph on={s.airplane} preset="glide"><Airplane20Filled /></StateGlyph>
 *
 * Pulse: a ring that swells and fades once each time `on` turns true.
 *   <span className="relative grid place-items-center"><Bluetooth20Filled /><Pulse on={connected} /></span>
 *
 * WifiGlyph and BatterySaverGlyph: Fluent glyphs split into parts. Wi-Fi bars
 * fill one by one from the dot out; the Battery saver leaf grows from its
 * stem. `appear` animates them on mount (use it inside IconSwap).
 *   <WifiGlyph on={online} variant="regular" />
 */
export { Switch, SwitchMark } from "./Switch";
export { PillGroup, SlidingPill, type PillOption } from "./SlidingPill";
export { RollingNumber } from "./RollingNumber";
export { PlayPause } from "./PlayPause";
export { CheckDraw } from "./CheckDraw";
export { ValueBubble, useValueBubble } from "./ValueBubble";
export { IconSwap, StateGlyph } from "./IconSwap";
export { Pulse } from "./Pulse";
export { WifiGlyph, BatterySaverGlyph } from "./glyphs";
export { SPRING, SPRING_FAST, INSTANT, STEP, PRESETS, useInstant, useSpring, type Preset, type PresetName } from "./tokens";
