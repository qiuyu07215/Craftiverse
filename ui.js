'use strict';
const $ = (id) => document.getElementById(id);
const { packs, names, stages, recipes, byId, areas, has, count, afford, stage, unlocked, enabled } = CV;
const { icon } = Art;
const gameVersion = 'v' + document.documentElement.dataset.version;
const app = $('app'),
  dlg = $('dialog');
const key = 'craftiverse.worlds.v1',
  optKey = 'craftiverse.options.v1';
let page = 'home',
  s = null,
  worlds = [],
  selected = '',
  draft = '',
  chosen = [],
  tab = 'craft',
  lineFilter = 'all',
  tripFilter = 'map',
  craftSearch = '',
  filter = 'all',
  pack = '',
  view = 'craft',
  target = '',
  settings = { sound: true, volume: 75, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches, offline: true },
  muteStorage = false;
let last = 0,
  acc = 0,
  holding = null,
  timer,
  toastTimer,
  ctx, master, noise,
  search = '',
  savedAt = 0;
const esc = (a) =>
  String(a).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const ids = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
const duration = (t) =>
  t < 60
    ? Math.floor(t) + ' 秒'
    : (t >= 3600 ? Math.floor(t / 3600) + ' 小时 ' : '') + (Math.floor(t / 60) % 60) + ' 分钟';
const amount = (n) => n >= 1e8 ? +(n / 1e8).toFixed(2) + '亿' : n >= 1e5 ? +(n / 1e4).toFixed(1) + '万' : n;
const btn = (act, txt, cls = '', disabled = false, extra = '') =>
  `<button type="button" class="${cls}" data-act="${act}" ${disabled ? 'disabled' : ''} ${extra}>${txt}</button>`;
const title = (t, small = '') => `<div class="heading"><h2>${t}</h2><span>${small}</span></div>`;
const bar = (n, cl = '') =>
  `<div class="bar ${cl}"><i style="width:${Math.max(0, Math.min(100, n * 100))}%"></i></div>`;
const list = (o) =>
  Object.entries(o)
    .map(([k, n]) => names[k] + ' ×' + n)
    .join('、') || '无需材料';
