const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../engine.js');
const { recipes, byId, names, areas, has, count, make, advance, gather, stage } = C;
const mods = Object.keys(C.packs);
const game = () => C.fresh('测试岛', [...mods], 'test', 937);
const roundtrip = (s) => C.load(JSON.parse(JSON.stringify(s)));
const { simulate, opening } = require('./journey.cjs');
function actuate(s, id, n = 1) {
  return simulate(C, s, [[id, n]]);
}
test('all 128 pack subsets can complete the industrial route with independent seed decks', () => {
  for (let mask = 0; mask < 128; mask++) {
    const selected = mods.filter((_, i) => (mask >> i) & 1);
    const s = C.fresh('岛', selected, 'world-' + mask, (0x7b01f33 * (mask + 1)) >>> 0);
    const stats = simulate(C, s, opening);
    assert.deepEqual(stats.changes.map(([i]) => i), Array.from({ length: 11 }, (_, i) => i+1));
    assert.equal(stage(s), C.stages.length - 3);
    advance(s, 900);
    assert.ok(make(s, 'beacon'), 'beacon ' + mask);
    advance(s, 2500);
    assert.ok(make(s, 'city'), 'city ' + mask);
    for (const r of recipes) {
      for (const id of [
        ...Object.keys(r.cost), ...r.need, ...Object.keys(r.input || {}), ...Object.keys(r.output || {}),
      ]) assert.ok(names[id], id);
      if (!selected.includes(r.pack) && r.pack !== 'base') assert.equal(C.unlocked(s, r), false);
    }
    for (const [j, a] of areas.entries())
      if (a[4]) assert.equal(C.siteOpen(s, j), selected.includes(a[4]) && has(s, a[2]));
    assert.equal(stage(roundtrip(s)), C.stages.length - 1);
  }
});
test('base automation sustains city construction after bootstrap with no further gathering', () => {
  const s = C.fresh('基础世界', [], 'bench', 123);
  const stats = simulate(C, s, opening);
  assert.equal(stats.taps, 411);
  assert.equal(stats.seconds, 1284);
  const harvested = { ...s.gathered };
  // Reproduce the timings in the player guide with one-second polling and
  // no queue, taps, new machines or input stock after starting fusion.
  const timed = roundtrip(s);
  for (const [id, at] of [['beacon', 1764], ['city', 3364]]) {
    while (!C.craftable(timed, byId[id]) && timed.played < at) advance(timed, 1);
    assert.equal(timed.played, at);
    assert.ok(make(timed, id));
  }
  assert.deepEqual(timed.gathered, harvested);
  assert.equal(make(s, 'beacon'), false);
  advance(s, 240);
  assert.equal(make(s, 'beacon'), false);
  advance(s, 660);
  assert.ok(make(s, 'beacon'), JSON.stringify(s.bag));
  advance(s, 2500);
  assert.ok(make(s, 'city'), JSON.stringify(s.bag));
  assert.equal(stage(s), C.stages.length - 1);
  assert.equal(s.played, stats.seconds + 3400);
  assert.deepEqual(s.gathered, harvested);
});
test('mutations are atomic and unavailable gathering gives nothing', () => {
  const s = C.fresh('空');
  assert.deepEqual(gather(s, 4), {});
  assert.deepEqual(gather(s, 9), {});
  assert.deepEqual(gather(s, 0), {});
  assert.deepEqual(gather(s, 0), {});
  assert.equal(count(s, 'wood'), 0);
  gather(s, 0);
  const before = structuredClone(s);
  for (const n of [-1, 0, 3, 1.2, Infinity, NaN]) assert.equal(make(s, 'plank', n), false);
  assert.deepEqual(s, before);
  assert.ok(make(s, 'plank'));
  assert.equal(s.bag.plank, 4);
  assert.equal(make(s, 'wheel'), false);
  assert.equal(C.eat(s, 'bread'), false);
});
test('Create stress, pause, overload and reserve', () => {
  const s = game();
  actuate(s, 'roller');
  actuate(s, 'iron', 8);
  assert.equal(C.setRpm(s, 64), false);
  actuate(s, 'roller', 4);
  actuate(s, 'iron', 4);
  assert.deepEqual(C.stress(s), [320, 256]);
  advance(s, 10);
  assert.equal(count(s, 'sheet'), 0);
  assert.equal(C.setRunning(s, 'roller', 1), true);
  advance(s, 18);
  assert.equal(count(s, 'sheet'), 1);
  s.off.roller = true;
  advance(s, 12);
  assert.equal(count(s, 'sheet'), 1);
  s.off.roller = false;
  actuate(s, 'iron', 4);
  s.reserve.iron = 4;
  advance(s, 240);
  assert.equal(s.bag.iron, 4);
  assert.match(C.line(s, byId.roller).status, /保留/);
});
test('AE2 parallel jobs, recursive intermediates and reloading a waiting job', () => {
  let s = game();
  actuate(s, 'provider');
  assert.equal(C.order(s, 'stick', 17), false);
  actuate(s, 'drive');
  s.bag.plank = 0;
  s.bag.wood = 0;
  assert.ok(C.order(s, 'stick', 2));
  assert.equal(C.order(s, 'bread', 1), false);
  advance(s, 4);
  assert.equal(s.orders[0].left, 2);
  s = roundtrip(s);
  const old = count(s, 'stick');
  for (let j = 0; j < 3 && !count(s, 'wood'); j++) gather(s, 0);
  advance(s, 3);
  assert.equal(s.bag.stick, old + 8);
  assert.equal(s.orders.length, 0);
});
test('Mekanism isolated triple output, power starvation and thermal secondary outputs', () => {
  const s = game();
  for (const id of ['enrich', 'crusher', 'electric']) actuate(s, id);
  s.off.generator = true;
  s.off.roller = true;
  s.bag.rf = 0;
  s.bag.ore = 1;
  s.bag.iron = 0;
  s.rich = true;
  advance(s, 30);
  assert.equal(s.bag.ore, 1);
  s.off.roller = false;
  s.off.generator = false;
  actuate(s, 'wind');
  for (const k of ['roller', 'lathe', 'generator']) s.off[k] = true;
  Object.assign(s.bag, { clump: 0, dirty: 0, powder: 0, rf: 0 });
  s.bag.ore = 1;
  s.bag.iron = 0;
  advance(s, 90);
  assert.equal(s.bag.iron, 3);
  const t = game();
  actuate(t, 'induct');
  actuate(t, 'rfKiln');
  t.off.roller = t.off.steam = true;
  Object.assign(t.bag, { coal: 8, ore: 3, iron: 0, sand: 2, gold: 0, glass: 0 });
  advance(t, 90);
  assert.equal(t.bag.gold, 1);
  assert.equal(t.bag.glass, 4);
  assert.equal(t.bag.iron, 6);
});
test('Farm compost, kitchen and meal effects', () => {
  const s = game();
  actuate(s, 'heap');
  actuate(s, 'compost');
  advance(s, 20);
  assert.equal(count(s, 'soil'), 1);
  actuate(s, 'board');
  actuate(s, 'pot');
  actuate(s, 'field');
  for (let j = 0; j < 100 && count(s, 'coal') < 10; j++) gather(s, 4);
  advance(s, 320);
  assert.ok(count(s, 'soup') >= 8);
  actuate(s, 'feast');
  advance(s, 1);
  assert.equal(C.speed(s), 1.5);
  actuate(s, 'bread');
  assert.ok(C.eat(s, 'bread'));
  assert.equal(C.eat(s, 'bread'), false);
  const twice = C.yieldOf(s, 1).grain;
  advance(s, 45);
  assert.equal(twice, C.yieldOf(s, 1).grain * 2);
});
test('Adventure progression, hatching, feeding and dragonsteel', () => {
  const s = game();
  actuate(s, 'sigil');
  for (let i = 0; i < 3; i++) {
    const f = C.startBoss(s);
    assert.ok(f);
    while (f.turns) C.strike(s, f, 0.5);
    assert.equal(s.wins, i + 1);
    actuate(s, ['tide', 'astral', 'relic'][i]);
  }
  assert.equal(C.startBoss(s), null);
  const plain = roundtrip(s);
  delete plain.made.relic;
  assert.equal(C.yieldOf(s, 1).grain, 3 * C.yieldOf(plain, 1).grain);
  actuate(s, 'hatch');
  for (let j = 0; j < 100 && (count(s, 'scale') < 18 || !count(s, 'iceEgg')); j++) gather(s, 9);
  assert.equal(C.hatch(s, 'fire', 'water'), false);
  actuate(s, 'bread', 12);
  for (const type of ['fire', 'frost']) {
    assert.ok(C.hatch(s, type, type === 'fire' ? 'lava' : 'water'));
    advance(s, 20);
    for (let j = 1; j <= 3; j++) assert.ok(C.feed(s, type));
    assert.equal(C.feed(s, type), false);
  }
  actuate(s, 'forge');
  s.off.roller = true;
  actuate(s, 'iron', 10);
  advance(s, 30);
  actuate(s, 'spire');
});
test('industrial goals can be reached by routing real production outputs', () => {
  const s = game();
  simulate(C, s, opening);
  for (const id of ['crush', 'fan', 'mixer']) actuate(s, id);
  advance(s, 180);
  actuate(s, 'deployer');
  advance(s, 180);
  actuate(s, 'assembly');
  advance(s, 200);
  actuate(s, 'relay');
  for (const id of ['electric', 'crusher', 'factory', 'induct', 'augment', 'provider', 'drive'])
    actuate(s, id);
  for (const k of ['create', 'ae', 'thermal', 'mek']) assert.ok(s.made[C.milestones[k]]);
  const old = JSON.stringify(s);
  const prediction = C.forecast(s);
  assert.equal(JSON.stringify(s), old);
  advance(s, 60);
  for (const [k, , n] of prediction) assert.equal(n, count(s, k));
});
test('boss retries preserve the summon, success consumes it only once', () => {
  const s = game();
  actuate(s, 'sigil');
  let f = C.startBoss(s);
  for (let i = 0; i < 10; i++) C.strike(s, f, 0);
  assert.equal(s.wins, 0);
  assert.equal(s.bag.sigil, 1);
  f = C.startBoss(s);
  while (f.turns) C.strike(s, f, 0.5);
  assert.equal(s.bag.sigil, 0);
  assert.equal(s.bag.pearl, 1);
  assert.equal(C.startBoss(s), null);
});
test('channel limits, dense network and export bus restocking', () => {
  let s = game();
  actuate(s, 'provider');
  actuate(s, 'cpu', 3);
  actuate(s, 'provider', 3);
  actuate(s, 'drive');
  assert.equal(C.channels(s), 8);
  assert.equal(C.capacity(s), 8);
  assert.equal(make(s, 'bus'), false);
  actuate(s, 'dense');
  actuate(s, 'bus');
  s.stock = { id: 'plank', n: 16 };
  s.bag.plank = 0;
  s.bag.wood = 4;
  s = roundtrip(s);
  advance(s, 8);
  assert.equal(s.bag.plank, 16);
  assert.equal(s.orders.length, 0);
});
test('quadruple ore route converts one ore to four ingots', () => {
  let s = game();
  actuate(s, 'wind', 4);
  actuate(s, 'inject');
  s.rich = true;
  s.quad = true;
  s.off.roller = true;
  Object.assign(s.bag, { clump: 0, dirty: 0, powder: 0, shard: 0 });
  s.bag.iron = 0;
  s.bag.ore = 1;
  s = roundtrip(s);
  advance(s, 90);
  assert.equal(s.bag.iron, 4);
  assert.equal(s.bag.shard, 0);
});
test('storage and offline simulation respect the four-hour cap', () => {
  const s = game();
  actuate(s, 'logger');
  const saved = roundtrip(s),
    before = count(s, 'wood');
  advance(saved, 86400);
  assert.equal(saved.played, 14400);
  assert.equal(count(saved, 'wood'), before + 1200 + Math.floor(14400 / C.jobs.lumber.time));
  assert.equal(count(s, 'wood'), before);
  for (const bad of [
    { mods: ['nope'] },
    { version: 2 },
    { bag: { wood: -5 } },
    { made: { cpu: 17 } },
    { bag: { constructor: 1 } },
    { orders: [{ id: 'city', left: 1, t: 0 }] },
  ])
    assert.throws(() => C.load({ ...s, ...bad }));
});
