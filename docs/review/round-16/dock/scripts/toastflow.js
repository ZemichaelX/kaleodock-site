// The demo toast's real flow (no review switch), 1440x900:
// 1. it does not come while the visitor keeps interacting; 2. it comes once, after the hero has been on
// screen ~9 s and the visitor has paused 3 s; 3. it hides after 5 s and lands in the list (the bell counts 4);
// 4. it never comes again in the visit; 5. its timers stop while the hero is off screen;
// 6. with reduced motion it only fades (no transform on the way in).
const { browser, open, shot } = require('./lib');

const toast = (p) => p.evaluate(() => !!document.querySelector('.td-toast'));
const badge = (p) => p.evaluate(() => document.querySelector('#top .td-bell .td-badge')?.textContent?.trim() ?? null);

(async () => {
  const b = await browser();
  {
    const { c, p } = await open(b, { noToast: false });
    // Keep busy for 12 s: a key every 2 s.
    for (let i = 0; i < 6; i++) {
      await p.keyboard.press('Shift');
      await p.waitForTimeout(2000);
    }
    console.log('while interacting (12 s):', (await toast(p)) ? 'FAIL shown' : 'PASS not shown');
    await p.waitForTimeout(3600);
    const t1 = await toast(p);
    console.log('after a 3 s pause:', t1 ? 'PASS shown' : 'FAIL not shown');
    if (t1) await shot(p, 'toast-flow-1440-arrives.jpg');
    await p.waitForTimeout(5600);
    console.log('after 5 s:', (await toast(p)) ? 'FAIL still shown' : 'PASS gone', 'bell badge', await badge(p));
    await p.waitForTimeout(12000);
    console.log('never again:', (await toast(p)) ? 'FAIL shown again' : 'PASS');
    await c.close();
  }
  {
    // Off screen: scrolled past the hero at once; after 20 s back up, it needs its own 9 s on screen.
    const { c, p } = await open(b, { noToast: false });
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await p.waitForTimeout(20000);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(1500);
    console.log('off screen 20 s, back 1.5 s:', (await toast(p)) ? 'FAIL shown' : 'PASS not yet');
    await c.close();
  }
  {
    const { c, p } = await open(b, { q: '?toast=now', reduced: true, noToast: false });
    let t = null;
    for (let i = 0; i < 40 && !t; i++) {
      await p.waitForTimeout(50);
      t = await p.evaluate(() => { const e = document.querySelector('.td-toast'); return e ? getComputedStyle(e).transform : null; });
    }
    console.log('reduced motion, toast transform on the way in:', t, t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)' ? 'PASS' : 'CHECK');
    await c.close();
  }
  await b.close();
})();
