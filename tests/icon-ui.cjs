// Native browser exercise for both offline entry points. --shots updates the public illustrated report.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const CV = require('../engine');
const groups = require('../icon-registry');
const art = require('../icons')(groups, CV);
const root = path.join(__dirname, '..');
const shots = process.argv.includes('--shots');
const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };

async function checkScreen(page, bundled) {
  const errors = await page.evaluate(async (bundled) => {
    const problems = [];
    await document.fonts.ready;
    for (const img of document.querySelectorAll('img.pixel')) {
      const id = img.dataset.icon;
      try { await img.decode(); } catch { problems.push(id + ' failed to decode'); continue; }
      const style = getComputedStyle(img);
      const small = img.classList.contains('mini');
      const px = small ? 16 : img.classList.contains('xl') ? 64 : img.classList.contains('huge') ? 96 : 32;
      const native = Art.entries.find((v) => v.id === id)?.sizes;
      const edge = native?.find((n) => n >= px) || native?.at(-1);
      if (style.imageRendering !== 'pixelated') problems.push(id + ' scaling');
      if (img.naturalWidth !== edge || img.naturalHeight !== edge) problems.push(id + ' source size');
      if (img.getAttribute('src') !== Art.sprite(id, px)) problems.push(id + ' stale URL');
      if (bundled !== img.src.startsWith('data:image/png;base64,')) problems.push(id + ' wrong entry point');
      if (img.getClientRects().length && (img.clientWidth !== px || img.clientHeight !== px))
        problems.push(id + ' display size ' + img.clientWidth + 'x' + img.clientHeight);
    }
    for (const el of document.querySelectorAll('main, header, #columns, section, .dialogBody, #content, #items, .preview, .stock, .chip, .recipe, .control, #tabs, .area, .units'))
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) problems.push('overflow: ' + (el.id || el.className || el.tagName));
    if (Art.missing.size) problems.push(...Art.missing);
    return problems;
  }, bundled);
  assert.deepEqual(errors, []);
}

// Compare opaque pixels of an actual clipped screenshot to the corresponding source texels.
// The browser may round the origin of a fractional CSS rectangle to either neighbouring pixel.
async function checkPixels(icon) {
  const actual = (await icon.screenshot({ animations: 'disabled' })).toString('base64');
  const id = await icon.getAttribute('data-icon');
  const slot = Number(await icon.getAttribute('width'));
  const expected = fs.readFileSync(path.join(root, art.sprite(id, slot))).toString('base64');
  const result = await icon.evaluate(async (img, [data, reference]) => {
    const shot = new Image();
    const original = new Image();
    shot.src = 'data:image/png;base64,' + data;
    original.src = 'data:image/png;base64,' + reference;
    await Promise.all([shot.decode(), original.decode()]);
    const pixels = (image) => {
      const c = document.createElement('canvas');
      c.width = image.naturalWidth;
      c.height = image.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer);
    };
    const source = pixels(original), screen = pixels(shot);
    const n = original.naturalWidth, width = img.width * devicePixelRatio, scale = width / n;
    let wrong = Infinity;
    for (let dy = 0; dy <= shot.naturalHeight - width; dy++)
      for (let dx = 0; dx <= shot.naturalWidth - width; dx++) {
        let misses = 0;
        for (let y = 0; y < width; y++)
          for (let x = 0; x < width; x++) {
            const expected = source[Math.floor(y / scale) * n + Math.floor(x / scale)];
            if (expected && expected !== screen[(y + dy) * shot.naturalWidth + x + dx]) misses++;
          }
        wrong = Math.min(wrong, misses);
      }
    return { id: img.dataset.icon, scale, wrong, width, actual: shot.width };
  }, [actual, expected]);
  assert.equal(result.wrong, 0, JSON.stringify(result));
}

