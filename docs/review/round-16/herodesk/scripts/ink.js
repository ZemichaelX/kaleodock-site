// Round 16, hero desk cards: do the frame's ink tokens follow each card's measured ink?
// For every Scene (Alt+0..7) and glass style (Clear, Prism, Frost, Solid), with WebGL glass
// (?glassdebug=1&glassguard=off: SwiftShader is a software GPU, so the engine's guard would
// otherwise drop to CSS glass) and with ?nogl=1 (CSS glass), at 1440x900, it reads each
// #top .kit-w card's data-leg-ink and --ink, and checks that the frame inside (.wf) draws in
// that ink: the frame colour, the header title (secondary) and the time / temperature / ring
// value (primary) against the tokens computed from the card's --ink. Also prints html[data-glass].
// Usage: PORT=3398 xvfb-run -a node ink.js > ink.txt
const { chromium } = require('playwright');
const path = require('path');

const PORT = process.env.PORT || 3398;
const STYLES = ['Clear', 'Prism', 'Frost', 'Solid'];
const MODES = [['webgl', '?glassdebug=1&glassguard=off'], ['nogl', '?nogl=1']];
const SHOTS = process.env.SHOTS !== '0';

(async () => {
  const b = await chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0;
  let n = 0;
  for (const [mode, q] of MODES) {
    for (const style of STYLES) {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const p = await c.newPage();
      await p.route('**/api.open-meteo.com/**', (r) => r.abort());
      await p.addInitScript(() => {
        try {
          sessionStorage.setItem('kd-scene-hint', '1');
          localStorage.setItem('kd-scene-hint', '1');
          sessionStorage.setItem('kd-toast-v1', '1');
        } catch {}
      });
      await p.goto(`http://localhost:${PORT}/${q}`, { waitUntil: 'load' });
      await p.waitForTimeout(3000);
      if (style !== 'Clear') {
        await p.click(`#top .tray button:has-text("${style}")`);
        await p.waitForTimeout(800);
      }
      for (let k = 0; k < 8; k++) {
        await p.keyboard.press(`Alt+${k}`);
        await p.waitForTimeout(1500);
        await p.mouse.move(2, 450);
        await p.waitForTimeout(500);
        const res = await p.evaluate(() => {
          const probe = document.createElement('span');
          document.body.appendChild(probe);
          const norm = (c) => {
            probe.style.color = '';
            probe.style.color = c;
            return getComputedStyle(probe).color;
          };
          const out = [];
          for (const el of document.querySelectorAll('#top .kit-w')) {
            if (!el.getBoundingClientRect().width) continue;
            const cs = getComputedStyle(el);
            const ink = norm(cs.getPropertyValue('--ink').trim());
            const wf = el.querySelector(':scope > .wf');
            const wcs = wf ? getComputedStyle(wf) : null;
            const ink2 = wcs ? norm(wcs.getPropertyValue('--wf-ink-2').trim()) : null;
            const title = el.querySelector('.wf-head-title');
            const hero = el.querySelector('[data-wf-hero]');
            const fails = [];
            if (!wf) fails.push('no frame');
            else {
              if (wcs.color !== ink) fails.push(`frame ${wcs.color} vs ink ${ink}`);
              if (title && getComputedStyle(title).color !== ink2) fails.push(`title ${getComputedStyle(title).color} vs ink-2 ${ink2}`);
              if (hero && getComputedStyle(hero).color !== ink) fails.push(`hero ${getComputedStyle(hero).color} vs ink ${ink}`);
            }
            out.push({ card: el.getAttribute('aria-label'), leg: el.dataset.legInk || '-', mix: el.hasAttribute('data-leg-mix'), ink, ink2, fails });
          }
          probe.remove();
          return { glass: document.documentElement.dataset.glass, scene: document.querySelector('.experience')?.dataset.scene, style: document.querySelector('.experience')?.dataset.style, cards: out };
        });
        for (const r of res.cards) {
          n++;
          if (r.fails.length) bad++;
          console.log(`${mode} glass=${res.glass} ${res.style} ${res.scene} ${r.card}: leg ${r.leg}${r.mix ? ' mixed' : ''}, ink ${r.ink}, ink-2 ${r.ink2}: ${r.fails.length ? r.fails.join('; ') : 'follows'}`);
        }
        if (SHOTS && (k === 0 || k === 2 || k === 7)) {
          const r = await p.evaluate(() => {
            const e = document.querySelector('#top .kit-desk')?.getBoundingClientRect();
            return e ? { x: e.left - 16, y: e.top - 16, width: e.width + 32, height: e.height + 32 } : null;
          });
          if (r) await p.screenshot({ path: path.resolve(__dirname, '..', `ink-${mode}-${style.toLowerCase()}-alt${k}.png`), clip: r });
        }
      }
      await c.close();
    }
  }
  await b.close();
  console.log(`Ink follow: ${n} card checks, ${bad} failed.`);
})();
