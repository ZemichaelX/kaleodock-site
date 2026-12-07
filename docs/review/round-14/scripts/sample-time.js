// Round 14 (owner item 1): every time and date on the page, for a visitor in Tokyo; all should read the New York sample.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ headless: false });
 for (const [w,h] of [[1440,900],[390,844]]) {
 const c = await b.newContext({viewport:{width:w,height:h}, timezoneId: 'Asia/Tokyo'}); const p = await c.newPage();
 await p.goto((process.env.BASE || 'http://localhost:3216') + '/#faq', { waitUntil: 'load' }); await p.waitForTimeout(6000);
 const t = await p.evaluate(() => document.body.innerText);
 const times = {}; for (const m of t.matchAll(/\b([01]?\d|2[0-3]):[0-5]\d\b/g)) times[m[0]] = (times[m[0]]||0)+1;
 const dates = {}; for (const m of t.matchAll(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,? \d{1,2} (Dec|Jan|Nov)[a-z]*\b/g)) dates[m[0]] = (dates[m[0]]||0)+1;
 console.log(w, 'Tokyo visitor. times:', JSON.stringify(times)); console.log(w, 'dates:', JSON.stringify(dates));
 const lines = t.split('\n').filter(l => /Tomorrow|Today|Now\b|Sunrise|Sunset|Opens|Closes|in \d+ min/.test(l)).slice(0, 30); console.log(lines.join(' | '));
 await c.close(); }
 await b.close(); })();
