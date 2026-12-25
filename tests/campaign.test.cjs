const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../engine');
const { simulate } = require('./journey.cjs');

const fresh = (seed = 3703, mods = []) => C.fresh('群岛', mods, 'test-island', seed);
const copy = (s) => C.load(JSON.parse(JSON.stringify(s)));
const line = (s, id) => C.line(s, C.byId[id]);
const encounter = (s) => {
  const f = s.battle, incoming = C.intent(s).damage;
  if (incoming >= 12) return 'guard';
  if (f.hp <= 23 && f.heals && incoming < 6) return 'heal';
  return f.focus >= 2 ? 'smash' : 'attack';
};

test('harvesting is a persistent local shuffle with an honest preview and progressively better tools', () => {
  let s = fresh();
  const preview = C.harvest(s, 0);
  assert.equal(preview.left, 3);
  assert.deepEqual(C.gather(s, 0), {});
  C.gather(s, 1);
  const state = JSON.stringify(s);
  for (let j = 0; j < 20; j++) assert.deepEqual(C.yieldOf(s, 0), preview.drop);
  assert.equal(JSON.stringify(s), state);
  s = copy(s);
  assert.equal(C.harvest(s, 0).left, 2);
  assert.deepEqual(C.gather(s, 0), {});
  assert.deepEqual(C.gather(s, 0), preview.drop);
  assert.equal(C.harvest(s, 1).left, 2);
  const different = new Set();
  for (let seed = 0; seed < 16; seed++) {
    const a = fresh(seed);
    a.made.stonePick = 1;
    const samples = [];
    for (const _ of C.areas[4][7]) {
      const { drop, left } = C.harvest(a, 4);
      samples.push(drop);
      for (let i = 0; i < left - 1; i++) assert.deepEqual(C.gather(a, 4), {});
      assert.deepEqual(C.gather(a, 4), drop);
    }
    assert.equal(a.bag.ore, 8);
    assert.equal(a.bag.coal, 7);
    different.add(JSON.stringify(samples));
  }
  assert.ok(different.size > 5);
  Object.assign(s.made, { pick: 1, axe: 1, sickle: 1 });
  assert.equal(C.harvest(s, 0).left, 1);
  assert.equal(C.harvest(s, 1).left, 1);
  assert.equal(C.harvest(s, 2).left, 4);
  s.made.stonePick = 1;
  assert.equal(C.harvest(s, 2).left, 2);
  assert.equal(C.harvest(s, 4).left, 3);
  s.made.ironPick = 1;
  assert.equal(C.harvest(s, 4).left, 2);
  s.made.gemPick = 1;
  assert.equal(C.harvest(s, 4).left, 1);
});

test('pack sites supply distinctive usable loot only with the corresponding expansion enabled', () => {
  const all = Object.keys(C.packs);
  for (const [j, [, resource, need, , mod]] of C.areas.entries()) {
    if (!mod) continue;
    const locked = fresh(444, all.filter((k) => k !== mod)), active = fresh(444, [mod]);
    if (need) active.made[need] = locked.made[need] = 1;
    const old = JSON.stringify(locked);
    for (let i = 0; i < 60; i++) {
      C.gather(locked, j);
      C.gather(active, j);
    }
    assert.equal(JSON.stringify(locked), old);
    assert.ok(C.count(active, resource), mod);
    assert.ok(C.recipes.some((r) => r.pack === mod && (r.cost[resource] || r.input?.[resource])), mod);
  }
});

