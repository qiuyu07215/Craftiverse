const { chromium } = require('playwright-core');
const path = require('node:path'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(e);
      console.error(e);
    });
    const click = (a) =>
      p
        .locator('[data-act="' + a + '"]')
        .first()
        .click();
    const snap = async (n) => {
      if (process.env.SHOTS) {
        fs.mkdirSync('shots', { recursive: true });
        await p.screenshot({ path: 'shots/' + n + '.png' });
      }
    };
    await p.goto(pathToFileURL(path.resolve(process.argv[2] || 'index.html')).href);
    await snap('home');
    await click('worlds');
    await click('new');
    await snap('new');
    await click('preset:all');
    await click('create');
    await snap('game');
    for (let j = 0; j < 2; j++) await click('gather:0');
    await click('batch:plank');
    await click('make:bench');
    await click('make:stick');
    await click('gather:0');
    await click('make:plank');
    await click('make:pick');
    await snap('pick');
    await click('tab:mods');
    await snap('mods');
    await click('pause');
    await click('quit');
    await p.reload();
    await click('worlds');
    await snap('worlds');
    await click('enter');
    assert.equal(await p.evaluate(() => s.made.pick), 1);
    await p.setViewportSize({ width: 390, height: 844 });
    await snap('phone');
    await click('view:gather');
    await snap('phoneGather');
    await click('pause');
    await click('quit');
    await click('new');
    await snap('phoneNew');
    await click('worlds');
    await click('home');
    await snap('phoneHome');
    // Confirm loading a PNG, its persistence and the restore confirmation.
    await click('art');
    const url = await p.locator('[data-act="png:gem"] img').getAttribute('src');
    await p
      .locator('#textures')
      .setInputFiles({
        name: 'oak_log.png',
        mimeType: 'image/png',
        buffer: Buffer.from(url.split(',')[1], 'base64'),
      });
    await p.waitForFunction(
      () =>
        Art.custom.size === 1 && document.querySelector('[data-act="png:wood"]').textContent.includes('✓'),
    );
    await p.reload();
    await p.waitForFunction(() => Art.custom.get('wood'));
    await click('art');
    await click('restore');
    await click('clearArt');
    await p.waitForFunction(() => document.querySelector('[data-act="restore"]')?.disabled);
    await click('close');
    await p.setViewportSize({ width: 1440, height: 900 });
    await click('worlds');
    await click('copy');
    await click('rename');
    await p.fill('#rename', '测试岛 <tag>');
    await click('confirmName');
    assert.equal(await p.locator('.selected b').innerText(), '测试岛 <tag>');
    const dl = p.waitForEvent('download');
    await click('export');
    const data = fs.readFileSync(await (await dl).path());
    assert.equal(JSON.parse(data).made.pick, 1);
    await click('delete');
    await click('removeWorld');
    assert.equal(await p.locator('.world').count(), 1);
    await p
      .locator('#loadfile')
      .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: data });
    await p.waitForFunction(() => worlds.length === 2);
    await click('enter');
    assert.equal(await p.evaluate(() => s.name), '测试岛 <tag>');
    await click('guide');
    await click('locate:train');
    assert.ok(await p.locator('article[data-id="train"]').isVisible());
    await click('tab:craft');
    await click('filter:all');
    await click('info:wood');
    await click('reserve:wood:4');
    await click('close');
    const first = await p.locator('[data-act="gather:0"]').boundingBox();
    await p.mouse.move(first.x + 12, first.y + 15);
    await p.mouse.down();
    await p.waitForTimeout(760);
    await p.mouse.up();
    assert.ok(await p.evaluate(() => s.bag.wood >= 3));
    // Test every special panel with an isolated midgame fixture.
    await p.evaluate(() => {
      for (const k of Object.keys(CV.names)) s.bag[k] = 300;
      for (const id of [
        'stonePick',
        'kiln',
        'shop',
        'ironPick',
        'grid',
        'portal',
        'beacon',
        'logger',
        'quarry',
        'mine',
        'mill',
        'smelt',
        'redMine',
        'deep',
        'glassworks',
        'press',
        'brickworks',
        'starMine',
        'fusion',
      ])
        if (!CV.make(s, id)) throw Error(id);
      render();
    });
    await click('tab:factory');
    await click('toggle:logger');
    await click('forecast');
    await snap('forecast');
    await click('close');
    await click('toggle:logger');
    await snap('factory');
    await click('tab:mods');
    await click('mod:create');
    await click('make:wheel');
    await click('make:roller');
    await click('rpm:64');
    assert.match(await p.locator('.control').innerText(), /过载/);
    await click('rpm:8');
    await click('mod:ae');
    for (const id of ['network', 'cpu', 'provider', 'drive']) await click('make:' + id);
    await click('order:128');
    await snap('ae');
    await click('cancel:0');
    await click('make:bus');
    await click('stock:64');
    assert.equal(await p.evaluate(() => s.stock.n), 64);
    await click('stock:0');
    await click('mod:mek');
    await click('rich');
    await click('make:wind');
    for (const id of [
      'enrich',
      'split',
      'purify',
      'crusher',
      'electric',
      'factory',
      'evap',
      'brine',
      'infuse',
      'inject',
    ])
      await click('make:' + id);
    await click('quad');
    assert.equal(await p.evaluate(() => s.quad), true);
    await click('mod:thermal');
    await click('make:dynamo');
    await click('mod:farm');
    await click('make:heap');
    await click('mod:ice');
    await click('make:nest');
    await click('make:hatch');
    await click('hatch:fire:lava');
    await snap('dragons');
    await click('mod:calamity');
    await click('fight');
    await snap('fight');
    for (let i = 0; i < 5; i++) {
      await p.waitForFunction(
        () => !fight || (phase > 0.37 && phase < 0.58 && performance.now() - origin >= 300),
      );
      if (!(await p.evaluate(() => !!fight))) break;
      await click('strike');
    }
    assert.equal(await p.evaluate(() => s.wins), 1);
    await click('tab:craft');
    await click('make:city');
    await snap('win');
    await click('close');
    assert.equal(await p.evaluate(() => CV.stage(s)), 7);
    await click('pause');
    await click('quit');
    await p.reload();
    await click('worlds');
    await click('enter');
    assert.equal(await p.evaluate(() => CV.stage(s)), 7);
    await click('pause');
    await click('quit');
    await click('new');
    await click('preset:tech');
    await click('remove:mek');
    await click('add:farm');
    await click('create');
    assert.deepEqual(await p.evaluate(() => s.mods), ['create', 'ae', 'thermal', 'farm']);
    await click('pause');
    await click('quit');
    await click('new');
    await click('create');
    await click('tab:mods');
    assert.match(await p.locator('#content').innerText(), /基础玩法/);
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [768, 1024],
      [821, 650],
      [1024, 768],
      [1280, 720],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      const overflow = await p.evaluate(() =>
        [...document.querySelectorAll('main,header,#columns,section,#content,#areas,aside')]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          .map((el) => el.id || el.tagName),
      );
      assert.deepEqual(overflow, [], width + ' overflow ' + overflow);
    }
    assert.deepEqual(errors, []);
    console.log('Browser smoke passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