async function run(browser, filename) {
  const bundled = filename === 'Craftiverse.html';
  const context = await browser.newContext({ offline: true, reducedMotion: 'reduce', viewport: desktop });
  const p = await context.newPage();
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('requestfailed', (req) => errors.push(req.url()));
  p.on('request', (req) => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
  const click = (act) => p.locator('[data-act="' + act + '"]:visible').first().click();
  const capture = async (name, publish = true) => {
    await p.mouse.move(0, 0);
    if (shots && bundled)
      await p.waitForFunction(() => getComputedStyle(document.getElementById('toast')).opacity === '0');
    await checkScreen(p, bundled);
    if (shots && bundled) {
      const dest = ['title', 'workshop'].includes(name) ? 'docs' : publish ? 'docs/art/ui' : 'shots/art';
      fs.mkdirSync(path.join(root, dest), { recursive: true });
      await p.screenshot({ path: path.join(root, dest, name + '.png'), animations: 'disabled' });
    }
  };
  try {
    await p.goto(pathToFileURL(path.join(root, filename)).href);
    await capture('title');
    const version = 'v' + require('../package.json').version;
    assert.equal(await p.textContent('footer span'), 'Craftiverse　' + version);
    await click('about');
    assert.ok((await p.textContent('dialog small')).startsWith(version + ' · '));
    await click('close');
    await click('catalog');
    await capture('catalog');
    await click('home');
    await click('art');
    assert.equal(await p.locator('#gallery img').count(), art.entries.length);
    await capture('gallery');
    // Decode every variant, even when a compact source isn't used in the current recipe book.
    const files = await p.evaluate(async () => {
      const urls = [];
      for (const entry of Art.entries) {
        for (const px of entry.sizes) {
          const image = new Image();
          image.src = Art.sprite(entry.id, px);
          await image.decode();
          if (image.naturalWidth !== px || image.naturalHeight !== px) throw Error(entry.id);
          urls.push(image.src);
        }
      }
      return urls;
    });
    const expected = art.entries.flatMap((entry) => entry.sizes.map((px) => {
      const file = path.join(root, art.pathFor(entry, px));
      return bundled ? 'data:image/png;base64,' + fs.readFileSync(file).toString('base64') : pathToFileURL(file).href;
    }));
    assert.deepEqual(files, expected);
    await p.fill('#iconSearch', 'create:');
    assert.equal(await p.locator('#gallery button:visible').count(), art.entries.filter((e) => e.key.startsWith('create:')).length);
    await capture('create-gallery', false);
    await p.fill('#iconSearch', '');
    const download = async (act) => {
      const event = p.waitForEvent('download');
      await click(act);
      return fs.readFileSync(await (await event).path());
    };
    const manifest = JSON.parse(await download('manifest'));
    assert.equal(manifest.icons.cell, '热力系列徽标');
    assert.deepEqual(manifest.resources, art.manifest().resources);
    const png = (id, px = 32) => fs.readFileSync(path.join(root, art.sprite(id, px)));
    assert.deepEqual(await download('png:wood'), png('wood'));
    for (const size of [16, 32]) {
      await p.selectOption('#iconSize', String(size));
      const expected = art.entries.filter((entry) => entry.sizes.includes(size)).length;
      assert.equal(await p.locator('#gallery img').count(), expected);
      await capture('gallery-' + size, false);
      assert.deepEqual(await download('png:wood'), png('wood', size));
    }
    await p.selectOption('#iconSize', '');
    await p.fill('#iconSearch', 'crafting_table_front');
    assert.equal(await p.locator('#gallery img').count(), 1);
    assert.equal(await p.locator('#gallery img').getAttribute('data-icon'), 'bench');
    await p.fill('#iconSearch', 'unregistered:test');
    assert.ok(await p.getByText('没有匹配的图标', { exact: false }).isVisible());
    await p.fill('#iconSearch', '');
    await p.setViewportSize(mobile);
    await p.locator('#iconSearch').blur();
    await capture('phone-gallery');
    await p.setViewportSize({ width: 320, height: 568 });
    await capture('narrow-gallery', false);
    await p.locator('.packHelp summary').click();
    assert.ok(await p.locator('.packHelp p').isVisible());
    await checkScreen(p, bundled);
    await p.locator('.packHelp summary').click();
    await p.setViewportSize(desktop);
    await click('close');
    await click('worlds');
    await capture('empty', false);
    await checkPixels(p.locator('img.huge'));
    await click('new');
    await click('preset:all');
    await p.fill('#worldname', '松风岛');
    await capture('create-world', false);
    await click('create');
    await capture('first-steps', false);
    await checkPixels(p.locator('[data-act="gather:0"] img'));
    await checkPixels(p.locator('[data-id="bench"] .chip img').first());
    await checkPixels(p.locator('[data-act="gather:1"] img'));
    await click('gather:0');
    await capture('harvest');
    for (const act of [...Array(5).fill('gather:0'), 'batch:plank', 'confirmBatch:plank', 'make:bench', 'make:stick',
                       ...Array(3).fill('gather:0'), 'make:plank', 'make:pick']) await click(act);
    assert.equal(await p.evaluate(() => s.made.pick), 1);
    // Isolated stock fixture, game production and recipe availability still use engine.js.
    await p.evaluate(() => {
      const stock = 'wood grain stone sand coal ore iron dust gem bread plank stick glass brick crystal gold gear circuit star sheet alloy frame module chip rf powder clump oxygen scale fireEgg iceEgg fang veg soup';
      stock.split(' ').forEach((id, i) => { s.bag[id] = 30 + (i * 37) % 97; });
      for (const id of ['stonePick', 'villager', 'kiln', 'axe']) if (!CV.make(s, id)) throw Error(id);
      render();
    });
    await capture('workshop');
    await click('tab:village');
    await click('make:villager');
    await click('job:lumber:-1');
    await click('job:farmer:1');
    await capture('village');
    await checkPixels(p.locator('[data-id="villager"] img[data-icon="villager"]'));
    await click('tab:craft');
    assert.equal(await p.locator('[data-id="shop"] img[data-icon="shop"]').count(), 1);
    await click('filter:book');
    await capture('book', false);
    await click('filter:all');
    await p.locator('#items [data-act="info:iron"]').click();
    await capture('detail');
    await checkPixels(p.locator('dialog img.xl'));
    await click('close');
    await p.locator('#items [data-act="info:stone"]').click();
    await checkPixels(p.locator('dialog img.xl'));
    await click('close');
    await click('guide');
    await capture('guide', false);
    await click('close');
    await p.evaluate(() => {
      for (const id of 'gear circuit iron glass plank brick sheet coal rf grain copper rotor'.split(' ')) s.bag[id] = 500;
      for (const id of ['shop', 'ironPick', 'wheel', 'windmill', 'windmill', 'roller', 'steam', 'grid', 'generator',
        'generator', 'motor', 'logger', 'mine', 'quarry', 'mill', 'smelt', 'redMine', 'deep', 'train', 'lathe',
        'portal', 'sword', 'shield', 'blade', 'excavator', 'gearworks', 'arc', 'sickle', 'gemPick'])
        if (!CV.make(s, id)) throw Error(id);
      CV.setRpm(s, 16);
      CV.advance(s, 15);
      render();
    });
    await click('tab:factory');
    await capture('factory');
    await click('lines:power');
    await capture('power');
    await checkPixels(p.locator('[data-line="steam"] img'));
    await click('editUnits:windmill');
    await click('chooseUnits:1');
    await capture('unit-count');
    await click('close');
    await p.locator('[data-line="motor"]').scrollIntoViewIfNeeded();
    await capture('conversion');
    await click('lines:process');
    await p.locator('[data-line="arc"]').scrollIntoViewIfNeeded();
    await capture('industry');
    await click('lines:rail');
    await capture('rail');
    await click('forecast');
    await capture('forecast', false);
    await click('close');
    await click('tab:explore');
    await capture('map');
    assert.match(await p.innerText('#content'), /锻火卫兵.*48.*超载挑战/);
    await click('tripTab:overload');
    assert.match(await p.innerText('#content'), /无需怒气/);
    assert.ok(await p.locator('[data-act="tripTab:boss:worm"]').isVisible());
    await capture('challenges');
    await click('tripTab:boss:worm');
    await p.waitForFunction(() => {
      const list = document.querySelector('#content').getBoundingClientRect();
      const button = document.querySelector('[data-act="engage:worm"]').getBoundingClientRect();
      return button.top >= list.top && button.bottom <= list.bottom;
    });
    await click('tripTab:gear');
    await capture('gear');
    await click('tripTab:map');
    // Safe returns are a second way to earn the two summons. The full
    // playthrough covers fighting the guardians for the extra rewards.
    for (const destination of ['ridge', 'ruins', 'sky', 'ruins', 'sky']) {
      const prior = await p.evaluate(id => s.visited[id] || 0, destination);
      const scout = p.locator('[data-act="scout:' + destination + '"]');
      await scout.scrollIntoViewIfNeeded();
      if (!prior && destination === 'sky') await capture('sky-map', false);
      await scout.click();
      await p.evaluate(() => { CV.advance(s, s.trip.left); render(); });
      if (!prior) await capture(destination, destination === 'ruins');
      await click('settle');
      assert.ok(await p.locator('dialog').isVisible());
      if (!prior) await capture('reward-' + destination, false);
      await click('close');
    }
    assert.deepEqual(await p.evaluate(() => [s.bag.echo, s.bag.lens, s.trips]), [2, 2, 5]);
    await click('tripTab:boss');
    await capture('boss');
    await click('engage:bell');
    await click('act:end');
    await capture('bell');
    await click('act:flee');
    await click('engage:gale');
    await capture('gale');
    await p.addScriptTag({ content: 'window.choose = ' + require('./strategy.cjs').choose.toString() });
    for (let i = 0; i < 50 && !await p.evaluate(() => CV.intent(s).enraged); i++)
      await click(await p.evaluate(() => window.choose(CV, s)));
    assert.ok(await p.evaluate(() => CV.intent(s).enraged));
    await capture('storm');
    await p.setViewportSize(mobile);
    await click('view:craft');
    await capture('phone-battle');
    await click('act:flee');
    await click('tripTab:map');
    await capture('phone-map');
    await click('tab:village');
    await capture('phone-village');
    await click('tab:factory');
    await capture('phone-rail');
    await click('lines:power');
    await capture('phone-power');
    await click('editUnits:generator');
    await capture('phone-unit-count');
    await click('close');
    await p.setViewportSize(desktop);
    await click('tab:mods');
    for (const id of Object.keys(CV.packs)) {
      await click('mod:' + id);
      await capture(id, id === 'create' || id === 'ice');
      const j = CV.areas.findIndex((a) => a[4] === id);
      assert.match(await p.locator('.packSite').innerText(), new RegExp(CV.areas[j][0]));
    }
    await click('mod:mek');
    await click('site:12');
    await capture('ore-sites');
    await p.locator('[data-act="gather:0"]').scrollIntoViewIfNeeded();
    await click('tab:craft');
    await click('filter:book');
    await p.fill('#recipeSearch', '铁板');
    await capture('recipes');
    await p.fill('#recipeSearch', '');
    await click('filter:all');
    await p.setViewportSize(mobile);
    await click('view:bag');
    await capture('phone-bag');
    await p.locator('#items [data-act="info:iron"]').click();
    await capture('phone-detail');
    await click('close');
    await click('view:gather');
    await capture('phone-gather');
    await click('view:craft');
    await click('tab:craft');
    await capture('phone-craft');
    // Exercise large installed fleets and long stock counts on a narrow screen.
    await p.evaluate(() => {
      for (const id of ['gear', 'plank', 'grain', 'rotor', 'rf', 'ore', 'coal', 'bread', 'iron']) s.bag[id] = 1e9;
      if (!CV.make(s, 'windmill', 126) || !CV.setRunning(s, 'windmill', 103)) throw Error('fleet');
      render();
    });
    for (const [width, height] of [[320, 568], [821, 650], [1024, 768]]) {
      await p.setViewportSize({ width, height });
      await checkScreen(p, bundled);
      for (const action of ['tab:village', 'tab:explore', 'tripTab:boss', 'tab:factory', 'lines:power',
                            'editUnits:windmill', 'close', 'lines:rail', 'tab:mods', 'mod:mek', 'tab:craft', 'filter:book']) {
        await click(action);
        await checkScreen(p, bundled);
        if (width === 320 && action === 'lines:power') {
          await p.locator('[data-line="windmill"]').scrollIntoViewIfNeeded();
          await capture('fleet', false);
        }
        if (width === 320 && action === 'editUnits:windmill') await capture('fleet-dialog', false);
      }
      await click('filter:all');
    }
    await p.setViewportSize(desktop);
    await click('pause');
    await click('quit');
    await capture('worlds', false);
    await click('enter');
    await click('pause');
    await click('art');
    const fixture = (name, buffer) => ({ name, mimeType: 'image/png', buffer });
    await p.locator('#textures').setInputFiles([
      fixture('oak_log.png', png('coal')), fixture('wood.png', png('gem')), fixture('junk.png', png('iron')),
      fixture('diamond.png', png('grain')), fixture('gem.png', Buffer.from('bad')),
    ]);
    await p.waitForFunction(() => Art.custom.size === 2 && document.querySelector('[data-act="png:wood"]').textContent.includes('✓'));
    assert.deepEqual(await download('png:wood'), png('gem'));
    assert.deepEqual(await download('png:gem'), png('grain'));
    assert.equal(await p.locator('header img').getAttribute('src'), 'data:image/png;base64,' + png('gem').toString('base64'));
    await p.locator('#folder').setInputFiles(path.join(root, 'assets/icons/vanilla'));
    await p.waitForFunction(() => typeof Art.custom.get('wood') === 'object' &&
      Art.custom.get('wood')[32] && Art.custom.get('wood')[16] &&
      document.querySelector('[data-act="png:kiln"]').textContent.includes('✓'));
    await p.reload();
    await p.waitForFunction(() => typeof Art.custom.get('wood') === 'object' && Art.custom.get('wood')[16]);
    for (const px of [16, 32])
      assert.equal(await p.evaluate((n) => Art.sprite('wood', n), px), 'data:image/png;base64,' + png('wood', px).toString('base64'));
    await click('art');
    await click('restore');
    await click('clearArt');
    await p.waitForFunction(() => document.querySelector('[data-act="restore"]')?.disabled);
    await capture('restored', false);
    await click('close');
    await click('worlds');
    await click('enter');
    assert.equal(await p.evaluate(() => s.made.shop), 1);
    await checkScreen(p, bundled);
    assert.deepEqual(errors, []);
    // Real clicks for reward persistence, deck editing, holding, retrieval and optional overload.
    await click('tab:explore');
    await click('scout:ridge');
    await p.evaluate(() => { CV.advance(s, s.trip.left); render(); });
    await click('engage:crab');
    await p.addScriptTag({ content: 'window.choose = ' + require('./strategy.cjs').choose.toString() });
    for (let i = 0; i < 12 && await p.evaluate(() => !!s.battle); i++)
      await click(await p.evaluate(() => window.choose(CV, s)));
    await capture('card-reward');
    await p.locator('dialog [data-act="reward:refresh"]').click();
    const options = await p.evaluate(() => s.reward.options);
    await click('close');
    await click('pause');
    await click('quit');
    await p.reload();
    await click('worlds');
    await click('enter');
    assert.deepEqual(await p.evaluate(() => s.reward.options), options);
    await click('reward:' + options[0]);
    await click('tripTab:deck');
    assert.equal(await p.evaluate(() => s.deck.length), 11);
    await capture('deck');
    await click('removeCard:' + options[0]);
    await click('confirmRemove:' + options[0]);
    assert.equal(await p.evaluate(() => s.deck.length), 10);
    await p.evaluate(() => {
      Object.assign(s.made, { tide: 1, astral: 1 });
      Object.assign(s.slain, { worm: true, titan: true });
      s.wins = 2;
      s.deck.push('wave', 'boost', 'retrieve', 'assemble', 'sandstorm');
      render();
    });
    await click('tripTab:boss');
    assert.ok(await p.locator('[data-act="overload:lord"]').isEnabled());
    await click('tripTab:overload');
    assert.match(await p.innerText('#content'), /普通和超载共用首胜/);
    await click('overload:lord');
    assert.deepEqual(await p.evaluate(() => [s.battle.armor, s.battle.rage]), [72, 0]);
    await p.evaluate(() => {
      // A deterministic mid-turn hand. The other ten cards are the starter deck.
      Object.assign(s.battle, { hand: ['wave', 'retrieve', 'assemble', 'sandstorm', 'boost'],
        discard: ['smash'], draw: s.deck.slice(0, 10).filter(id => id !== 'smash'), rage: 5 });
      render();
    });
    await capture('overload');
    await click('piles');
    await click('close');
    const hold = p.locator('[data-act="reserveCard"]');
    assert.match(await hold.innerText(), /每场 1 次/);
    await click('reserveCard');
    assert.match(await p.innerText('dialog'), /每场 1 次/);
    await click('hold:0');
    assert.equal(await p.locator('.handCard:has(.held) b').innerText(), '潮汐格挡');
    await click('reserveCard');
    await click('hold:0');
    assert.equal(await p.locator('.handCard .held').count(), 0);
    assert.ok(await hold.isEnabled());
    await click('reserveCard');
    await click('hold:0');
    await click('play:1');
    await click('play:1:0');
    assert.equal(await p.evaluate(() => s.battle.hand.at(-1)), 'smash');
    await click('act:rage');
    await click('play:3');
    await click('play:1');
    await click('play:1');
    await p.setViewportSize({ width: 320, height: 568 });
    await capture('narrow-overload', false);
    await click('act:end');
    assert.equal(await p.evaluate(() => s.battle.hand[0]), 'wave');
    assert.ok(await hold.isDisabled());
    assert.match(await hold.innerText(), /本场已用完/);
    await p.setViewportSize(mobile);
    await capture('phone-overload');
    await click('pause');
    await click('quit');
    await p.reload();
    await click('worlds');
    await click('enter');
    assert.ok(await hold.isDisabled());
    assert.match(await hold.innerText(), /本场已用完/);
    await click('act:flee');
    await click('tripTab:boss');
    await click('overload:lord');
    assert.ok(await hold.isEnabled());
    assert.match(await hold.innerText(), /每场 1 次/);
    await click('act:flee');
    await p.setViewportSize(desktop);
    await checkScreen(p, bundled);
    assert.deepEqual(errors, []);
    // Exercise the missing-file handler without deleting anything from the checkout.
    await click('pause');
    await click('art');
    await p.locator('[data-act="png:wood"] img').evaluate((img) => {
      img.src = 'data:image/png;base64,AA==';
    });
    await p.waitForFunction(() => Art.missing.has('wood'));
    assert.match(await p.locator('#artNotice').textContent(), /缺失图标.*wood/);
    assert.equal(await p.locator('[data-act="png:wood"] img').getAttribute('alt'), '缺图');
    assert.deepEqual(errors, []);
    console.log(filename, files.length, 'sources match, UI, screenshot pixels, pack variants and save reload passed.');
  } finally {
    await context.close();
  }
}

// This is a functional check only. Never count automated choices as a human art review.
async function checkReviewPage(browser) {
  const context = await browser.newContext({ offline: true, viewport: mobile });
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => errors.push(request.url()));
  try {
    await page.goto(pathToFileURL(path.join(root, 'docs/art/recognition.html')).href);
    assert.deepEqual(errors, []);
    const questions = 13;
    for (let step = 0; step < questions; step++) {
      const img = page.locator('figure img');
      assert.ok(await img.evaluate(async (node) => {
        await node.decode();
        return node.naturalWidth === 16 && node.clientWidth === 16 &&
          getComputedStyle(node).imageRendering === 'pixelated' &&
          document.body.scrollWidth <= innerWidth;
      }));
      assert.ok(await page.locator('form button').isDisabled());
      if (shots && step === 0) {
        await page.screenshot({ path: path.join(root, 'shots/art/recognition.png') });
      }
      await page.locator('input[value="unknown"]').check();
      await page.locator('form button').click();
    }
    assert.equal(await page.locator('article').count(), questions);
    const event = page.waitForEvent('download');
    await page.click('#export');
    const result = JSON.parse(fs.readFileSync(await (await event).path()));
    assert.equal(result.unclear, questions);
    assert.equal(result.correct, 0);
    assert.equal(new Set(result.answers.map((a) => a.id)).size, questions);
    for (const id of ['zinc', 'certus', 'osmium', 'tin'])
      assert.ok(result.answers.some((answer) => answer.id === id));
    await page.click('#again');
    assert.equal(await page.locator('#count').textContent(), '1 / ' + questions);
    assert.deepEqual(errors, []);
    console.log('Offline review page display, navigation, export and reset passed (no human results).');
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true });
  try {
    console.log('Browser', browser.version());
    for (const filename of ['Craftiverse.html', 'index.html']) await run(browser, filename);
    await checkReviewPage(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