test('villagers work before the first wheel, obey housing and keep progress after reassignment', () => {
  let s = fresh();
  simulate(C, s, ['bench', ['villager', 2]]);
  assert.equal(C.beds(s), 2);
  assert.equal(C.idle(s), 0);
  assert.equal(C.assign(s, 'farmer', 1), false);
  assert.equal(C.assign(s, 'lumber', -1), true);
  assert.equal(C.assign(s, 'miner', 1), false);
  assert.equal(C.assign(s, 'farmer', 1), true);
  const grain = C.count(s, 'grain'), wood = C.count(s, 'wood');
  C.advance(s, 12);
  assert.ok(C.assign(s, 'lumber', -1));
  C.advance(s, 12);
  assert.equal(s.bag.grain, grain + 2);
  assert.equal(C.count(s, 'wood'), wood);
  s = copy(s);
  assert.ok(C.assign(s, 'lumber', 1));
  C.advance(s, 14);
  assert.equal(s.bag.wood, wood + 1);
  simulate(C, s, ['pick', 'stonePick', ['bread', 4], ['plank', 2]]);
  assert.equal(C.make(s, 'villager'), false);
  simulate(C, s, ['hut', ['villager', 2]]);
  assert.equal(C.beds(s), 4);
  assert.ok(C.assign(s, 'lumber', -2));
  for (const key of ['mason', 'miner']) assert.ok(C.assign(s, key, 1));
  const start = { ...s.bag };
  C.advance(s, 96);
  assert.equal(s.bag.stone, (start.stone || 0) + 6);
  assert.equal(s.bag.sand, (start.sand || 0) + 3);
  assert.equal(s.bag.ore, (start.ore || 0) + 2);
  assert.equal(s.bag.coal, (start.coal || 0) + 2);
  assert.equal(C.has(s, 'wheel'), false);
  assert.equal(C.make(s, 'mine'), false);
});

test('128 machines per kind, counted active units, stackable shaft sources and overload recovery', () => {
  let s = fresh();
  simulate(C, s, ['wheel']);
  Object.assign(s.bag, { plank: 10000, grain: 10000, gear: 10000, iron: 10000 });
  assert.ok(C.make(s, 'windmill', 3));
  assert.deepEqual(C.stress(s), [0, 1408]);
  assert.ok(C.setRpm(s, 16));
  assert.equal(C.setRpm(s, 32), false);
  assert.ok(C.make(s, 'logger', 128));
  const state = JSON.stringify(s);
  assert.equal(C.make(s, 'logger'), false);
  for (const n of [-1, 1.2, 129, NaN, Infinity]) assert.equal(C.setRunning(s, 'logger', n), false);
  assert.equal(JSON.stringify(s), state);
  assert.match(line(s, 'logger').status, /过载/);
  C.advance(s, 12);
  assert.equal(s.work.logger || 0, 0);
  const wood = C.count(s, 'wood');
  assert.ok(C.setRunning(s, 'logger', 22));
  assert.deepEqual(C.stress(s), [1408, 1408]);
  s = copy(s);
  assert.equal(C.running(s, 'logger'), 22);
  C.advance(s, 12);
  assert.equal(s.bag.wood, wood + 44);
  assert.ok(C.setRunning(s, 'windmill', 2));
  assert.match(line(s, 'logger').status, /过载/);
  assert.ok(C.setRunning(s, 'logger', 0));
  assert.deepEqual(C.stress(s), [0, 1024]);
});

test('steam prepays per active engine, stops on empty or reserved fuel and keeps unused seconds', () => {
  let s = fresh();
  s.made.steam = 2;
  s.bag.coal = 3;
  s.reserve.coal = 2;
  for (let i = 0; i < 10; i++) assert.deepEqual(C.stress(s), [0, 1024]);
  assert.equal(s.bag.coal, 3);
  assert.equal(line(s, 'steam').active, 1);
  C.advance(s, 12);
  assert.equal(s.bag.coal, 2);
  assert.equal(line(s, 'steam').nextCharge, 18);
  s = copy(s);
  C.setRunning(s, 'steam', 0);
  C.advance(s, 300);
  assert.deepEqual(C.stress(s), [0, 0]);
  assert.equal(s.fuel.steam[0], 18);
  C.setRunning(s, 'steam', 2);
  C.advance(s, 18);
  assert.match(line(s, 'steam').status, /保留/);
  assert.deepEqual(C.stress(s), [0, 0]);
  assert.equal(s.bag.coal, 2);
  s.reserve.coal = 0;
  assert.deepEqual(C.stress(s), [0, 2048]);
  C.advance(s, 30);
  assert.equal(s.bag.coal, 0);
  assert.deepEqual(C.stress(s), [0, 0]);
  assert.match(line(s, 'steam').status, /缺少煤炭/);
});

