const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../engine.js');
const { recipes, byId, names, areas, has, count, make, advance, gather, stage } = C;
const mods = Object.keys(C.packs);
const game = () => C.fresh('测试岛', [...mods], 'test', 937);
const roundtrip = (s) => C.load(JSON.parse(JSON.stringify(s)));
const { simulate, opening } = require('./journey.cjs');
const { step } = require('./strategy.cjs');
function winBoss(s) {
  const key = C.nextCalamity(s);
  assert.ok(C.engage(s, key));
  for (let i = 0; s.battle && i < 100; i++) step(C, s);
  assert.equal(s.slain[key], true, key);
}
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

// Fixed hands isolate individual interactions, preserving the four-pile invariant.
function scenario(key, hand, discard = []) {
  const s = game();
  for (const id of ['pick', 'bench', 'kiln', 'shop', 'wheel', 'steam', 'grid', 'train', 'lathe',
    'fusion', 'portal', 'villager', 'hut', 'tide', 'astral']) s.made[id] = 1;
  Object.assign(s.bag, { sigil: 1, echo: 2, lens: 2, bread: 4, soup: 4, iron: 99 });
  Object.assign(s.visited, { sky: 1, ruins: 1 });
  for (const id of C.calamity.slice(0, C.foes[key].arena || 0)) s.slain[id] = true;
  s.wins = C.foes[key].arena || 0;
  s.deck.push(...hand.concat(discard).filter(id => !C.cards[id].curse));
  assert.ok(C.engage(s, key));
  Object.assign(s.battle, { hand: [...hand], discard: [...discard], draw: s.deck.slice(0, 10) });
  assert.deepEqual(roundtrip(s).battle, s.battle);
  return s;
}
function play(s, id, target) {
  const outcome = C.act(s, 'play', s.battle.hand.indexOf(id), target);
  assert.ok(outcome, id);
  return outcome;
}

test('second ridge trip: an unequipped smash and strike leave the crab a turn to attack', () => {
  const s = C.fresh('山脊', [], 'ridge', 1);
  s.made.pick = 1;
  s.bag.bread = 2;
  for (let trip = 1; trip <= 2; trip++) {
    assert.ok(C.scout(s, 'ridge'));
    advance(s, 30);
    assert.equal(C.engage(s, 'crab', true), false);
    assert.ok(C.engage(s, 'crab'));
    assert.equal(s.battle.enemy, 24);
    if (trip === 1) {
      for (let i = 0; i < 15 && s.battle; i++) step(C, s);
      assert.ok(C.chooseReward(s, 'skip'));
    }
  }
  const guarded = roundtrip(s);
  play(guarded, 'smash');
  play(guarded, 'guard');
  assert.equal(C.act(guarded, 'end').taken, 0);
  assert.equal(guarded.battle.enemy, 9);
  assert.equal(play(s, 'smash').dealt, 15);
  assert.equal(play(s, 'strike').dealt, 6);
  assert.deepEqual([s.battle.enemy, s.battle.energy, C.intent(s).loss], [3, 0, 4]);
  const resumed = roundtrip(s);
  assert.equal(C.act(resumed, 'end').taken, 4);
  assert.equal(resumed.battle.hp, 26);
  assert.equal(play(resumed, 'strike').result, 'win');
});

test('loading a pre-balance fight preserves current HP until the next encounter', () => {
  for (const [key, oldHP, newHP] of [['crab', 16, 24], ['keeper', 32, 48]]) {
    const s = C.fresh('旧远征', [], 'legacy', 1);
    Object.assign(s.made, { pick: 1, shop: 1 });
    Object.assign(s.bag, { bread: 2, coal: 2 });
    C.scout(s, C.foes[key].zone);
    advance(s, 60);
    assert.ok(C.engage(s, key));
    s.battle.enemy = oldHP;
    const resumed = roundtrip(s);
    assert.deepEqual(resumed.battle, s.battle);
    C.act(resumed, 'flee');
    assert.ok(C.engage(resumed, key));
    assert.equal(resumed.battle.enemy, newHP);
  }
});

