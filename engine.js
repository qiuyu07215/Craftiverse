'use strict';
const CV = (() => {
  const packs = {
    create: ['机械动力', '传动', 'wheel', '用水轮带动辊压机与粉碎轮。调整齿轮比，在转速与应力之间取舍。'],
    ae: ['应用能源 2', '网络', 'cpu', '压印处理器、铺设 ME 网络，给样板供应器下达批量合成订单。'],
    mek: ['通用机械', '精炼', 'oxygen', '风力发电、电解制氧、净化矿物。从两倍富集升级至四倍处理线。'],
    thermal: ['热力系列', '能源', 'cell', '燃煤发电，用 RF 驱动磨粉机与红石炉，升级增幅组件。'],
    farm: ['农夫乐事', '农业', 'pot', '堆肥熟化、种植蔬菜、切配炖煮，用热餐加快全岛生产。'],
    calamity: ['灾厄', '挑战', 'sigil', '合成召唤物，挑战三位首领，抓住时机积攒怒气，收集遗物。'],
    ice: ['冰与火之歌', '驯养', 'fireEgg', '探索龙巢，选择孵化环境，饲养冰火双龙，让龙息点燃锻炉。'],
  };
  const names = {
    wood: '原木',
    plank: '木板',
    stick: '木棍',
    stone: '圆石',
    coal: '煤炭',
    ore: '铁矿石',
    iron: '铁锭',
    dust: '红石粉',
    grain: '小麦',
    bread: '面包',
    gem: '钻石',
    glass: '玻璃',
    sand: '沙子',
    crystal: '下界石英',
    gold: '金锭',
    brick: '石砖',
    gear: '齿轮',
    circuit: '红石电路',
    star: '星核',
    rf: '能量 RF',
    sheet: '铁板',
    alloy: '精密合金',
    frame: '装配底板',
    module: '精密构件',
    salt: '盐',
    hcl: '氯化氢',
    shard: '晶片',
    hydrogen: '氢气',
    chlorine: '氯气',
    chip: '逻辑处理器',
    oxygen: '氧气',
    clump: '碎块',
    dirty: '污浊粉',
    powder: '铁粉',
    slag: '矿渣',
    veg: '蔬菜',
    cut: '蔬菜丁',
    soup: '田园炖菜',
    compost: '有机肥',
    soil: '沃土',
    scale: '龙鳞',
    fireEgg: '火龙蛋',
    iceEgg: '冰龙蛋',
    fire: '火龙',
    frost: '冰龙',
    steel: '龙钢',
    fang: '蚁狮颚',
    sigil: '沙漠吊坠',
    pearl: '海洋棱晶',
    eye: '星辉碎片',
    heart: '熔岩之心',
  };
  const milestones = {
    create: 'train',
    ae: 'drive',
    mek: 'factory',
    thermal: 'augment',
    farm: 'feast',
    calamity: 'relic',
    ice: 'spire',
  };
  const stages = [
    ['荒野求生', 'bench', '从林地收集 2 个原木，合成木板，建造工作台。'],
    ['石器时代', 'kiln', '制作木镐，进入石场。积攒 8 个圆石砌成熔炉。'],
    ['铁器工坊', 'shop', '制作石镐开采矿脉。用煤炭冶炼铁锭，组装工坊。'],
    ['动力时代', 'grid', '建立自动采集线。制作铁镐，采集红石，接通电网。'],
    ['精密工业', 'portal', '开采深层矿洞，组装电路，开启星界传送门。'],
    ['星界远征', 'beacon', '提炼星核，点亮信标，让所有生产线加速。'],
    ['群岛复兴', 'city', '让生产线持续运转，建成云上之城。'],
    ['自由建造', null, '云上之城已落成。继续扩建工厂，完成拓展目标。'],
  ];
  const recipes = [],
    byId = {},
    machines = [];
  let group = 'base';
  function add(id, name, cost, need = '', desc = '', n = 1, type = 'build', max = 1) {
    if (name) names[id] = name;
    const r = { id, cost, need: need ? need.split(' ') : [], desc, n, type, max, pack: group };
    recipes.push(r);
    byId[id] = r;
    return r;
  }
  function item(id, cost, need = '', n = 1, desc = '') {
    return add(id, null, cost, need, desc, n, 'item', Infinity);
  }
  function machine(id, name, cost, need, time, input, output, desc = '', max = 8) {
    const r = add(id, name, cost, need, desc, 1, 'machine', max);
    Object.assign(r, { time, input, output });
    machines.push(r);
    return r;
  }
  item('plank', { wood: 1 }, '', 4);
  add('bench', '工作台', { plank: 6 }, '', '解锁工具与基础加工');
  item('stick', { plank: 2 }, 'bench', 4);
  add('pick', '木镐', { plank: 3, stick: 2 }, 'bench', '开放石场与河滩');
  add('axe', '石斧', { stone: 3, stick: 2 }, 'pick', '每次手动伐木额外获得 2 原木');
  add('stonePick', '石镐', { stone: 3, stick: 2 }, 'pick', '开放矿脉，提升石场产量');
  add('kiln', '熔炉', { stone: 8 }, 'pick', '解锁烧炼');
  item('iron', { ore: 2, coal: 1 }, 'kiln', 2);
  item('glass', { sand: 2, coal: 1 }, 'kiln', 2);
  item('brick', { stone: 3, coal: 1 }, 'kiln', 3);
  item('bread', { grain: 3 }, 'bench', 1, '在采集区食用，手动产量翻倍 45 秒');
  add('shop', '铁匠工坊', { iron: 4, plank: 8, stone: 6 }, 'kiln', '开放自动化设备');
  add('ironPick', '铁镐', { iron: 3, stick: 2 }, 'shop', '开放红石峡谷，提升矿脉产量');
  item('gear', { iron: 2, plank: 2 }, 'shop', 2);
  machine('logger', '伐木场', { plank: 8, iron: 2 }, 'shop', 4, {}, { wood: 2 });
  machine('quarry', '采石场', { stone: 10, gear: 1 }, 'shop', 5, {}, { stone: 3, sand: 1 });
  machine('mine', '矿井', { gear: 2, plank: 6 }, 'shop', 6, {}, { ore: 2, coal: 2 });
  machine('field', '麦田', { wood: 4, stone: 3 }, 'bench', 5, {}, { grain: 2 });
  machine('mill', '锯木厂', { gear: 1, stone: 4 }, 'logger', 4, { wood: 1 }, { plank: 4 });
  machine('smelt', '高炉', { iron: 4, stone: 8 }, 'mine', 6, { ore: 2, coal: 1 }, { iron: 2 });
  item('circuit', { dust: 3, iron: 1, glass: 1 }, 'ironPick');
  add('grid', '红石电网', { circuit: 3, gear: 3, brick: 6 }, 'ironPick', '开放深层矿洞和电力设备');
  machine('redMine', '红石钻机', { circuit: 2, gear: 2 }, 'grid', 6, {}, { dust: 4 });
  machine('deep', '深层矿井', { circuit: 4, gem: 2, brick: 8 }, 'grid', 10, {}, { gem: 1, gold: 2 });
  machine('brickworks', '砖窑', { iron: 5, brick: 6 }, 'grid', 6, { stone: 3, coal: 1 }, { brick: 3 });
  machine('glassworks', '玻璃厂', { iron: 6, glass: 4 }, 'grid', 6, { sand: 2, coal: 1 }, { glass: 2 });
  machine(
    'press',
    '电路工厂',
    { circuit: 4, gear: 4 },
    'grid',
    8,
    { dust: 3, iron: 1, glass: 1 },
    { circuit: 1 },
  );
  add('portal', '星界传送门', { gem: 8, gold: 10, circuit: 8, glass: 10 }, 'grid', '开放星界裂隙');
  machine('starMine', '星界采集器', { crystal: 8, circuit: 6 }, 'portal', 6, {}, { crystal: 3 });
  item('star', { gem: 2, crystal: 6, gold: 4, circuit: 2 }, 'portal');
  machine('fusion', '星核聚合器', { star: 2, gear: 10 }, 'portal', 14, byId.star.cost, { star: 1 });
  add('beacon', '星际信标', { star: 6, glass: 24, iron: 32 }, 'portal', '所有设备速度 +50%');
  add(
    'city',
    '云上之城',
    { star: 24, brick: 90, glass: 80, plank: 160, iron: 120 },
    'beacon',
    '完成主线，开启自由建造',
  );
  group = 'create';
  machine('wheel', '水轮', { plank: 12, stone: 4 }, 'pick', 1, {}, {}, '每座提供 256 SU 应力容量');
  machine(
    'roller',
    '机械辊压机',
    { iron: 4, gear: 2 },
    'wheel shop',
    6,
    { iron: 1 },
    { sheet: 1 },
    '负载 8 SU/RPM',
  );
  machine(
    'crush',
    '粉碎轮',
    { sheet: 3, gear: 4, stone: 10 },
    'roller',
    5,
    { ore: 1 },
    { powder: 2 },
    '负载 12 SU/RPM',
  );
  item('ironDust', { powder: 2, coal: 1 }, 'kiln', 2);
  names.ironDust = '铁粉烧炼';
  byId.ironDust.out = 'iron';
  machine(
    'fan',
    '鼓风机熔炼线',
    { sheet: 3, gear: 2, brick: 4 },
    'roller',
    5,
    { powder: 2 },
    { iron: 2 },
    '负载 4 SU/RPM',
  );
  machine(
    'mixer',
    '动力搅拌器',
    { sheet: 4, gear: 2 },
    'roller',
    7,
    { sheet: 1, dust: 2 },
    { alloy: 1 },
    '负载 4 SU/RPM',
  );
  machine(
    'deployer',
    '机械手',
    { alloy: 2, sheet: 4, gear: 2 },
    'mixer',
    5,
    { sheet: 1, gear: 1 },
    { frame: 1 },
    '负载 4 SU/RPM',
  );
  machine(
    'assembly',
    '顺序装配线',
    { alloy: 3, circuit: 2 },
    'deployer grid',
    8,
    { frame: 1, alloy: 1, dust: 2 },
    { module: 1 },
    '负载 8 SU/RPM',
  );
  add('train', '物流列车', { module: 4, sheet: 4, gear: 6 }, 'assembly', '所有设备速度 +30%');
  group = 'ae';
  item('chip', { gold: 1, dust: 4, iron: 2 }, 'grid', 1, '压印逻辑处理器');
  add('network', 'ME 控制器', { chip: 3, glass: 4 }, 'grid', '提供 8 个频道，内置基础供能');
  add('cpu', '合成处理器', { chip: 2, iron: 4 }, 'network', '每个 CPU 支持一个并行订单', 1, 'build', 4);
  add('provider', '样板供应器', { chip: 1, glass: 2 }, 'cpu', '每台增加一种可并行执行的样板', 1, 'build', 4);
  add('drive', 'ME 存储元件', { chip: 3, gem: 2 }, 'provider', '解锁递归合成，订单上限提高到 128');
  add('dense', '致密线缆', { chip: 4, circuit: 4, crystal: 8 }, 'network portal', '将网络扩展至 32 频道');
  add('bus', 'ME 输出总线', { chip: 2, glass: 4 }, 'drive', '占用 1 个频道，按指定库存自动补货');
  group = 'mek';
  machine('wind', '风力发电机', { gear: 3, iron: 6 }, 'grid', 2, {}, { rf: 20 });
  machine(
    'enrich',
    '富集仓',
    { circuit: 2, iron: 4 },
    'grid',
    4,
    { ore: 1, rf: 10 },
    { powder: 2 },
    '基础两倍线，可切换为净化线',
  );
  machine(
    'split',
    '电解分离器',
    { glass: 6, circuit: 2 },
    'grid',
    3,
    { rf: 10 },
    { oxygen: 2, hydrogen: 4 },
    '自动取水电解',
  );
  machine(
    'purify',
    '净化仓',
    { iron: 8, circuit: 3 },
    'split',
    4,
    { ore: 1, oxygen: 2, rf: 12 },
    { clump: 3 },
  );
  machine('crusher', '破碎机', { gear: 4, circuit: 2 }, 'purify', 1.25, { clump: 1, rf: 3 }, { dirty: 1 });
  machine('electric', '充能冶炼炉', { iron: 6, circuit: 2 }, 'enrich', 4, { powder: 1, rf: 5 }, { iron: 1 });
  add('factory', '精英工厂', { iron: 36, gem: 6, circuit: 8 }, 'crusher electric', '通用机械加工速度翻倍');
  machine(
    'evap',
    '热力蒸馏塔',
    { glass: 10, iron: 12 },
    'factory',
    5,
    { rf: 10 },
    { salt: 4 },
    '从海水中提取盐',
  );
  machine('brine', '盐水电解槽', { circuit: 4, iron: 6 }, 'evap', 4, { salt: 2, rf: 10 }, { chlorine: 2 });
  machine(
    'infuse',
    '化学灌注器',
    { glass: 8, circuit: 3 },
    'brine',
    4,
    { chlorine: 2, hydrogen: 2, rf: 12 },
    { hcl: 2 },
  );
  machine(
    'inject',
    '化学压射仓',
    { circuit: 6, gem: 4 },
    'infuse',
    4,
    { ore: 1, hcl: 2, rf: 20 },
    { shard: 4 },
    '净化仓切为晶片模式，组成四倍线',
  );
  group = 'thermal';
  machine(
    'dynamo',
    '蒸汽能源炉',
    { iron: 5, glass: 2 },
    'shop',
    5,
    { coal: 1 },
    { rf: 60 },
    '自动取水，RF 全岛共享',
  );
  machine('pulver', '磨粉机', { gear: 3, iron: 4 }, 'dynamo', 5, { ore: 1, rf: 15 }, { powder: 2, slag: 1 });
  machine('rfKiln', '红石炉', { iron: 6, dust: 6 }, 'dynamo', 4, { powder: 2, rf: 10 }, { iron: 2 });
  machine(
    'induct',
    '感应炉',
    { gear: 4, dust: 8 },
    'pulver',
    6,
    { slag: 3, sand: 2, rf: 15 },
    { glass: 4, gold: 1 },
  );
  add(
    'augment',
    '辅助增幅组件',
    { gold: 4, circuit: 4 },
    'induct',
    '热力加工速度翻倍，耗电增加 50%（向上取整）',
  );
  group = 'farm';
  item('compost', { grain: 3, wood: 1 }, 'bench');
  machine('heap', '堆肥箱', { plank: 6 }, 'bench', 10, { compost: 1 }, { soil: 1 });
  machine('garden', '沃土菜园', { soil: 1, plank: 4 }, 'heap', 4, {}, { veg: 3 });
  item('cut', { veg: 2 }, 'garden', 4, '在砧板上切配');
  machine('board', '自动砧板', { iron: 2, plank: 6 }, 'garden', 5, { veg: 2 }, { cut: 4 });
  machine(
    'pot',
    '厨锅',
    { iron: 4, brick: 3 },
    'kiln garden',
    8,
    { cut: 3, grain: 2, coal: 1 },
    { soup: 2 },
    '食用后全岛设备速度 +50%，持续 60 秒',
  );
  add('feast', '长桌宴席', { soup: 8, bread: 6 }, 'pot', '热餐效果结束时自动续餐，可关闭');
  group = 'calamity';
  item('sigil', { fang: 2, iron: 2 }, 'shop');
  add('tide', '潮汐护符', { pearl: 1, glass: 4 }, 'shop', '挑战第二位首领，提升怒气增幅');
  add('astral', '星辉祭坛', { eye: 1, gem: 4 }, 'grid tide', '开启最终挑战');
  add('relic', '灾厄圣物', { heart: 1, gold: 6 }, 'astral', '所有手动采集产量 ×3');
  group = 'ice';
  add('nest', '龙巢营地', { iron: 6, bread: 2 }, 'shop', '开放龙巢探索');
  add('hatch', '孵化室', { scale: 3, brick: 6, glass: 4 }, 'nest', '选择环境孵化龙蛋');
  add('forge', '龙息锻炉', { scale: 8, iron: 12 }, 'hatch', '成年龙将自动锻造龙钢');
  add('spire', '双龙之塔', { steel: 10, gem: 6 }, 'forge', '双龙成年后可建造，所有采集设备产量翻倍');
  const areas = [
    ['林地', 'wood', '', { wood: 1 }],
    ['草甸', 'grain', '', { grain: 2 }],
    ['石场', 'stone', 'pick', { stone: 2 }],
    ['河滩', 'sand', 'pick', { sand: 2 }],
    ['矿脉', 'ore', 'stonePick', { ore: 2, coal: 2 }],
    ['红石峡谷', 'dust', 'ironPick', { dust: 3 }],
    ['深层矿洞', 'gem', 'grid', { gem: 1, gold: 2 }],
    ['星界裂隙', 'crystal', 'portal', { crystal: 3 }],
    ['沙海', 'fang', 'shop', { fang: 1 }, 'calamity'],
    ['远古龙巢', 'scale', 'nest', { scale: 2 }, 'ice'],
  ];
  const bosses = [
    ['荒漠灾虫', 'sigil', 'pearl', 16],
    ['星辉巨像', 'tide', 'eye', 24],
    ['熔岩领主', 'astral', 'heart', 31],
  ];
  function fresh(name, mods = [], id = Date.now().toString(36)) {
    return {
      version: 1,
      id,
      name,
      mods,
      bag: {},
      made: {},
      off: {},
      reserve: {},
      work: {},
      buff: { bread: 0, soup: 0 },
      orders: [],
      stock: null,
      rpm: 8,
      rich: false,
      quad: false,
      auto: true,
      eggs: 0,
      dragons: { fire: 0, frost: 0 },
      inc: null,
      forgeTime: 0,
      wins: 0,
      played: 0,
      saved: Date.now(),
    };
  }
  function has(s, k) {
    return !k || !!s.made[k];
  }
  function enabled(s, r) {
    return r.pack === 'base' || s.mods.includes(r.pack);
  }
  function unlocked(s, r) {
    return (
      enabled(s, r) &&
      r.need.every((k) => has(s, k)) &&
      (r.id !== 'spire' || Object.values(s.dragons).every((n) => n === 4))
    );
  }
  function stage(s) {
    return stages.findIndex((a) => !a[1] || !has(s, a[1]));
  }
  function count(s, k) {
    return s.bag[k] || 0;
  }
  function afford(s, cost) {
    return Math.min(...Object.entries(cost).map(([k, v]) => Math.floor(count(s, k) / v)));
  }
  function change(s, dict, m = 1) {
    for (const [k, n] of Object.entries(dict)) s.bag[k] = Math.min(1e9, count(s, k) + m * n);
  }
  function make(s, id, n = 1) {
    const r = byId[id];
    if (
      !r ||
      !unlocked(s, r) ||
      (['cpu', 'provider', 'bus'].includes(id) && channels(s) + n > capacity(s)) ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > afford(s, r.cost) ||
      n + (s.made[id] || 0) > r.max
    )
      return false;
    change(s, r.cost, -n);
    if (r.type === 'item') change(s, { [r.out || id]: r.n }, n);
    else {
      s.made[id] = (s.made[id] || 0) + n;
      if (id === 'mine' || id === 'logger' || id === 'quarry') s.off[id] = false;
    }
    return true;
  }
  function yieldOf(s, i) {
    const a = areas[i];
    if (!a || !has(s, a[2]) || (a[4] && !s.mods.includes(a[4]))) return {};
    const y = { ...a[3] };
    if (i === 0 && has(s, 'axe')) y.wood += 2;
    if (i === 2 && has(s, 'stonePick')) y.stone += 2;
    if (i === 4 && has(s, 'ironPick')) y.ore += 2;
    if (i === 9) y[s.eggs % 2 ? 'iceEgg' : 'fireEgg'] = 1;
    const m = (s.buff.bread > 0 ? 2 : 1) * (has(s, 'relic') ? 3 : 1);
    for (const k in y) y[k] *= m;
    return y;
  }
  function gather(s, i) {
    const y = yieldOf(s, i);
    change(s, y);
    if (y.scale) s.eggs++;
    return y;
  }
  function eat(s, id) {
    if (!['bread', 'soup'].includes(id) || !count(s, id) || s.buff[id] > 0) return false;
    s.bag[id]--;
    s.buff[id] = id === 'bread' ? 45 : 60;
    return true;
  }
  function running(s, k) {
    return s.off[k] ? 0 : s.made[k] || 0;
  }
  function stress(s) {
    return [
      (8 * running(s, 'roller') +
        12 * running(s, 'crush') +
        4 * running(s, 'mixer') +
        4 * running(s, 'fan') +
        4 * running(s, 'deployer') +
        8 * running(s, 'assembly')) *
        s.rpm,
      256 * running(s, 'wheel'),
    ];
  }
  function speed(s) {
    return 1 + (has(s, 'beacon') ? 0.5 : 0) + (has(s, 'train') ? 0.3 : 0) + (s.buff.soup > 0 ? 0.5 : 0);
  }
  function available(s, cost) {
    return Math.min(
      ...Object.entries(cost).map(([k, v]) => Math.floor(Math.max(0, count(s, k) - (s.reserve[k] || 0)) / v)),
    );
  }
  function line(s, r) {
    let { input, output, time, id, pack } = r,
      rate = speed(s),
      status = '';
    if (id === 'purify' && s.quad) {
      input = { shard: 4, oxygen: 2, rf: 12 };
      output = { clump: 4 };
    }
    if (id === 'enrich' && s.rich) {
      input = { dirty: 1, rf: 3 };
      output = { powder: 1 };
      time = 1.25;
    }
    if (pack === 'create') {
      const [load, cap] = stress(s);
      if (load > cap) status = '应力过载';
      rate *= s.rpm / 8;
    }
    if (pack === 'mek' && id !== 'wind' && has(s, 'factory')) rate *= 2;
    if (pack === 'thermal' && input.rf && has(s, 'augment')) {
      rate *= 2;
      input = { ...input, rf: Math.ceil(input.rf * 1.5) };
    }
    if (!Object.keys(input).length && has(s, 'spire'))
      output = Object.fromEntries(Object.entries(output).map(([k, v]) => [k, v * 2]));
    if (s.off[id]) status = '已暂停';
    const missing = Object.keys(input).find((k) => count(s, k) - (s.reserve[k] || 0) < input[k]);
    return {
      input,
      output,
      period: time / rate,
      status:
        status || (missing ? (count(s, missing) >= input[missing] ? '已保留' : '缺少') + names[missing] : ''),
    };
  }
  function capacity(s) {
    return has(s, 'dense') ? 32 : has(s, 'network') ? 8 : 0;
  }
  function channels(s) {
    return (s.made.cpu || 0) + (s.made.provider || 0) + (s.made.bus || 0);
  }
  function slots(s) {
    return Math.min(s.made.cpu || 0, s.made.provider || 0);
  }
  function order(s, id, n) {
    const r = byId[id];
    if (
      !r ||
      !unlocked(s, r) ||
      r.type !== 'item' ||
      s.orders.length >= slots(s) ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > (has(s, 'drive') ? 128 : 16)
    )
      return false;
    s.orders.push({ id, left: n, t: 0 });
    return true;
  }
  // One step of a requested pattern. Storage expansion enables subcrafts.
  function pattern(s, id, seen = new Set()) {
    if (seen.has(id)) return null;
    seen.add(id);
    const r = byId[id];
    if (available(s, r.cost)) return id;
    if (!has(s, 'drive')) return null;
    for (const [k, n] of Object.entries(r.cost)) {
      if (count(s, k) - (s.reserve[k] || 0) >= n) continue;
      const sub =
        recipes.find(
          (x) => x.type === 'item' && (x.out || x.id) === k && unlocked(s, x) && available(s, x.cost),
        ) || byId[k];
      if (sub && sub.type === 'item' && unlocked(s, sub)) {
        const step = pattern(s, sub.id, seen);
        if (step) return step;
      }
    }
    return null;
  }
  function hatch(s, type, env) {
    if (!has(s, 'hatch') || s.inc || !['fire', 'frost'].includes(type) || s.dragons[type]) return false;
    const egg = type === 'fire' ? 'fireEgg' : 'iceEgg';
    if (!count(s, egg) || env !== (type === 'fire' ? 'lava' : 'water')) return false;
    s.bag[egg]--;
    s.inc = { type, t: 20 };
    return true;
  }
  function feed(s, type) {
    const level = s.dragons[type];
    if (!level || level >= 4 || count(s, 'bread') < level) return false;
    s.bag.bread -= level;
    s.dragons[type]++;
    return true;
  }
  function tick(s, dt = 0.25) {
    s.played += dt;
    for (const k in s.buff) s.buff[k] = Math.max(0, s.buff[k] - dt);
    if (s.auto && has(s, 'feast') && !s.buff.soup && available(s, { soup: 1 })) eat(s, 'soup');
    for (const id of Object.keys(s.made)) {
      const r = byId[id];
      if (!r || r.type !== 'machine' || id === 'wheel') continue;
      const { input, output, period, status } = line(s, r);
      if (status) continue;
      let p = (s.work[id] || 0) + (dt * s.made[id]) / period;
      const n = Math.min(Math.floor(p + 1e-9), available(s, input));
      if (n > 0) {
        change(s, input, -n);
        change(s, output, n);
        p -= n;
      }
      s.work[id] = Math.max(0, p % 1);
    }
    if (s.stock && s.orders.length < slots(s) && !s.orders.some((o) => o.id === s.stock.id)) {
      const r = byId[s.stock.id];
      const deficit = s.stock.n - count(s, r.out || r.id);
      if (deficit > 0) order(s, r.id, Math.min(128, Math.ceil(deficit / r.n)));
    }
    for (const o of s.orders) {
      o.t += dt * speed(s);
      if (o.t < 1) continue;
      const step = pattern(s, o.id);
      if (step && make(s, step)) {
        o.t -= 1;
        if (step === o.id) o.left--;
      } else o.t = 1;
    }
    s.orders = s.orders.filter((o) => o.left);
    if (s.inc && (s.inc.t -= dt) <= 0) {
      s.dragons[s.inc.type] = 1;
      s.inc = null;
    }
    const adults = Object.values(s.dragons).filter((n) => n === 4).length;
    if (has(s, 'forge') && adults && available(s, { iron: 2, scale: 1 })) {
      s.forgeTime += dt * adults * speed(s);
      if (s.forgeTime >= 6) {
        s.forgeTime -= 6;
        change(s, { iron: 2, scale: 1 }, -1);
        change(s, { steel: 1 });
      }
    }
  }
  function advance(s, seconds) {
    for (let i = 0; i < Math.floor(Math.min(14400, seconds) * 4); i++) tick(s);
  }
  function forecast(s, seconds = 60) {
    const copy = load(s);
    advance(copy, seconds);
    return Object.entries(copy.bag)
      .map(([k, n]) => [k, n - count(s, k), n])
      .filter((a) => a[1])
      .sort((a, b) => a[1] - b[1]);
  }
  function startBoss(s) {
    const b = bosses[s.wins];
    if (!b || !s.mods.includes('calamity') || !(s.wins ? has(s, b[1]) : count(s, b[1]))) return null;
    return { hp: b[3], rage: 0, turns: 10 };
  }
  function strike(s, f, pos) {
    if (!f || f.turns <= 0 || !bosses[s.wins]) return;
    const hit = Math.abs(pos - 0.5) < 0.16;
    f.hp -= hit ? 3 : 1;
    f.rage += hit ? 2 : 1;
    f.turns--;
    if (f.rage >= 5) {
      f.rage = 0;
      f.hp -= has(s, 'tide') ? 4 : 2;
    }
    if (f.hp <= 0) {
      change(s, { [bosses[s.wins][2]]: 1 });
      if (!s.wins) s.bag.sigil--;
      s.wins++;
      f.turns = 0;
      return 'win';
    }
    return !f.turns ? 'lose' : hit ? 'hit' : 'miss';
  }
  function load(raw) {
    if (
      !raw ||
      typeof raw.id !== 'string' ||
      raw.version !== 1 ||
      typeof raw.name !== 'string' ||
      !raw.name.trim() ||
      raw.name.length > 32 ||
      !Array.isArray(raw.mods) ||
      raw.mods.some((k) => typeof k !== 'string' || !Object.hasOwn(packs, k)) ||
      new Set(raw.mods).size !== raw.mods.length
    )
      throw Error('存档格式或版本不兼容');
    const s = fresh(raw.name, raw.mods, /^[a-z0-9-]{1,60}$/.test(raw.id) ? raw.id : undefined);
    const check = (v, max = 1e12, int = false) => {
      if (!Number.isFinite(v) || v < 0 || v > max || (int && !Number.isInteger(v)))
        throw Error('存档数值异常');
      return v;
    };
    for (const k of ['played', 'saved', 'forgeTime', 'eggs', 'wins'])
      s[k] = check(raw[k], k === 'wins' ? 3 : 1e15, ['wins', 'eggs', 'saved'].includes(k));
    for (const [k, v] of Object.entries(raw.bag)) {
      if (!Object.hasOwn(names, k)) throw Error('未知物品');
      s.bag[k] = check(v, 1e9, true);
    }
    for (const [k, v] of Object.entries(raw.reserve || {})) {
      if (!Object.hasOwn(names, k)) throw Error('未知物品');
      s.reserve[k] = check(v, 1e9, true);
    }
    for (const [k, v] of Object.entries(raw.made)) {
      if (!Object.hasOwn(byId, k) || !enabled(s, byId[k]) || byId[k].type === 'item')
        throw Error('建筑数据异常');
      s.made[k] = check(v, byId[k].max, true);
      s.off[k] = raw.off[k] === true;
      s.work[k] = check(raw.work[k] ?? 0, 1);
    }
    for (const k in s.buff) s.buff[k] = check(raw.buff[k], 60);
    for (const k in s.dragons) s.dragons[k] = check(raw.dragons[k], 4, true);
    if (raw.inc && typeof raw.inc.type === 'string' && Object.hasOwn(s.dragons, raw.inc.type))
      s.inc = { type: raw.inc.type, t: check(raw.inc.t, 20) };
    s.rpm = [8, 16, 32, 64].includes(raw.rpm) ? raw.rpm : 8;
    s.rich = !!raw.rich;
    s.auto = !!raw.auto;
    if (channels(s) > capacity(s)) throw Error('频道超限');
    s.quad = has(s, 'inject') && raw.quad === true;
    if (raw.stock && has(s, 'bus')) {
      const id = raw.stock.id;
      if (
        typeof id !== 'string' ||
        !Object.hasOwn(byId, id) ||
        byId[id].type !== 'item' ||
        !unlocked(s, byId[id])
      )
        throw Error('无效补货样板');
      s.stock = { id, n: check(raw.stock.n, 128, true) };
    }
    for (const o of raw.orders) {
      if (typeof o.id !== 'string' || !Object.hasOwn(byId, o.id) || !order(s, o.id, o.left))
        throw Error('无效订单');
      s.orders.at(-1).t = check(o.t, 1);
    }
    return s;
  }
  return {
    packs,
    milestones,
    forecast,
    names,
    stages,
    recipes,
    byId,
    machines,
    areas,
    bosses,
    fresh,
    has,
    enabled,
    unlocked,
    stage,
    count,
    afford,
    make,
    yieldOf,
    gather,
    eat,
    stress,
    speed,
    line,
    capacity,
    channels,
    slots,
    order,
    pattern,
    hatch,
    feed,
    tick,
    advance,
    startBoss,
    strike,
    load,
  };
})();
if (typeof module !== 'undefined') module.exports = CV;