test('electrical conversion works both ways and a closed loop always runs down even with bonuses', () => {
  const s = fresh();
  Object.assign(s.made, { wheel: 1, generator: 2, beacon: 1 });
  s.buff.soup = 60;
  C.advance(s, 12);
  assert.equal(s.bag.rf, 48);
  s.off.wheel = true;
  C.advance(s, 12);
  assert.equal(s.bag.rf, 48);
  Object.assign(s.made, { motor: 1, generator: 3 });
  assert.deepEqual(C.ratedPower(s), { supply: 6, demand: 8 });
  assert.deepEqual(C.stress(s), [384, 384]);
  s.reserve.rf = 9;
  assert.match(line(s, 'motor').status, /保留/);
  s.reserve.rf = 8;
  C.advance(s, 5);
  assert.equal(s.bag.rf, 32);
  assert.deepEqual(C.stress(s), [384, 0]);
  C.advance(s, 200);
  assert.equal(s.bag.rf, 32);
  for (const rpm of [8, 16, 32, 64]) {
    const t = fresh(10, ['farm', 'ice']);
    Object.assign(t.made, { generator: 3, motor: rpm / 8, beacon: 1, spire: 1 });
    t.buff.soup = 60;
    assert.ok(C.setRpm(t, rpm));
    t.bag.rf = 2000;
    const { supply, demand } = C.ratedPower(t);
    assert.ok(demand > supply);
    C.advance(t, 1800);
    assert.ok(C.count(t, 'rf') < 40, 'residual RF ' + t.bag.rf);
    assert.equal(C.stress(t)[1], 0);
  }
});

test('new tiers replace slow early production with faster but power-dependent lines', () => {
  const s = fresh(98, ['mek']);
  simulate(C, s, ['wheel', 'mine', 'smelt']);
  for (const k of ['excavator', 'arc', 'enrich', 'wind']) assert.ok(!C.unlocked(s, C.byId[k]));
  assert.equal(C.maxRpm(s), 8);
  const compare = (id, item) => {
    const { output, period } = line(s, id);
    return output[item] / period;
  };
  const mining = compare('mine', 'ore'), smelting = compare('smelt', 'iron');
  assert.equal(mining, 2 / 32);
  assert.equal(smelting, 2 / 30);
  simulate(C, s, ['windmill', 'steam']);
  assert.equal(C.maxRpm(s), 32);
  assert.ok(C.setRpm(s, 32));
  assert.equal(compare('mine', 'ore'), mining * 4);
  assert.equal(compare('smelt', 'iron'), smelting * 4);
  assert.ok(C.setRpm(s, 8));
  simulate(C, s, ['generator', 'excavator', 'arc', 'enrich']);
  assert.ok(C.count(s, 'osmium') >= 0 && s.gathered.osmium > 0);
  assert.equal(C.unlocked(s, C.byId.wind), false);
  assert.ok(compare('excavator', 'ore') > 4 * mining);
  assert.ok(compare('arc', 'iron') > 4 * smelting);
  // Only generator RF can run the new miner. No manual RF or bonus stock.
  for (const k of ['roller', 'mine', 'smelt', 'arc', 'enrich']) C.setRunning(s, k, 0);
  s.reserve.rf = C.count(s, 'rf');
  const ore = C.count(s, 'ore');
  C.advance(s, 12);
  assert.equal(C.count(s, 'ore'), ore);
  C.advance(s, 14);
  assert.equal(C.count(s, 'ore'), ore + 6);
  C.setRunning(s, 'generator', 0);
  s.reserve.rf = s.bag.rf;
  C.advance(s, 14);
  assert.equal(C.count(s, 'ore'), ore + 6);
  assert.match(line(s, 'excavator').status, /保留/);
});