test('starter hand, seeded reshuffles, replayable three-way choice and workshop removal', () => {
  const s = C.fresh('山脊', [], 'ridge', 27);
  s.made.pick = 1;
  // This seed now needs a heal after deliberately passing two turns.
  Object.assign(s.bag, { bread: 4, iron: 4 });
  assert.equal(s.deck.length, 10);
  assert.deepEqual(C.availableCards(s), ['strike', 'guard', 'smash', 'bread']);
  C.scout(s, 'ridge');
  advance(s, 30);
  const twin = roundtrip(s);
  for (const w of [s, twin]) assert.ok(C.engage(w, 'crab'));
  assert.equal(s.battle.hand.length, 5);
  assert.equal(s.battle.energy, 3);
  for (let i = 0; i < 2; i++) {
    C.act(s, 'end');
    C.act(twin, 'end');
    assert.deepEqual(s.battle, twin.battle);
  }
  for (const w of [s, twin]) {
    for (let i = 0; i < 10 && w.battle; i++) step(C, w);
    assert.equal(new Set(w.reward.options).size, 3);
    assert.ok(w.reward.options.every(id => C.availableCards(w).includes(id)));
  }
  assert.deepEqual(s.reward, roundtrip(twin).reward);
  assert.equal(s.bag.bread, 2); // Travel and healing each consumed one.
  const old = [...s.reward.options];
  assert.equal(C.chooseReward(s, 'nova'), false);
  assert.equal(C.chooseReward(s, 'refresh'), true);
  assert.equal(C.chooseReward(s, 'refresh'), false);
  assert.ok(s.reward.options.some(k => !old.includes(k)));
  assert.equal(s.bag.bread, 1);
  const w = roundtrip(s), card = w.reward.options[0];
  assert.equal(C.chooseReward(w, card), true);
  assert.equal(C.chooseReward(w, card), false);
  assert.equal(w.deck.length, 11);
  assert.equal(C.removeCard(w, card), false);
  w.made.shop = 1;
  assert.ok(C.removeCard(w, card));
  assert.equal(w.bag.iron, 0);
  assert.deepEqual(w.deck, s.deck);
  assert.equal(C.chooseReward(twin, 'skip'), true);
  assert.equal(twin.bag.iron, 6);
});

test('discounts, industrial attacks, two hits, burn, guard draw and per-fight exhaust', () => {
  const s = scenario('bell', ['charge', 'smash', 'punch', 'ember', 'wave']);
  const f = s.battle;
  play(s, 'charge');
  assert.equal(C.preview(s, 'smash').cost, 0);
  play(s, 'smash');
  assert.equal(f.focus, 0);
  play(s, 'punch');
  assert.equal(f.energy, 2);
  play(s, 'ember');
  play(s, 'wave');
  assert.deepEqual([f.energy, f.hand.length, f.block, f.burn], [0, 1, 8, 2]);
  C.act(s, 'end');
  assert.deepEqual([f.enemy, f.hp, f.block, f.burn], [48, 30, 0, 1]);
  C.act(s, 'end');
  assert.equal(f.enemy, 47);
  const a = scenario('lord', ['freight', 'arc', 'nova']);
  a.made.blade = 1;
  assert.equal(C.preview(a, 'freight').damage, 24);
  assert.equal(play(a, 'arc').dealt, 24);
  assert.equal(C.act(a, 'play', 1), null);
  const b = scenario('bell', ['nova']);
  play(b, 'nova');
  assert.deepEqual(roundtrip(b).battle.exhaust, ['nova']);
  assert.ok(!b.battle.discard.includes('nova'));
});

test('food, guard clearing, card hold, full hand and permanent trophy effects', () => {
  const s = scenario('bell', ['wither', 'guard', 'bread', 'bread', 'bread', 'strike']);
  assert.equal(C.act(s, 'play', 2), null);
  assert.equal(C.act(s, 'hold', 0), null);
  C.act(s, 'hold', 5);
  play(s, 'guard');
  assert.equal(s.battle.held, 3);
  assert.equal(C.intent(s).loss, 0);
  for (let i = 0; i < 2; i++) {
    s.battle.hp = 2;
    play(s, 'bread');
    assert.equal(s.battle.hp, 18);
  }
  assert.equal(s.bag.bread, 2);
  assert.equal(C.act(s, 'play', 0), null);
  C.act(s, 'end');
  assert.equal(s.battle.hand[0], 'strike');
  assert.equal(s.battle.hand.length, 6);
  assert.equal(C.act(s, 'hold', 0), null);
  const w = scenario('lord', Array(10).fill('wave'));
  Object.assign(w.slain, { bell: true, gale: true });
  play(w, 'wave');
  assert.equal(w.battle.hand.length, 10);
  assert.equal(w.battle.bellUsed, true);
  C.act(w, 'flee');
  Object.assign(w.made, { observatory: 1, shield: 1, relic: 1 });
  assert.ok(C.engage(w, 'lord'));
  assert.deepEqual(w.relics.sort(), ['chime', 'observatory', 'plume', 'relic', 'shield']);
  assert.deepEqual([w.battle.energy, w.battle.block, w.battle.hand.length, w.battle.hp], [4, 10, 6, 40]);
  assert.equal(C.preview(w, 'strike').cost, 0);
  C.act(w, 'end');
  assert.equal(w.battle.energy, 3);
  assert.equal(w.battle.hand.length, 5);
  assert.equal(C.villageRate(w), 3);
  w.jobs.farmer = 1;
  C.villageTick(w, 8);
  assert.equal(w.bag.grain, 2);
});

