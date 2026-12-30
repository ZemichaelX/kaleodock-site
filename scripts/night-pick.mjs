/**
 * KD-663: the hero is the light Four petals on a dark system too, so a check that needs a dark
 * Desktop wears Four petals at night as a visitor's pick. A pick shows from the visit after the one
 * that writes its first-paint record (src/lib/bootPick.ts), so this makes that first visit.
 */
export async function wearNight(ctx, base) {
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    try {
      localStorage.setItem("kaleo:wallpaper-picks:v1", JSON.stringify({ desktop: "desktop/four-petals-night" }));
    } catch {}
  });
  await page.goto(`${base}/`, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("kaleo:first-paint:v1") || "null")?.id === "desktop/four-petals-night", null, { timeout: 60000, polling: 250 });
  await page.close();
}