test('trains protect reserves, pay on departure and keep route, load and schedule in transit', () => {
  let s = fresh(444, ['create']);
  s.made.train = 3;
  s.made.pick = 1;
  s.bag.coal = 8;
  s.reserve.coal = 4;
  assert.equal(C.setRoute(s, 'ridge'), false);
  assert.equal(C.setRoute(s, 'constructor'), false);
  C.advance(s, 25);
  assert.equal(s.bag.coal, 4);
  assert.equal(s.convoy.units, 2);
  assert.equal(C.count(s, 'copper'), 0);
  s.made.relay = 1;
  s.visited.ridge = 1;
  assert.ok(C.setRoute(s, 'ridge'));
  assert.deepEqual(C.railInfo(s).onboard, { copper: 16, wood: 20 });
  C.setRunning(s, 'train', 0);
  s = copy(s);
  C.advance(s, 400);
  assert.equal(s.convoy.left, 35);
  C.setRunning(s, 'train', 1);
  C.advance(s, 35);
  assert.equal(s.bag.copper, 16);
  assert.equal(s.bag.wood, 20);
  assert.equal(s.deliveries, 2);
  assert.match(line(s, 'train').status, /保留/);
  s.reserve.coal = 0;
  C.advance(s, 1);
  assert.equal(s.convoy.key, 'ridge');
  assert.equal(s.convoy.units, 1);
  assert.deepEqual(C.railInfo(s).onboard, { copper: 8, ore: 28, stone: 48, sand: 24 });
  C.advance(s, 74);
  assert.equal(s.bag.copper, 24);
  assert.equal(s.bag.coal, 2);
  assert.equal(s.bag.ore, 28);
  assert.equal(s.deliveries, 3);
  assert.equal(C.speed(s), 1);
});

test('expedition rewards wait through offline time, support retreat and never pay twice', () => {
  let s = fresh();
  assert.equal(C.scout(s, 'ridge'), false);
  assert.equal(C.scout(s, 'constructor'), false);
  simulate(C, s, ['pick', 'bread']);
  assert.equal(C.scout(s, 'ridge'), true);
  assert.equal(C.scout(s, 'ridge'), false);
  C.advance(s, 29);
  assert.equal(C.settle(s), null);
  assert.equal(C.engage(s, 'crab'), false);
  s = copy(s);
  C.advance(s, 600);
  assert.ok(!s.visited.ridge);
  const safe = C.tripLoot(s);
  assert.ok(C.engage(s, 'crab'));
  assert.equal(C.settle(s), null);
  assert.equal(C.act(s, 'smash'), null);
  assert.equal(C.act(s, 'heal'), null);
  assert.equal(C.act(s, 'flee').result, 'flee');
  const before = C.count(s, 'coal');
  assert.deepEqual(C.settle(s), safe);
  assert.equal(C.count(s, 'coal'), before + safe.coal);
  assert.equal(s.visited.ridge, 1);
  assert.equal(C.settle(s), null);
  assert.equal(C.engage(s, 'crab'), false);
  assert.equal(C.routeOpen(s, 'ridge'), true);
});

