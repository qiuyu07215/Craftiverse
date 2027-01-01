// A new world, UI actions only. Playwright advances the clock for idle production.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const path = require('node:path');
const { journey, opening } = require('./journey.cjs');
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 }, offline: true, reducedMotion: 'reduce' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e));
    const time = new Date('2026-01-01T00:00:00Z');
    await p.clock.install({ time });
    await p.clock.pauseAt(new Date(time.getTime() + 2000));
    await p.goto(pathToFileURL(path.resolve(process.argv[2] || 'Craftiverse.html')).href);
    const click = async (a) =>
      p.evaluate((act) => {
        const el = document.querySelector('[data-act="' + act + '"]');
        if (!el || el.disabled || !el.getClientRects().length) throw Error('Button not ready: ' + act);
        el.click();
      }, a);
    for (const a of ['worlds', 'new', 'create']) await click(a);
    // Inject only the read-only action iterator. The game itself performs every
    // gather, build, power setting and offline tick through its normal UI.
    await p.addScriptTag({ content: 'window.playbook = ' + journey.toString() });
    await p.evaluate((plan) => {
      window.turns = window.playbook(CV, s, plan);
    }, opening);
    let clicks = 0, seconds = 0;
    while (true) {
      const batch = await p.evaluate(() => {
        let clicks = 0;
        while (clicks < 1000) {
          const next = window.turns.next();
          if (next.done) return { done: true, clicks };
          if (typeof next.value === 'number') return { wait: next.value, clicks };
          const el = document.querySelector('[data-act="' + next.value + '"]');
          if (!el || el.disabled || !el.getClientRects().length)
            throw Error('Button not ready: ' + next.value);
          el.click();
          clicks++;
        }
        return { clicks };
      });
      clicks += batch.clicks;
      if (batch.done) break;
      if (batch.wait) {
        await p.clock.fastForward(batch.wait * 1000);
        seconds += batch.wait;
      }
      assert.ok(clicks < 3000 && seconds < 2600);
    }
    assert.equal(await p.evaluate(() => CV.stage(s)), 11);
    const harvested = await p.evaluate(() => s.gathered);
    await p.clock.fastForward(900000);
    await click('make:beacon');
    await click('pause');
    await click('quit');
    await p.clock.fastForward(2500000);
    await click('enter');
    assert.equal(await p.locator('dialog h2').textContent(), '欢迎回来');
    await click('close');
    assert.deepEqual(await p.evaluate(() => s.gathered), harvested);
    await click('make:city');
    assert.equal(await p.evaluate(() => CV.stage(s)), 13);
    assert.equal(await p.locator('dialog h2').textContent(), '云上之城落成');
    await click('close');
    await click('pause');
    await click('quit');
    await p.reload();
    await click('worlds');
    await click('enter');
    assert.equal(await p.evaluate(() => CV.stage(s)), 13);
    // Use the same world and only its own supplies for the optional campaign.
    // All action selection reads public state, but never writes inventory or time.
    await p.addScriptTag({ content: 'window.playbook = ' + journey.toString() });
    await p.evaluate(() => {
      const plan = ['sword', 'shield', 'blade', ['bread', 16]];
      for (const command of window.playbook(CV, s, plan)) {
        const el = document.querySelector('[data-act="' + command + '"]');
        if (!el || el.disabled || !el.getClientRects().length) throw Error('Equipment: ' + command);
        el.click();
      }
    });
    await p.addScriptTag({ content: 'window.choose = ' + require('./strategy.cjs').choose.toString() });
    const fight = async (key, overload = false) => {
      await click((overload ? 'overload:' : 'engage:') + key);
      if (overload) {
        assert.match(await p.innerText('.encounter h2'), /超载 · 锻火卫兵/);
        assert.match(await p.innerText('.vitals'), /48 \/ 48/);
        assert.match(await p.innerText('.intent'), /敌护甲 44/);
        assert.doesNotMatch(await p.innerText('.encounter'), /怒气/);
      }
      for (let i = 0; i < 50; i++) {
        const action = await p.evaluate(() => window.choose(CV, s));
        if (!action) break;
        await click(action);
        if (i === 3 && key === 'gale') {
          const state = await p.evaluate(() => s.battle);
          assert.ok(state.hand && state.draw);
          await click('pause');
          await click('quit');
          await p.reload();
          await click('worlds');
          await click('enter');
          assert.deepEqual(await p.evaluate(() => s.battle), state);
          await p.addScriptTag({ content: 'window.choose = ' + require('./strategy.cjs').choose.toString() });
          assert.ok(await p.locator('.encounter').isVisible());
        }
      }
      assert.equal(await p.locator('dialog h2').textContent(), '战斗胜利');
      if (overload) assert.match(await p.innerText('dialog'), /铁锭 ×14/);
      await click('close');
      if (await p.evaluate(() => !!s.reward)) await click('reward:skip');
    };
    await click('tab:explore');
    for (const [zone, guardian, boss, seconds] of [
      ['ridge', 'crab', '', 30], ['ruins', 'keeper', 'bell', 60], ['sky', 'ray', 'gale', 90],
    ]) {
      const overload = guardian === 'keeper';
      await click(overload ? 'tripTab:overload' : 'tripTab:map');
      await click('scout:' + zone);
      if (overload) {
        assert.match(await p.innerText('#content'), /正在前往灰烬遗迹/);
        assert.equal(await p.locator('[data-act="overload:keeper"]').count(), 0);
      }
      await p.clock.fastForward(seconds * 1000);
      if (overload) {
        await click('tripTab:map');
        assert.ok(await p.locator('[data-act="overload:keeper"]').isEnabled());
        await click('tripTab:overload');
      }
      await fight(guardian, overload);
      if (boss) {
        await click('tripTab:boss');
        await fight(boss);
      }
    }
    await click('tripTab:gear');
    await click('make:observatory');
    assert.deepEqual(await p.evaluate(() => [s.made.observatory, s.slain.bell, s.slain.gale]), [1, true, true]);
    await click('tab:factory');
    await click('lines:rail');
    await click('route:sky');
    await p.clock.fastForward(61000);
    assert.equal(await p.evaluate(() => s.convoy?.key), 'sky');
    assert.equal(await p.evaluate(() => s.convoy.time), 60);
    assert.ok(await p.getByText(/^在途货物 · 铜锭 ×8、钻石 ×4、金锭 ×8、下界石英 ×16$/).isVisible());
    assert.deepEqual(errors, []);
    console.log(
      'New save to city passed:',
      clicks + 2, 'actions,', seconds + 900, 's online and 2500 s offline, verified reload.',
    );
    console.log('Same world passed 3 expeditions, guardians, 2 bosses, mid-battle reload, observatory and sky freight.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
