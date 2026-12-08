// Keyboard and click tests for every menu and flyout (1440x900, the trimmed Desktop dock so every part shows).
// For each: focus the button, Enter (or Space) opens, focus moves in, an arrow moves focus, Esc closes and
// focus is back on the button. Then a click opens, a click outside closes. Prints PASS/FAIL per check.
const { browser, open, setupWith } = require('./lib');

const results = [];
const check = (name, ok, extra = '') => {
  results.push([name, ok]);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`);
};

async function state(p) {
  return p.evaluate(() => {
    const pop = document.querySelector('.td-pop');
    const a = document.activeElement;
    return { open: !!pop, id: pop?.id || null, inside: !!(pop && pop.contains(a)), active: a ? (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 40) : null, activeTag: a?.tagName };
  });
}

async function keyCase(p, name, sel, key = 'Enter', arrow = 'ArrowDown') {
  const btn = p.locator(sel).first();
  await btn.focus();
  await p.keyboard.press(key);
  await p.waitForTimeout(400);
  const s1 = await state(p);
  check(`${name}: ${key} opens`, s1.open);
  check(`${name}: focus moves in`, s1.inside, `(${s1.active})`);
  const before = s1.active;
  await p.keyboard.press(arrow);
  await p.waitForTimeout(120);
  const s2 = await state(p);
  check(`${name}: ${arrow} moves focus`, s2.inside && s2.active !== before, `(${before} -> ${s2.active})`);
  await p.keyboard.press('Escape');
  // The panel's exit (140 ms) can run long under SwiftShader: wait up to 2 s for it to leave.
  let s3 = await state(p);
  const t0 = Date.now();
  while (s3.open && Date.now() - t0 < 2000) {
    await p.waitForTimeout(100);
    s3 = await state(p);
  }
  if (Date.now() - t0 > 900) console.log(`  (${name}: the exit took ${Date.now() - t0} ms)`);
  const back = await btn.evaluate((e) => e === document.activeElement || e.contains(document.activeElement));
  check(`${name}: Esc closes`, !s3.open);
  check(`${name}: focus back on the button`, back, `(${s3.active})`);
  // Mouse: click opens, click outside closes.
  await btn.click(key === 'contextmenu' ? { button: 'right' } : {});
  await p.waitForTimeout(400);
  const s4 = await state(p);
  check(`${name}: click opens`, s4.open);
  await p.mouse.click(700, 300);
  await p.waitForTimeout(400);
  check(`${name}: click outside closes`, !(await state(p)).open);
}

(async () => {
  const b = await browser();
  const { c, p } = await open(b, { setup: setupWith({ widgets: ['pomodoro', 'calendar'] }) });
  await keyCase(p, 'Hidden icons', '#top .kdock [data-part=overflow]', 'Enter', 'ArrowRight');
  await keyCase(p, 'Privacy', '#top .kdock [data-part=privacy]', 'Space');
  await keyCase(p, 'Language', '#top .kdock [data-part=language]');
  await keyCase(p, 'Notifications', '#top .kdock [data-part=bell]');
  await keyCase(p, 'Control Center (Battery)', '#top .kdock [data-tile=battery]', 'Enter', 'ArrowDown');
  await keyCase(p, 'Wi-Fi', '#top .kdock [data-tile=wifi]');
  await keyCase(p, 'Sound (icon)', '#top .kdock [data-tile=sound]', 'Space', 'Tab');
  await keyCase(p, 'Calendar (Clock)', '#top .kdock [data-tile=clock]', 'Enter', 'Tab');
  // The app menu: Shift+F10 on an app icon; the previews open on hover.
  {
    const btn = p.locator('#top .kdock [data-dock-item=vscode] button').first();
    await btn.focus();
    await p.keyboard.press('Shift+F10');
    await p.waitForTimeout(400);
    const s1 = await state(p);
    check('App menu: Shift+F10 opens', s1.open && s1.id === 'fly-app-menu');
    check('App menu: focus moves in', s1.inside, `(${s1.active})`);
    await p.keyboard.press('ArrowDown');
    await p.waitForTimeout(100);
    const s2 = await state(p);
    check('App menu: ArrowDown moves focus', s2.active !== s1.active && s2.inside, `(${s1.active} -> ${s2.active})`);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    check('App menu: Esc closes, focus back', !(await state(p)).open && (await btn.evaluate((e) => e === document.activeElement)));
    await btn.click({ button: 'right' });
    await p.waitForTimeout(400);
    check('App menu: right-click opens', (await state(p)).id === 'fly-app-menu');
    await p.mouse.click(700, 300);
    await p.waitForTimeout(400);
    const bb = await p.locator('#top .kdock [data-dock-item=chrome] button').boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y - 40);
    const t0 = Date.now();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await p.waitForTimeout(150);
    const early = (await state(p)).open;
    check('Previews: not before 400 ms', !early, `(checked at ${Date.now() - t0} ms)`);
    await p.waitForTimeout(600);
    check('Previews: open on hover', (await state(p)).id === 'fly-app-preview');
    await p.mouse.move(700, 300);
    await p.waitForTimeout(500);
    check('Previews: close when the pointer leaves', !(await state(p)).open);
  }
  // The volume slider: arrows change it in 2% steps.
  {
    const { c: c2, p: p2 } = await open(b, { q: '?tiles=full', setup: setupWith({ widgets: ['pomodoro'] }) });
    const s = p2.locator('#top .kdock [data-tile=sound] [role=slider]');
    await s.focus();
    const v0 = Number(await s.getAttribute('aria-valuenow'));
    await p2.keyboard.press('ArrowRight');
    await p2.waitForTimeout(100);
    const v1 = Number(await s.getAttribute('aria-valuenow'));
    check('Sound slider: ArrowRight +2', v1 === v0 + 2, `(${v0} -> ${v1})`);
    await c2.close();
  }
  // Edit tray setup row: Position and Shape are radio groups; arrows move the choice.
  {
    await p.locator('#top [data-edit-toggle]').click();
    await p.waitForTimeout(700);
    const pos = p.locator('.edit-tray [role=radiogroup]').filter({ has: p.locator('[role=radio]:has-text("Top")') });
    await pos.locator('[role=radio][aria-checked=true]').focus();
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(500);
    const edge = await p.evaluate(() => JSON.parse(localStorage.getItem('kaleo-dock-setup-v1')).edge);
    check('Setup row: ArrowRight picks Top', edge === 'top', `(${edge})`);
    await p.keyboard.press('ArrowLeft');
    await p.waitForTimeout(400);
    const edge2 = await p.evaluate(() => JSON.parse(localStorage.getItem('kaleo-dock-setup-v1')).edge);
    check('Setup row: ArrowLeft back to Bottom', edge2 === 'bottom', `(${edge2})`);
  }
  if (p.errors.length) console.log('ERRORS', p.errors.slice(0, 5));
  console.log(`${results.filter((r) => r[1]).length}/${results.length} passed`);
  await c.close();
  await b.close();
})();
