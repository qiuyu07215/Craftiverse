// Deterministic fixtures, no implicit equipment or post-victory relics.
const assert = require('node:assert/strict');
const C = require('../engine');
const { step } = require('./strategy.cjs');
const cases = [
  ['crab', [], [], []],
  ['keeper', ['shop', 'sword', 'kiln', 'wheel'], ['ember', 'wave', 'charge'], []],
  ['lord', ['shop', 'sword', 'shield', 'kiln', 'wheel', 'grid', 'tide', 'astral'],
    ['ember', 'wave', 'charge', 'meal', 'sandstorm'], ['calamity', 'farm']],
];
function simulate([key, made, extras, mods], seed, food, overload) {
  const s = C.fresh('演练', mods, 'trial', seed);
  for (const id of made) s.made[id] = 1;
  s.made.pick = 1;
  s.deck.push(...extras);
  const foe = C.foes[key];
  if (foe.zone) s.trip = { key: foe.zone, time: C.regions[foe.zone].time, left: 0, event: 0 };
  else Object.assign(s.slain, { worm: true, titan: true });
  if (food) Object.assign(s.bag, { bread: 2, soup: 2 });
  assert.ok(C.engage(s, key, overload));
  let damage = 0, turns = 0, heals = 0, result;
  for (let n = 0; s.battle && n < 200; n++) {
    const f = s.battle, before = f.hp;
    turns = f.turn + 1;
    result = step(C, s).result;
    if (f.hp > before) heals++;
    damage += Math.max(0, before - f.hp);
  }
  assert.ok(!s.battle);
  return { win: result === 'win', damage, turns, heals };
}
for (const scenario of cases) for (const overload of C.foes[scenario[0]].overload ? [false, true] : [false]) {
  const key = scenario[0];
  const runs = Array.from({ length: 1024 }, (_, seed) => simulate(scenario, seed, true, overload));
  const won = runs.filter(r => r.win);
  if (key === 'crab' || key === 'keeper')
    assert.ok(runs.every(r => r.turns >= 2), key + ' fell on the opening turn');
  if (key === 'crab') {
    assert.ok(runs.every(r => r.win && r.turns <= 3 && r.damage <= 8));
    assert.ok(runs.some(r => r.damage > 0) && runs.some(r => !r.damage), 'guarding should matter');
  }
  if (key === 'keeper' && !overload) assert.ok(runs.every(r => r.win && r.damage <= 15));
  const hist = {};
  for (const r of won) hist[r.turns] = (hist[r.turns] || 0) + 1;
  const mean = k => +(won.reduce((n,r) => n + r[k], 0) / won.length).toFixed(2);
  console.log(key, overload ? 'overload' : 'normal', { wins: won.length, turns: mean('turns'), hist, damage: mean('damage'),
    maxDamage: Math.max(...won.map(r => r.damage)), healed: won.filter(r => r.heals).length });
  if (key === 'lord') console.log('lord without supplies', runs.filter((_,i) => simulate(scenario, i, false, overload).win).length);
}