test('base-only expeditions, guardian bonuses, defeat, mid-fight saves, two bosses and reward building', () => {
  let s = fresh();
  simulate(C, s, ['portal', 'sword', 'shield', 'blade', ['bread', 16], ['glass', 4]]);
  for (const key of ['ridge', 'ruins', 'sky']) {
    assert.ok(C.scout(s, key));
    C.advance(s, C.regions[key].time);
    const expected = C.tripLoot(s, true);
    assert.ok(C.engage(s, C.regions[key].foe));
    for (let i = 0; s.battle && i < 50; i++) {
      const turn = C.act(s, encounter(s));
      if (turn.result !== 'continue') assert.deepEqual(turn, { result: 'win', loot: expected });
    }
    assert.equal(s.visited[key], 1);
    assert.ok(C.routeOpen(s, key));
  }
  for (const [key, token, trophy] of [['bell', 'echo', 'chime'], ['gale', 'lens', 'plume']]) {
    assert.equal(s.bag[token], 2);
    assert.ok(C.engage(s, key));
    let lost;
    for (let i = 0; s.battle && i < 30; i++) lost = C.act(s, 'attack');
    assert.equal(lost.result, 'lose');
    assert.equal(s.bag[token], 2);
    assert.ok(C.engage(s, key));
    let changesPhase = false;
    for (let i = 0; s.battle && i < 50; i++) {
      const before = structuredClone(s.battle);
      s = copy(s);
      if (i === 3) C.advance(s, 60);
      assert.deepEqual(s.battle, before);
      changesPhase ||= C.intent(s).enraged;
      C.act(s, encounter(s));
    }
    assert.equal(changesPhase, true);
    assert.equal(s.slain[key], true);
    assert.equal(s.bag[token], 0);
    assert.equal(s.bag[trophy], 1);
    assert.equal(C.engage(s, key), false);
    assert.equal(C.act(s, 'attack'), null);
    assert.equal(s.wins, 0);
  }
  simulate(C, s, ['observatory']);
  assert.equal(C.railInfo(s, 'port').period, 30);
  assert.ok(C.scout(s, 'ridge'));
  assert.equal(s.trip.time, 15);
  assert.equal(copy(s).made.observatory, 1);
});

test('production forecast and offline stepping agree through train, fuel and village boundaries', () => {
  let s = fresh();
  simulate(C, s, ['villager', 'train', 'motor', 'mine', 'arc', 'bread']);
  assert.ok(C.scout(s, 'ridge'));
  s.bag.coal = 8;
  s.bag.rf = 240;
  C.advance(s, 6.5);
  const before = JSON.stringify(s);
  const changes = C.forecast(s);
  assert.equal(JSON.stringify(s), before);
  const online = copy(s);
  for (let i = 0; i < 240; i++) C.tick(online);
  s = copy(s);
  C.advance(s, 60);
  assert.deepEqual(s, online);
  for (const [k, diff, stock] of changes) {
    assert.equal(C.count(s, k), stock);
    assert.equal(stock - C.count(JSON.parse(before), k), diff);
  }
  assert.ok(s.trip && !s.trip.left);
});

test('all 47 machine types at 128 units survive four hours, chunked updates and a save round trip', () => {
  const s = fresh(842, Object.keys(C.packs));
  // Deliberately oversupply the warehouse to exercise every active line at scale.
  for (const id in C.names) s.bag[id] = 2e7;
  for (const r of C.recipes) if (r.type !== 'item') s.made[r.id] = r.type === 'machine' ? r.max : 1;
  s.made.villager = 12;
  s.made.hut = 5;
  s.jobs = { lumber: 3, mason: 3, miner: 3, farmer: 3 };
  s.visited = { ridge: 1, ruins: 1, sky: 1 };
  s.rich = s.quad = true;
  s.dragons = { fire: 4, frost: 4 };
  s.stock = { id: 'plank', n: 128 };
  assert.equal(C.machines.reduce((n, r) => n + s.made[r.id], 0), 6016);
  assert.ok(C.setRoute(s, 'sky') && C.setRpm(s, 16) && C.scout(s, 'ruins'));
  const offline = copy(s), online = copy(s);
  C.advance(offline, 99999);
  for (let i = 0; i < 240; i++) C.advance(online, 60);
  assert.deepEqual(offline, online);
  assert.deepEqual(copy(offline), offline);
  assert.equal(offline.played, 14400);
  assert.equal(offline.trip.left, 0);
  assert.equal(offline.deliveries, 30720);
  assert.deepEqual(C.stress(offline), [180224, 212992]);
  assert.ok(Object.values(offline.bag).every(n => Number.isInteger(n) && n >= 0));
});

