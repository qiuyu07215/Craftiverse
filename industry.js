'use strict';
// Village labour, the common shaft and scheduled freight. All clocks use game seconds.
function createIndustry({ byId, names, has, count, available, change }) {
  const jobs = {
    lumber: { name: '伐木工', icon: 'wood', time: 26, output: { wood: 1 } },
    farmer: { name: '农夫', icon: 'grain', time: 24, output: { grain: 2 } },
    mason: { name: '石匠', icon: 'stone', time: 32, output: { stone: 2, sand: 1 }, need: 'pick' },
    miner: { name: '矿工', icon: 'ore', time: 48, output: { ore: 1, coal: 1 }, need: 'stonePick' },
  };
  const sources = { wheel: 256, windmill: 384, steam: 1024, motor: 384 };
  const loads = {
    logger: 4, quarry: 6, mine: 8, mill: 4, smelt: 4, roller: 8, gearworks: 6,
    crush: 12, fan: 4, mixer: 4, deployer: 4, assembly: 8, generator: 16,
  };
  const freight = {
    port: { name: '铜港', time: 60, input: { coal: 2 }, output: { copper: 8, wood: 10 } },
    ridge: { name: '山脊采场', time: 75, input: { coal: 2 }, output: { copper: 4, ore: 14, stone: 24, sand: 12 } },
    ruins: { name: '灰烬熔坊', time: 90, input: { coal: 3, iron: 4 }, output: { copper: 6, sheet: 8, gear: 6, dust: 16 } },
    sky: { name: '云海驿站', time: 120, input: { coal: 4, bread: 2 }, output: { copper: 8, gem: 4, gold: 8, crystal: 16 } },
  };
  function beds(s) {
    return has(s, 'bench') ? 2 + 2 * (s.made.hut || 0) : 0;
  }
  function idle(s) {
    return (s.made.villager || 0) - Object.values(s.jobs).reduce((n, v) => n + v, 0);
  }
  function assign(s, job, delta) {
    if (typeof job !== 'string' || !Object.hasOwn(jobs, job) || !has(s, jobs[job].need) || !Number.isInteger(delta) ||
        delta > idle(s) || delta + (s.jobs[job] || 0) < 0) return false;
    s.jobs[job] = (s.jobs[job] || 0) + delta;
    return true;
  }
  function villageRate(s) {
    return (has(s, 'observatory') ? 2 : 1) * (has(s, 'relic') ? 1.5 : 1);
  }
  function villageTick(s, dt) {
    if (!s.made.villager) return;
    const elapsed = dt * villageRate(s);
    for (const key in s.jobs) {
      if (!s.jobs[key]) continue;
      const { time, output } = jobs[key];
      const t = (s.labor[key] || 0) + elapsed * s.jobs[key];
      const batches = Math.floor(t / time);
      if (batches) change(s, output, batches);
      s.labor[key] = t % time;
    }
  }
  function running(s, id) {
    return s.off[id] ? 0 : (s.made[id] || 0) - (s.standby[id] || 0);
  }
  function setRunning(s, id, number) {
    if (!Object.hasOwn(byId, id) || byId[id].type !== 'machine' || !s.made[id] ||
        !Number.isInteger(number) || number < 0 || number > s.made[id]) return false;
    s.off[id] = !number;
    if (number) s.standby[id] = s.made[id] - number;
    return true;
  }
  function maxRpm(s) {
    return has(s, 'motor') || has(s, 'lathe') ? 64 : has(s, 'steam') ? 32 : has(s, 'windmill') ? 16 : 8;
  }
  function setRpm(s, rpm) {
    if (![8, 16, 32, 64].includes(rpm) || rpm > maxRpm(s)) return false;
    s.rpm = rpm;
    return true;
  }
  // Fuel is bought before an engine supplies its first tick. Each unit keeps
  // its paid time when paused. A newly built unit never shares another's fuel.
  function supplied(s, id, dt = 0) {
    const n = running(s, id);
    if (!n || !s.fuel[id]) return n;
    const { time, input } = byId[id];
    const stock = available(s, input);
    let paid = 0, active = 0;
    for (let i = 0; i < n; i++) {
      let left = s.fuel[id][i] || 0;
      if (left <= 0) {
        if (paid >= stock) continue;
        left = time;
        paid++;
      }
      active++;
      if (dt) s.fuel[id][i] = Math.max(0, left - dt);
    }
    if (dt && paid) change(s, input, -paid);
    return active;
  }
  function shaftTick(s, dt) {
    let load = 0, cap = 0;
    for (const k in loads) load += loads[k] * running(s, k);
    for (const k in sources) cap += sources[k] * supplied(s, k, dt);
    return [load * s.rpm, cap];
  }
  function stress(s) {
    return shaftTick(s, 0);
  }
  function sourceInfo(s, id) {
    const active = supplied(s, id), n = running(s, id);
    const { input, time } = byId[id];
    const key = Object.keys(input)[0];
    let status = !n ? '已暂停' : '';
    if (active < n) {
      const why = count(s, key) >= input[key] ? '已保留' : '缺少';
      status = (active ? active + '/' + n + ' 台供能 · ' : '') + why + names[key];
    }
    const paid = key ? s.fuel[id].slice(0, n).filter((v) => v > 0) : [];
    return {
      input, output: {}, period: time, status, active, capacity: active * sources[id],
      nextCharge: paid.length ? Math.min(...paid) : 0,
    };
  }
  function routeOpen(s, key) {
    return typeof key === 'string' && Object.hasOwn(freight, key) && (key === 'port' || !!s.visited[key]);
  }
  function setRoute(s, key) {
    if (!has(s, 'train') || !routeOpen(s, key)) return false;
    s.route = key;
    return true;
  }
  function cargo(key, doubled, units = 1) {
    const out = freight[key].output;
    if (!doubled && units === 1) return out;
    return Object.fromEntries(Object.entries(out).map(([id, amt]) => [id, amt * (doubled ? 2 : 1) * units]));
  }
  function railInfo(s, key = s.route) {
    const trip = s.convoy;
    const line = freight[key];
    const missing = Object.keys(line.input).find((id) => count(s, id) - (s.reserve[id] || 0) < line.input[id]);
    const short = missing && (count(s, missing) >= line.input[missing] ? '已保留' : '缺少') + names[missing];
    return {
      input: line.input, output: cargo(key, has(s, 'relay')),
      onboard: trip ? cargo(trip.key, trip.doubled, trip.units) : null,
      period: line.time / (has(s, 'observatory') ? 2 : 1),
      status: !running(s, 'train') && s.made.train ? '已暂停' : trip ? '运输中' : (short || '待发车'),
    };
  }
  function railTick(s, dt) {
    const n = running(s, 'train');
    if (!n) return;
    if (!s.convoy) {
      const route = freight[s.route];
      const units = Math.min(n, available(s, route.input));
      if (!units) return;
      change(s, route.input, -units);
      const time = route.time / (has(s, 'observatory') ? 2 : 1);
      s.convoy = { key: s.route, units, time, left: time, doubled: has(s, 'relay') };
    }
    const t = s.convoy;
    t.left -= dt;
    if (t.left <= 0) {
      change(s, cargo(t.key, t.doubled), t.units);
      s.deliveries += t.units;
      s.convoy = null;
    }
  }
  function initIndustry() {
    return {
      jobs: {}, labor: {}, fuel: { steam: [], motor: [] }, standby: {},
      route: 'port', convoy: null, deliveries: 0,
    };
  }
  function readIndustry(s, raw, check) {
    for (const [key, num] of Object.entries(raw.jobs || {}))
      if (!assign(s, key, num)) throw Error('村民分工异常');
    if ((s.made.villager || 0) > beds(s)) throw Error('住处不足');
    for (const [key, time] of Object.entries(raw.labor || {})) {
      if (!Object.hasOwn(jobs, key)) throw Error('未知工种');
      s.labor[key] = check(time, jobs[key].time);
    }
    for (const [key, num] of Object.entries(raw.standby || {})) {
      if (!Object.hasOwn(byId, key) || byId[key].type !== 'machine' || !s.made[key]) throw Error('待机数据异常');
      s.standby[key] = check(num, s.made[key] - 1, true);
    }
    for (const id of ['steam', 'motor']) {
      const fuel = raw.fuel?.[id] ?? [];
      if (!Array.isArray(fuel) || fuel.length > (s.made[id] || 0)) throw Error('燃料数据异常');
      s.fuel[id] = fuel.map((v) => check(v, byId[id].time));
    }
    if (raw.route && raw.route !== 'port' && !setRoute(s, raw.route)) throw Error('线路尚未开通');
    s.deliveries = check(raw.deliveries ?? 0, 1e15, true);
    if (raw.convoy) {
      const { key, units, time, left, doubled } = raw.convoy;
      if (!has(s, 'train') || typeof key !== 'string' || !routeOpen(s, key) || units < 1 ||
          (doubled && !has(s, 'relay')) || !(time === freight[key].time ||
          (has(s, 'observatory') && time === freight[key].time / 2))) throw Error('车次异常');
      s.convoy = { key, units: check(units, s.made.train, true), time, left: check(left, time), doubled: !!doubled };
    }
  }
  return {
    jobs, beds, idle, assign, villageRate, villageTick, sources, loads, running, setRunning, maxRpm, setRpm,
    stress, shaftTick, sourceInfo, freight, routeOpen, setRoute, railInfo, railTick, initIndustry, readIndustry,
  };
}
if (typeof module !== 'undefined') module.exports = createIndustry;