const active = () => worlds.find((w) => w.id === selected);
function toast(msg) {
  (dlg.open ? dlg : document.body).append($('toast'));
  $('toast').textContent = msg;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2800);
}
// Short synthesized effects keep both offline entry points self-contained.
function ping(freq = 460, kind = 'click') {
  if (!settings.sound || !settings.volume || !window.AudioContext) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.1), ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended' && !ctx.startRendering) ctx.resume();
    const now = ctx.currentTime;
    master.gain.value = settings.volume / 100;
    function hit(hz, end, duration, gain, delay = 0, wave = 'triangle') {
      const t = now + delay, env = ctx.createGain();
      const src = hz ? ctx.createOscillator() : ctx.createBufferSource();
      if (hz) {
        src.type = wave;
        src.frequency.setValueAtTime(hz, t);
        src.frequency.exponentialRampToValueAtTime(end, t + duration);
      } else src.buffer = noise;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(gain, t + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(env).connect(master);
      src.start(t);
      src.stop(t + duration);
    }
    if (kind === 'stage') {
      hit(230, 100, 0.25, 0.28);
      hit(835, 820, 0.68, 0.29, 0.06, 'sine');
      hit(1675, 1640, 0.45, 0.12, 0.06, 'sine');
    } else if (kind === 'craft') {
      hit(320, 115, 0.15, 0.34);
      hit(1060, 940, 0.28, 0.2, 0.075, 'sine');
    } else if (kind === 'strike' || kind === 'drop') {
      hit(0, 0, 0.075, 0.09);
      hit(freq, freq * 0.45, 0.14, 0.31);
      if (kind === 'drop') hit(580, 900, 0.2, 0.19, 0.035, 'sine');
    } else hit(freq * 1.25, freq * 0.7, 0.14, 0.21);
  } catch {}
}
function modal(body, wide = false) {
  stopHold();
  if ($('toast')) document.body.append($('toast'));
  dlg.className = wide ? 'wide' : '';
  dlg.innerHTML = body;
  if (!dlg.open) dlg.showModal();
}
function close() {
  if ($('toast')) document.body.append($('toast'));
  dlg.close();
}
function box(t, body, foot = btn('close', '完成', 'green')) {
  return (
    title(t, btn('close', '×', 'close', '', 'aria-label="关闭"')) +
    '<div class="dialogBody">' +
    body +
    '</div><div class="actions">' +
    foot +
    '</div>'
  );
}
function read() {
  try {
    settings = { ...settings, ...JSON.parse(localStorage.getItem(optKey) || '{}') };
    if (!Number.isInteger(settings.volume) || settings.volume < 0 || settings.volume > 100) settings.volume = 75;
    let data = JSON.parse(localStorage.getItem(key) || '[]');
    worlds = data.map(CV.load);
    if (new Set(worlds.map((w) => w.id)).size !== worlds.length) throw Error('重复世界');
  } catch {
    muteStorage = true;
    toast('本地存档不可读取，已保护原数据。请导出新进度。');
  }
  Landscape.animate(settings.animate);
  document.body.classList.toggle('still', !settings.animate);
}
function persist() {
  if (muteStorage) return false;
  try {
    localStorage.setItem(key, JSON.stringify(worlds));
    return true;
  } catch {
    muteStorage = true;
    toast('本地保存失败，请导出备份');
    return false;
  }
}
function save() {
  if (!s) return;
  s.saved = Date.now();
  savedAt = s.saved;
  persist();
}
function home() {
  page = 'home';
  app.className = 'home';
  app.innerHTML = `<div class="start"><div class="brand"><canvas id="logo" role="img" aria-label="Craftiverse"></canvas><div class="subtitle">云 上 工 坊</div></div>
 <div class="menu">
 ${btn('worlds', '<i class="play"></i>开始游戏', 'green primary')}
 ${btn('catalog', icon('bench') + '拓展包图鉴', 'slate primary')}
 <div class="split">${btn('art', icon('grass') + '资源包', 'slate')}${btn('options', '⚙　设置', 'slate')}</div></div></div>
 <footer><span>Craftiverse　${gameVersion}</span>${btn('about', '关于与声明　↗', 'link')}</footer>`;
  logo($('logo'));
}
function shell(t, sub, body, foot, cls = '') {
  app.className = 'shell';
  app.innerHTML = `<section class="panel sheet ${cls}">${title(t, sub)}<div class="sheetBody">${body}</div><div class="actions">${foot}</div></section>`;
}
function directory() {
  page = 'worlds';
  if (!active()) selected = worlds[0]?.id || '';
  const w = active();
  const rows = worlds
    .map((a) =>
      btn(
        'select:' + a.id,
        `${icon(stages[stage(a)][3], 'xl')}<span class="grow"><b>${esc(a.name)}</b><small>${stages[stage(a)][0]} · ${a.mods.length ? a.mods.length + ' 个拓展' : '基础世界'} · 已游玩 ${duration(a.played)}</small>${a.mods.length ? '<small class="packnames">' + a.mods.map((m) => packs[m][0]).join(' · ') + '</small>' : ''}<small>上次保存　${new Date(a.saved).toLocaleString('zh-CN')}</small></span>${a.id === selected ? '◆' : ''}`,
        'world row ' + (a.id === selected ? 'selected' : ''),
      ),
    )
    .join('');
  shell(
    '选择世界',
    muteStorage ? '⚠ 仅内存保存' : worlds.length + ' 个本地存档',
    `<div class="scroll worlds">${rows || `<div class="empty">${icon('bench', 'huge')}<h3>这里还没有世界</h3><p>创建第一座浮岛，从一根原木开始。</p>${btn('new', '＋ 创建新世界', 'green')}</div>`}</div>
 <div class="actions secondary">${btn('import', '导入存档')}${btn('export', '导出', '', !w)}${btn('rename', '重命名', '', !w)}${btn('copy', '复制', '', !w)}${btn('delete', '删除', 'danger', !w)}</div>`,
    btn('home', '返回') + (w ? btn('new', '新建世界') + btn('enter', '进入世界', 'green') : ''),
    'worldPanel',
  );
}
function packRow(k, side) {
  const [name, type, ic, desc] = packs[k];
  let body = `${icon(ic, 'lg')}<span class="grow"><b>${name} <em>${type}</em></b><small>${desc}</small></span>${side ? '<strong>' + (side === 'add' ? '＋' : '−') + '</strong>' : ''}`;
  return side ? btn(side + ':' + k, body, 'packrow row') : '<div class="packrow row">' + body + '</div>';
}
function catalog() {
  page = 'catalog';
  shell(
    '拓展包图鉴',
    '7 个可选拓展',
    `<div class="scroll catalog">${Object.keys(packs)
      .map((k) => packRow(k))
      .join('')}</div>`,
    btn('home', '返回') + btn('new', '创建新世界', 'green'),
    'big',
  );
}
function create() {
  page = 'new';
  shell(
    '创建世界',
    '拓展包随存档固定',
    `<label class="name">世界名称 <input id="worldname" value="${esc(draft)}" maxlength="32" placeholder="输入世界名称" autocomplete="off"></label>
 <div class="actions presets">${btn('preset:base', '仅基础')}${btn('preset:tech', '科技工厂')}${btn('preset:adventure', '田园冒险')}${btn('preset:all', '全部启用')}</div>
 <div class="pools"><div>${title('可用拓展', 7 - chosen.length)}<div class="scroll" id="pool">${
   Object.keys(packs)
     .filter((k) => !chosen.includes(k))
     .map((k) => packRow(k, 'add'))
     .join('') || '<p>已全部启用</p>'
 }</div></div>
 <div>${title('已选拓展', chosen.length)}<div class="scroll" id="chosen">${chosen.map((k) => packRow(k, 'remove')).join('')}<div class="packrow row fixed">${icon('wood', 'lg')}<span><b>基础世界　🔒</b><small>包含村庄、水力、风力、蒸汽、列车、电网与远征</small></span></div></div></div></div>`,
    btn('worlds', '取消') + btn('create', '创建并进入', 'green'),
    'big',
  );
}
function enter(w) {
  s = w;
  selected = w.id;
  page = 'game';
  tab = w.battle || w.reward ? 'explore' : 'craft';
  lineFilter = 'all';
  tripFilter = 'map';
  filter = 'all';
  craftSearch = '';
  view = !has(w, 'bench') && !w.battle && !w.reward ? 'gather' : 'craft';
  pack = w.mods[0] || '';
  search = '';
  target = '';
  last = Date.now();
  acc = 0;
  const gap = Math.floor((last - w.saved) / 1000);
  if (settings.offline && gap >= 1) {
    const before = { ...s.bag }, travelling = s.trip?.left > 0, deliveries = s.deliveries;
    CV.advance(s, gap);
    const gains = [], spent = [];
    for (const [k, n] of Object.entries(s.bag)) {
      const net = n - (before[k] || 0);
      if (net > 0) gains.push(names[k] + ' +' + net);
      if (net < 0) spent.push(names[k] + ' ' + net);
    }
    const arrived = travelling && s.trip?.left === 0;
    const delivered = s.deliveries - deliveries;
    if (gap > 30 && (gains.length || spent.length || arrived || delivered)) {
      const [load, cap] = CV.stress(s);
      modal(box('欢迎回来',
        '<p>离线运行 ' + duration(Math.min(gap, 14400)) + (delivered ? '，货运到站 ' + delivered + ' 列' : '') + '。</p>' +
        (arrived ? '<p class="enough">队伍已抵达' + CV.regions[s.trip.key].name + '，前往「探索」决定下一步。</p>' : '') +
        (load > cap ? '<p class="warn">当前过载，动力还差 ' + (load - cap) + ' SU。请检查燃料和转速。</p>' : '') +
        (gains.length ? '<b>净增加</b><p>' + gains.join('　') + '</p>' : '') +
        (spent.length ? '<b>净消耗</b><p>' + spent.join('　') + '</p>' : '')));
    }
  }
  save();
  app.className = 'game';
  app.innerHTML = `
 <header class="panel"><div class="brandSmall">${icon('wood')}<b>Craftiverse</b></div><div id="worldLabel">${esc(w.name)}</div><span class="grow"></span><div id="powerBrief"></div><span id="saved"></span>${btn('guide', '发展路线', 'flat')}${btn('pause', '☰　菜单', 'flat')}</header>
 <nav id="mobile"></nav>
 <div id="columns">
 <section class="panel" id="left"><div id="gatherHead"></div><div class="scroll" id="areas"></div><div id="food"></div></section>
 <section class="panel" id="center"><nav id="tabs"></nav><div id="filters"></div><input hidden id="recipeSearch" aria-label="查找配方" placeholder="按名称、材料或 ID 查找…"><div id="content" class="scroll"></div></section>
 <aside><section class="panel" id="goal"></section><section class="panel" id="bag">${title('仓库', '点击查看来源')}<input id="search" placeholder="搜索物品…" aria-label="搜索物品"><div id="items" class="scroll"></div></section></aside>
 </div>`;
  render();
}
// Keep focused controls, scrolling and pointer capture intact while counters change.
const template = document.createElement('template');
function patch(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) {
    a.replaceWith(b.cloneNode(true));
    return;
  }
  if (a.nodeType === 3) {
    if (a.data !== b.data) a.data = b.data;
    return;
  }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  sync(a, b);
}
function sync(a, b) {
  let n = b.childNodes.length;
  while (a.childNodes.length > n) a.lastChild.remove();
  for (let i = 0; i < n; i++)
    if (a.childNodes[i]) patch(a.childNodes[i], b.childNodes[i]);
    else a.append(b.childNodes[i].cloneNode(true));
}
const prev = new WeakMap();
function put(id, html) {
  const e = $(id);
  if (prev.get(e) === html) return;
  prev.set(e, html);
  template.innerHTML = html;
  sync(e, template.content);
}
function costs(o) {
  return Object.entries(o)
    .map(([k, n]) =>
      btn(
        'info:' + k,
        icon(k, 'mini') + names[k] + ' ' + amount(count(s, k)) + '/' + n,
        'chip ' + (count(s, k) >= n ? 'enough' : 'short'),
      ),
    )
    .join('');
}
function batchSize(r) {
  return Math.max(0, Math.min(r.type === 'machine' ? 8 : 64, CV.craftable(s, r)));
}
function batchDialog(id) {
  const r = byId[id], max = batchSize(r);
  if (max < 2) return;
  modal(box('批量' + (r.type === 'machine' ? '建造' : '合成') + ' · ' + names[id],
    '<label for="batchCount">次数（1 至 ' + max + '）</label>' +
    '<div class="row batchPicker">' + btn('adjust:-1', '−', '', false, 'aria-label="减少一次"') +
    '<input id="batchCount" type="number" inputmode="numeric" min="1" step="1" required max="' + max +
    '" value="2" data-recipe="' + id + '">' + btn('adjust:1', '+', '', false, 'aria-label="增加一次"') +
    btn('adjust:max', '最多 ' + max, 'flat') + '</div><div id="batchPreview" aria-live="polite"></div>',
    btn('close', '取消') + btn('confirmBatch:' + id, '确认', 'green')));
  previewBatch();
}
function previewBatch() {
  const field = $('batchCount'), r = byId[field.dataset.recipe], n = field.valueAsNumber;
  const available = Math.min(+field.max, batchSize(r));
  const valid = field.validity.valid && n <= available;
  dlg.querySelector('[data-act="adjust:max"]').textContent = '最多 ' + available;
  dlg.querySelector('[data-act="adjust:max"]').disabled = !available;
  dlg.querySelector('[data-act^="confirmBatch:"]').disabled = !valid;
  const costs = Object.entries(r.cost);
  put('batchPreview', valid ?
    '<h3>获得 ' + names[r.out || r.id] + ' ×' + n * r.n + '</h3>' +
    costs.map(([id, cost]) => '<div class="row"><span class="grow">' + names[id] +
      ' −' + cost * n + '</span>剩余 ' + (count(s, id) - cost * n) + '</div>').join('') +
    (costs.some(([id, cost]) => count(s, id) === cost * n) ? '<p class="warn">将用完部分材料</p>' : '') :
    available ? '<p class="warn">请输入 1 至 ' + available + ' 的整数。</p>' :
      '<p class="warn">当前材料不足，请补充后再试。</p>');
}
function machineDesc(r) {
  const { input, output, period } = CV.line(s, r);
  const cost = Object.keys(input).length ? list(input) + ' → ' : '';
  if (CV.sources[r.id])
    return cost + CV.sources[r.id] + ' SU / 台' + (cost ? '，每 ' + period + ' 秒续一次' : '，可叠加');
  const load = CV.loads[r.id] ? ' · 负载 ' + CV.loads[r.id] * s.rpm + ' SU' : '';
  return cost + list(output) + ' / ' + +period.toFixed(2) + ' 秒（单台）' + load + (r.desc ? ' · ' + r.desc : '');
}
function recipe(r) {
  const { id, cost, n, type, max } = r,
    open = unlocked(s, r),
    num = s.made[id] || 0,
    done = num >= max,
    can = CV.craftable(s, r),
    batch = batchSize(r);
  let info = type === 'machine' ? machineDesc(r) : r.desc;
  if (open && !done && ['cpu', 'provider', 'bus'].includes(id) && CV.channels(s) >= CV.capacity(s))
    info = '频道已满，请先建造致密线缆';
  if (open && !done && id === 'villager' && num >= CV.beds(s))
    info = '住处已满，请先建造村舍';
  const lack = r.need.filter((k) => !has(s, k)).map((k) => btn('locate:' + k, names[k] + ' ›', 'link'));
  if (id === 'spire' && !open && Object.values(s.dragons).some((v) => v !== 4)) lack.push('双龙成年');
  const action = id === 'villager' ? '招募' : type === 'item' ? '合成' : type === 'machine' ? '建造' : '制作';
  const quantity = !num || max === 1 ? '' : type === 'machine'
    ? btn('manage:' + id, '已建 ' + num + ' / ' + max + ' ›', 'link fleetLink', false, 'title="查看生产线"')
    : '<em>' + (id === 'villager' ? '已招募 ' : '已建 ') + num + ' / ' + (id === 'villager' ? CV.beds(s) : max) + '</em>';
  const buttons = done ? '<em>✓ 完成</em>' : !open ? '<em>未解锁</em>' :
    btn('make:' + id, action, can ? 'green' : '', !can) +
    (type === 'item' || (type === 'machine' && batch > 1)
      ? btn('batch:' + id, '批量', 'batch', batch < 2, 'aria-label="批量' + action + names[id] + '，最多 ' + batch + ' 次"') : '');
  return `<article data-id="${id}" class="recipe ${done ? 'done' : !open ? 'locked' : can ? 'ready' : ''}"><div class="row">${icon(id, 'lg')}<div class="grow"><b>${names[id]}${n > 1 ? ' ×' + n : ''}</b> ${quantity}
 ${info ? '<small>' + info + '</small>' : ''}</div>${buttons}</div>
 ${done ? '' : '<div class="costs">' + costs(cost) + '</div>'}${!open ? '<small class="warn">需要 ' + lack.join(' ') + '</small>' : ''}</article>`;
}
function checklist() {
  if (stage(s) === 3)
    return '<div class="trail"><b>✓ 新手指引完成 · 熔炉已建成</b>' +
      '<p>接下来按阶段目标推进。点「目标」定位配方，点材料查看来源。</p>' +
      btn('locate:shop', '查看铁匠工坊 ›', 'flat') + btn('guide', '完整路线 ›', 'link') + '</div>';
  const steps = [
    ['wood', '采集 2 个原木', count(s, 'wood') * 4 + count(s, 'plank') >= 6],
    ['plank', '合成 2 次木板', count(s, 'plank') >= 6],
    ['bench', '建造工作台', has(s, 'bench')],
    ['bread', '采小麦，烤 ' + byId.villager.cost.bread + ' 个面包', count(s, 'bread') >= byId.villager.cost.bread || has(s, 'villager')],
    ['villager', '备 ' + byId.villager.cost.plank + ' 块木板，招募村民', has(s, 'villager')],
    ['stick', '用木板制作木棍', count(s, 'stick') >= 2 || has(s, 'pick')],
    ['pick', '制作木镐，开放石场', has(s, 'pick')],
    ['kiln', '用 ' + byId.kiln.cost.stone + ' 个圆石砌成熔炉', has(s, 'kiln')],
  ];
  if (has(s, 'bench')) steps.splice(0, 3);
  const todo = steps.findIndex((a) => !a[2]);
  return (
    '<div class="trail"><b>新手指引</b>' +
    steps
      .map(
        ([id, t, done], i) =>
          '<div class="row ' +
          (i === todo ? 'current' : '') +
          '">' +
          icon(id) +
          '<span class="grow">' +
          t +
          '</span>' +
          (done ? '✓' : i === todo ? '下一步' : '◇') +
          '</div>',
      )
      .join('') +
    '</div>'
  );
}
function overloadLink(query) {
  if (!['超载', '超载挑战', 'overload', CV.foes.keeper.name, CV.foes.lord.name].includes(query.toLowerCase())) return '';
  if (s.battle || s.reward) return '<p class="hint">战斗和选牌结束后，可查看「探索 → 超载挑战」。</p>';
  return btn('tripTab:overload', '探索 → 超载挑战 ›', 'flat');
}
function baseRecipes() {
  const query = craftSearch.trim().toLowerCase();
  const filt = recipes.filter((r) => {
    if (r.pack !== 'base') return false;
    if (filter === 'book')
      return [r.id, names[r.id], ...Object.keys(r.cost).map((k) => names[k])]
        .some((label) => label.toLowerCase().includes(query));
    if (!unlocked(s, r) || (s.made[r.id] || 0) >= r.max) return false;
    return filter === 'all' || (filter === 'able' ? CV.craftable(s, r) > 0 : r.type === filter);
  });
  const goal = stages[stage(s)][1];
  if (filter === 'all') {
    const priority = (r) => r.id === goal ? 0 : !has(s, r.id) && byId[goal]?.need.includes(r.id) ? 1 : 2;
    filt.sort((a, b) => priority(a) - priority(b));
  }
  return (
    (filter === 'all' && goal === 'shop' ? checklist() : '') +
    filt.map(recipe).join('') + (filter === 'all' && stage(s) < 3 ? checklist() : '') ||
    (filter === 'book' && overloadLink(query)) ||
    '<p class="hint">当前没有符合条件的配方。切换到「图鉴」查看前置条件。</p>'
  );
}
function forecast() {
  const changes = CV.forecast(s);
  const body = changes
    .map(
      ([k, net, n]) =>
        '<div class="row projected">' +
        icon(k) +
        '<span class="grow">' +
        names[k] +
        '</span><span class="' +
        (net < 0 ? 'warn' : 'enough') +
        '">' +
        (net > 0 ? '+' : '') +
        net +
        '</span><b>→ ' +
        n +
        '</b></div>',
    )
    .join('');
  modal(
    box(
      '未来 60 秒',
      '<p>按当前村民分工、燃料、设备、货运、订单和食物效果推演。右侧为预计结余，未计手动操作。</p>' +
        (body || '<p>预计库存不变。检查生产线是否暂停、缺料或过载。</p>') +
        '<small>仓库中点选材料可设置保留量。</small>',
      btn('forecast', '重新计算') + btn('close', '完成', 'green'),
    ),
  );
}
function village() {
  const n = s.made.villager || 0, free = CV.idle(s);
  const jobs = Object.entries(CV.jobs).map(([id, job]) => {
    const have = s.jobs[id] || 0, open = has(s, job.need);
    const secs = +(job.time / CV.villageRate(s)).toFixed(2);
    return '<article class="recipe staff"><div class="row">' + icon(job.icon) +
      '<div class="grow"><b>' + job.name + '</b><small>' +
      (open ? '每人每 ' + secs + ' 秒产出 ' + list(job.output) : '需要' + names[job.need]) + '</small></div>' +
      (open ? btn('job:' + id + ':-1', '−', '', !have, 'aria-label="撤回一名' + job.name + '"') +
        '<b>' + have + '</b>' + btn('job:' + id + ':1', '＋', '', !free, 'aria-label="增派一名' + job.name + '"')
        : btn('locate:' + job.need, '查看工具', 'flat')) +
      '</div>' + (open ? bar((s.labor[id] || 0) / job.time) : '') + '</article>';
  }).join('');
  return '<div class="control settlement"><img class="scene" alt="村庄与麦田" src="' + Landscape.panorama('village') + '">' +
    title('村庄分工', '住处 ' + n + ' / ' + CV.beds(s) + '　待命 ' + free) +
    '<small>村民工作不消耗面包。先点「−」撤回工人，再点「＋」调派。换岗保留各工种进度。</small></div>' +
    (n ? jobs : '') + recipe(byId.villager) + recipe(byId.hut) + recipe(byId.field) + (!n ? jobs : '');
}
function shaftPanel() {
  const [load, cap] = CV.stress(s), max = CV.maxRpm(s);
  const shortage = load > cap;
  const message = shortage ? '过载 · 差 ' + (load - cap) + ' SU' : cap ? '可用 ' + (cap - load) + ' SU' : '尚未供能';
  return '<div class="heading"><b>传动轴　' + load + ' / ' + cap + ' SU</b><em class="' +
    (shortage ? 'warn' : '') + '">' + message + '</em></div>' + bar(load / (cap || 1), shortage ? 'red' : '') +
    '<div class="actions rpm">' + [8, 16, 32, 64].map((n) =>
      btn('rpm:' + n, n + ' RPM', s.rpm === n ? 'on' : '', n > max)).join('') + '</div>' +
    '<small>' + (shortage ? '机械负载已停机。降速、停用部分机器或增加动力源。' :
      '转速与负载同步翻倍。' + (max === 8 ? '建风车解锁 16 RPM。' : max === 16 ? '建蒸汽机解锁 32 RPM。' :
        max === 32 ? '建电动机或车床解锁 64 RPM。' : '停用部分机器可减少负载。')) + '</small>';
}
function powerPanel() {
  const { supply, demand } = CV.ratedPower(s);
  return '<div class="control energy">' + shaftPanel() +
    '<div class="resources">' + ['coal', 'rf'].map((k) => btn('info:' + k, icon(k, 'mini') + names[k] + ' ' +
      amount(count(s, k)) + (s.reserve[k] ? '　留 ' + s.reserve[k] : ''), 'flat')).join('') + '</div>' +
    (has(s, 'grid') ? '<small>开机设备额定功率　发电 ' + +supply.toFixed(2) + ' RF/s　用电 ' +
      +demand.toFixed(2) + ' RF/s' + (demand > supply ? '　<span class="warn">满载时需补电</span>' : '') +
      '</small>' : '') +
    (has(s, 'wheel') ? '' : btn('locate:wheel', icon('wheel') + '从水轮开始 ›', 'flat')) + '</div>';
}
function unitDialog(k) {
  const n = CV.running(s, k), total = s.made[k];
  modal(box('调节开机数量',
    '<div class="row">' + icon(k, 'xl') + '<b>' + names[k] + '　共 ' + total + ' 台</b></div>' +
    '<p>' + machineDesc(byId[k]) + '</p><label>开机台数<input id="unitCount" type="number" inputmode="numeric" ' +
    'min="0" max="' + total + '" step="1" required value="' + n + '"></label>' +
    '<div class="actions presets">' + [...new Set([0, 1, Math.floor(total / 2), total])].map((v) =>
      btn('chooseUnits:' + v, v === total ? '全开' : v === 0 ? '停机' : v + ' 台')).join('') +
    '</div><small>' + (k === 'train' ? '停机保留在途货物，新编组在下一次发车时生效。' :
      '停机保留进度和已付燃料，未开机的设备不占用应力。') + '</small>',
    btn('close', '取消') + btn('confirmUnits:' + k, '应用', 'green')));
  $('unitCount').select();
}
function unitButtons(k) {
  const n = CV.running(s, k), max = s.made[k];
  return '<div class="units">' +
    (max > 1 ? btn('units:' + k + ':-1', '−', '', !n, 'aria-label="减少开机台数"') +
      btn('editUnits:' + k, n + '/' + max, 'unitNumber', false, 'title="输入开机台数"') +
      btn('units:' + k + ':1', '＋', '', n >= max, 'aria-label="增加开机台数"') : '') +
    btn('toggle:' + k, s.off[k] ? '启动' : '暂停', s.off[k] ? 'green' : '') +
    (max > 1 && n < max ? btn('allUnits:' + k, '全开', 'flat') : '') + '</div>';
}
function expandMachine(k) {
  return btn('locate:' + k, icon(k), 'flat expandMachine', false,
    'title="查看配方与扩建" aria-label="扩建' + names[k] + '"');
}
function lineRow(k) {
  const r = byId[k], n = CV.running(s, k);
  const { input, output, period, status, capacity, nextCharge } = CV.line(s, r);
  const source = CV.sources[k];
  const fuel = s.fuel[k] ? ' · 每台每 ' + period + ' 秒消耗 ' + list(input) +
    (nextCharge ? ' · ' + Math.ceil(nextCharge) + ' 秒后再次消耗' : '') : '';
  const interval = period / (n || 1);
  const pace = interval < 1 ? ' · 每秒 ' + +(1 / interval).toFixed(2) + ' 批' : ' / ' + +interval.toFixed(2) + ' 秒';
  const info = source ? '供给 ' + capacity + ' SU' + fuel :
    (Object.keys(input).length ? list(input) + ' → ' : '') + list(output) +
    (n ? pace : ' · 单台 ' + +period.toFixed(2) + ' 秒') +
    (CV.loads[k] ? ' · ' + n * CV.loads[k] * s.rpm + ' SU' : '');
  return '<article class="recipe lineRow" data-line="' + k + '"><div class="row">' + expandMachine(k) +
    '<div class="grow"><b>' + names[k] + ' ×' + s.made[k] + '</b> <em class="' + (status ? 'warn' : '') + '">' +
    (status || '运行中') + '</em><small>' + info + '</small></div>' + unitButtons(k) + '</div>' +
    (source ? (fuel ? bar(nextCharge / period, 'gold') : '') : bar(s.work[k] || 0)) + '</article>';
}
function railway() {
  if (!has(s, 'train')) return recipe(byId.train) + '<p class="hint">建造后可直达铜港。远征归来可开通更多货运线路。</p>';
  const trip = s.convoy, line = CV.railInfo(s), next = CV.freight[s.route];
  return '<div class="control rail">' +
    '<img class="scene" alt="高架铁路与货运列车" src="' + Landscape.panorama('rail') + '">' +
    '<div class="row" data-line="train">' + expandMachine('train') + '<div class="grow"><b>物流列车 ×' + s.made.train + '</b> <em>' + line.status +
    '</em><small>累计到站 ' + s.deliveries + ' 列</small></div>' + unitButtons('train') + '</div>' +
    (trip ? '<b>' + CV.freight[trip.key].name + ' → 工坊</b>　' + trip.units + ' 列 · 剩余 ' + Math.ceil(trip.left) +
      ' 秒' + bar(1 - trip.left / trip.time, 'gold') + '<small>在途货物 · ' + list(line.onboard) + '</small>' : '') +
    '<small>下一班 · ' + next.name + '　单列 ' + list(line.input) + ' → ' + list(line.output) + ' / ' +
    line.period + ' 秒</small><small>按可用库存发车，出发时扣料。暂停保留在途货物，调线和编组从下一班生效。</small></div>' +
    Object.entries(CV.freight).map(([key, route]) => {
      const open = CV.routeOpen(s, key), active = key === s.route;
      const { input, output, period } = CV.railInfo(s, key);
      return '<div class="recipe row"><div class="grow"><b>' + route.name + '</b> <em>' + period + ' 秒</em><small>' +
        (open ? list(input) + ' → ' + list(output) : '探索' + CV.regions[key].name + '后开通') + '</small></div>' +
        (open ? btn('route:' + key, active ? '已选' : '调线', active ? 'on' : '', active)
          : btn('tripTab:map', '探索 ›', 'flat')) + '</div>';
    }).join('');
}
function factory() {
  const rows = Object.keys(s.made).filter((k) => s.made[k] && byId[k].type === 'machine' && k !== 'train' &&
    (lineFilter === 'all' || (lineFilter === 'power') === !!(CV.sources[k] || byId[k].output.rf)));
  const forecastButton = btn('forecast', '查看 60 秒生产预测　›', 'flat forecast');
  if (lineFilter === 'rail') return forecastButton + railway();
  return forecastButton + (lineFilter === 'process' ? '' : powerPanel()) +
    '<p class="hint">加工速度 ×' + CV.speed(s).toFixed(1) + ' · 动力源先续燃料，其余按建造顺序取料。点设备图标扩建，点台数调整开机数量。</p>' +
    (lineFilter === 'all' && has(s, 'train') ? btn('lines:rail', icon('train') + CV.freight[s.route].name +
      ' · ' + CV.railInfo(s).status + '　调度 ›', 'freightLink') : '') +
    (rows.map(lineRow).join('') || '<p class="hint">暂无这类设备。在合成页查看设备配方。</p>');
}
function packSite() {
  const j = areas.findIndex((a) => a[4] === pack);
  if (j < 0) return '';
  const [label, id, need] = areas[j], open = CV.siteOpen(s, j);
  return btn(open ? 'site:' + j : 'locate:' + need, icon(id) + label + ' · ' + names[id] +
    (open ? '　前往采集 ›' : '　需' + names[need] + ' ›'), 'flat packSite');
}
function packControl() {
  switch (pack) {
    case 'create':
      return shaftPanel() + '<small>水轮、风车、蒸汽机与辊压机在基础合成页。接上粉碎轮、搅拌器与机械手，加装货运时刻表。</small>' +
        btn('locate:roller', '查看辊压机 ›', 'flat') + btn('lines:power', '管理动力 ›', 'flat');
    case 'ae': {
      const valid = recipes.filter((r) => r.type === 'item' && unlocked(s, r));
      if (!valid.some((r) => r.id === target)) target = valid[0].id;
      return `频道 ${CV.channels(s)} / ${CV.capacity(s)}　订单 ${s.orders.length} / ${CV.slots(s)}
 <small>每个订单占用一对 CPU 和供应器。每秒合成一次。建造存储元件后会自动制作缺失的中间材料。</small>
 <div class="actions">${btn('prev', '◀')}<b>${names[target]}</b>${btn('next', '▶')}${[1, 8, 16, 128]
   .filter((n) => n < 128 || has(s, 'drive'))
   .map((n) => btn('order:' + n, '×' + n, '', s.orders.length >= CV.slots(s)))
   .join('')}</div>${costs(byId[target].cost)}
 ${has(s, 'bus') ? '<div class="actions">维持库存 ' + (s.stock ? names[s.stock.id] + ' ×' + s.stock.n : '关闭') + [16, 64, 128].map((n) => btn('stock:' + n, '设为 ' + n)).join('') + btn('stock:0', '关闭') + '</div><small>使用上方选中的样板。低于目标时占用空闲 CPU 补货，关闭后已有订单继续。</small>' : ''}
 ${s.orders.map((o, i) => '<div class="row">' + names[o.id] + ' · 剩 ' + o.left + ' 次 ' + (CV.pattern(s, o.id) ? '执行 ' + names[CV.pattern(s, o.id)] : '等待原料') + btn('cancel:' + i, '取消') + '</div>').join('')}`;
    }
    case 'thermal':
      return (
        '共享电量 ' +
        count(s, 'rf') +
        ' RF<small>能源炉消耗煤炭，磨粉机产出铁粉与矿渣。红石炉炼铁，感应炉回收矿渣。</small>'
      );
    case 'mek':
      return (
        '共享电量 ' +
        count(s, 'rf') +
        ' RF · 氧气 ' +
        count(s, 'oxygen') +
        btn('rich', s.rich ? '富集仓 · 污浊粉模式' : '富集仓 · 铁矿模式', 'flat') +
        (has(s, 'inject') ? btn('quad', s.quad ? '净化仓 · 晶片模式' : '净化仓 · 铁矿模式', 'flat') : '') +
        '<small>点击切换。两倍线直接富集铁矿。三倍线需净化仓 → 破碎机 → 富集仓（污浊粉）→ 充能冶炼炉。四倍线在净化前加入化学压射仓，切换到晶片和污浊粉模式。</small>'
      );
    case 'farm':
      return (
        '热餐 ' +
        (s.buff.soup ? Math.ceil(s.buff.soup) + ' 秒' : '未生效') +
        '　' +
        btn('auto', '自动续餐 ' + (s.auto ? '开' : '关'), '', !has(s, 'feast')) +
        '<small>制作有机肥，放入堆肥箱熟化。厨锅产出的炖菜可在采集区食用。</small>'
      );
    case 'calamity': {
      const key = CV.nextCalamity(s);
      if (s.battle || s.reward) return btn('tripTab:boss', s.reward ? '继续选牌' : '返回战斗', 'green');
      return (key ? '灾厄挑战 · ' + (CV.foes[key].arena + 1) + ' / 3'
        : '全部首领已击败 · ' + (has(s, 'relic') ? CV.relics.relic : '可制作灾厄圣物')) +
        btn('tripTab:overload', '超载挑战 ›', 'flat') + (key ? bossCard(key) : '');
    }
    case 'ice':
      return (
        '<img class="scene" alt="龙巢" src="' +
        Landscape.vignette(3, s.dragons) +
        '">' +
        ['fire', 'frost']
          .map((k) => {
            const n = s.dragons[k];
            return (
              '<div class="row">' +
              icon(k) +
              names[k] +
              ' ' +
              (n
                ? n === 4
                  ? '成年'
                  : '阶段 ' + n + btn('feed:' + k, '喂养 · 面包 ×' + n, '', count(s, 'bread') < n)
                : s.inc?.type === k
                  ? '孵化中 ' + Math.ceil(s.inc.t) + ' 秒'
                  : ['lava', 'water']
                      .map((v) =>
                        btn(
                          'hatch:' + k + ':' + v,
                          v === 'lava' ? '熔岩' : '水池',
                          '',
                          !has(s, 'hatch') || !!s.inc,
                        ),
                      )
                      .join('')) +
              '</div>'
            );
          })
          .join('') +
        '<small>探索龙巢轮流获得两种蛋。火龙用熔岩，冰龙用水池。每条成年龙每 6 秒消耗 2 铁锭和 1 龙鳞锻造 1 龙钢（需锻炉）。</small>' +
        bar(s.forgeTime / 6)
      );
  }
}
function departure(key) {
  const region = CV.regions[key];
  return has(s, region.need)
    ? btn('scout:' + key, '出发 · ' + region.time / (has(s, 'observatory') ? 2 : 1) + ' 秒', 'green', !CV.canScout(s, key))
    : btn('locate:' + region.need, '需' + names[region.need] + ' ›', 'flat');
}
function mapCard(key, region) {
  const open = has(s, region.need), guard = CV.foes[region.foe];
  return '<article class="recipe travel ' + (open ? '' : 'locked') + '">' +
    '<img class="scene" alt="' + region.name + '" src="' + Landscape.panorama(key) + '">' +
    '<div class="row"><div class="grow"><b>' + region.name + '</b> <em>' +
    (s.visited[key] ? '已探访 ' + s.visited[key] + ' 次' : '未探访') + '</em>' +
    '<small>' + region.desc + '</small><small>守卫 · ' + guard.name + '　生命 ' + guard.hp +
    (guard.overload ? '　<span class="warn">抵达后可选超载挑战</span>' : '') +
    '</small><small>基础收获 · ' + list(region.safe) + '</small></div>' + departure(key) + '</div>' +
    '<div class="costs">' + costs(region.cost) + '</div></article>';
}
function battlefield(key, enraged = false) {
  const f = CV.foes[key];
  return f.zone ? Landscape.panorama(f.zone, key, enraged) : Landscape.vignette(f.arena);
}
function overloadRules(key) {
  const mode = CV.foes[key].overload;
  return '<small>敌方开场护甲 ' + mode.armor + '。回合结束时若能量为 0，炉温额外扣 ' + mode.heat +
    ' 点生命。<span class="warn">胜利多得 ' + list(mode.loot) + '。</span></small>';
}
function overloadButton(key) {
  if (!CV.foes[key].overload || !CV.canFight(s, key)) return '';
  return '<div class="overload">' + btn('overload:' + key, '超载挑战') +
    overloadRules(key) + '</div>';
}
function overloadRoute(key) {
  const foe = CV.foes[key];
  if (CV.canFight(s, key)) return btn('overload:' + key, '开始超载挑战', 'hot') +
    (foe.zone ? btn('tripTab:map', '查看远征收获 ›', 'flat') : '');
  if (foe.zone) {
    const region = CV.regions[foe.zone];
    if (s.trip) {
      const status = s.trip.key !== foe.zone ? '先结束' + CV.regions[s.trip.key].name + '的远征。'
        : '正在前往' + region.name + '，还需 ' + Math.ceil(s.trip.left) + ' 秒。';
      return status + btn('tripTab:map', '查看远征 ›', 'flat');
    }
    return '远征' + region.name + '，抵达后可挑战。' + departure(foe.zone) +
      '<div class="costs">' + costs(region.cost) + '</div>';
  }
  if (!s.mods.includes('calamity')) return '本世界未启用「灾厄」。创建世界时可选择此拓展。';
  if (s.slain[key]) return '已征服，无法再次挑战。';
  const next = CV.nextCalamity(s);
  if (next !== key) return btn('tripTab:boss:' + next, '先挑战' + CV.foes[next].name + ' ›', 'flat');
  return btn('locate:' + foe.need, '建造' + names[foe.need] + ' ›', 'flat');
}
function overloadPanel() {
  return '<p class="hint">开战前手动选择超载，<b>无需怒气</b>。回合结束时留 1 点能量即可避开炉温伤害。</p>' +
    Object.entries(CV.foes).filter(([, foe]) => foe.overload).map(([key, foe]) => {
      const route = foe.zone ? CV.regions[foe.zone].name + ' · 可重复远征' : '灾厄 · 普通和超载共用首胜';
      return '<article class="recipe challenge"><b>' + foe.name + '</b> <em>' + route + '</em>' +
        overloadRules(key) +
        (foe.zone ? '' : '<small>击败' + CV.foes[CV.calamity[foe.arena - 1]].name + '，建造' + names[foe.need] + '后开放。</small>') +
        '<div class="route">' + overloadRoute(key) + '</div></article>';
    }).join('');
}
function bossCard(key) {
  const f = CV.foes[key], won = s.slain[key], needs = [];
  if (f.arena > 0 && !s.slain[CV.calamity[f.arena - 1]]) needs.push('先击败' + CV.foes[CV.calamity[f.arena - 1]].name);
  if (f.zone && !s.visited[f.zone]) needs.push(btn('tripTab:map', '探访' + CV.regions[f.zone].name + ' ›', 'link'));
  if (f.arena > 0 && has(s, f.need)) needs.push(names[f.need] + '（不消耗）');
  if (!has(s, f.need)) needs.push(btn('locate:' + f.need, names[f.need] + ' ›', 'link'));
  return '<article class="recipe travel" data-boss="' + key + '"><img class="scene" alt="' + f.name + '" src="' +
    battlefield(key) + '"><div class="row"><div class="grow"><b>' + f.name + '</b> <em>' +
    (won ? '已征服' : '生命 ' + f.hp) + '</em><small>' + f.tip + '</small></div>' +
    (won ? icon(Object.keys(f.loot)[0]) : btn('engage:' + key, '召唤', 'green', !CV.canFight(s, key))) +
    '</div><small>首胜 · ' + list(f.loot) + (f.overload ? '　<span class="warn">普通和超载共用首胜，获胜后无法再战。</span>' : '') + '</small>' +
    (won ? '' : '<div class="costs">' + costs(f.cost) + '</div>' + (needs.length ? '<small>需要 ' + needs.join(' ') + '</small>' : '')) + overloadButton(key) + '</article>';
}
function expedition() {
  const t = s.trip, zone = CV.regions[t.key];
  const events = zone.events[t.event];
  return '<article class="control travel"><img class="scene" alt="' + zone.name + '" src="' +
    Landscape.panorama(t.key, t.left ? '' : zone.foe) + '">' +
    title(zone.name, t.left ? '还有 ' + Math.ceil(t.left) + ' 秒' : '已抵达') +
    (t.left ? bar(1 - t.left / t.time, 'gold') + '<small>队伍正在途中。' +
        (CV.foes[zone.foe].overload ? '抵达后可选择普通迎战或超载挑战。' : '可以继续生产，抵达后等待你决定。') + '</small>'
      : '<p>' + events[0] + '前方守卫 · ' + CV.foes[zone.foe].name + '　生命 ' + CV.foes[zone.foe].hp + '</p>' +
        '<small>带回 ' + list(CV.tripLoot(s)) + '</small><small>迎战获胜再得 ' + list(zone.extra) +
        '，失败仍可带回基础收获。</small><div class="actions">' + btn('settle', '带回物资') +
        btn('engage:' + zone.foe, '迎战守卫', 'green') + '</div>' + overloadButton(zone.foe)) + '</article>';
}
function rewardPanel() {
  return '<section class="control"><b>选 1 张加入牌组 · ' + s.deck.length + ' / 60</b>' +
    '<div class="cardRow choices">' + s.reward.options.map(id =>
      cardButton(id, s.deck.length < 60 ? 'reward:' + id : '')).join('') + '</div>' +
    (s.deck.length >= 60 ? '<small>牌组已满，请换取铁锭。可在铁匠工坊精简牌组。</small>' : '') +
    '<div class="actions">' + (s.reward.refreshed ? '' :
      btn('reward:refresh', '刷新一次 · 面包 ×1', '', !count(s,'bread') || s.deck.length >= 60)) +
      btn('reward:skip', '跳过 · 获得 2 铁锭') + '</div></section>';
}
function deckPanel() {
  const pool = CV.availableCards(s);
  const entry = id => {
    const c = CV.cards[id], n = s.deck.filter(k => k === id).length;
    const origin = c.need ? names[c.need] : c.pack ? packs[c.pack][0] : '基础';
    return '<article class="recipe row">' + icon(c.icon || c.need) + '<div class="grow"><b>' +
      c.name + (n ? ' ×' + n : '') + '</b> · ' + c.cost + ' 能量<small>' + origin + ' · ' +
      [c.attack ? c.attack + (c.hits ? ' ×' + c.hits : '') + ' 伤害' : '', c.block && id !== 'rally' ? c.block + ' 格挡' : '',
        c.text].filter(Boolean).join('，') + '</small></div>' +
      (n && has(s, 'shop') ? btn('removeCard:' + id, '移除', 'flat', !CV.canRemove(s, id)) : '') + '</article>';
  };
  return title('随行牌组', s.deck.length + ' / 60') +
    '<p class="hint">守卫战获胜可选牌。建成铁匠工坊后，每场可留牌 1 次，也可在战斗外花 4 铁锭移除一张。至少保留 10 张和一张攻击牌。</p>' +
    [...new Set(s.deck)].map(entry).join('') +
    title('已装备遗物') + (s.relics.map(id => '<div class="row recipe">' + icon(id) +
      '<div>' + names[id] + '<small>' + CV.relics[id] + '</small></div></div>').join('') || '<p>尚无遗物</p>') +
    title('可选新牌') + pool.filter(id => !s.deck.includes(id)).map(entry).join('') +
    title('待解锁') + Object.keys(CV.cards).filter(id => CV.cards[id].need && !pool.includes(id)).map(entry).join('');
}
function cardButton(id, action, live = false, held = false) {
  const c = CV.cards[id], p = live ? CV.preview(s, id) : c;
  const kind = c.curse ? 'curse' : c.attack !== undefined ? 'attack' : c.block ? 'defend' : 'skill';
  const attack = live ? p.hit : c.attack;
  const lines = [c.attack !== undefined && (live || c.attack) ? attack + (c.hits ? ' ×2' : '') + ' 伤害' : '',
    c.block && (live || id !== 'rally') ? p.block + ' 格挡' : '', c.text, live && p.reason !== '诅咒' ? p.reason : ''];
  return btn(action, '<span class="price">' + (c.curse ? '咒' : p.cost) + '</span>' + icon(c.icon || c.need) +
    '<b>' + c.name + '</b>' + (held ? '<span class="held">待留</span>' : '') +
    '<span>' + lines.filter(Boolean).join(' · ') + '</span>', 'handCard ' + kind,
    !!p.reason || !action);
}
function holdButton(b) {
  if (!has(s, 'shop')) return '';
  if (b.heldUsed) return btn('reserveCard', '工坊留牌 · 本场已用完', '', true);
  if (b.held !== null) return btn('reserveCard', '已选 ' + CV.cards[b.hand[b.held]].name + ' · 更改 ›', 'on');
  const available = b.hand.some(id => !CV.cards[id].curse);
  return btn('reserveCard', available ? '工坊留牌 · 每场 1 次' : '工坊留牌 · 暂无可留牌', '', !available);
}
function combat() {
  const b = s.battle, enemy = CV.foes[b.key], player = CV.equipment(s), next = CV.intent(s);
  const rage = CV.anger(s);
  const effects = [
    next.effect, next.burn && '我方灼烧 ' + next.burn, next.curse && '诅咒伤害 ' + next.curse,
    b.overload && (next.heat ? '炉温 −' + next.heat : '留 1 能量冷却'),
    b.armor && '敌护甲 ' + b.armor, b.burn && '敌灼烧 ' + b.burn, b.ward && '风障 ×' + b.ward,
    b.assembly && '装配 ×' + b.assembly, b.boost && '增幅 ×' + b.boost,
    ...b.allies.map(ally => '助战' + (ally.guard ? '防' : '攻') + ' · ' + ally.left + ' 回合'),
  ];
  const stats = (name, hp, max, theme) => '<div><div class="heading"><b>' + name + '</b><em>' +
    hp + ' / ' + max + '</em></div>' + bar(hp / max, theme) + '</div>';
  return '<section class="control encounter"><img class="scene" alt="' + enemy.name + '" src="' +
    battlefield(b.key, next.enraged) + '">' + title((b.overload ? '超载 · ' : '') + enemy.name,
      '回合 ' + (b.turn + 1) + (next.enraged ? ' · 狂暴' : '')) +
    '<div class="vitals">' + stats('我方', b.hp, player.hp, '') + stats('敌方', b.enemy, enemy.hp, 'red') + '</div>' +
    '<div class="intent" aria-live="polite"><b>' + next.name + ' · 来袭 ' +
      (next.hits > 1 ? next.hit + ' ×' + next.hits : next.damage) + '</b><span>格挡 ' + b.block + '</span>' +
      '<strong class="' + (next.loss >= b.hp ? 'fatal' : next.loss ? 'wound' : '') + '">' +
      (next.loss ? '现在结束 −' + next.loss + ' 生命' : '结束无伤') + '</strong>' +
      effects.filter(Boolean).map(txt => '<span>' + txt + '</span>').join('') + '</div>' +
    '<div class="turnBar"><b>能量 ' + b.energy + '</b>' +
    (rage.unlocked ? '<span>怒气 ' + b.rage + ' / ' + rage.cap + '</span>' +
      btn('act:rage', '怒气释放 · ' + rage.damage, 'rage', b.rage < rage.cap) : '') +
    (b.focus ? '专注 ' + b.focus : '') + holdButton(b) +
    btn('act:end', '结束回合', 'green') + '</div>' +
    '<div class="cardRow">' + b.hand.map((id,i) => cardButton(id, 'play:' + i, true, b.held === i)).join('') + '</div>' +
    '<small class="combatLog" aria-live="polite">本回合伤害 ' + b.dealt + '　上次承伤 ' + b.taken +
    '　面包 ×' + amount(count(s, 'bread')) + '（余 ' + b.heals + ' 次）</small>' +
    '<div class="turnBar">' +
    btn('piles', '抽 ' + b.draw.length + ' · 弃 ' + b.discard.length + ' · 消耗 ' + b.exhaust.length + ' ›', 'flat') +
    btn('act:flee', '撤退', 'flat') + '</div>' +
    '<small>每回合 3 能量，结束时弃手牌、清空格挡，再抽 5 张。' + (rage.unlocked ? '攻击和受击积累怒气，满时可免费释放。' : '') + (enemy.tip || '') + '</small></section>';
}
function explore() {
  if (s.battle) return combat();
  if (s.reward) return rewardPanel();
  if (tripFilter === 'deck') return deckPanel();
  if (tripFilter === 'overload') return overloadPanel();
  const player = CV.equipment(s);
  const gear = '<div class="row loadout">' + icon(has(s, 'blade') ? 'blade' : has(s, 'sword') ? 'sword' : 'bread') +
    '<div class="grow"><b>远征队</b><small>生命 ' + player.hp + '　攻击牌 +' + player.power +
    '　初始格挡 ' + player.guard + '</small></div>' +
    (tripFilter === 'gear' ? btn('tripTab:map', '返回地图 ›', 'flat') : btn('tripTab:gear', '整备 ›', 'flat')) + '</div>';
  if (tripFilter === 'gear') return gear + '<p class="hint">装备制成后自动穿戴。出发和战斗补给都需要面包。</p>' +
    ['bread', 'sword', 'shield', 'blade', 'observatory'].map((id) => recipe(byId[id])).join('');
  if (tripFilter === 'boss') return gear + '<p class="hint">远征收集召唤物，获胜才扣除。钟主与岚龙的战利品可建群星观测台，建成后仍保留遗物效果。</p>' +
    CV.worldBosses(s).map(bossCard).join('');
  return gear + (s.trip ? expedition() :
    '<p class="hint">选择一地出发，抵达后可带回物资或迎战守卫。首次归来会开通对应货运站。</p>' +
    Object.entries(CV.regions).map(([k, r]) => mapCard(k, r)).join(''));
}
function gatherRow([label, id, req, pool, mod], j) {
  if (mod && !s.mods.includes(mod)) return '';
  const current = CV.harvest(s, j);
  const first = current ? Object.keys(current.drop)[0] : id;
  const details = current ? list(current.drop) : '需要' + names[req];
  const gauge = current ? '<i style="width:' + current.done / current.effort * 100 + '%"></i>' : '';
  const note = mod ? packs[mod][0] + ' · ' : '';
  const tip = note + '可能获得 ' + Object.keys(pool).map((k) => names[k]).join('、');
  return btn('gather:' + j,
    icon(first, 'lg') + '<span class="grow"><b>' + label + '</b>' +
    (current ? '<em>' + (current.tool ? names[current.tool] : '徒手') + ' · ' + current.left + ' 击</em>' : '') +
    '<small>' + details + '</small></span><span class="balance">' + (current ? amount(count(s, first)) : '◇') +
    '</span>' + gauge, 'area row a' + j, !current, 'title="' + tip + '"');
}
function render() {
  if (!s) return;
  const i = stage(s),
    [name, k, desc] = stages[i];
  put('saved', muteStorage ? '⚠ 请导出' : '✓ 自动保存');
  $('worldLabel').textContent = (muteStorage ? '⚠ 请导出 · ' : '') + s.name;
  put(
    'mobile',
    [
      ['gather', '采集'],
      ['craft', '工坊'],
      ['bag', '进度与仓库'],
    ]
      .map(([v, l]) => btn('view:' + v, l, view === v ? 'on' : ''))
      .join(''),
  );
  $('columns').dataset.view = view;
  put('gatherHead', title('手动采集', '连点或按住 · 预览本轮'));
  put('areas', areas.map(gatherRow).join(''));
  const [load, cap] = CV.stress(s);
  put('powerBrief', has(s, 'wheel') ? btn('lines:power', (load > cap ? '过载 ' : '') +
    load + '/' + cap + ' SU' + (has(s, 'grid') ? '　' + amount(count(s, 'rf')) + ' RF' : ''),
    'flat ' + (load > cap ? 'warn' : '')) : '');
  put(
    'food',
    ['bread', ...(s.mods.includes('farm') ? ['soup'] : [])]
      .map((id) => {
        const left = Math.ceil(s.buff[id]), stock = count(s, id);
        const effect = id === 'bread' ? '手动采集产量 ×2' : '采集与加工速度 +50%';
        const action = left ? '生效中' : stock ? '食用 1 个' : id === 'bread' ? '去合成 ›' : '查看厨锅 ›';
        return btn(stock || left ? 'eat:' + id : 'locate:' + (id === 'bread' ? id : 'pot'),
          icon(id) + '<span>' + names[id] + ' ×' + stock + '　' + action +
          '<small>' + effect + ' · ' + (left ? '剩余 ' + left : id === 'bread' ? 45 : 60) + ' 秒</small></span>',
          'flat', !!left);
      })
      .join(''),
  );
  put(
    'tabs',
    [
      ['craft', '合成'],
      ['village', '村庄'],
      ['factory', '生产线' + (load > cap ? ' !' : '')],
      ['explore', '探索' + (s.battle || s.reward || s.trip?.left === 0 ? ' ◆' : '')],
      ['mods', '拓展' + (s.mods.length ? ' · ' + s.mods.length : '')],
    ]
      .map(([t, l]) => btn('tab:' + t, l, t === tab ? 'on' : ''))
      .join(''),
  );
  put(
    'filters',
    tab === 'craft'
      ? [
          ['all', '已解锁'],
          ['able', '可制作'],
          ['item', '材料'],
          ['machine', '设备'],
          ['book', '图鉴'],
        ]
          .map(([f, l]) => btn('filter:' + f, l, filter === f ? 'on' : ''))
          .join('')
      : tab === 'mods'
        ? s.mods.map((m) => btn('mod:' + m, icon(packs[m][2], 'mini') + packs[m][0], pack === m ? 'on' : '')).join('')
        : tab === 'factory'
          ? [['all', '全部'], ['power', '动力与供电'], ['process', '采掘加工'], ['rail', '货运']]
            .map(([k, l]) => btn('lines:' + k, l, lineFilter === k ? 'on' : '')).join('')
          : tab === 'explore' && !s.battle && !s.reward
            ? [['map', s.trip ? (s.trip.left ? '远征中' : '已抵达') : '远征地图'], ['boss', '首领挑战'],
               ['overload', '超载挑战'], ['gear', '装备'], ['deck', '牌组']]
              .map(([k, l]) => btn('tripTab:' + k, l, tripFilter === k ? 'on' : '')).join('') : '',
  );
  $('recipeSearch').hidden = !(tab === 'craft' && filter === 'book');
  const screens = { craft: baseRecipes, factory, village, explore };
  put('content', tab === 'mods' ? (!pack
    ? '<p class="hint">此世界仅启用基础玩法，包含机械动力、列车与首领。创建新世界时可选择拓展包。</p>' +
      (!s.battle && !s.reward ? btn('tripTab:overload', '基础世界也可挑战 · 超载挑战 ›', 'flat') : '')
    : '<div class="control">' + packControl() + packSite() + '</div>' + recipes
      .filter((r) => r.pack === pack)
      .map(recipe)
      .join('')) : screens[tab]());
  put(
    'goal',
    '<img class="town" alt="" src="' +
      (k === 'kiln' ? Landscape.panorama('village') : k === 'lathe' ? Landscape.panorama('rail') :
        Landscape.town([0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 5, 6, 7][i])) +
      '">' +
      title('阶段 ' + String(i + 1).padStart(2, '0'), btn('guide', '路线 ›', 'link')) +
      '<h3>' +
      name +
      '</h3>' +
      bar(i / (stages.length - 1), 'gold') +
      '<p>' +
      desc +
      '</p>' +
      (k ? btn('locate:' + k, icon(k) + '目标 · ' + names[k] + '　›', 'flat') : ''),
  );
  const items = Object.keys({ ...s.bag, ...s.reserve }).filter(
    (k) =>
      (Object.hasOwn(s.bag, k) || s.reserve[k]) &&
      (names[k].includes(search) || k.toLowerCase().includes(search.toLowerCase())),
  );
  put(
    'items',
    items
      .map((k) =>
        btn(
          'info:' + k,
          icon(k) +
            '<span>' +
            names[k] +
            (s.reserve[k] ? ' ◇' : '') +
            '</span><b>' +
            amount(count(s, k)) +
            '</b>',
          count(s, k) ? 'stock' : 'stock depleted',
        ),
      )
      .join('') || overloadLink(search) ||
      '<p class="hint">' + (search ? '没有匹配的物品' : '按住林地，进度满后收获第一组原木。') + '</p>',
  );
}
function achievements() {
  const visited = Object.keys(CV.regions).filter(k => s.visited[k]).length;
  const victories = CV.worldBosses(s).filter(k => s.slain[k]).length;
  return '<h3>群岛探索</h3><div class="step actions">' +
    btn('tripTab:map', '地点 ' + visited + ' / ' + Object.keys(CV.regions).length + ' ›', 'flat') +
    btn('tripTab:boss', '首领 ' + victories + ' / ' + CV.worldBosses(s).length + ' ›', 'flat') +
    btn('locate:observatory', icon('observatory') + (has(s, 'observatory') ? '✓ ' : '') + '群星观测台 ›', 'flat') +
    '</div>' + (s.mods.length
    ? '<h3>拓展目标</h3>' +
        s.mods
          .map((k) => {
            const id = CV.milestones[k];
            return (
              '<div class="row step">' +
              icon(packs[k][2]) +
              '<span class="grow">' +
              packs[k][0] +
              '</span>' +
              btn('locate:' + id, (has(s, id) ? '✓ ' : '') + names[id] + ' ›', 'flat') +
              '</div>'
            );
          })
          .join('')
    : '');
}
function celebrate() {
  modal(
    box(
      '云上之城落成',
      '<img class="town" alt="云上之城" src="' +
        Landscape.town(7) +
        '"><h3>主线完成</h3><p>从一根原木到云上之城，共用时 ' +
        duration(s.played) +
        '，建成 ' +
        CV.machines.reduce((n, r) => n + (s.made[r.id] || 0), 0) +
        ' 台设备。你可以继续经营这座岛。</p>' +
        achievements(),
      btn('close', '继续建造', 'green'),
    ),
  );
  if (settings.animate)
    for (let j = 0; j < 48; j++) {
      const p = document.createElement('i');
      p.className = 'confetti';
      p.style.background = ['#ffdf6a', '#9ad763', '#62dbe8', '#ff8557'][j % 4];
      dlg.append(p);
      const a = j * 0.73;
      p.animate(
        [
          { transform: 'translate(0,0)' },
          { transform: 'translate(' + Math.cos(a) * 220 + 'px,' + Math.sin(a) * 175 + 'px) rotate(210deg)' },
          { transform: 'translate(' + Math.cos(a) * 240 + 'px,350px) rotate(460deg)', opacity: 0 },
        ],
        { duration: 1400 + j * 19, easing: 'ease-out' },
      ).onfinish = () => p.remove();
    }
}
function guide() {
  modal(
    box(
      '发展路线',
      stages
        .map(
          ([name, k, d], i) =>
            `<div class="step ${i === stage(s) ? 'current' : ''}"><b>${i < stage(s) ? '✓' : i + 1}　${name}</b><small>${d}</small>${k ? btn('locate:' + k, icon(k) + names[k], 'flat') : ''}</div>`,
        )
        .join('') +
        achievements() +
        '<p>普通设备每种最多 128 台。生产线可调速、调度和分台停机。设置库存保留量，避免机器耗尽原料。探索与拓展均可自选。</p>',
    ),
  );
  dlg.querySelector('.step.current')?.scrollIntoView({ block: 'center' });
}
function info(id) {
  const found = areas.filter(
    (a) =>
      (a[3][id] || (a[1] === 'scale' && ['fireEgg', 'iceEgg'].includes(id))) &&
      (!a[4] || s.mods.includes(a[4])),
  );
  const from = recipes.filter((r) => enabled(s, r) && ((r.out || r.id) === id || r.output?.[id]));
  const villages = Object.values(CV.jobs).filter((j) => j.output[id]).map((j) => j.name);
  const stops = Object.values(CV.freight).filter((r) => r.output[id]).map((r) => r.name);
  const routes = Object.values(CV.regions).filter((r) => r.safe[id] || r.extra[id] || r.events.some((e) => e[1][id]));
  const enemies = CV.worldBosses(s).filter((k) => CV.foes[k].loot[id]);
  let body =
    found.map((a) => '<div class="step">' + btn('site:' + areas.indexOf(a), '手动采集 · ' + a[0] + ' ›', 'flat') +
      '<small>本区随机出现 ' + Object.keys(a[3]).map((k) => names[k]).join('、') + '</small>' +
      (a[2] && !has(s, a[2]) ? btn('locate:' + a[2], '需要' + names[a[2]] + ' ›', 'link') : '') +
      '</div>').join('') +
    (villages.length ? btn('village', '村庄 · ' + villages.join('、') + ' ›', 'flat') : '') +
    (stops.length ? btn('lines:rail', '货运 · ' + stops.join('、') + ' ›', 'flat') : '') +
    (routes.length ? btn('tripTab:map', '远征 · ' + routes.map((r) => r.name).join('、') + ' ›', 'flat') : '') +
    (enemies.length ? btn('tripTab:boss', '首领 · ' + enemies.map((k) => CV.foes[k].name).join('、') + ' ›', 'flat') : '') +
    (id === 'steel' ? '<p>需要成年龙和龙息锻炉</p>' : '') +
    from
      .map(
        (r) =>
          '<div class="step">' +
          btn('locate:' + r.id, icon(r.id) + names[r.id] + '　›', 'flat') +
          '<small>' +
          (r.pack === 'base' ? '基础世界' : packs[r.pack][0]) +
          ' · ' +
          (r.type === 'machine' ? machineDesc(r) : list(r.cost)) +
          '</small></div>',
      )
      .join('');
  const reserve =
    '<div class="step"><b>库存保留量　' +
    (s.reserve[id] || 0) +
    '</b><small>生产线、自动订单和自动续餐不会动用保留量。手动操作仍可消耗。</small><div class="actions">' +
    [0, 4, 16, 64, 128]
      .map((n) => btn('reserve:' + id + ':' + n, n || '关闭', (s.reserve[id] || 0) === n ? 'on' : ''))
      .join('') +
    '</div></div>';
  const heading = '<span class="row">' + icon(id, 'xl') + names[id] + '　×' + count(s, id) + '</span>';
  modal(box(heading, reserve + (body || '可在对应拓展包中获得。')));
}
function options() {
  modal(
    box(
      '设置',
      [
        ['sound', '交互音效'],
        ['animate', '场景动画'],
        ['offline', '离线生产（最多 4 小时）'],
      ]
        .map(
          ([k, l]) =>
            '<div class="row option"><span class="grow">' +
            l +
            '</span>' +
            btn('opt:' + k, settings[k] ? '开启' : '关闭', settings[k] ? 'green' : '') +
            '</div>',
        )
        .join('') + '<label class="row option">音量 <input type="range" min="0" max="100" id="volume" value="' +
          settings.volume + '" ' + (settings.sound ? '' : 'disabled') + '><output id="level">' +
          settings.volume + '%</output></label><p>设置对所有世界生效。建议定期导出存档，浏览器清理站点数据后无法找回本地进度。</p>',
    ),
  );
}
function about() {
  modal(
    box(
      '关于 Craftiverse',
      `<p>Craftiverse 是一个独立开发、免费且开源的社区项目，灵感来源于 Minecraft、GrindCraft 及相关模组的游戏机制。</p>
 <p>本项目并非 Minecraft 官方产品，未获得 Mojang Studios 或 Microsoft 的认可，与其不存在官方关联。</p>
 <p>所有第三方名称、商标及素材的权利归其各自权利人所有。项目开源许可证仅适用于其明确覆盖的内容，不代表对第三方知识产权的授权。</p>
 <p>NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.</p>
 <small>${gameVersion} · MIT · 内置原创像素素材，拓展机制为本作简化改编。</small>`,
    ),
  );
}
function menu() {
  save();
  modal(
    box(
      '世界菜单',
      '<p>' +
        esc(s.name) +
        ' · ' +
        duration(s.played) +
        '</p><div class="stack">' +
        btn('close', '继续游戏', 'green') +
        btn('guide', '发展路线') +
        btn('options', '设置') +
        btn('art', '资源包') +
        btn('export', '导出当前存档') +
        btn('quit', '保存并退出') +
        '</div><small>菜单打开时生产继续。</small>',
      '',
    ),
  );
}
function download(data, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = name + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function showGallery() {
  const query = $('iconSearch').value.trim().toLowerCase();
  const size = Number($('iconSize').value);
  const gallery = IconRegistry.map(({ title, items }) => {
    const matches = items.filter(({ id, key, sizes, aliases = [] }) =>
      (!size || sizes.includes(size)) &&
      [Art.labels[id], id + '.png', key, ...aliases].some((v) => v.toLowerCase().includes(query)));
    if (!matches.length) return '';
    return '<section><h3>' + title + '</h3><div class="preview">' +
    matches.map(({ id, key, sizes }) =>
      btn('png:' + id,
        icon(id, size === 16 ? 'mini' : 'lg') +
        '<span>' + Art.labels[id] + (Art.custom.has(id) ? ' ✓' : '') +
        '<small>' + id + '.png</small></span>',
        '', false, 'title="' + key + ' · 内置 ' + sizes.join(' / ') + ' px"'),
    ).join('') + '</div></section>';
  }).join('');
  $('gallery').innerHTML = gallery || '<p>没有匹配的图标，试试其他关键词或规格。</p>';
}
function art() {
  const query = dlg.open && $('iconSearch') ? $('iconSearch').value : '';
  const size = dlg.open && $('iconSize') ? $('iconSize').value : '';
  modal(
    box(
      '资源包',
      '<details class="packHelp"><summary>点击图标下载 PNG · 查看导入说明</summary>' +
        '<p>仅导入有权使用的静态方形 PNG，最大 256 像素、256 KiB。文件名用物品 ID 或兼容别名，如 wood.png。' +
        '分尺寸导入可用 icons/vanilla/16/oak_log.png 和 icons/vanilla/32/oak_log.png。' +
        '按内置规格筛选后可分别下载小图和大图。只导入一个规格时共用这张图。</p></details>' +
        '<div class="actions artActions">' +
        btn('textures', '导入 PNG', 'green') +
        btn('folder', '导入文件夹') +
        btn('manifest', '下载 ID 表') +
        btn('restore', '恢复内置', '', !Art.custom.size) +
        '</div><p>已替换 ' + Art.custom.size + ' / ' + Art.entries.length +
        ' · 所有世界共享</p>' +
        '<div class="row iconFilters"><input id="iconSearch" placeholder="名称、ID 或命名空间" aria-label="搜索图标">' +
        '<select id="iconSize" aria-label="按内置规格筛选"><option value="">全部规格</option>' +
        '<option value="16">16 px 小图</option><option value="32">32 px 大图</option></select></div>' +
        '<p id="artNotice" class="warn" role="status"></p><div id="gallery"></div>',
    ),
    true,
  );
  $('iconSearch').value = query;
  $('iconSize').value = size;
  $('iconSearch').oninput = $('iconSize').onchange = showGallery;
  showGallery();
  $('artNotice').textContent = Art.missing.size ? '缺失图标 · ' + [...Art.missing].join('、') : '';
}
function refreshIcons() {
  for (const img of document.querySelectorAll('img[data-icon]')) {
    const src = Art.sprite(img.dataset.icon, img.width);
    if (src && img.getAttribute('src') !== src) img.src = src;
  }
}
document.addEventListener('error', (event) => {
  const img = event.target;
  if (!img.matches?.('img[data-icon]')) return;
  const id = img.dataset.icon;
  if (Art.custom.has(id) && img.getAttribute('src')?.startsWith('data:')) {
    Art.custom.delete(id);
    refreshIcons();
    toast('自定义图标无法显示，已切回内置图标 · ' + Art.labels[id]);
    return;
  }
  img.alt = '缺图';
  Art.reportMissing(id);
  if ($('artNotice')) $('artNotice').textContent = '缺失图标 · ' + [...Art.missing].join('、');
}, true);
function artDB(write = false) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('craftiverse-art', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('skins');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        tr = db.transaction('skins', write ? 'readwrite' : 'readonly'),
        obj = tr.objectStore('skins');
      if (write) obj.put([...Art.custom], 'icons');
      else {
        const q = obj.get('icons');
        q.onsuccess = () => {
          for (const [id, value] of q.result || []) Art.restore(id, value);
        };
      }
      tr.oncomplete = () => {
        db.close();
        resolve();
      };
      tr.onabort = () => {
        db.close();
        reject(tr.error);
      };
    };
  });
}
async function storeArt(message = '') {
  try {
    await artDB(true);
  } catch {
    message = '资源包无法持久保存，本次会话有效';
  }
  refreshIcons();
  if (s) render();
  if (dlg.open) art();
  if (message) toast(message);
}
async function readIcon(file, size) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  if (bytes.length < 33 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a ||
      view.getUint32(12) !== 0x49484452) return;
  const width = view.getUint32(16);
  if (!width || width > 256 || width !== view.getUint32(20) || (size && width !== size)) return;
  // Check the APNG control chunk before decoding anything.
  for (let at = 8; at + 12 <= bytes.length; at += 12 + view.getUint32(at))
    if (view.getUint32(at + 4) === 0x6163544c) return;
  const url = await new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = no;
    r.readAsDataURL(file);
  });
  const img = new Image();
  img.src = url;
  await img.decode();
  if (img.naturalWidth === width && img.naturalHeight === width) return url;
}
$('folder').onchange = $('textures').onchange = async (e) => {
  const files = [...e.target.files].filter((f) => /\.png$/i.test(f.name));
  e.target.value = '';
  await artReady;
  const candidates = [];
  for (const file of files) {
    const match = Art.matchFile(file.webkitRelativePath || file.name);
    if (match && file.type === 'image/png' && file.size <= 262144) candidates.push({ file, ...match });
  }
  // A bad file cannot suppress a lower-priority valid candidate. Both resolution variants may win.
  candidates.sort((a, b) => b.rank - a.rank || b.size - a.size);
  const accepted = new Map();
  let n = 0;
  for (const { file, id, size } of candidates) {
    const current = accepted.get(id);
    if (current && (typeof current === 'string' || !size || current[size])) continue;
    try {
      const url = await readIcon(file, size);
      if (!url) continue;
      accepted.set(id, size ? { ...current, [size]: url } : url);
      n++;
    } catch {
      // Invalid PNGs are counted as skipped and leave the previous override intact.
    }
  }
  for (const [id, value] of accepted) {
    const previous = Art.custom.get(id);
    Art.custom.set(id, typeof value === 'object' && typeof previous === 'object' ? { ...previous, ...value } : value);
  }
  await storeArt('已载入 ' + n + ' 张，跳过 ' + (files.length - n) + ' 张');
};
$('loadfile').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 1000000) throw Error('文件过大');
    const w = CV.load(JSON.parse(await file.text()));
    w.id = ids();
    w.saved = Date.now();
    worlds.unshift(w);
    selected = w.id;
    persist();
    directory();
    toast('已作为新世界导入');
  } catch {
    toast('导入失败，请检查存档格式和版本');
  }
};
function locate(id) {
  close();
  const r = byId[id];
  view = 'craft';
  if (r.pack === 'base') {
    craftSearch = $('recipeSearch').value = '';
    tab = 'craft';
    filter = 'book';
  } else {
    tab = 'mods';
    pack = r.pack;
  }
  render();
  revealCard('id', id);
}
function revealCard(attribute, id) {
  const card = $('content').querySelector('[data-' + attribute + '="' + id + '"]');
  if (card) {
    card.scrollIntoView({ block: 'nearest' });
    if (settings.animate)
      card.animate([{ outline: '2px solid #ffd470' }, { outline: '2px solid transparent' }], 1400);
  }
}
function collect(j) {
  if (!CV.siteOpen(s, j)) return;
  const y = CV.gather(s, j);
  render();
  const impact = areas[j][6] === 'axe' ? 245 : areas[j][6] === 'sickle' ? 510 : 365;
  if (!Object.keys(y).length) {
    ping(impact + CV.harvest(s, j).done * 12, 'strike');
    return;
  }
  ping(impact, 'drop');
  const b = $('areas').querySelector('[data-act="gather:' + j + '"]');
  if (b && settings.animate) {
    const p = b.getBoundingClientRect(),
      el = document.createElement('div');
    el.className = 'float';
    el.textContent = Object.entries(y).map(([id, n]) => '+' + n + ' ' + names[id]).join('　');
    el.style.left = p.left + p.width * 0.32 + 'px';
    el.style.top = p.top + 'px';
    document.body.append(el);
    setTimeout(() => el.remove(), 690);
  }
}
function stopHold() {
  clearInterval(timer);
  holding = null;
}
app.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-act^="gather:"]');
  if (!b || b.disabled || e.button !== 0 || !e.isPrimary) return;
  stopHold();
  holding = Number(b.dataset.act.split(':')[1]);
  b.setPointerCapture(e.pointerId);
  collect(holding);
  timer = setInterval(() => {
    if (s && holding !== null) collect(holding);
  }, 330);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
  window.addEventListener(ev, stopHold, true);
