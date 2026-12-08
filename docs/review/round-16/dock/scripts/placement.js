// Placement (Figma 475:28474): bottom, top, left, right and the pill, at 1440x900, 1920x1080, 1366x768
// and 390 (phones keep the bottom dock). Checks the dock stays inside the desktop and clear of the nav
// and the Island; opens a panel on the top dock (it opens downward) and the edit tray's setup row.
const { browser, open, shot, setupWith } = require('./lib');

const SIZES = (process.env.SIZES || '1440x900,1920x1080,1366x768,390x844').split(',').map((s) => s.split('x').map(Number));
const rect = (e) => (e ? (({ left, top, right, bottom }) => ({ left: Math.round(left), top: Math.round(top), right: Math.round(right), bottom: Math.round(bottom) }))(e.getBoundingClientRect()) : null);

(async () => {
  const b = await browser();
  for (const [w, h] of SIZES) {
    for (const [name, s] of [
      ['bottom', setupWith()],
      ['top', setupWith({ edge: 'top' })],
      ['left', setupWith({ edge: 'left' })],
      ['right', setupWith({ edge: 'right' })],
      ['pill', setupWith({ shape: 'pill' })],
      ['top-pill', setupWith({ edge: 'top', shape: 'pill' })],
    ]) {
      if (w < 768 && name !== 'bottom' && name !== 'top') continue;
      const { c, p } = await open(b, { w, h, setup: s });
      const g = await p.evaluate((rs) => {
        const rect = new Function('e', `return (${rs})(e)`);
        const q = (s) => document.querySelector(s);
        const dock = rect(q('#top .kdock'));
        const desk = rect(q('#top .desktop'));
        const nav = rect(q('.topnav'));
        const isl = rect(q('#top .island'));
        const over = (a, b) => !!(a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom);
        return { dock, inside: !!(dock && desk && dock.left >= desk.left && dock.right <= desk.right && dock.top >= desk.top && dock.bottom <= desk.bottom), navClear: !over(dock, nav), islandClear: !over(dock, isl), island: isl };
      }, rect.toString());
      console.log(`${w} ${name}`, JSON.stringify(g));
      await shot(p, `place-${w}-${name}.jpg`);
      if (w === 1440 && name === 'top') {
        await p.locator('#top .kdock [data-tile=clock]').click();
        await p.waitForTimeout(450);
        await shot(p, `place-1440-top-calendar.jpg`);
        await p.keyboard.press('Escape');
        await p.locator('#top [data-edit-toggle]').click();
        await p.waitForTimeout(900);
        await shot(p, `place-1440-top-edit.jpg`);
      }
      if (w === 1440 && name === 'pill') {
        await p.locator('#top .kdock [data-tile=battery]').click();
        await p.waitForTimeout(450);
        await shot(p, `place-1440-pill-tray-menu.jpg`);
        await p.keyboard.press('Escape');
      }
      if (w === 1440 && name === 'left') {
        await p.locator('#top .kdock [data-part=bell]').click();
        await p.waitForTimeout(450);
        await shot(p, `place-1440-left-notifications.jpg`);
        await p.keyboard.press('Escape');
      }
      if (w === 1440 && name === 'bottom') {
        await p.locator('#top [data-edit-toggle]').click();
        await p.waitForTimeout(900);
        await shot(p, `place-1440-setup-row.jpg`);
        const tray = p.locator('.edit-tray');
        const box = await tray.boundingBox();
        await shot(p, `place-1440-setup-row-crop.jpg`, { clip: { x: box.x + box.width - 340, y: box.y, width: 340, height: Math.min(box.height, 420) } });
      }
      if (p.errors.length) console.log(w, name, 'ERRORS', p.errors.slice(0, 3));
      await c.close();
    }
  }
  await b.close();
})();