test('villagers follow the assigned job, burn and support can finish a fight at turn start', () => {
  for (const guard of [false, true]) {
    const s = scenario('bell', ['assist', 'rally']);
    if (guard) s.jobs.lumber = 1;
    play(s, 'assist');
    play(s, 'rally');
    assert.equal(s.battle.block, 2);
    for (let i = 1; i <= 3; i++) {
      if (i === 3) s.battle.hp = 30;
      C.act(s, 'end');
      assert.equal(s.battle.block, guard ? 4 : 0);
      assert.equal(s.battle.enemy, guard ? 82 : 82 - i * 4);
      assert.deepEqual(roundtrip(s).battle, s.battle);
    }
    assert.deepEqual(s.battle.allies, []);
  }
  const s = scenario('bell', ['ember']);
  s.battle.enemy = 7;
  play(s, 'ember');
  assert.equal(C.act(s, 'end').result, 'win');
  assert.equal(s.bag.echo, 0);
  assert.ok(s.relics.includes('chime'));
});

test('expansion combos, chosen discard retrieval, overheat and invalid targets are atomic', () => {
  const s = scenario('bell', ['boost', 'assemble', 'strike', 'beam', 'meal']);
  play(s, 'boost');
  play(s, 'assemble');
  assert.equal(C.preview(s, 'strike').cost, 0);
  assert.equal(play(s, 'strike').dealt, 13);
  assert.equal(play(s, 'beam').dealt, 21);
  assert.equal(s.battle.energy, 0);
  s.battle.hp = 18;
  play(s, 'meal');
  assert.equal(s.battle.hp, 26);
  assert.equal(s.bag.soup, 3);
  assert.equal(s.battle.hand.length, 2);
  C.act(s, 'end');
  assert.equal(s.battle.boost, 0);
  assert.ok(s.battle.discard.includes('heat'));
  const w = scenario('bell', ['retrieve', 'heat', 'breath'], ['guard', 'smash']);
  const before = structuredClone(w);
  for (const i of [undefined, -1, 2, 0.5]) assert.equal(C.act(w, 'play', 0, i), null);
  assert.equal(C.act(w, 'play', 1), null);
  assert.deepEqual(w, before);
  play(w, 'retrieve', 1);
  assert.deepEqual(w.battle.discard, ['guard', 'retrieve']);
  assert.deepEqual(w.battle.hand, ['heat', 'breath', 'smash']);
  w.dragons = { fire: 4, frost: 4 };
  assert.equal(play(w, 'breath').dealt, 20);
  assert.equal(C.intent(w).loss, 7);
  C.act(w, 'end');
  assert.deepEqual([w.battle.burn, w.battle.enemy, w.battle.hp], [2, 59, 23]);
});

test('calamity intentions, sand, rage, armor piercing, and unblocked status damage', () => {
  const s = scenario('worm', ['sandstorm', 'strike']);
  assert.equal(C.act(s, 'rage'), null);
  play(s, 'sandstorm');
  play(s, 'strike');
  assert.equal(s.battle.rage, 5);
  assert.equal(C.act(s, 'rage').dealt, 20);
  assert.deepEqual([s.battle.rage, s.battle.energy], [0, 1]);
  C.act(s, 'end');
  assert.equal(C.intent(s).hits, 2);
  C.act(s, 'end');
  assert.equal(s.battle.rage, 2);
  C.act(s, 'end');
  assert.ok(['hand','draw','discard'].some(pile => s.battle[pile].includes('dust')));
  const d = scenario('worm', []);
  d.battle.draw.push('dust');
  C.act(d, 'end');
  assert.equal(d.battle.hand.length, 4);
  const w = scenario('titan', []);
  C.act(w, 'end');
  C.act(w, 'end');
  assert.equal(w.battle.armor, 12);
  const a = scenario('titan', ['slice', 'arc']);
  a.battle.armor = 12;
  play(a, 'slice');
  assert.equal(a.battle.armor, 12);
  play(a, 'arc');
  assert.deepEqual([a.battle.armor, a.battle.enemy], [0, 61]);
  const l = scenario('lord', ['guard', 'guard']);
  play(l, 'guard');
  play(l, 'guard');
  assert.equal(C.intent(l).loss, 2);
  l.battle.enemy = 48;
  C.act(l, 'end');
  assert.equal(l.battle.armor, 6);
  assert.equal(l.battle.hp, 28);
  C.act(l, 'end');
  assert.equal(l.battle.hp, 27);
  assert.equal(C.intent(l).damage, 22);
  assert.deepEqual(roundtrip(l).battle, l.battle);
  l.made.relic = 1;
  assert.deepEqual(C.anger(l), { cap: 7, unlocked: true, damage: 26 });
});