window.addEventListener('blur', stopHold);
document.addEventListener('input', (e) => {
  if (e.target.id === 'volume') {
    settings.volume = e.target.valueAsNumber;
    $('level').textContent = settings.volume + '%';
    if (master) master.gain.value = settings.volume / 100;
  }
  if (e.target.id === 'batchCount') previewBatch();
  if (e.target.id === 'worldname') draft = e.target.value;
  if (e.target.id === 'recipeSearch') {
    craftSearch = e.target.value;
    $('content').scrollTop = 0;
    render();
  }
  if (e.target.id === 'search') {
    search = e.target.value.trim();
    render();
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id !== 'volume') return;
  try { localStorage.setItem(optKey, JSON.stringify(settings)); } catch { toast('音量仅本次有效'); }
  ping(780, 'craft');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) {
    // Closing a dialog restores focus to its launcher. Don't also click it.
    if (e.target.id === 'batchCount') {
      e.preventDefault();
      dlg.querySelector('[data-act^="confirmBatch:"]').click();
    } else if (e.target.id === 'unitCount') {
      e.preventDefault();
      dlg.querySelector('[data-act^="confirmUnits:"]').click();
    } else if (e.target.id === 'worldname' || e.target.id === 'rename') {
      e.preventDefault();
      dispatch(e.target.id === 'worldname' ? 'create' : 'confirmName');
    }
  }
  if (e.key !== 'Escape' || dlg.open) return;
  if (s) menu();
  else if (page === 'new') directory();
  else home();
  e.preventDefault();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b || b.disabled) return;
  if (b.dataset.act.startsWith('gather:') && e.detail) return;
  if (!/^(gather|make|confirmBatch):|^opt:sound$/.test(b.dataset.act)) ping();
  dispatch(b.dataset.act);
});
function dispatch(action) {
  const [a, k, v] = action.split(':'),
    w = active();
  switch (a) {
    case 'home':
      home();
      break;
    case 'worlds':
      directory();
      break;
    case 'new':
      draft = '新世界 ' + (worlds.length + 1);
      chosen = [];
      create();
      break;
    case 'catalog':
      catalog();
      break;
    case 'add':
    case 'remove':
    case 'preset': {
      const p = $('pool').scrollTop,
        q = $('chosen').scrollTop;
      if (a === 'preset')
        chosen = {
          base: [],
          tech: ['create', 'ae', 'mek', 'thermal'],
          adventure: ['farm', 'calamity', 'ice'],
          all: Object.keys(packs),
        }[k];
      else if (a === 'add') chosen.push(k);
      else chosen = chosen.filter((x) => x !== k);
      create();
      $('pool').scrollTop = p;
      $('chosen').scrollTop = q;
      break;
    }
    case 'create': {
      if (!draft.trim()) {
        toast('请输入世界名称');
        return;
      }
      const world = CV.fresh(draft.trim(), [...chosen], ids());
      worlds.unshift(world);
      enter(world);
      break;
    }
    case 'select': {
      const top = document.querySelector('.worlds').scrollTop;
      selected = k;
      directory();
      document.querySelector('.worlds').scrollTop = top;
      break;
    }
    case 'enter':
      if (w) enter(w);
      break;
    case 'delete':
      modal(
        box(
          '删除世界',
          '<p>确定永久删除「' + esc(w.name) + '」？此操作无法撤销。</p>',
          btn('close', '取消') + btn('removeWorld', '确认删除', 'danger'),
        ),
      );
      break;
    case 'removeWorld':
      worlds = worlds.filter((x) => x !== w);
      persist();
      close();
      directory();
      break;
    case 'rename':
      modal(
        box(
          '重命名',
          '<input id="rename" maxlength="32" value="' + esc(w.name) + '">',
          btn('close', '取消') + btn('confirmName', '保存', 'green'),
        ),
      );
      break;
    case 'confirmName':
      if (!$('rename').value.trim()) return toast('名称不能为空');
      w.name = $('rename').value.trim();
      persist();
      close();
      directory();
      break;
    case 'copy': {
      const copy = CV.load(w);
      copy.id = ids();
      copy.name = w.name.slice(0, 27) + ' 副本';
      copy.saved = Date.now();
      worlds.unshift(copy);
      selected = copy.id;
      persist();
      directory();
      break;
    }
    case 'import':
      $('loadfile').click();
      break;
    case 'export':
      save();
      download(s || w, 'Craftiverse-' + (s || w).name.replace(/[^\w\u4e00-\u9fa5-]/g, '_'));
      break;
    case 'options':
      options();
      break;
    case 'opt':
      settings[k] = !settings[k];
      if (k === 'sound') {
        if (settings.sound) ping(780, 'craft');
        else if (master) master.gain.value = 0;
      }
      try {
        localStorage.setItem(optKey, JSON.stringify(settings));
      } catch {
        toast('设置仅本次有效');
      }
      Landscape.animate(settings.animate);
      document.body.classList.toggle('still', !settings.animate);
      options();
      break;
    case 'art':
      art();
      break;
    case 'folder':
      $('folder').click();
      break;
    case 'png': {
      const a = document.createElement('a');
      const src = Art.sprite(k, Number($('iconSize').value) || 32);
      if (!src) return toast('图标缺失 · ' + k);
      const url = src.startsWith('data:') || location.protocol !== 'file:' ? src :
        typeof IconPNGs !== 'undefined' && IconPNGs[src];
      if (!url) return toast('请先重新构建图标资源');
      a.href = url;
      a.download = k + '.png';
      a.click();
      break;
    }
    case 'textures':
      $('textures').click();
      break;
    case 'restore':
      modal(
        box(
          '恢复内置资源',
          '<p>将移除所有已导入的图标，原始文件不受影响。</p>',
          btn('art', '取消') + btn('clearArt', '确认恢复', 'danger'),
        ),
      );
      break;
    case 'clearArt':
      Art.custom.clear();
      storeArt();
      break;
    case 'manifest':
      download(Art.manifest(), 'Craftiverse-icons');
      break;
    case 'about':
      about();
      break;
    case 'close':
      close();
      break;
    case 'pause':
      menu();
      break;
    case 'quit':
      save();
      close();
      stopHold();
      s = null;
      directory();
      break;
    case 'guide':
      guide();
      break;
    case 'forecast':
      forecast();
      break;
    case 'locate':
      locate(k);
      break;
    case 'manage':
      view = 'craft';
      tab = 'factory';
      lineFilter = k === 'train' ? 'rail' : CV.sources[k] || byId[k].output.rf ? 'power' : 'process';
      render();
      revealCard('line', k);
      return;
    case 'info':
      info(k);
      break;
    case 'reserve':
      s.reserve[k] = +v;
      save();
      info(k);
      break;
    case 'site': {
      close();
      view = 'gather';
      render();
      const el = $('areas').querySelector('[data-act="gather:' + k + '"]');
      el?.scrollIntoView({ block: 'nearest' });
      el?.focus();
      break;
    }
    case 'village':
      close();
      view = 'craft';
      tab = 'village';
      $('content').scrollTop = 0;
      break;
    case 'view':
      view = k;
      break;
    case 'tab':
      tab = k;
      if (k === 'explore' && s.trip?.left === 0) tripFilter = 'map';
      $('content').scrollTop = 0;
      break;
    case 'filter':
      filter = k;
      $('content').scrollTop = 0;
      break;
    case 'mod':
      pack = k;
      $('content').scrollTop = 0;
      break;
    case 'gather':
      return collect(+k);
    case 'eat':
      CV.eat(s, k);
      break;
    case 'batch':
      batchDialog(k);
      return;
    case 'adjust': {
      const field = $('batchCount');
      const max = Math.min(+field.max, batchSize(byId[field.dataset.recipe]));
      field.value = k === 'max' ? max :
        Math.max(1, Math.min(max, (field.valueAsNumber || 0) + Number(k)));
      previewBatch();
      return;
    }
    case 'make':
    case 'confirmBatch': {
      const before = stage(s), r = byId[k], field = a === 'confirmBatch' && $('batchCount');
      if (a === 'confirmBatch' && (!field || !dlg.open || field.dataset.recipe !== k ||
          !field.reportValidity() || field.valueAsNumber > batchSize(r))) return;
      const n = field ? field.valueAsNumber : 1;
      if (CV.make(s, k, n)) {
        if (field) close();
        ping(780, before !== stage(s) ? 'stage' : 'craft');
        if (k === 'city') celebrate();
        else if (before !== stage(s)) {
          const next = stage(s);
          const milestone = k === 'kiln' ? '新手指引完成' : k === 'villager' ? '首位村民到来' : names[k] + '建成';
          toast('✓ ' + milestone + ' · ' + String(next + 1).padStart(2, '0') + ' ' + stages[next][0]);
        } else toast((k === 'villager' ? '已招募 ' : r.type === 'item' ? '获得 ' : '已建成 ') + names[r.out || k] + ' ×' + n * r.n);
        save();
      }
      break;
    }
    case 'lines':
      close();
      view = 'craft';
      tab = 'factory';
      lineFilter = k;
      $('content').scrollTop = 0;
      break;
    case 'toggle':
      s.off[k] = !s.off[k];
      save();
      break;
    case 'editUnits':
      unitDialog(k);
      break;
    case 'chooseUnits':
      $('unitCount').value = k;
      break;
    case 'confirmUnits':
      if (!$('unitCount').reportValidity() || !CV.setRunning(s, k, $('unitCount').valueAsNumber)) return;
      close();
      save();
      break;
    case 'units':
    case 'allUnits':
      CV.setRunning(s, k, a === 'units' ? CV.running(s, k) + Number(v) : s.made[k]);
      save();
      break;
    case 'job':
      CV.assign(s, k, Number(v));
      save();
      break;
    case 'route':
      if (CV.setRoute(s, k)) toast('下一班发往' + CV.freight[k].name);
      save();
      break;
    case 'tripTab':
      close();
      tab = 'explore';
      view = 'craft';
      tripFilter = k;
      $('content').scrollTop = 0;
      // Wait for the encounter images to establish the card positions.
      if (k === 'boss' && v) requestAnimationFrame(() => revealCard('boss', v));
      break;
    case 'scout':
      if (CV.scout(s, k)) {
        save();
        $('content').scrollTop = 0;
        toast('远征队前往' + CV.regions[k].name);
      }
      break;
    case 'overload':
    case 'engage':
      if (CV.engage(s, k, a === 'overload')) {
        if (tripFilter !== 'overload' || tab === 'mods') tripFilter = CV.foes[k].cost ? 'boss' : 'map';
        tab = 'explore';
        view = 'craft';
        save();
        $('content').scrollTop = 0;
      }
      break;
    case 'reserveCard': {
      const b = s.battle, foe = CV.foes[b.key];
      const moves = CV.intent(s).enraged && foe.storm ? foe.storm : foe.moves;
      const [name, hit, hits = 1] = moves[(b.turn + 1) % moves.length];
      const forecast = hit * hits + (CV.intent(s).name === '召唤余烬' ? 4 : 0);
      modal(box('工坊留牌 · 每场 1 次', '<b>按当前阶段，下回合 ' + name + ' · 来袭 ' + forecast +
        '</b><p>保留 1 张非诅咒牌，下回合仍抽 5 张。再次选择可取消，也可以改选。只有把牌带到下回合才消耗次数，下一场战斗恢复。</p>' +
        s.battle.hand.map((id, i) => btn('hold:' + i, (s.battle.held === i ? '取消 · ' : '') +
          CV.cards[id].name, '', CV.cards[id].curse)).join(' ')));
      break;
    }
    case 'hold':
      CV.act(s, 'hold', +k);
      close();
      save();
      break;
    case 'removeCard':
      modal(box('移除' + CV.cards[k].name, '花费 4 铁锭，永久移除一张' + CV.cards[k].name + '。给其他牌腾出抽取机会。',
        btn('close', '取消') + btn('confirmRemove:' + k, '确认移除')));
      break;
    case 'confirmRemove':
      if (CV.removeCard(s, k)) save();
      else toast('无法移除，请检查铁锭和牌组');
      close();
      break;
    case 'reward':
      if (CV.chooseReward(s, k)) {
        if (dlg.open) close();
        save();
        if (!s.reward) toast(k === 'skip' ? '获得 2 铁锭' : '已加入 ' + CV.cards[k].name);
        else modal(box('选择战利品', rewardPanel(), btn('close', '稍后选择')));
      }
      break;
    case 'piles':
      modal(box('战斗牌堆', [['抽牌堆（不按顺序）','draw'], ['弃牌堆','discard'], ['消耗区','exhaust']]
        .map(([label,pile]) => '<h3>' + label + '</h3>' +
          ([...s.battle[pile]].sort().map(id => CV.cards[id].name).join('、') || '空')).join('')));
      break;
    case 'play':
    case 'act':
    case 'settle': {
      if (a === 'play' && s.battle.hand[k] === 'retrieve' && v === undefined) {
        modal(box('ME 检索', '<p>选择一张弃牌加入手牌</p>' + s.battle.discard.map((id, i) =>
          btn('play:' + k + ':' + i, CV.cards[id].name)).join(' '), btn('close', '取消')));
        break;
      }
      if (v !== undefined) close();
      const first = s.trip && !s.visited[s.trip.key] && (a === 'settle' || !CV.foes[s.battle.key].cost) && s.trip.key;
      const outcome = a === 'settle' ? { result: 'return', loot: CV.settle(s) } : a === 'play' ? CV.act(s, 'play', +k, +v) : CV.act(s, k);
      if (!outcome) break;
      if (outcome.result === 'continue') ping(outcome.dealt ? 120 : a === 'play' ? 690 : 330);
      else {
        $('content').scrollTop = 0;
        if (outcome.loot) {
          const loot = Object.entries(outcome.loot).map(([id, n]) => '<div class="row projected">' +
            icon(id) + names[id] + ' ×' + n + '</div>').join('');
          modal(box(outcome.result === 'win' ? '战斗胜利' : '远征归来',
            (first ? '<p>发现货运站 · ' + CV.freight[first].name + '，建造列车后可直达。</p>' : '') + loot + (s.reward ? rewardPanel() : ''),
            s.reward ? btn('close', '稍后选择') : undefined));
        } else toast(outcome.result === 'lose' ? '队伍已撤回，整备后可以重试' : '已撤退，可重新挑战');
      }
      save();
      break;
    }
    case 'auto':
      s.auto = !s.auto;
      break;
    case 'rpm':
      CV.setRpm(s, +k);
      save();
      break;
    case 'rich':
      s.rich = !s.rich;
      break;
    case 'quad':
      s.quad = !s.quad;
      if (s.quad) s.rich = true;
      break;
    case 'prev':
    case 'next': {
      const all = recipes.filter((r) => r.type === 'item' && unlocked(s, r)).map((r) => r.id);
      target = all[(all.indexOf(target) + (a === 'next' ? 1 : -1) + all.length) % all.length];
      break;
    }
    case 'stock':
      s.stock = +k ? { id: target, n: +k } : null;
      break;
    case 'order':
      CV.order(s, target, +k);
      break;
    case 'cancel':
      s.orders.splice(+k, 1);
      break;
    case 'hatch':
      if (!CV.hatch(s, k, v)) toast('请确认龙蛋数量和孵化环境');
      break;
    case 'feed':
      CV.feed(s, k);
      break;
  }
  if (s) render();
}
function update() {
  if (!s) return;
  const now = Date.now();
  acc += Math.max(0, now - last);
  last = now;
  if (acc >= 250) {
    const travelling = s.trip?.left > 0;
    CV.advance(s, acc / 1000);
    if (travelling && s.trip?.left === 0 && !document.hidden)
      toast('远征队已抵达' + CV.regions[s.trip.key].name + ' · 前往探索');
    acc %= 250;
    if (!document.hidden) {
      render();
      if (dlg.open && $('batchCount')) previewBatch();
    }
  }
  if (now - savedAt >= 5000) save();
}
setInterval(update, 200);
document.addEventListener('visibilitychange', () => {
  stopHold();
  update();
  save();
  if (s && !document.hidden) render();
});
window.addEventListener('pagehide', save);
window.addEventListener('storage', (e) => {
  if (e.key !== key && e.key !== null) return;
  if (s) {
    muteStorage = true;
    toast('其他页面改动了存档，本页暂停写入，请先导出备份。');
  } else {
    read();
    if (page === 'worlds') directory();
  }
});
read();
home();
const artReady = artDB()
  .then(() => {
    if (!Art.custom.size) return;
    // Keep the current DOM and keyboard focus when IndexedDB finishes after first paint.
    refreshIcons();
    if (dlg.open && $('gallery')) art();
    if (s) render();
  })
  .catch(() => {});
