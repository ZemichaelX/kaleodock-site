// The nav's legibility while scrolling from the top through the Scenes section, every frame.
// Chrome's screencast gives each painted frame (with its scroll offset); a probe in the page logs,
// each frame just before paint, the nav's text colours and boxes. Per frame: the wordmark's and
// the links' (or, on phones, the menu button's) computed colour against the median of the actual
// pixels in thin strips just above and below each text box, inside the nav (its glass with
// whatever is behind it). Output: frames/, log.json, meta.json; analyze.py does the contrast.
// Usage: PORT=3411 SCHEME=dark SIZE=1440x900 [CPU=4] [PATH_Q=/thanks] OUT=dir node scrollprobe.js
const { chromium, devices } = require('playwright');
const fs = require('fs');
(async () => {
  const [w, h] = (process.env.SIZE || '1440x900').split('x').map(Number);
  const phone = w < 768;
  const out = process.env.OUT || '/tmp/scrollprobe';
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(`${out}/frames`, { recursive: true });
  const b = await chromium.launch();
  const c = await b.newContext({ ...(phone ? { ...devices['Pixel 7'], viewport: { width: w, height: h } } : { viewport: { width: w, height: h }, deviceScaleFactor: 1 }), colorScheme: process.env.SCHEME || 'light' });
  await c.addInitScript(() => {
    window.__log = [];
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? [r.left, r.top, r.right, r.bottom] : null; };
    const read = () => {
      const n = document.querySelector('.topnav');
      if (!n) return;
      const word = n.querySelector('.fan-word');
      const links = [...n.querySelectorAll('a')].filter((a) => ['Scenes', 'Widgets', 'Wallpapers', 'Pricing', 'FAQ'].includes(a.textContent.trim()) && a.offsetParent);
      const menu = n.querySelector('.topnav-menu');
      const items = [];
      if (word) items.push({ k: 'wordmark', c: getComputedStyle(word).color, r: rect(word) });
      for (const a of links) items.push({ k: a.textContent.trim(), c: getComputedStyle(a).color, r: rect(a.firstChild?.nodeType === 3 ? (() => { const g = document.createRange(); g.selectNodeContents(a); return g; })() : a) });
      if (!links.length && menu && menu.offsetParent) items.push({ k: 'menu', c: getComputedStyle(menu).color, r: rect(menu.querySelector('svg')) });
      __log.push({ t: performance.timeOrigin + performance.now(), y: Math.round(scrollY), nav: rect(n), over: n.classList.contains('is-over-page'), leg: n.dataset.legInk, items });
    };
    // Just before paint: a ResizeObserver callback on a 1px box toggled each frame.
    let k = 0;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:0;top:0;height:1px;width:1px;pointer-events:none;opacity:0';
    new ResizeObserver(read).observe(box);
    const step = () => { if (!box.isConnected && document.body) document.body.appendChild(box); box.style.width = (k++ % 2) + 1 + 'px'; requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  const p = await c.newPage();
  await p.goto(`http://localhost:${process.env.PORT || 3411}${process.env.PATH_Q || '/?nogl=1'}`, { waitUntil: 'load' });
  await p.waitForTimeout(4000);
  const cdp = await c.newCDPSession(p);
  const cpu = +(process.env.CPU || 1);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  // Round 24: pages without a Scenes section (PATH_Q=/thanks) scroll to the bottom.
  const end = await p.evaluate(() => { const s = document.querySelector('#scenes'); return s ? Math.round(s.getBoundingClientRect().bottom + scrollY) : document.documentElement.scrollHeight - innerHeight + 50; });
  const frames = [];
  let n = 0;
  cdp.on('Page.screencastFrame', async (f) => {
    const i = n++;
    fs.writeFileSync(`${out}/frames/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64'));
    frames.push({ i, t: f.metadata.timestamp * 1000, y: Math.round(f.metadata.scrollOffsetY), w: f.metadata.deviceWidth, h: f.metadata.deviceHeight });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await p.evaluate(() => { window.__log = []; });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
  await p.waitForTimeout(300);
  // Normal-speed scrolling: 100px wheel notches about 12 a second (the page's smooth scroll
  // eases between them), from the top to past the end of the Scenes section.
  await p.mouse.move(w / 2, h / 2);
  for (let i = 0; i < 800; i++) {
    const y = await p.evaluate(() => scrollY);
    if (y + 60 > end) break;
    // Phones (a touch profile: the wheel doesn't scroll there): about 900px a second, by script.
    if (phone) {
      await p.evaluate(() => window.scrollBy(0, 30));
      await p.waitForTimeout(33);
    } else {
      await p.mouse.wheel(0, 100);
      await p.waitForTimeout(80);
    }
  }
  await p.waitForTimeout(1200);
  await cdp.send('Page.stopScreencast');
  const log = await p.evaluate(() => window.__log);
  fs.writeFileSync(`${out}/log.json`, JSON.stringify(log));
  fs.writeFileSync(`${out}/meta.json`, JSON.stringify({ frames, end, vw: w, vh: h, scheme: process.env.SCHEME, cpu }));
  console.log(JSON.stringify({ frames: frames.length, logs: log.length, end, lastY: log.length ? log[log.length - 1].y : null }));
  await b.close();
})();
