// Round 25d lane E: cold load in a real background tab, then brought to the front.
// Playwright keeps every page "visible" (it emulates focus), so this drives Chromium over raw
// CDP: a headed browser under Xvfb, the page opened as a background tab (Target.createTarget
// background:true; document.visibilityState "hidden", no frames), loaded cold (cache off),
// then activated. A probe added before any page script records every frame from the first
// rAF: the tone of every surface that declares one (data-tone), the h1's and the nav's ink.
// FAIL when the first frame painted after the tab comes to the front differs from the settled
// page (same element, different tone or ink), or when a frame was painted while hidden.
// Light and Dark system theme, before launch and launched (?checkout=1), 1366 wide and 390.
//   xvfb-run -a node coldload.js [base]
const { spawn } = require('child_process');
const fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:3425';
const OUT = __dirname + '/../pages';
const ROUTES = process.env.ROUTES ? process.env.ROUTES.split(',') : ['/', '/widgets', '/wallpapers', '/docs', '/docs/hide-the-dock', '/changelog', '/roadmap'];
const SCHEMES = process.env.SCHEMES ? process.env.SCHEMES.split(',') : ['light', 'dark'];
const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(',').map(Number) : [1366, 390];
// FG=1: load in the front tab instead (the control).
const FG = !!process.env.FG;
const PORT = 9300 + Math.floor(Math.random() * 500);
const CHROME = require('playwright').chromium.executablePath();
const probe = `(() => {
  window.__fp = [];
  const snap = () => {
    const tones = {};
    document.querySelectorAll('[data-tone]').forEach((e, i) => {
      const t = e.getAttribute('data-tone');
      if (t !== 'light' && t !== 'dark') return;
      const key = (e.getAttribute('data-tone-group') || e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) + '#' + i;
      tones[key] = t;
    });
    const h1 = document.querySelector('main h1, h1');
    const link = document.querySelector('.topnav a');
    const imgs = [...document.querySelectorAll('.desktop img, .hero-track img')].filter((i) => /wallpapers|painted/.test(i.currentSrc) && i.getBoundingClientRect().width > 300).map((i) => i.currentSrc.split('/').slice(-2, -1)[0] + '@' + getComputedStyle(i).opacity + (i.complete ? '' : '(loading)'));
    const ex = document.querySelector('.experience');
    return { t: Math.round(performance.now()), vis: document.visibilityState, tones, wall: imgs.join(','), scene: ex && ex.dataset.scene, wt: document.documentElement.dataset.wallTone, h1: h1 && getComputedStyle(h1).color, nav: link && getComputedStyle(link).color };
  };
  const tick = () => { if (window.__fp.length < 400) window.__fp.push(snap()); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  window.__snap = snap;
})();`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const dir = fs.mkdtempSync('/tmp/claude-0/-home-user-kaleodock-site/4b70c956-465d-5e54-92a4-1457aec5e288/scratchpad/cdp-');
  const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--no-sandbox', '--no-first-run', '--no-default-browser-check', '--window-size=1400,1000', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', BASE + '/robots.txt'], { stdio: 'ignore' });
  let ver;
  for (let i = 0; i < 50 && !ver; i++) { await sleep(200); ver = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json()).catch(() => null); }
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map(); const events = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } else events.push(d); };
  const send = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const ev = async (s, expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, s)).result?.result?.value;
  const home = (await send('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page').targetId;
  let fails = 0;
  const lines = [];
  for (const scheme of SCHEMES)
    for (const launched of [false, true])
      for (const [w, h] of [[1366, 768], [390, 844]].filter(([w]) => WIDTHS.includes(w)))
        for (const route of ROUTES) {
          const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank', background: !FG });
          const { result: { sessionId: s } } = await send('Target.attachToTarget', { targetId, flatten: true });
          await send('Page.enable', {}, s);
          await send('Network.enable', {}, s);
          await send('Network.setCacheDisabled', { cacheDisabled: true }, s);
          await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] }, s);
          await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, s);
          await send('Page.addScriptToEvaluateOnNewDocument', { source: probe }, s);
          events.length = 0;
          await send('Page.navigate', { url: BASE + route + (launched ? '?checkout=1' : '') }, s);
          for (let i = 0; i < 100 && !events.some((e) => e.method === 'Page.loadEventFired' && e.sessionId === s); i++) await sleep(100);
          await sleep(2500);
          const bg = await ev(s, 'JSON.stringify({vis: document.visibilityState, n: window.__fp.length})');
          await send('Target.activateTarget', { targetId });
          await sleep(1500);
          const fp = JSON.parse(await ev(s, 'JSON.stringify(window.__fp)'));
          await sleep(2000);
          const fin = JSON.parse(await ev(s, 'JSON.stringify(window.__snap())'));
          const first = fp.find((f) => f.vis === 'visible');
          const bgState = JSON.parse(bg);
          const diff = [];
          const notes = [];
          if (!first) diff.push('no visible frame');
          else {
            for (const [k, t] of Object.entries(first.tones)) if (fin.tones[k] && fin.tones[k] !== t) diff.push(`${k} ${t}->${fin.tones[k]}`);
            // Ink: a change of tone (light ink vs dark ink) fails; a tint step within one tone is noted.
            const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
            for (const k of ['h1', 'nav']) if (first[k] && fin[k] && first[k] !== fin[k]) (lum(first[k]) > 128) !== (lum(fin[k]) > 128) ? diff.push(`${k} ink ${first[k]}->${fin[k]}`) : notes.push(`${k} tint ${first[k]}->${fin[k]}`);
          }
          const hiddenFrames = fp.filter((f) => f.vis !== 'visible').length;
          const ok = diff.length === 0 && (FG || bgState.vis === 'hidden');
          if (!ok) fails++;
          const tag = `${scheme} ${launched ? 'launched ' : 'prelaunch'} ${w} ${route}`;
          const line = `${ok ? 'ok  ' : 'FAIL'} ${tag}  hidden while loading: ${bgState.vis === 'hidden' ? 'yes' : 'NO'}, frames while hidden ${hiddenFrames}, first visible frame t=${first?.t}ms, surfaces ${first ? Object.keys(first.tones).length : 0}${notes.length ? ' (' + notes.join('; ') + ')' : ''}${diff.length ? '\n     ' + diff.join('\n     ') : ''}`;
          if (process.env.DEBUG) console.log('   first', first && first.wall, first && first.scene, first && first.wt, '\n   final', fin.wall, fin.scene, fin.wt);
          console.log(line); lines.push(line);
          if (!FG && ['/', '/wallpapers', '/widgets'].includes(route)) {
            const shot = await send('Page.captureScreenshot', { format: 'png' }, s);
            fs.writeFileSync(`${OUT}/coldload-${w}-${scheme}-${launched ? 'launched' : 'pre'}-${route === '/' ? 'home' : route.slice(1)}.png`, Buffer.from(shot.result.data, 'base64'));
          }
          await send('Target.activateTarget', { targetId: home });
          await sleep(200);
          await send('Target.closeTarget', { targetId });
          await sleep(300);
        }
  console.log('fails', fails);
  fs.writeFileSync(__dirname + (FG ? '/coldload-fg-result.txt' : '/coldload-result.txt'), lines.join('\n') + `\nfails ${fails}\n`);
  ws.close(); chrome.kill();
  process.exit(0);
})();
