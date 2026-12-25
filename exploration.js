'use strict';
// Expeditions run on the industrial clock. Arrivals and combat decisions always
// wait for the player, even when the clock advances several hours offline.
function createExploration({ has, count, change, afford }) {
  const regions = {
    ridge: {
      name: '松风山脊', need: 'pick', cost: { bread: 1 }, time: 30, foe: 'crab',
      desc: '越过木桥，勘察山麓的旧采场。', safe: { stone: 10, coal: 4 }, extra: { ore: 6, grain: 6 },
      events: [
        ['溪边漂来一批松木。', { wood: 8 }], ['河床露出了金砂。', { gold: 2 }], ['谷仓里还留着些口粮。', { bread: 2 }],
      ],
    },
    ruins: {
      name: '灰烬遗迹', need: 'shop', cost: { bread: 2, coal: 2 }, time: 60, foe: 'keeper',
      desc: '沿熔岩河寻找失落的铸钟坊，收集余烬回声。', safe: { echo: 1, iron: 6 }, extra: { echo: 1, gear: 4 },
      events: [
        ['熔炉旁埋着一筐铁料。', { ore: 10 }], ['一间仓库逃过了山火。', { brick: 12 }], ['矿车里还有一袋燃料。', { coal: 10 }],
      ],
    },
    sky: {
      name: '天穹群岛', need: 'portal', cost: { bread: 3, glass: 2 }, time: 90, foe: 'ray',
      desc: '搭乘风帆穿过云墙，寻找能聚拢风暴的天穹透镜。', safe: { lens: 1, crystal: 9 }, extra: { lens: 1, gem: 5 },
      events: [
        ['一座浮岛坍落，露出金脉。', { gold: 8 }], ['信号塔的电路还能用。', { circuit: 3 }], ['找到了散落的钻石。', { gem: 3 }],
      ],
    },
  };
  const foes = {
    crab: { name: '岩壳蟹', zone: 'ridge', hp: 16, moves: [['夹击', 4], ['缩壳', 0], ['重钳', 9]] },
    keeper: { name: '锻火卫兵', zone: 'ruins', hp: 32, moves: [['余火', 5], ['蓄力', 0], ['落锤', 14], ['横扫', 6]] },
    ray: { name: '巡空鳐', zone: 'sky', hp: 54, moves: [['风切', 7], ['滑翔', 0], ['俯冲', 16], ['摆尾', 8]] },
    bell: {
      name: '凋零钟主', zone: 'ruins', need: 'grid', cost: { echo: 2 }, loot: { chime: 1, gold: 12, iron: 24 },
      hp: 82, moves: [['鸣响', 5], ['凋零', 7], ['钟摆重击', 17], ['余震', 3]],
      storm: [['凋零', 8], ['钟摆重击', 18], ['余震', 5]],
      tip: '半血后钟声加急。凋零每层令后续受伤 +2，格挡清除所有层数。',
    },
    gale: {
      name: '末境岚龙', zone: 'sky', need: 'portal', cost: { lens: 2 }, loot: { plume: 1, star: 3, gem: 12 },
      hp: 108, moves: [['翼风', 6], ['雷云', 5], ['俯冲', 19], ['盘旋', 0]],
      storm: [['风刃', 8], ['俯冲', 20], ['换气', 3]],
      tip: '两层风障使普通攻击只能造成 1 点伤害。重击可击破一层，半血时再生一层。俯冲前记得格挡。',
    },
  };
  const bossIds = ['bell', 'gale'];
  function initExploration() {
    return { visited: {}, slain: {}, trip: null, battle: null, trips: 0 };
  }
  function canScout(s, key) {
    const zone = regions[key];
    return typeof key === 'string' && Object.hasOwn(regions, key) && !s.trip && !s.battle &&
      has(s, zone.need) && afford(s, zone.cost) > 0;
  }
  function scout(s, key) {
    if (!canScout(s, key)) return false;
    const region = regions[key];
    change(s, region.cost, -1);
    const time = region.time / (has(s, 'observatory') ? 2 : 1);
    const event = ((s.seed ^ Math.imul(s.trips + 1, 0x9e3779b9)) >>> 0) % region.events.length;
    s.trip = { key, time, left: time, event };
    s.trips++;
    return true;
  }
  function tripLoot(s, risky = false) {
    if (!s.trip || s.trip.left) return null;
    const zone = regions[s.trip.key];
    const loot = { ...zone.safe };
    for (const bonus of [zone.events[s.trip.event][1], risky ? zone.extra : {}])
      for (const [k, n] of Object.entries(bonus)) loot[k] = (loot[k] || 0) + n;
    return loot;
  }
  function returnHome(s, won) {
    const gain = tripLoot(s, won);
    if (!gain || s.battle) return null;
    change(s, gain);
    s.visited[s.trip.key] = (s.visited[s.trip.key] || 0) + 1;
    s.trip = null;
    return gain;
  }
  function equipment(s) {
    return {
      hp: has(s, 'shield') ? 40 : 30,
      power: has(s, 'blade') ? 9 : has(s, 'sword') ? 6 : 3,
      guard: has(s, 'shield') ? 100 : 8,
    };
  }
  function canFight(s, key) {
    if (s.battle || typeof key !== 'string' || !Object.hasOwn(foes, key)) return false;
    const foe = foes[key];
    if (foe.cost) return !s.slain[key] && has(s, foe.need) && !!s.visited[foe.zone] && afford(s, foe.cost) > 0;
    return s.trip?.left === 0 && regions[s.trip.key].foe === key;
  }
  function engage(s, key) {
    if (!canFight(s, key)) return false;
    s.battle = {
      key, hp: equipment(s).hp, enemy: foes[key].hp, turn: 0, focus: 0, heals: 2,
      decay: 0, ward: key === 'gale' ? 2 : 0, dealt: 0, taken: 0,
    };
    return true;
  }
  function intent(s) {
    const f = s.battle;
    if (!f) return null;
    const foe = foes[f.key];
    const enraged = !!foe.storm && f.enemy <= foe.hp / 2;
    const moves = enraged ? foe.storm : foe.moves;
    const [name, hit] = moves[f.turn % moves.length];
    return { name, hit, damage: hit + f.decay * 2, enraged };
  }
  function act(s, action) {
    const f = s.battle;
    if (!f || !['attack', 'guard', 'smash', 'heal', 'flee'].includes(action)) return null;
    const stats = equipment(s), foe = foes[f.key], next = intent(s);
    if (action === 'flee') {
      s.battle = null;
      return { result: 'flee' };
    }
    if (action === 'heal' && (!count(s, 'bread') || !f.heals || f.hp >= stats.hp)) return null;
    if (action === 'smash' && f.focus < 2) return null;
    let dealt = 0, taken = next.damage;
    if (action === 'attack') {
      dealt = f.ward ? 1 : stats.power;
      f.focus = Math.min(3, f.focus + 1);
    } else if (action === 'smash') {
      f.focus -= 2;
      dealt = 2 * stats.power + 3;
      if (f.ward) f.ward--;
    } else if (action === 'guard') {
      f.focus = Math.min(3, f.focus + 1);
      f.decay = 0;
      taken = Math.max(0, next.hit - stats.guard);
    } else {
      s.bag.bread--;
      f.hp = Math.min(stats.hp, f.hp + 16);
      f.heals--;
    }
    if (f.key === 'gale' && f.enemy > foe.hp / 2 && f.enemy - dealt <= foe.hp / 2)
      f.ward = Math.min(2, f.ward + 1);
    f.enemy -= dealt;
    if (f.enemy <= 0) {
      s.battle = null;
      if (!foe.cost) return { result: 'win', loot: returnHome(s, true) };
      // The summon is a quest item. It has no other consumer, and is only spent on victory.
      change(s, foe.cost, -1);
      change(s, foe.loot);
      s.slain[f.key] = true;
      return { result: 'win', loot: foe.loot };
    }
    if (next.name === '凋零' && action !== 'guard') f.decay = Math.min(3, f.decay + 1);
    f.taken = taken;
    f.dealt = dealt;
    f.hp -= taken;
    f.turn++;
    if (f.hp <= 0) {
      s.battle = null;
      return { result: 'lose' };
    }
    return { result: 'continue', dealt, taken };
  }
  function readExploration(s, raw, check) {
    s.trips = check(raw.trips ?? 0, 1e12, true);
    for (const [key, num] of Object.entries(raw.visited || {})) {
      if (!Object.hasOwn(regions, key) || !has(s, regions[key].need)) throw Error('探索地点异常');
      s.visited[key] = check(num, 1e12, true);
    }
    for (const [key, won] of Object.entries(raw.slain || {})) {
      if (!bossIds.includes(key) || !s.visited[foes[key].zone] || won !== true) throw Error('首领记录异常');
      s.slain[key] = true;
    }
    if (raw.trip) {
      const { key, time, left, event } = raw.trip;
      if (typeof key !== 'string' || !Object.hasOwn(regions, key) || !has(s, regions[key].need) ||
          !(time === regions[key].time || (has(s, 'observatory') && time === regions[key].time / 2)))
        throw Error('远征记录异常');
      s.trip = { key, time, left: check(left, time), event: check(event, regions[key].events.length - 1, true) };
    }
    if (raw.battle) {
      const { key, hp, enemy, turn, focus, heals, decay, ward, dealt, taken } = raw.battle;
      if (!canFight(s, key) || hp < 1 || enemy < 1 || (decay && key !== 'bell') || (ward && key !== 'gale'))
        throw Error('交战记录异常');
      s.battle = {
        key, hp: check(hp, equipment(s).hp, true), enemy: check(enemy, foes[key].hp, true),
        turn: check(turn, 1e12, true), focus: check(focus, 3, true), heals: check(heals, 2, true),
        decay: check(decay, 3, true), ward: check(ward, 2, true),
        dealt: check(dealt, 21, true), taken: check(taken, 26, true),
      };
    }
  }
  return {
    regions, foes, bossIds, initExploration, readExploration, canScout, scout, tripLoot,
    settle: (s) => returnHome(s, false), equipment, canFight, engage, intent, act,
  };
}
if (typeof module !== 'undefined') module.exports = createExploration;
