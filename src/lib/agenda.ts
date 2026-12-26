// The made-up day every calendar counts from (moved from components/hero/widgets.tsx, KD-467, so the
// widget faces can share it without the hero's code).

/**
 * A made-up day, so "next event" is always believable. Shown as "Sample events".
 * Titles stay within 84px at 13px semibold, so they fit the 156px dock pill
 * and the S widget without truncating.
 */
export const AGENDA = [
  { time: "09:00", end: "09:30", title: "Standup", place: "Video call" },
  { time: "09:30", end: "11:00", title: "Deep work", place: "Focus scene" },
  { time: "11:00", end: "12:00", title: "Design review", place: "Room 2.14" },
  { time: "12:30", end: "13:30", title: "Lunch with Jo", place: "Cafe Lumen" },
  { time: "14:00", end: "14:30", title: "Emails", place: "Inbox" },
  { time: "15:00", end: "16:30", title: "Seminar", place: "Room 1.02" },
  { time: "17:00", end: "18:00", title: "Gym", place: "Downtown" },
  { time: "19:30", end: "20:30", title: "Dinner out", place: "Home" },
  // The call every other calendar on the site shows as "Now" at the sample moment (21:27).
  { time: "21:00", end: "22:00", title: "Call with Alex Morgan", place: "Video call" },
];

export function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function nextEvent(now: Date) {
  const mins = now.getHours() * 60 + now.getMinutes();
  // An event under way counts as "Now", so the dock agrees with the calendars that show the call as on.
  const on = AGENDA.find((x) => minutesOf(x.time) <= mins && mins < minutesOf(x.end));
  if (on) return { ...on, when: `Now, until ${on.end}`, tomorrow: false, on: true };
  const e = AGENDA.find((x) => minutesOf(x.time) > mins);
  if (e) {
    const d = minutesOf(e.time) - mins;
    return { ...e, when: d < 60 ? `in ${d} min` : e.time, tomorrow: false, on: false };
  }
  return { ...AGENDA[0], when: `Tomorrow ${AGENDA[0].time}`, tomorrow: true, on: false };
}
