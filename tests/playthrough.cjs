// A new world, UI actions only. Playwright advances the clock for idle production.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e));
    const time = new Date('2026-01-01T00:00:00Z');
    await p.clock.install({ time });
    await p.clock.pauseAt(new Date(time.getTime() + 2000));
    await p.goto(pathToFileURL(path.resolve(process.argv[2] || 'Craftiverse.html')).href);
    const click = async (a) =>
      p.evaluate((act) => {
        const el = document.querySelector('[data-act="' + act + '"]');
        if (!el || el.disabled) throw Error('Button not ready: ' + act);
        el.click();
      }, a);
    for (const a of ['worlds', 'new', 'create']) await click(a);
    const stats = await p.evaluate(() => {
      let clicks = 0;
      function tap(act) {
        const el = document.querySelector('[data-act="' + act + '"]');
        if (!el || el.disabled) throw Error('Button not ready: ' + act);
        el.click();
        clicks++;
      }
      function build(id, n = 1) {
        const r = CV.byId[id];
        for (const k of r.need) if (!s.made[k]) build(k);
        for (let attempt = 0; attempt < 6 && CV.afford(s, r.cost) < n; attempt++) {
          for (const [k, qty] of Object.entries(r.cost)) {
            const missing = n * qty - CV.count(s, k);
            if (missing <= 0) continue;
            const j = CV.areas.findIndex((a) => a[3][k]);
            if (j < 0) build(k, Math.ceil(missing / CV.byId[k].n));
            else {
              const req = CV.areas[j][2];
              if (req && !s.made[req]) build(req);
              for (let i = 0; i < 500 && CV.count(s, k) < n * qty; i++) tap('gather:' + j);
            }
          }
        }
        for (let j = 0; j < n; j++) tap('make:' + id);
      }
      for (const id of [
        'bench',
        'pick',
        'axe',
        'stonePick',
        'kiln',
        'shop',
        'logger',
        'quarry',
        'quarry',
        'mine',
        'mine',
        'mine',
        'mill',
        'smelt',
        'smelt',
        'ironPick',
        'grid',
        'redMine',
        'deep',
        'glassworks',
        'press',
        'brickworks',
        'portal',
        'starMine',
        'fusion',
      ])
        build(id);
      return { clicks, stage: CV.stage(s) };
    });
    assert.equal(stats.stage, 5);
    await p.clock.fastForward(240000);
    await click('make:beacon');
    await click('pause');
    await click('quit');
    await p.clock.fastForward(900000);
    await click('enter');
    await click('close');
    await click('make:city');
    assert.equal(await p.evaluate(() => CV.stage(s)), 7);
    assert.equal(await p.locator('dialog h2').textContent(), '云上之城落成');
    await click('close');
    await click('pause');
    await click('quit');
    await p.reload();
    await click('worlds');
    await click('enter');
    assert.equal(await p.evaluate(() => CV.stage(s)), 7);
    assert.deepEqual(errors, []);
    console.log(
      'New save to city passed:',
      stats.clicks,
      'gather/craft actions, 240 s online and 900 s offline, verified reload.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