test('legacy combat and calamity migration, locked cards and tampered piles', () => {
  const old = game();
  Object.assign(old.made, { shop: 1, grid: 1, relic: 1 });
  old.visited.ruins = 1;
  old.bag.echo = 2;
  old.wins = 3;
  for (const name of ['battles', 'deck', 'relics', 'reward']) delete old[name];
  old.battle = { key: 'bell', hp: 19, enemy: 32, focus: 2, turn: 3, heals: 1,
    ward: 0, decay: 2, dealt: 6, taken: 7 };
  const s = roundtrip(old);
  assert.equal(s.deck.length, 10);
  assert.deepEqual(s.relics, ['relic']);
  assert.deepEqual(s.slain, { worm: true, titan: true, lord: true });
  assert.equal(s.battle.hand.length, 6);
  assert.deepEqual(s.battle.discard, ['wither', 'wither']);
  assert.equal(s.battle.focus, 2);
  assert.equal(s.battle.hp, 19);
  assert.deepEqual(roundtrip(s).battle, s.battle);
  for (const change of [w => w.deck.push('constructor'), w => w.deck.push('nova'),
    w => w.deck.push('heat'), w => w.battle.hand.push('unknown'), w => w.battle.draw.pop(),
    w => w.battle.discard.push('dust'), w => w.battle.rng = -1, w => w.battle.energy = 1.1,
    w => w.battle.held = 99, w => w.battle.rage = 8, w => w.battle.overload = true]) {
    const w = structuredClone(s);
    change(w);
    assert.throws(() => roundtrip(w));
  }
  const vanilla = C.fresh('岛');
  vanilla.deck.push('meal');
  assert.throws(() => roundtrip(vanilla));
  assert.equal(C.canFight(vanilla, 'worm'), false);
});

test('ruins overload needs arrival, not calamity or rage, and reports the full iron gain', () => {
  const s = C.fresh('灰烬', [], 'ruins', 12);
  Object.assign(s.made, { shop: 1, sword: 1, shield: 1 });
  Object.assign(s.bag, { bread: 4, coal: 2 });
  assert.ok(C.scout(s, 'ruins'));
  assert.equal(C.engage(s, 'keeper', true), false);
  advance(s, 60);
  assert.ok(C.engage(s, 'keeper'));
  assert.deepEqual([s.battle.enemy, s.battle.armor], [48, 0]);
  C.act(s, 'flee');
  assert.ok(C.engage(s, 'keeper', true));
  assert.deepEqual([s.battle.enemy, s.battle.armor, s.battle.rage, C.anger(s).unlocked], [48, 44, 0, false]);
  const resumed = roundtrip(s);
  let outcome;
  for (let i = 0; i < 60 && resumed.battle; i++) outcome = step(C, resumed);
  assert.equal(outcome.result, 'win');
  assert.equal(outcome.loot.iron, 14);
  assert.equal(count(resumed, 'iron'), outcome.loot.iron);
  assert.equal(C.engage(resumed, 'keeper', true), false);
});

test('overload heat respects leftover energy, retreat and victory pay only once', () => {
  const s = scenario('lord', []);
  C.act(s, 'flee');
  assert.equal(C.engage(s, 'lord', true), true);
  assert.equal(s.battle.armor, 72);
  assert.equal(C.intent(s).heat, 0);
  s.battle.energy = 0;
  assert.equal(C.intent(s).heat, 4);
  C.act(s, 'end');
  assert.equal(s.battle.hp, 14);
  assert.deepEqual(roundtrip(s).battle, s.battle);
  C.act(s, 'flee');
  assert.equal(C.count(s, 'star'), 0);
  C.engage(s, 'lord', true);
  Object.assign(s.battle, { armor: 0, enemy: 1, rage: 5 });
  assert.deepEqual(C.act(s, 'rage').loot, { heart: 1, star: 2 });
  assert.equal(s.bag.star, 2);
  assert.equal(C.engage(s, 'lord', true), false);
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
  simulate(C, s, ['sword', 'shield', ['bread', 10]]);
  for (let i = 0; i < 3; i++) {
    winBoss(s);
    assert.equal(s.wins, i + 1);
    actuate(s, ['tide', 'astral', 'relic'][i]);
  }
  assert.equal(C.nextCalamity(s), undefined);
  const plain = roundtrip(s);
  delete plain.made.relic;
  assert.equal(C.yieldOf(s, 1).grain, C.yieldOf(plain, 1).grain);
  assert.equal(C.villageRate(s), 1.5);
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
  assert.ok(C.engage(s, 'worm'));
  while (s.battle) C.act(s, 'end');
  assert.equal(s.wins, 0);
  assert.equal(s.bag.sigil, 1);
  winBoss(s);
  assert.equal(s.bag.sigil, 0);
  assert.equal(s.bag.pearl, 1);
  assert.equal(C.canFight(s, 'titan'), false);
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