test('guard clears decay, the dragon restores one ward on phase change, and all turns can reload', () => {
  const s = fresh();
  Object.assign(s.made, { shield: 1, blade: 1, grid: 1, shop: 1, portal: 1 });
  Object.assign(s.bag, { echo: 2, lens: 2 });
  Object.assign(s.visited, { ruins: 1, sky: 1 });
  assert.ok(C.engage(s, 'bell'));
  C.act(s, 'attack');
  C.act(s, 'attack');
  assert.equal(s.battle.decay, 1);
  assert.equal(C.intent(s).damage, 19);
  assert.equal(C.act(s, 'guard').taken, 0);
  assert.equal(s.battle.decay, 0);
  C.act(s, 'flee');
  assert.ok(C.engage(s, 'gale'));
  assert.equal(C.act(s, 'attack').dealt, 1);
  C.act(s, 'guard');
  assert.equal(C.act(s, 'smash').dealt, 21);
  assert.equal(s.battle.ward, 1);
  C.act(s, 'flee');
  // An unusually cautious player can chip through half the HP without ever
  // breaking a barrier. This must not produce an out-of-range saved state.
  assert.ok(C.engage(s, 'gale'));
  for (let i = 0; i < 216; i++) {
    C.act(s, C.intent(s).damage ? 'guard' : 'attack');
    assert.deepEqual(copy(s).battle, s.battle);
  }
  assert.ok(C.intent(s).enraged);
  assert.equal(s.battle.ward, 2);
});

test('old version 1 saves migrate once without moving inventories, reservations, orders or work', () => {
  const old = fresh(123, ['create', 'ae']);
  for (const k of ['rules', 'seed', 'dig', 'gathered', 'labor', 'jobs', 'fuel', 'standby', 'route', 'visited',
    'trips', 'deliveries', 'slain', 'trip', 'convoy', 'battle']) delete old[k];
  const early = copy({ ...old, rpm: 64 });
  assert.equal(early.rpm, 8);
  assert.equal(C.stage(early), 0);
  for (const id of ['bench', 'pick', 'kiln', 'shop', 'ironPick', 'grid', 'portal', 'beacon',
    'city', 'train', 'network', 'cpu', 'provider', 'drive', 'bus']) old.made[id] = 1;
  Object.assign(old.made, { mine: 8, logger: 8, smelt: 8, quarry: 8 });
  old.off.logger = true;
  old.work.mine = 0.75;
  old.bag = { coal: 14, iron: 70, dust: 5, chip: 1 };
  old.reserve = { iron: 2 };
  old.stock = { id: 'plank', n: 16 };
  old.orders = [{ id: 'chip', left: 2, t: 0.5 }];
  old.rpm = 64;
  const s = copy(old);
  assert.deepEqual(s.bag, old.bag);
  assert.deepEqual(s.stock, old.stock);
  assert.deepEqual(s.reserve, old.reserve);
  assert.deepEqual(s.orders, old.orders);
  assert.equal(s.work.mine, 0.75);
  assert.equal(s.off.logger, true);
  assert.equal(s.off.train, true);
  assert.equal(s.off.steam, true);
  assert.equal(C.stage(s), C.stages.length - 1);
  const [load, capacity] = C.stress(s);
  assert.ok(load <= capacity);
  assert.deepEqual(copy(s), s);
});

test('reject invalid progress, fuel, village, freight, route, combat and exploration fields', () => {
  const s = fresh();
  const invalid = [
    { rules: 99 }, { seed: -1 }, { dig: { wood: 3 } }, { gathered: { zinc: 1 } },
    { jobs: { lumber: 1 } }, { jobs: { farmer: -2 } }, { fuel: { steam: [1] } },
    { made: { steam: 1 }, fuel: { steam: [31] } }, { made: { mine: 129 } },
    { made: { mine: 1 }, standby: { mine: 2 } }, { route: 'sky' }, { rpm: 32 },
    { convoy: { key: 'port', units: 1, time: 60, left: 30 } }, { visited: { sky: 1 } },
    { trip: { key: 'ridge', time: 30, left: 2, event: 0 } }, { battle: { key: 'gale', enemy: 1 } },
    { slain: { gale: true } },
  ];
  for (const bad of invalid) assert.throws(() => C.load({ ...s, ...bad }), JSON.stringify(bad));
});
