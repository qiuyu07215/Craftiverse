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
    crab: { name: '岩壳蟹', zone: 'ridge', hp: 24, moves: [['夹击', 4], ['缩壳', 0], ['重钳', 9]] },
    keeper: {
      overload: { armor: 44, heat: 1, loot: { iron: 8 } },
      name: '锻火卫兵', zone: 'ruins', hp: 48, moves: [['余火', 5], ['蓄力', 0], ['落锤', 14], ['横扫', 6]] },
    ray: { name: '巡空鳐', zone: 'sky', hp: 54, moves: [['风切', 7], ['滑翔', 0], ['俯冲', 16], ['摆尾', 8]] },
    bell: {
      name: '凋零钟主', zone: 'ruins', need: 'grid', cost: { echo: 2 }, loot: { chime: 1, gold: 12, iron: 24 },
      hp: 82, moves: [['鸣响', 5], ['凋零', 7], ['钟摆重击', 17], ['余震', 3]],
      storm: [['凋零', 8], ['钟摆重击', 18], ['余震', 5]],
      tip: '半血后钟声加急。凋零进入弃牌堆，抽到后用格挡弃掉它。',
    },
    gale: {
      name: '末境岚龙', zone: 'sky', need: 'portal', cost: { lens: 2 }, loot: { plume: 1, star: 3, gem: 12 },
      hp: 108, moves: [['翼风', 6], ['雷云', 5], ['俯冲', 19], ['盘旋', 0]],
      storm: [['风刃', 8], ['俯冲', 20], ['换气', 3]],
      tip: '两层风障使普通攻击只能造成 1 点伤害。重击可击破一层，半血时再生一层。俯冲前记得格挡。',
    },
    worm: {
      name: '荒漠灾虫', arena: 0, cost: { sigil: 1 }, loot: { pearl: 1 }, hp: 48,
      moves: [['钻地', 0], ['扑咬', 9], ['沙喷', 5]],
      storm: [['钻地', 0], ['连咬', 6, 2], ['沙喷', 5]],
      tip: '钻地蓄力后扑咬，半血转为两次连咬。沙喷将沙尘塞入弃牌堆。',
    },
    titan: {
      name: '星辉巨像', arena: 1, need: 'tide', cost: {}, loot: { eye: 1 }, hp: 72,
      moves: [['星辉射线', 8], ['护盾', 0], ['重踏', 14]],
      storm: [['星辉射线', 8, 2], ['护盾', 0], ['重踏', 14]],
      tip: '护盾增加 12 护甲，精密切割能穿透。半血后射线打两次。',
    },
    lord: {
      overload: { armor: 72, heat: 4, loot: { star: 2 } },
      name: '熔岩领主', arena: 2, need: 'astral', cost: {}, loot: { heart: 1 }, hp: 96,
      moves: [['熔岩喷吐', 10], ['召唤余烬', 0], ['领主重击', 18]],
      tip: '喷吐附加灼烧 2，余烬使下回合来袭 +4。半血后每回合开始获得 6 护甲。',
    },
  };
  const calamity = ['worm', 'titan', 'lord'];
  const bossIds = ['bell', 'gale', ...calamity];
  function worldBosses(s) {
    return bossIds.filter(k => foes[k].arena === undefined || s.mods.includes('calamity'));
  }
  function nextCalamity(s) {
    return s.mods.includes('calamity') ? calamity.find(k => !s.slain[k]) : undefined;
  }
  function initExploration() {
    return { visited: {}, slain: {}, trip: null, battle: null, trips: 0, battles: 0, deck: [...starter], relics: [], reward: null };
  }
  function canScout(s, key) {
    const zone = regions[key];
    return typeof key === 'string' && Object.hasOwn(regions, key) && !s.trip && !s.battle && !s.reward &&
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
  function tripLoot(s, risky = false, bonus = {}) {
    if (!s.trip || s.trip.left) return null;
    const zone = regions[s.trip.key];
    const loot = { ...zone.safe };
    for (const drop of [zone.events[s.trip.event][1], risky ? zone.extra : {}, bonus])
      for (const [k, n] of Object.entries(drop)) loot[k] = (loot[k] || 0) + n;
    return loot;
  }
  function returnHome(s, won, bonus) {
    const gain = tripLoot(s, won, bonus);
    if (!gain || s.battle) return null;
    change(s, gain);
    s.visited[s.trip.key] = (s.visited[s.trip.key] || 0) + 1;
    s.trip = null;
    return gain;
  }
  const cards = {
    strike: { name: '挥击', icon: 'sword', cost: 1, attack: 6 },
    guard: { name: '格挡', icon: 'shield', cost: 1, block: 5 },
    smash: { name: '重击', icon: 'blade', cost: 2, attack: 15, heavy: true, text: '破风障' },
    bread: { name: '吃面包', icon: 'bread', cost: 0, text: '消耗面包，恢复 16' },
    ember: { name: '余烬打击', need: 'kiln', cost: 1, attack: 5, burn: 2, text: '灼烧 2' },
    wave: { name: '潮汐格挡', need: 'wheel', cost: 1, block: 8, draw: 1, text: '抽 1' },
    punch: { name: '蒸汽冲拳', need: 'steam', cost: 2, attack: 12, text: '返还 1 能量' },
    arc: { name: '电弧链', need: 'grid', cost: 2, attack: 8, hits: 2 },
    freight: { name: '货运冲撞', need: 'train', cost: 2, attack: 0, text: '铁锭数，最高 24' },
    slice: { name: '精密切割', need: 'lathe', cost: 1, attack: 7, pierce: true, text: '破风障，穿甲' },
    nova: { name: '星核爆发', need: 'fusion', cost: 3, attack: 26, exhaust: true, text: '本场消耗' },
    charge: { name: '蓄势', need: 'shop', cost: 0, text: '专注 +2，抵重击费用' },
    assist: { name: '村民助战', need: 'villager', cost: 1, text: '未来 3 回合，伤害 4，有伐木工改为格挡 4' },
    rally: { name: '全村动员', need: 'hut', cost: 2, block: 16, text: '每人 2，最多 16' },
    sandstorm: { name: '沙暴', icon: 'fang', pack: 'calamity', cost: 1, attack: 4, text: '额外怒气 +3' },
    breath: { name: '龙息', icon: 'fire', pack: 'ice', cost: 2, attack: 10, burn: 3, text: '灼烧 3，双龙成年基础伤害翻倍' },
    meal: { name: '热餐', icon: 'soup', pack: 'farm', cost: 0, draw: 2, text: '消耗炖菜，恢复 8，抽 2' },
    assemble: { name: '顺序装配', icon: 'assembly', pack: 'create', cost: 1, text: '本回合下次攻击费用 −1，伤害 +4' },
    retrieve: { name: 'ME 检索', icon: 'cpu', pack: 'ae', cost: 1, text: '选 1 张弃牌回手' },
    beam: { name: '富集射线', icon: 'enrich', pack: 'mek', cost: 2, attack: 9, text: '本回合已攻击则基础伤害翻倍' },
    boost: { name: '增幅', icon: 'augment', pack: 'thermal', cost: 0, text: '本回合攻击 +3，结束加入过热' },
    dust: { name: '沙尘', icon: 'sand', curse: true, text: '抽到时少抽 1 张' },
    heat: { name: '过热', icon: 'heart', curse: true, text: '回合结束失去 2 生命' },
    wither: { name: '凋零', icon: 'chime', curse: true, text: '失去 3 生命，格挡可弃' },
  };
  const starter = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'smash', 'bread'];
  const relics = {
    relic: '开场多抽 1，怒气上限 +2，释放伤害 +6，村民效率 +50%',
    shield: '生命上限 +10，开场格挡 10',
    chime: '每场首次打出格挡牌，抽 2 张',
    plume: '每回合首张攻击牌少花 1 能量',
    observatory: '首回合能量 +1，远征与列车耗时减半，村民效率翻倍',
  };
  function syncRelics(s) {
    // Crafted trophies can be spent on the observatory. Their effects survive.
    s.relics = Object.keys(relics).filter(id => id === 'chime' ? s.slain.bell :
      id === 'plume' ? s.slain.gale : has(s, id));
  }
  function availableCards(s) {
    return Object.keys(cards).filter(id => !cards[id].curse && has(s, cards[id].need) &&
      (!cards[id].pack || s.mods.includes(cards[id].pack)));
  }
  function offer(s, prior = []) {
    const pool = availableCards(s), stream = { rng: (s.seed ^ s.battles ^ (prior.length ? 0xa789be13 : 0x58b27bcd)) >>> 0 };
    // Favour newly available production lines; a small early pool still offers three different cards.
    const ranked = shuffle(stream, pool).sort((a, b) => Number(prior.includes(a)) - Number(prior.includes(b)));
    const options = ranked.slice(0, 3);
    const featured = ranked.find(id => !prior.includes(id) && !starter.includes(id));
    if (featured && options.every(id => starter.includes(id))) options[2] = featured;
    s.reward = { options, refreshed: !!prior.length };
  }
  function chooseReward(s, id) {
    const r = s.reward;
    if (!r || s.battle) return false;
    if (id === 'refresh') {
      if (r.refreshed || count(s, 'bread') < 1 || s.deck.length >= 60) return false;
      change(s, { bread: 1 }, -1);
      offer(s, r.options);
      return true;
    }
    if (id === 'skip') change(s, { iron: 2 });
    else {
      if (!r.options.includes(id) || s.deck.length >= 60) return false;
      s.deck.push(id);
    }
    s.reward = null;
    return true;
  }
  function canRemove(s, id) {
    return !s.battle && !s.reward && has(s, 'shop') && count(s, 'iron') >= 4 && s.deck.length > 10 &&
      s.deck.includes(id) && s.deck.some((key, i) => i !== s.deck.indexOf(id) && cards[key].attack > 0);
  }
  function removeCard(s, id) {
    if (!canRemove(s, id)) return false;
    change(s, { iron: 4 }, -1);
    s.deck.splice(s.deck.lastIndexOf(id), 1);
    return true;
  }
  function equipment(s) {
    return { hp: has(s, 'shield') ? 40 : 30, power: has(s, 'blade') ? 4 : has(s, 'sword') ? 2 : 0,
      guard: has(s, 'shield') ? 10 : 0 };
  }
  function canFight(s, key) {
    if (s.battle || s.reward || typeof key !== 'string' || !Object.hasOwn(foes, key)) return false;
    const foe = foes[key];
    if (foe.arena !== undefined) return key === nextCalamity(s) && has(s, foe.need) && afford(s, foe.cost) > 0;
    if (foe.cost) return !s.slain[key] && has(s, foe.need) && !!s.visited[foe.zone] && afford(s, foe.cost) > 0;
    return s.trip?.left === 0 && regions[s.trip.key].foe === key;
  }
  // A fight owns its random stream. Production ticks and UI previews never advance it.
  function shuffle(f, list) {
    for (let i = list.length - 1; i > 0; i--) {
      let x = f.rng = (f.rng + 0x6d2b79f5) >>> 0;
      x = Math.imul(x ^ x >>> 15, x | 1);
      x ^= x + Math.imul(x ^ x >>> 7, x | 61);
      const j = Math.floor(((x ^ x >>> 14) >>> 0) / 4294967296 * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function draw(f, n) {
    while (n-- > 0 && f.hand.length < 10) {
      if (!f.draw.length) f.draw = shuffle(f, f.discard.splice(0));
      if (!f.draw.length) break;
      const id = f.draw.pop();
      f.hand.push(id);
      if (id === 'dust') n--;
    }
  }
  function startTurn(s) {
    const f = s.battle;
    f.energy = 3 + Number(!f.turn && has(s, 'observatory'));
    f.block = f.turn ? 0 : equipment(s).guard;
    f.attacks = 0;
    f.assembly = f.boost = 0;
    draw(f, !f.turn && has(s, 'relic') ? 6 : 5);
    if (f.scorch) {
      f.hp -= f.scorch;
      f.scorch--;
    }
    if (f.key === 'lord' && intent(s).enraged) f.armor += 6;
    if (f.burn) hurtEnemy(f, f.burn--);
    for (const ally of f.allies) {
      if (ally.guard) f.block += 4;
      else hurtEnemy(f, 4);
      ally.left--;
    }
    f.allies = f.allies.filter(ally => ally.left);
  }
  function engage(s, key, overload = false) {
    if (!canFight(s, key) || typeof overload !== 'boolean' || (overload && !foes[key].overload)) return false;
    syncRelics(s);
    const f = s.battle = {
      key, hp: equipment(s).hp, enemy: foes[key].hp, turn: 0, focus: 0, heals: 2,
      ward: key === 'gale' ? 2 : 0, dealt: 0, taken: 0,
      overload, armor: overload ? foes[key].overload.armor : 0, scorch: 0, embers: 0, assembly: 0, boost: 0,
      rng: (s.seed ^ ++s.battles) >>> 0, draw: [], hand: [], discard: [], exhaust: [],
      energy: 0, block: 0, attacks: 0, rage: 0, burn: 0, allies: [], bellUsed: false, held: null, heldUsed: false,
    };
    f.draw = shuffle(f, [...s.deck]);
    startTurn(s);
    return true;
  }
  function anger(s) {
    const cap = has(s, 'relic') ? 7 : 5;
    return { cap, damage: (has(s, 'tide') ? 20 : 14) + (cap === 7 ? 6 : 0),
      unlocked: s.mods.includes('calamity') };
  }
  function intent(s) {
    const f = s.battle;
    if (!f) return null;
    const foe = foes[f.key];
    const enraged = !!foe.cost && f.enemy <= foe.hp / 2;
    const moves = enraged && foe.storm ? foe.storm : foe.moves;
    const [name, hit, hits = 1] = moves[f.turn % moves.length];
    const damage = hit * hits + f.embers;
    const burn = f.scorch + (name === '熔岩喷吐' ? 2 : 0);
    const curse = f.hand.reduce((sum, id) => sum + (id === 'wither' ? 3 : id === 'heat' ? 2 : 0), 0);
    const wound = Math.max(0, damage - f.block);
    const heat = f.overload && !f.energy ? foe.overload.heat : 0;
    const effect = { 凋零: '弃牌堆加入凋零', 沙喷: '弃牌堆加入沙尘', 护盾: '获得 12 护甲',
      召唤余烬: '下次来袭 +4', 钻地: '蓄力' }[name];
    return { name, hit, hits, damage, loss: wound + burn + curse + heat, heat, wound, burn, curse, effect, enraged };
  }
  // This quote drives both the card face and the transaction. Read inventory at play time.
  function preview(s, id) {
    const f = s.battle, c = cards[id];
    if (!f || typeof id !== 'string' || !Object.hasOwn(cards, id)) return null;
    if (c.curse) return { reason: '诅咒' };
    const attack = c.attack !== undefined;
    const discount = attack ? f.assembly + Number(!f.attacks && !!s.slain.gale) : 0;
    const base = Math.max(0, c.cost - discount);
    const focus = c.heavy ? Math.min(base, f.focus) : 0;
    const cost = base - focus;
    let hit = c.attack || 0;
    if ((id === 'beam' && f.attacks) || (id === 'breath' && s.dragons.fire === 4 && s.dragons.frost === 4)) hit *= 2;
    if (id === 'freight') hit = count(s, 'iron');
    if (attack) hit += equipment(s).power + f.assembly * 4 + f.boost * 3;
    if (id === 'freight') hit = Math.min(24, hit);
    if (f.ward && !c.heavy && !c.pierce && hit) hit = 1;
    const damage = hit * (c.hits || 1);
    const block = id === 'rally' ? Math.min(16, 2 * (s.made.villager || 0)) : c.block || 0;
    let reason = '';
    if (cost > f.energy) reason = '能量不足';
    else if (id === 'bread') {
      if (!f.heals) reason = '次数用尽';
      else if (!count(s, 'bread')) reason = '缺面包';
      else if (f.hp >= equipment(s).hp) reason = '生命已满';
    } else if (id === 'meal' && !count(s, 'soup')) reason = '缺炖菜';
    else if (id === 'retrieve' && !f.discard.length) reason = '无弃牌';
    return { cost, focus, hit, damage, block, reason };
  }
  function hurtEnemy(f, n, pierce = false) {
    const absorbed = pierce ? 0 : Math.min(n, f.armor);
    f.armor -= absorbed;
    n -= absorbed;
    const half = foes[f.key].hp / 2;
    if (f.key === 'gale' && f.enemy > half && f.enemy - n <= half) f.ward = Math.min(2, f.ward + 1);
    f.enemy -= n;
    f.dealt += n;
  }
  function finish(s, result) {
    const f = s.battle, foe = foes[f.key];
    s.battle = null;
    if (result !== 'win') return { result };
    const bonus = f.overload ? foe.overload.loot : {};
    if (!foe.cost) {
      offer(s);
      return { result, loot: returnHome(s, true, bonus) };
    }
    change(s, bonus);
    change(s, foe.cost, -1);
    change(s, foe.loot);
    s.slain[f.key] = true;
    if (foe.arena !== undefined) s.wins = foe.arena + 1;
    syncRelics(s);
    return { result, loot: { ...foe.loot, ...bonus } };
  }
  function endTurn(s) {
    const f = s.battle, next = intent(s);
    f.taken = next.loss;
    f.hp -= next.wound + next.curse + next.heat;
    if (f.hp <= 0) return finish(s, 'lose');
    if (next.wound) f.rage = Math.min(anger(s).cap, f.rage + Math.min(next.hits, Math.ceil(next.wound / next.hit)));
    f.embers = next.name === '召唤余烬' ? 4 : 0;
    f.scorch = next.burn;
    if (next.name === '凋零') f.discard.push('wither');
    if (next.name === '沙喷') f.discard.push('dust');
    if (next.name === '护盾') f.armor += 12;
    for (let i = 0; i < f.boost; i++) f.discard.push('heat');
    const saved = f.held === null ? [] : f.hand.splice(f.held, 1);
    f.heldUsed ||= saved.length > 0;
    f.held = null;
    f.discard.push(...f.hand.splice(0));
    f.hand.push(...saved);
    f.turn++;
    f.dealt = 0;
    startTurn(s);
    if (f.hp <= 0) return finish(s, 'lose');
    if (f.enemy <= 0) return finish(s, 'win');
    return { result: 'continue', taken: f.taken };
  }
  function act(s, action, index, target) {
    const f = s.battle;
    if (!f) return null;
    if (action === 'flee') return finish(s, 'flee');
    if (action === 'end') return endTurn(s);
    if (action === 'rage') {
      const { cap, unlocked, damage } = anger(s);
      if (!unlocked || f.rage < cap) return null;
      f.rage = 0;
      hurtEnemy(f, damage);
      return f.enemy <= 0 ? finish(s, 'win') : { result: 'continue', dealt: damage };
    }
    if (!Number.isInteger(index) || index < 0 || index >= f.hand.length) return null;
    const id = f.hand[index], c = cards[id], p = preview(s, id);
    if (action === 'hold' && has(s, 'shop') && !c.curse && !f.heldUsed) {
      f.held = f.held === index ? null : index;
      return { result: 'continue' };
    }
    if (action !== 'play' || p.reason) return null;
    if (id === 'retrieve' && (!Number.isInteger(target) || target < 0 || target >= f.discard.length)) return null;
    if (f.held === index) f.held = null;
    else if (f.held > index) f.held--;
    f.hand.splice(index, 1);
    f.energy -= p.cost;
    f.focus -= p.focus;
    if (c.attack !== undefined) {
      f.attacks++;
      f.rage = Math.min(anger(s).cap, f.rage + (id === 'sandstorm' ? 4 : 1));
      f.assembly = 0;
      if ((c.heavy || c.pierce) && f.ward) f.ward--;
      for (let i = 0; i < (c.hits || 1) && f.enemy > 0; i++) hurtEnemy(f, p.hit, c.pierce);
    }
    if (c.block) {
      f.block += p.block;
      if (f.held !== null) f.held -= f.hand.slice(0, f.held).filter(k => k === 'wither').length;
      f.discard.push(...f.hand.filter(k => k === 'wither'));
      f.hand = f.hand.filter(k => k !== 'wither');
      if (s.slain.bell && !f.bellUsed) {
        f.bellUsed = true;
        draw(f, 2);
      }
    }
    if (id === 'assemble') f.assembly++;
    if (id === 'boost') f.boost++;
    if (id === 'retrieve') f.hand.push(...f.discard.splice(target, 1));
    if (id === 'meal') {
      change(s, { soup: 1 }, -1);
      f.hp = Math.min(equipment(s).hp, f.hp + 8);
    }
    if (c.draw) draw(f, c.draw);
    if (c.burn) f.burn += c.burn;
    if (id === 'punch') f.energy++;
    if (id === 'charge') f.focus = Math.min(3, f.focus + 2);
    if (id === 'assist') f.allies.push({ guard: !!s.jobs.lumber, left: 3 });
    if (id === 'bread') {
      change(s, { bread: 1 }, -1);
      f.hp = Math.min(equipment(s).hp, f.hp + 16);
      f.heals--;
    }
    (c.exhaust ? f.exhaust : f.discard).push(id);
    if (f.enemy <= 0) return finish(s, 'win');
    return { result: 'continue', dealt: p.damage };
  }
  function readCards(list, max, curses = false) {
    if (!Array.isArray(list) || list.length > max || list.some(id => typeof id !== 'string' ||
        !Object.hasOwn(cards, id) || (!curses && cards[id].curse))) throw Error('牌组异常');
    return [...list];
  }
  function readExploration(s, raw, check) {
    s.trips = check(raw.trips ?? 0, 1e12, true);
    for (const [key, num] of Object.entries(raw.visited || {})) {
      if (!Object.hasOwn(regions, key) || !has(s, regions[key].need)) throw Error('探索地点异常');
      s.visited[key] = check(num, 1e12, true);
    }
    // wins is retained for older exports. New progression reads the individual victories.
    if (s.wins && !s.mods.includes('calamity')) throw Error('灾厄记录异常');
    for (const id of calamity.slice(0, s.wins)) s.slain[id] = true;
    for (const [key, won] of Object.entries(raw.slain || {})) {
      if (!worldBosses(s).includes(key) || (foes[key].zone && !s.visited[foes[key].zone]) || won !== true) throw Error('首领记录异常');
      s.slain[key] = true;
    }
    s.wins = calamity.filter(k => s.slain[k]).length;
    if (calamity.slice(0, s.wins).some(k => !s.slain[k])) throw Error('灾厄顺序异常');
    if (raw.trip) {
      const { key, time, left, event } = raw.trip;
      if (typeof key !== 'string' || !Object.hasOwn(regions, key) || !has(s, regions[key].need) ||
          !(time === regions[key].time || (has(s, 'observatory') && time === regions[key].time / 2)))
        throw Error('远征记录异常');
      s.trip = { key, time, left: check(left, time), event: check(event, regions[key].events.length - 1, true) };
    }
    s.battles = check(raw.battles ?? 0, 1e12, true);
    if (raw.relics !== undefined && (!Array.isArray(raw.relics) ||
        raw.relics.some(k => typeof k !== 'string' || !Object.hasOwn(relics, k)) ||
        new Set(raw.relics).size !== raw.relics.length)) throw Error('遗物清单异常');
    if (raw.deck !== undefined) s.deck = readCards(raw.deck, 60);
    if (s.deck.length < 10) throw Error('牌组过小');
    syncRelics(s);
    const unlocked = availableCards(s);
    if (s.deck.some(id => !unlocked.includes(id)) || !s.deck.some(id => cards[id].attack > 0))
      throw Error('未解锁的牌或缺少攻击');
    if (raw.reward) {
      const options = readCards(raw.reward.options, 3);
      if (raw.battle || raw.trip || new Set(options).size !== 3 || options.some(id => !unlocked.includes(id)) ||
          typeof raw.reward.refreshed !== 'boolean') throw Error('选牌记录异常');
      s.reward = { options, refreshed: raw.reward.refreshed };
    }
    if (!raw.battle) return;
    const b = raw.battle, { key, hp, enemy, turn, focus, heals, ward, dealt, taken } = b;
    if (!canFight(s, key) || hp < 1 || enemy < 1 || (ward && key !== 'gale')) throw Error('交战记录异常');
    const stats = {
      key, hp: check(hp, equipment(s).hp, true), enemy: check(enemy, foes[key].hp, true),
      turn: check(turn, 1e12, true), focus: check(focus, 3, true), heals: check(heals, 2, true),
      ward: check(ward, 2, true), dealt: check(dealt, 1e12, true), taken: check(taken, 100, true),
    };
    if (raw.deck === undefined && b.hand === undefined && foes[key].arena === undefined) {
      if (b.decay && key !== 'bell') throw Error('凋零记录异常');
      engage(s, key);
      Object.assign(s.battle, stats, { block: turn ? 0 : equipment(s).guard });
      s.battle.discard.push(...Array(check(b.decay, 3, true)).fill('wither'));
      return;
    }
    const f = s.battle = { ...stats };
    for (const [field, max] of Object.entries({ rng: 0xffffffff, energy: 4, block: 1e12, attacks: 1e12, rage: anger(s).cap, burn: 1e12,
      armor: 1e12, scorch: 2, embers: 4, assembly: 10, boost: 100 }))
      f[field] = check(b[field], max, true);
    f.overload = b.overload ?? false;
    if (typeof f.overload !== 'boolean' || (f.overload && !foes[key].overload)) throw Error('超载挑战异常');
    if ((f.armor && !f.overload && !['titan', 'lord'].includes(key)) || ((f.scorch || f.embers) && key !== 'lord') ||
        (f.assembly && !s.mods.includes('create')) || (f.boost && !s.mods.includes('thermal')))
      throw Error('交战状态异常');
    for (const key of ['bellUsed', 'heldUsed']) {
      if (typeof b[key] !== 'boolean') throw Error('遗物记录异常');
      f[key] = b[key];
    }
    if (!Array.isArray(b.allies) || b.allies.length > 100 || (b.allies.length && !has(s, 'villager')))
      throw Error('助战记录异常');
    f.allies = b.allies.map(({ guard, left }) => {
      if (typeof guard !== 'boolean' || !check(left, 3, true)) throw Error('助战回合异常');
      return { guard, left };
    });
    const all = [];
    for (const pile of ['hand', 'draw', 'discard', 'exhaust']) {
      f[pile] = readCards(b[pile], pile === 'hand' ? 10 : 10000, true);
      if (pile === 'exhaust' && f[pile].some(id => !cards[id].exhaust)) throw Error('消耗区异常');
      all.push(...f[pile]);
    }
    f.held = b.held === null ? null : check(b.held, f.hand.length - 1, true);
    if (f.held !== null && (f.heldUsed || !has(s, 'shop') || cards[f.hand[f.held]].curse))
      throw Error('留牌记录异常');
    if (all.some(id => (id === 'dust' && key !== 'worm') || (id === 'wither' && key !== 'bell') ||
        (id === 'heat' && !s.mods.includes('thermal')))) throw Error('诅咒来源异常');
    if (all.filter(id => !cards[id].curse).sort().join() !== [...s.deck].sort().join())
      throw Error('交战牌堆异常');
  }
  return {
    relics, syncRelics, availableCards, chooseReward, canRemove, removeCard,
    anger, worldBosses, nextCalamity, calamity, regions, foes, bossIds, cards, preview, initExploration, readExploration, canScout, scout, tripLoot,
    settle: (s) => returnHome(s, false), equipment, canFight, engage, intent, act,
  };
}
if (typeof module !== 'undefined') module.exports = createExploration;
