const { chromium } = require('playwright-core');
const path = require('node:path'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const { pathToFileURL } = require('node:url');
async function feedback(browser, url) {
  const p = await browser.newPage({ viewport: { width: 375, height: 667 }, offline: true });
  const errors = [];
  p.on('pageerror', e => errors.push(e));
  p.setDefaultTimeout(5000);
  const click = act => p.locator('[data-act="' + act + '"]:visible').first().click();
  await p.goto(url);
  const levels = await p.evaluate(async () => {
    // Render the game's own effects into samples without using system volume.
    const results = {};
    for (const kind of ['click', 'strike', 'drop', 'craft', 'stage', 'mute']) {
      ctx = new OfflineAudioContext(1, 44100, 44100);
      master = ctx.createGain();
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, 4410, 44100);
      settings.sound = kind !== 'mute';
      ping(360, kind);
      const data = (await ctx.startRendering()).getChannelData(0);
      results[kind] = Math.max(...data.map(Math.abs));
    }
    settings.sound = true;
    ctx = master = noise = null;
    return results;
  });
  assert.equal(levels.mute, 0);
  for (const kind of ['click', 'strike', 'drop', 'craft', 'stage'])
    assert.ok(levels[kind] > 0.09 && levels[kind] < 1, JSON.stringify(levels));
  await click('options');
  await p.locator('#volume').fill('40');
  await click('opt:sound');
  assert.ok(await p.isDisabled('#volume'));
  await p.reload();
  await click('options');
  assert.equal(await p.inputValue('#volume'), '40');
  await click('opt:sound');
  await click('close');
  for (const act of ['worlds', 'new', 'preset:all', 'create', 'view:gather']) await click(act);
  assert.match(await p.innerText('#food'), /手动采集产量 ×2 · 45 秒/);
  await click('locate:bread');
  assert.ok(await p.locator('[data-id="bread"]').isVisible());
  await click('view:gather');
  await click('locate:pot');
  assert.ok(await p.locator('[data-id="pot"]').isVisible());
  await p.evaluate(() => {
    Object.assign(s.bag, { wood: 9, bread: 5, plank: 18, stick: 4, stone: 23 });
    render();
  });
  await click('view:gather');
  await click('eat:bread');
  assert.match(await p.innerText('#food'), /生效中/);
  await click('view:craft');
  await click('tab:craft');
  await click('filter:all');
  await click('batch:plank');
  await click('adjust:1');
  assert.equal(await p.inputValue('#batchCount'), '3');
  assert.match(await p.innerText('#batchPreview'), /木板 ×12/);
  assert.ok(await p.evaluate(() => dlg.scrollWidth <= dlg.clientWidth));
  if (process.env.SHOTS) await p.screenshot({ path: 'shots/qty.png' });
  await p.evaluate(() => { s.bag.wood = 1; previewBatch(); });
  assert.ok(await p.locator('[data-act="confirmBatch:plank"]').isDisabled());
  await p.evaluate(() => { s.bag.wood = 9; previewBatch(); });
  await p.locator('#batchCount').press('Enter');
  assert.deepEqual(await p.evaluate(() => [s.bag.wood, s.bag.plank]), [6, 30]);
  for (const id of ['bench', 'villager', 'pick', 'axe', 'kiln']) await click('make:' + id);
  assert.match(await p.innerText('.trail'), /新手指引完成/);
  assert.match(await p.innerText('#toast'), /新手指引完成 · 04/);
  if (process.env.SHOTS) await p.screenshot({ path: 'shots/graduation.png' });
  await click('locate:shop');
  assert.ok(await p.locator('[data-id="shop"]').isVisible());
  await click('view:gather');
  const before = await p.evaluate(() => [s.bag.wood, CV.harvest(s, 0).drop.wood]);
  await click('gather:0');
  assert.equal(await p.evaluate(() => s.bag.wood), before[0] + before[1]);
  if (process.env.SHOTS) await p.screenshot({ path: 'shots/food.png' });
  assert.deepEqual(errors, []);
  await p.close();
}
async function touchOpening(browser, url) {
  const context = await browser.newContext({
    isMobile: true, hasTouch: true, offline: true, viewport: { width: 375, height: 667 },
  });
  try {
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error));
    page.setDefaultTimeout(5000);
    const tap = (act) => page.locator('[data-act="' + act + '"]:visible').first().tap();
    await page.goto(url);
    for (const act of ['worlds', 'new', 'create', 'gather:0']) await tap(act);
    assert.equal(await page.evaluate(() => s.dig.wood), 1);
    await tap('view:craft');
    await tap('view:gather');
    await tap('gather:0');
    assert.equal(await page.evaluate(() => s.dig.wood), 2);
    await tap('gather:0');
    assert.equal(await page.evaluate(() => s.gathered.wood), 1);
    for (let i = 0; i < 9; i++) await tap('gather:0');
    for (let i = 0; i < 24; i++) await tap('gather:1');
    for (const act of ['view:craft', 'batch:plank', 'adjust:max', 'confirmBatch:plank', 'make:bench',
                       'batch:bread', 'adjust:max', 'confirmBatch:bread',
                       'tab:village', 'make:villager', 'job:lumber:-1', 'job:farmer:1']) await tap(act);
    assert.deepEqual(await page.evaluate(() => [s.jobs.farmer, CV.idle(s), s.gathered.wood]), [1, 0, 4]);
    // The challenge must be discoverable on a phone before the workshop or any expansion.
    await page.setViewportSize({ width: 320, height: 568 });
    await tap('tab:explore');
    assert.match(await page.innerText('#content'), /岩壳蟹.*24/);
    await tap('tripTab:overload');
    const locked = await page.innerText('#content');
    for (const detail of ['无需怒气', '铁匠工坊', '灰烬遗迹', '本世界未启用「灾厄」', '星辉祭坛'])
      assert.ok(locked.includes(detail), detail);
    assert.equal(await page.locator('[data-act^="overload:"]').count(), 0);
    await tap('locate:shop');
    assert.ok(await page.locator('[data-id="shop"]').isVisible());
    await page.fill('#recipeSearch', '超载');
    await tap('tripTab:overload');
    assert.equal(await page.locator('.challenge').count(), 2);
    await tap('view:bag');
    await page.fill('#search', '超载挑战');
    await tap('tripTab:overload');
    assert.ok(await page.locator('.challenge').first().isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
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
    const urlGame = pathToFileURL(path.resolve(process.argv[2] || 'index.html')).href;
    await p.goto(urlGame);
    await snap('home');
    await click('worlds');
    await click('new');
    await snap('new');
    await click('preset:all');
    await click('create');
    await snap('game');
    for (let j = 0; j < 2; j++) await click('gather:0');
    assert.equal(await p.evaluate(() => CV.count(s, 'wood')), 0);
    for (let j = 0; j < 4; j++) await click('gather:0');
    const logs = await p.evaluate(() => s.bag.wood);
    await click('batch:plank');
    assert.equal(await p.inputValue('#batchCount'), '2');
    assert.equal(await p.evaluate(() => s.bag.wood), logs);
    await p.fill('#batchCount', '1.5');
    assert.ok(await p.locator('[data-act="confirmBatch:plank"]').isDisabled());
    await p.locator('dialog [data-act="close"]').last().click();
    assert.equal(await p.evaluate(() => s.bag.wood), logs);
    await click('batch:plank');
    await click('adjust:max');
    assert.match(await p.innerText('#batchPreview'), /剩余 0/);
    await click('confirmBatch:plank');
    assert.equal(await p.innerText('#items .depleted[data-act="info:wood"] b'), '0');
    await click('make:bench');
    await click('make:stick');
    for (let j = 0; j < 3; j++) await click('gather:0');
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
        buffer: url.startsWith('data:') ? Buffer.from(url.split(',')[1], 'base64') : fs.readFileSync(url),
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
    const prior = await p.evaluate(() => s.gathered.wood);
    const first = await p.locator('[data-act="gather:0"]').boundingBox();
    await p.mouse.move(first.x + 12, first.y + 15);
    await p.mouse.down();
    await p.waitForTimeout(760);
    await p.mouse.up();
    assert.ok(await p.evaluate((v) => s.gathered.wood > v, prior));
    // Test every special panel with an isolated midgame fixture.
    await p.evaluate(() => {
      for (const k of Object.keys(CV.names)) s.bag[k] = 1000;
      for (const id of [
        'stonePick',
        'villager',
        'kiln',
        'shop',
        'ironPick',
        'wheel',
        'roller',
        'steam',
        'grid',
        'generator',
        'train',
        'lathe',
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
    // Search and batch construction work with the same controls used by a player.
    await click('tab:craft');
    await click('filter:book');
    await p.fill('#recipeSearch', '风车');
    assert.deepEqual(await p.locator('#content article').evaluateAll(els => els.map(el => el.dataset.id)), ['windmill']);
    await click('batch:windmill');
    await click('adjust:max');
    await click('confirmBatch:windmill');
    await click('make:windmill');
    const windmills = () => p.evaluate(() => [s.made.windmill, CV.running(s, 'windmill')]);
    assert.deepEqual(await windmills(), [9, 9]);
    await click('manage:windmill');
    const line = p.locator('[data-line="windmill"]');
    assert.ok(await line.isVisible());
    await line.locator('button.expandMachine').click();
    assert.ok(await p.locator('[data-id="windmill"]').isVisible());
    assert.equal(await p.inputValue('#recipeSearch'), '');
    await p.fill('#recipeSearch', 'EXCAVATOR');
    assert.ok(await p.locator('[data-id="excavator"]').isVisible());
    await p.fill('#recipeSearch', '精密转子');
    assert.ok(await p.locator('[data-id="city"]').isVisible());
    await click('filter:all');
    await click('tab:factory');
    await click('lines:power');
    await click('editUnits:windmill');
    await p.fill('#unitCount', '10');
    await click('confirmUnits:windmill');
    assert.ok(await p.locator('#unitCount:invalid').isVisible());
    await p.fill('#unitCount', '3');
    await p.press('#unitCount', 'Enter');
    assert.deepEqual(await windmills(), [9, 3]);
    await click('units:windmill:-1');
    assert.deepEqual(await windmills(), [9, 2]);
    await click('toggle:windmill');
    assert.deepEqual(await windmills(), [9, 0]);
    await click('toggle:windmill');
    await click('units:windmill:1');
    assert.deepEqual(await windmills(), [9, 3]);
    await click('allUnits:windmill');
    assert.deepEqual(await windmills(), [9, 9]);
    await click('editUnits:windmill');
    await click('chooseUnits:1');
    await click('confirmUnits:windmill');
    assert.deepEqual(await windmills(), [9, 1]);
    await click('lines:rail');
    await snap('rail');
    await click('lines:all');
    await click('toggle:logger');
    await click('forecast');
    await snap('forecast');
    await click('close');
    await click('toggle:logger');
    await snap('factory');
    await click('tab:mods');
    await click('mod:create');
    await click('site:10');
    await click('gather:10');
    assert.ok(await p.evaluate(() => s.dig.zinc > 0));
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
    await click('tab:explore');
    await click('tripTab:gear');
    for (const id of ['sword', 'shield', 'blade']) await click('make:' + id);
    await p.addScriptTag({ content: 'window.choose = ' + require('./strategy.cjs').choose.toString() });
    await click('tab:mods');
    await click('mod:calamity');
    for (const [i, key] of ['worm', 'titan', 'lord'].entries()) {
      if (key === 'lord') assert.ok(await p.locator('[data-act="overload:lord"]').isEnabled());
      await click('engage:' + key);
      await snap('fight-' + key);
      for (let turn = 0; turn < 50; turn++) {
        const command = await p.evaluate(() => window.choose(CV, s));
        if (!command) break;
        await click(command);
      }
      assert.equal(await p.evaluate(id => s.slain[id], key), true);
      await click('close');
      await click('tab:mods');
      if (key === 'titan') {
        await click('tripTab:overload');
        await click('locate:astral');
      }
      await click('make:' + ['tide', 'astral', 'relic'][i]);
    }
    await click('tripTab:overload');
    assert.match(await p.innerText('#content'), /已征服，无法再次挑战/);
    assert.equal(await p.locator('[data-act="overload:lord"]').count(), 0);
    assert.equal(await p.evaluate(() => CV.villageRate(s)), 1.5);
    await click('tab:craft');
    await click('make:city');
    await snap('win');
    await click('close');
    assert.equal(await p.evaluate(() => CV.stage(s)), 13);
    await click('pause');
    await click('quit');
    await p.reload();
    await click('worlds');
    await click('enter');
    assert.equal(await p.evaluate(() => CV.stage(s)), 13);
    assert.deepEqual(await windmills(), [9, 1]);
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
    await touchOpening(browser, urlGame);
    await feedback(browser, urlGame);
    console.log('Browser smoke, fleet controls and touch opening passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
