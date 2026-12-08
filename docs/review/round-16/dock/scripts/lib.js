// Shared helpers for the round 16 dock review scripts (Playwright, headed on Xvfb :99, SwiftShader WebGL).
const { chromium } = require('playwright');
const path = require('path');

const PORT = process.env.PORT || 3382;
const OUT = path.resolve(__dirname, '..');

async function browser() {
  return chromium.launch({ headless: false, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
}

/** A page on the hero. setup: a dock setup object for localStorage; q: query string. */
async function open(b, { w = 1440, h = 900, q = '', setup = null, dpr = 1, reduced = false, noHint = true, noToast = true } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const p = await c.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.route('**/api.open-meteo.com/**', (r) => r.abort());
  await p.addInitScript(
    ({ setup, noHint, noToast }) => {
      try {
        if (setup) localStorage.setItem('kaleo-dock-setup-v1', JSON.stringify(setup));
        // The Scenes hint and the demo toast show once per visit: hold them back unless a test wants them.
        if (noHint) sessionStorage.setItem('kd-scene-hint', '1');
        if (noHint) localStorage.setItem('kd-scene-hint', '1');
        if (noToast) sessionStorage.setItem('kd-toast-v1', '1');
      } catch {}
    },
    { setup, noHint, noToast },
  );
  await p.goto(`http://localhost:${PORT}/${q}`, { waitUntil: 'load' });
  await p.waitForTimeout(2200);
  return { c, p };
}

/** Swap the held tile states without a reload (store.ts listens for "kd-tiles"). */
async function flags(p, q) {
  await p.evaluate((q) => {
    history.replaceState(null, '', q ? `/?${q}` : '/');
    window.dispatchEvent(new Event('kd-tiles'));
  }, q);
  await p.waitForTimeout(350);
}

const shot = (p, name, opts = {}) => p.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 78, ...opts });

/** The dock's box (with room above for open panels when `above` is given). */
async function dockClip(p, above = 0, below = 0) {
  const r = await p.evaluate(() => {
    const e = document.querySelector('#top .kdock').getBoundingClientRect();
    return { x: e.left, y: e.top, width: e.width, height: e.height };
  });
  const vp = p.viewportSize();
  const y = Math.max(0, r.y - above);
  return { x: Math.max(0, r.x - 8), y, width: Math.min(vp.width, r.width + 16), height: Math.min(vp.height - y, r.height + above + below + 8) };
}

/** Desktop dock setups for the review. */
const DESKTOP_APPS = ['chrome', 'vscode', 'spotify', 'discord', 'figma'];
function setupWith({ edge = 'bottom', shape = 'full', battery = 'liquid', widgets = null, size = 'M', scene = 'desktop' } = {}) {
  const layouts = widgets ? { [scene]: { items: [...DESKTOP_APPS.map((id) => ({ k: 'app', id })), ...widgets.map((id) => ({ k: 'widget', id }))], overlays: [] } } : {};
  return { layouts, edge, size, shape, battery };
}

module.exports = { browser, open, flags, shot, dockClip, setupWith, OUT };
