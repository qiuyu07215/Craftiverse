// A shared playbook for pure simulation and browser button runs. The generator
// only reads state. The caller implements every action and advances the clock.
function* journey(C, s, plan) {
  const has = (k) => C.has(s, k);
  const count = (k) => C.count(s, k);
  const factory = { sheet: 'roller', copper: 'train', rotor: 'lathe' };
  function* stock(k, n) {
    if (count(k) >= n) return;
    const maker = factory[k];
    if (maker) {
      if (!has(maker)) yield* craft(maker);
      for (let tries = 0; count(k) < n && tries < 12; tries++) {
        const short = n - count(k);
        if (k === 'sheet') yield* stock('iron', short);
        if (k === 'copper') yield* stock('coal', 2 * Math.ceil(short / 8));
        if (k === 'rotor') {
          yield* stock('copper', short * 2);
          yield* stock('gear', short);
          yield* stock('sheet', short * 2);
        }
        const line = C.line(s, C.byId[maker]);
        if (line.status === '应力过载') yield* craft('windmill');
        else yield Math.ceil((short / line.output[k]) * line.period);
      }
      if (count(k) < n) throw Error('Factory stalled at ' + k + ' ' + JSON.stringify(s));
      return;
    }
    if (C.byId[k]?.type === 'item') {
      yield* craft(k, Math.ceil((n - count(k)) / C.byId[k].n));
      return;
    }
    const i = C.areas.findIndex((a) => a[1] === k || (k === 'coal' && a[1] === 'ore') ||
      (k === 'gold' && a[1] === 'gem'));
    if (i < 0) throw Error('No manual source for ' + k);
    const need = C.areas[i][2];
    if (!has(need)) yield* craft(need);
    for (let j = 0; j < 5000 && count(k) < n; j++) yield 'gather:' + i;
    if (count(k) < n) throw Error('Gathering stalled at ' + k);
  }
  function* craft(id, n = 1) {
    const r = C.byId[id];
    for (const need of r.need) if (!has(need)) yield* craft(need);
    for (let tries = 0; tries < 12 && C.craftable(s, r) < n; tries++)
      for (const [k, amount] of Object.entries(r.cost)) yield* stock(k, amount * n);
    if (C.craftable(s, r) < n) throw Error('Stalled at ' + id + ' ×' + n + ' ' + JSON.stringify(s));
    for (let j = 0; j < n; j++) yield 'make:' + id;
  }
  for (const step of plan) {
    if (typeof step === 'number' || typeof step === 'string' && step.includes(':')) yield step;
    else if (Array.isArray(step)) yield* craft(...step);
    else yield* craft(step);
  }
}
const opening = [
  'bench', 'pick', 'axe', 'stonePick', 'sickle', 'villager', 'kiln', 'shop', 'ironPick',
  'wheel', ['windmill', 2], 'logger', ['quarry', 2], ['mine', 3], 'mill', ['smelt', 3], 'roller',
  'tab:factory', 'rpm:16', 'tab:craft', 150, 'steam', 'gearworks', ['windmill', 4], 'grid',
  ['generator', 4], 'redMine', 'deep', 'glassworks', 'press', 'brickworks', 'train', 120,
  'gemPick', 'lathe', 600, 'portal', 'starMine', 180, 'fusion',
];
function simulate(C, s, plan) {
  const stats = { clicks: 0, taps: 0, seconds: 0, changes: [] };
  for (const command of journey(C, s, plan)) {
    if (typeof command === 'number') {
      C.advance(s, command);
      stats.seconds += command;
      continue;
    }
    const [action, k] = command.split(':');
    const old = C.stage(s);
    if (action === 'gather') {
      C.gather(s, Number(k));
      stats.taps++;
    } else if (action === 'make') {
      if (!C.make(s, k)) throw Error(command);
    } else if (action === 'rpm') {
      if (!C.setRpm(s, Number(k))) throw Error(command);
    } else if (action !== 'tab') throw Error(command);
    stats.clicks++;
    if (old !== C.stage(s)) stats.changes.push([C.stage(s), stats.seconds, stats.clicks]);
  }
  return stats;
}
module.exports = { journey, opening, simulate };
