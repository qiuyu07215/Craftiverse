'use strict';
const $ = (id) => document.getElementById(id);
const { packs, names, stages, recipes, byId, areas, has, count, afford, stage, unlocked, enabled } = CV;
const { icon } = Art;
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
  filter = 'all',
  pack = '',
  view = 'craft',
  target = '',
  settings = { sound: true, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches, offline: true },
  muteStorage = false;
let last = 0,
  acc = 0,
  holding = null,
  timer,
  toastTimer,
  ctx,
  fight = null,
  phase = 0,
  origin = 0,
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
const amount = (n) => (n >= 100000 ? (n / 10000).toFixed(1) + '万' : n);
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
function ping(freq = 460) {
  if (!settings.sound || !window.AudioContext) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator(),
      vol = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(0.08, ctx.currentTime);
    vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.115);
    osc.connect(vol).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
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
  fight = null;
}
dlg.addEventListener('cancel', () => {
  fight = null;
});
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
 <footer><span>Craftiverse　v0.1.0</span>${btn('about', '关于与声明　↗', 'link')}</footer>`;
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
        `${icon(['wood', 'pick', 'kiln', 'shop', 'grid', 'portal', 'beacon', 'city'][stage(a)], 'xl')}<span class="grow"><b>${esc(a.name)}</b><small>${stages[stage(a)][0]} · ${a.mods.length ? a.mods.length + ' 个拓展' : '基础世界'} · 已游玩 ${duration(a.played)}</small>${a.mods.length ? '<small class="packnames">' + a.mods.map((m) => packs[m][0]).join(' · ') + '</small>' : ''}<small>上次保存　${new Date(a.saved).toLocaleString('zh-CN')}</small></span>${a.id === selected ? '◆' : ''}`,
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
 <div>${title('已选拓展', chosen.length)}<div class="scroll" id="chosen">${chosen.map((k) => packRow(k, 'remove')).join('')}<div class="packrow row fixed">${icon('wood', 'lg')}<span><b>基础世界　🔒</b><small>始终启用 · 可独立完成全部主线</small></span></div></div></div></div>`,
    btn('worlds', '取消') + btn('create', '创建并进入', 'green'),
    'big',
  );
}
function enter(w) {
  s = w;
  selected = w.id;
  page = 'game';
  tab = 'craft';
  filter = 'all';
  view = 'craft';
  pack = w.mods[0] || '';
  search = '';
  target = '';
  last = Date.now();
  acc = 0;
  const gap = Math.floor((last - w.saved) / 1000);
  if (settings.offline && gap >= 1) {
    const before = { ...s.bag };
    CV.advance(s, gap);
    const gains = Object.keys(s.bag)
      .filter((k) => s.bag[k] > (before[k] || 0))
      .map((k) => names[k] + ' +' + (s.bag[k] - (before[k] || 0)));
    if (gap > 30 && gains.length)
      modal(
        box(
          '欢迎回来',
          '<p>离线运行 ' +
            duration(Math.min(gap, 14400)) +
            '，以下是扣除消耗后的净增量。</p><p>' +
            gains.join('　') +
            '</p>',
        ),
      );
  }
  save();
  app.className = 'game';
  app.innerHTML = `
 <header class="panel"><div class="brandSmall">${icon('wood')}<b>Craftiverse</b></div><div id="worldLabel">${esc(w.name)}</div><span class="grow"></span><span id="saved"></span>${btn('guide', '发展路线', 'flat')}${btn('pause', '☰　菜单', 'flat')}</header>
 <nav id="mobile"></nav>
 <div id="columns">
 <section class="panel" id="left"><div id="gatherHead"></div><div class="scroll" id="areas"></div><div id="food"></div></section>
 <section class="panel" id="center"><nav id="tabs"></nav><div id="filters"></div><div id="content" class="scroll"></div></section>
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
        icon(k) + names[k] + ' ' + amount(count(s, k)) + '/' + n,
        'chip ' + (count(s, k) >= n ? 'enough' : 'short'),
      ),
    )
    .join('');
}
function recipe(r) {
  const { id, cost, n, type, max, desc } = r,
    open = unlocked(s, r),
    num = s.made[id] || 0,
    done = num >= max,
    can = ['cpu', 'provider', 'bus'].includes(id) && CV.channels(s) >= CV.capacity(s) ? 0 : afford(s, cost),
    batch = Math.min(64, can);
  let info = desc;
  if (open && !done && ['cpu', 'provider', 'bus'].includes(id) && CV.channels(s) >= CV.capacity(s))
    info = '频道已满，请先建造致密线缆';
  if (type === 'machine' && id !== 'wheel') {
    const { input, output, period } = CV.line(s, r);
    info =
      (Object.keys(input).length ? list(input) + ' → ' : '') +
      list(output) +
      ' / ' +
      Number(period.toFixed(2)) +
      ' 秒（单台） ' +
      desc;
  }
  const lack = r.need.filter((k) => !has(s, k)).map((k) => btn('locate:' + k, names[k] + ' ›', 'link'));
  if (id === 'spire' && !open) lack.push('双龙成年');
  return `<article data-id="${id}" class="recipe ${done ? 'done' : !open ? 'locked' : can ? 'ready' : ''}"><div class="row">${icon(id, 'lg')}<div class="grow"><b>${names[id]}${n > 1 ? ' ×' + n : ''}</b> ${num ? '<em>已建 ' + num + '</em>' : ''}
 ${info ? '<small>' + info + '</small>' : ''}</div>
 ${done ? '<em>✓ 完成</em>' : open ? btn('make:' + id, type === 'item' ? '合成' : type === 'machine' ? '建造' : '制作', can ? 'green' : '', !can) + (type === 'item' ? btn('batch:' + id, '×' + Math.max(1, batch), 'batch', batch < 2) : '') : '<em>未解锁</em>'}</div>
 ${done ? '' : '<div class="costs">' + costs(cost) + '</div>'}${!open ? '<small class="warn">需要 ' + lack.join(' ') + '</small>' : ''}</article>`;
}
function checklist() {
  const steps = [
    ['wood', '采集 2 个原木', count(s, 'wood') * 4 + count(s, 'plank') >= 6],
    ['plank', '合成 2 次木板', count(s, 'plank') >= 6],
    ['bench', '建造工作台', has(s, 'bench')],
    ['stick', '用木板制作木棍', count(s, 'stick') >= 2 || has(s, 'pick')],
    ['pick', '制作木镐，开放石场', has(s, 'pick')],
    ['kiln', '用 8 个圆石砌成熔炉', has(s, 'kiln')],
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
function baseRecipes() {
  const filt = recipes.filter(
    (r) =>
      r.pack === 'base' &&
      (filter === 'book' ||
        (unlocked(s, r) &&
          (s.made[r.id] || 0) < r.max &&
          (filter === 'all' || (filter === 'able' ? afford(s, r.cost) > 0 : r.type === filter)))),
  );
  const goal = stages[stage(s)][1];
  if (filter === 'all') filt.sort((a, b) => Number(b.id === goal) - Number(a.id === goal));
  return (
    filt.map(recipe).join('') + (filter === 'all' && stage(s) < 2 ? checklist() : '') ||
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
      '<p>按当前设备、库存、订单和食物效果推演，不包含手动操作。右侧为预计结余。</p>' +
        (body || '<p>预计库存不变。检查生产线是否暂停、缺料或过载。</p>') +
        '<small>仓库中点选材料可设置保留量。</small>',
      btn('forecast', '重新计算') + btn('close', '完成', 'green'),
    ),
  );
}
function factory() {
  const rows = Object.keys(s.made)
    .filter((k) => byId[k].type === 'machine')
    .map((k) => {
      const r = byId[k],
        { input, output, period, status } = CV.line(s, r);
      return `<article class="recipe"><div class="row">${icon(k, 'lg')}<div class="grow"><b>${names[k]} ×${s.made[k]}</b> <em class="${status ? 'warn' : ''}">${status || '运行中'}</em><small>${k === 'wheel' ? '额定容量 ' + 256 * s.made[k] + ' SU' : (Object.keys(input).length ? list(input) + ' → ' : '') + list(output) + ' / ' + (period / s.made[k]).toFixed(2) + ' 秒'}</small></div>${btn('toggle:' + k, s.off[k] ? '启动' : '暂停', s.off[k] ? 'green' : '')}</div>${k === 'wheel' ? '' : bar(s.work[k] || 0)}</article>`;
    });
  return (
    btn('forecast', '查看 60 秒生产预测　›', 'flat forecast') +
    '<p class="hint">全岛速度 ×' +
    CV.speed(s).toFixed(1) +
    ' · 同类设备合并生产。按首次建造顺序取料，暂停可留出原料。</p>' +
    (rows.join('') || '<p class="hint">建好工作台后可开辟麦田。建好铁匠工坊后可自动伐木、采石、挖矿。</p>')
  );
}
function packControl() {
  const [load, cap] = CV.stress(s);
  switch (pack) {
    case 'create':
      return `应力 ${load} / ${cap} SU　${load > cap ? '<b class="warn">过载停机</b>' : '传动正常'}${bar(load / (cap || 1))}<div class="actions">${[8, 16, 32, 64].map((n) => btn('rpm:' + n, n + ' RPM', s.rpm === n ? 'on' : '')).join('')}</div><small>转速每翻倍，速度与负载同步翻倍。过载时请降速或增建水轮。机械手将齿轮安装在铁板上，再用顺序装配线制成精密构件。</small>`;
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
      const b = CV.bosses[s.wins];
      return b
        ? '<img class="scene" alt="" src="' +
            Landscape.vignette(s.wins) +
            '">第 ' +
            (s.wins + 1) +
            ' / 3 关 · ' +
            b[0] +
            '　' +
            btn('fight', '挑战', 'green', !CV.startBoss(s)) +
            '<small>需要 ' +
            names[b[1]] +
            ' · 获胜获得 ' +
            names[b[2]] +
            '。失败可重试。</small>'
        : '全部首领已击败 · 可制作灾厄圣物';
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
  put('gatherHead', title('手动采集', '按住连续采集'));
  put(
    'areas',
    areas
      .map(([label, id, req, , mod], j) => {
        if (mod && !s.mods.includes(mod)) return '';
        const ok = has(s, req);
        return btn(
          'gather:' + j,
          `${icon(id, 'lg')}<span class="grow"><b>${label}</b><small>${ok ? list(CV.yieldOf(s, j)) : '需要' + names[req]}</small></span><span>${ok ? amount(count(s, id)) : '◇'}</span><i></i>`,
          'area row a' + j,
          !ok,
        );
      })
      .join(''),
  );
  put(
    'food',
    ['bread', ...(s.mods.includes('farm') ? ['soup'] : [])]
      .map((id) =>
        btn(
          'eat:' + id,
          icon(id) +
            names[id] +
            ' ×' +
            count(s, id) +
            '　' +
            (s.buff[id] ? Math.ceil(s.buff[id]) + 's' : id === 'bread' ? '采集 ×2' : '生产 +50%'),
          'flat',
          !!s.buff[id] || !count(s, id),
        ),
      )
      .join(''),
  );
  put(
    'tabs',
    [
      ['craft', '合成'],
      ['factory', '生产线'],
      ['mods', '拓展包' + (s.mods.length ? ' · ' + s.mods.length : '')],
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
        ? s.mods.map((m) => btn('mod:' + m, icon(packs[m][2]) + packs[m][0], pack === m ? 'on' : '')).join('')
        : '',
  );
  put(
    'content',
    tab === 'craft'
      ? baseRecipes()
      : tab === 'factory'
        ? factory()
        : !pack
          ? '<p class="hint">此世界仅启用基础玩法。创建新世界时可选择拓展包。</p>'
          : '<div class="control">' +
            packControl() +
            '</div>' +
            recipes
              .filter((r) => r.pack === pack)
              .map(recipe)
              .join(''),
  );
  put(
    'goal',
    '<img class="town" alt="" src="' +
      Landscape.town(i) +
      '">' +
      title('阶段 ' + String(i + 1).padStart(2, '0'), btn('guide', '路线 ›', 'link')) +
      '<h3>' +
      name +
      '</h3>' +
      bar(i / 7, 'gold') +
      '<p>' +
      desc +
      '</p>' +
      (k ? btn('locate:' + k, icon(k) + '目标 · ' + names[k] + '　›', 'flat') : ''),
  );
  const items = Object.keys({ ...s.bag, ...s.reserve }).filter(
    (k) =>
      (s.bag[k] > 0 || s.reserve[k]) &&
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
          'stock',
        ),
      )
      .join('') || '<p class="hint">' + (search ? '没有匹配的物品' : '点击林地，收集第一根原木。') + '</p>',
  );
}
function achievements() {
  return s.mods.length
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
    : '';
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
        '<p>每种设备最多建造 8 台。若生产线耗尽原料，请在生产线页暂停下游设备。拓展独立于主线。</p>',
    ),
  );
}
function info(id) {
  const found = areas.filter(
    (a) =>
      (a[3][id] || (a[1] === 'scale' && ['fireEgg', 'iceEgg'].includes(id))) &&
      (!a[4] || s.mods.includes(a[4])),
  );
  const from = recipes.filter((r) => enabled(s, r) && ((r.out || r.id) === id || r.output?.[id]));
  const b = CV.bosses.find((a) => a[2] === id);
  let body =
    found
      .map((a) => '<p>手动采集 · ' + a[0] + (a[2] ? '（需要' + names[a[2]] + '）' : '') + '</p>')
      .join('') +
    (b ? '<p>挑战 ' + b[0] + ' 获得</p>' : '') +
    (id === 'steel' ? '<p>需要成年龙和龙息锻炉</p>' : '') +
    from
      .map(
        (r) =>
          '<div class="step">' +
          btn('locate:' + r.id, icon(r.id) + names[r.id] + '　›', 'flat') +
          '<small>' +
          (r.pack === 'base' ? '基础世界' : packs[r.pack][0]) +
          ' · ' +
          list(r.cost) +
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
  modal(box(names[id] + '　×' + count(s, id), reserve + (body || '可在对应拓展包中获得。')));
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
        .join('') + '<p>设置对所有世界生效。建议定期导出存档，浏览器清理站点数据后无法找回本地进度。</p>',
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
 <small>v0.1.0 · MIT · 内置原创像素素材，拓展机制为本作简化改编。</small>`,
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
const aliases = {
  oak_log: 'wood',
  oak_planks: 'plank',
  cobblestone: 'stone',
  iron_ore: 'ore',
  iron_ingot: 'iron',
  redstone: 'dust',
  wheat: 'grain',
  diamond: 'gem',
  quartz: 'crystal',
  gold_ingot: 'gold',
  stone_bricks: 'brick',
  crafting_table: 'bench',
  wooden_pickaxe: 'pick',
  stone_pickaxe: 'stonePick',
  iron_pickaxe: 'ironPick',
  stone_axe: 'axe',
  furnace: 'kiln',
  blast_furnace: 'smelt',
  grass_block: 'grass',
  grass_block_top: 'grass',
  nether_star: 'star',
  furnace_front: 'kiln',
  blast_furnace_front: 'smelt',
  crafting_table_front: 'bench',
  iron_bars: 'sheet',
  redstone_block: 'grid',
  redstone_torch: 'circuit',
  end_portal_frame_top: 'portal',
  bricks: 'brick',
  cogwheel: 'gear',
  deployer: 'deployer',
  incomplete_precision_mechanism: 'frame',
  chemical_injection_chamber: 'inject',
  chemical_infuser: 'infuse',
  export_bus: 'bus',
  water_wheel: 'wheel',
  iron_sheet: 'sheet',
  precision_mechanism: 'module',
  mechanical_press: 'roller',
  crushing_wheel: 'crush',
  mechanical_mixer: 'mixer',
  encased_fan: 'fan',
  logic_processor: 'chip',
  controller: 'network',
  pattern_provider: 'provider',
  crafting_unit: 'cpu',
  storage_cell_1k: 'drive',
  dust_iron: 'powder',
  dirty_dust_iron: 'dirty',
  clump_iron: 'clump',
  enrichment_chamber: 'enrich',
  electrolytic_separator: 'split',
  purification_chamber: 'purify',
  energized_smelter: 'electric',
  wind_generator: 'wind',
  machine_pulverizer: 'pulver',
  machine_furnace: 'rfKiln',
  machine_smelter: 'induct',
  dynamo_stirling: 'dynamo',
  organic_compost: 'compost',
  rich_soil: 'soil',
  cooking_pot: 'pot',
  cutting_board: 'board',
  vegetable_soup: 'soup',
  carrot: 'veg',
  tomato: 'veg',
  dragonsteel_fire_ingot: 'steel',
  dragonsteel_ice_ingot: 'steel',
  dragon_scales_red: 'scale',
  dragonegg_red: 'fireEgg',
  dragonegg_blue: 'iceEgg',
};
function art() {
  const keys = { ...names, grass: '资源包图标' };
  modal(
    box(
      '资源包',
      '<p>按文件名替换物品图标，可多选透明 PNG。推荐 16 或 32 像素正方形，最大 256 像素。点击图标可下载当前 PNG 作为重绘模板。仅导入你有权使用的素材。</p><div class="actions">' +
        btn('textures', '导入 PNG', 'green') +
        btn('folder', '导入文件夹') +
        btn('manifest', '下载 ID 表') +
        btn('restore', '恢复内置', '', !Art.custom.size) +
        '</div><p>已替换 ' +
        Art.custom.size +
        ' 张 · 对所有世界生效</p><div class="preview">' +
        Object.entries(keys)
          .map(([k, v]) =>
            btn(
              'png:' + k,
              icon(k, 'lg') +
                '<span>' +
                v +
                (Art.custom.has(k) ? ' ✓' : '') +
                '<small>' +
                k +
                '.png</small></span>',
            ),
          )
          .join('') +
        '</div>',
    ),
    true,
  );
}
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
          for (const [k, url] of q.result || [])
            if (typeof url === 'string' && /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(url))
              Art.custom.set(k, url);
        };
      }
      tr.oncomplete = () => {
        db.close();
        resolve();
      };
      tr.onabort = () => reject(tr.error);
    };
  });
}
async function storeArt() {
  try {
    await artDB(true);
  } catch {
    toast('资源包无法持久保存，本次会话有效');
  }
  if (s) render();
  else if (page === 'home') home();
  if (dlg.open) art();
}
$('folder').onchange = $('textures').onchange = async (e) => {
  const files = [...e.target.files].filter((f) => /\.png$/i.test(f.name));
  e.target.value = '';
  let n = 0;
  const chosenFiles = new Map();
  for (const f of files) {
    const base = f.name.replace(/\.png$/i, ''),
      k = Object.hasOwn(aliases, base) ? aliases[base] : base;
    if (!(Object.hasOwn(names, k) || k === 'grass') || f.type !== 'image/png' || f.size > 262144) continue;
    if (base === k || !chosenFiles.has(k)) chosenFiles.set(k, f);
  }
  for (const [k, f] of chosenFiles) {
    try {
      const url = await new Promise((ok, no) => {
        const r = new FileReader();
        r.onload = () => ok(r.result);
        r.onerror = no;
        r.readAsDataURL(f);
      });
      if (!url.startsWith('data:image/png;base64,iVBORw0KGgo')) continue;
      const img = new Image();
      img.src = url;
      await img.decode();
      if (img.width !== img.height || img.width > 256) continue;
      Art.custom.set(k, url);
      n++;
    } catch {}
  }
  toast('已载入 ' + n + ' 张，跳过 ' + (files.length - n) + ' 张');
  await storeArt();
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
    tab = 'craft';
    filter = 'book';
  } else {
    tab = 'mods';
    pack = r.pack;
  }
  render();
  const card = $('content').querySelector('[data-id="' + id + '"]');
  if (card) {
    card.scrollIntoView({ block: 'nearest' });
    if (settings.animate)
      card.animate([{ outline: '2px solid #ffd470' }, { outline: '2px solid transparent' }], 1400);
  }
}
function challenge() {
  fight = CV.startBoss(s);
  if (!fight) return;
  origin = performance.now();
  modal(
    box(
      CV.bosses[s.wins][0],
      '<img class="scene" alt="" src="' +
        Landscape.vignette(s.wins) +
        '"><p>指针进入绿色区域时点击。命中造成 3 点，偏离造成 1 点。怒气满 5 追加伤害。</p><div id="battle"></div><div id="result">瞄准绿色区域</div><div class="meter"><i id="cursor"></i></div>' +
        btn('strike', '出击', 'green full') +
        '<small>每次移动至少等 0.3 秒再出击，退出可重新挑战。</small>',
      btn('close', '撤退'),
    ),
  );
  battle();
  dlg.querySelector('[data-act="strike"]').focus();
  requestAnimationFrame(aim);
}
function aim(t) {
  if (!fight || !$('cursor')) return;
  phase = (1 - Math.cos((t - origin) * (0.0035 + s.wins * 0.001))) / 2;
  $('cursor').style.left = phase * 100 + '%';
  requestAnimationFrame(aim);
}
function battle() {
  $('battle').innerHTML =
    '耐久 ' +
    fight.hp +
    '　怒气 ' +
    fight.rage +
    ' / 5　剩余 ' +
    fight.turns +
    ' 次' +
    bar(fight.hp / CV.bosses[s.wins][3], 'gold');
}
function collect(j) {
  const y = CV.gather(s, j);
  if (!Object.keys(y).length) return;
  ping(230 + j * 36);
  render();
  const b = $('areas').querySelector('[data-act="gather:' + j + '"]');
  if (b && settings.animate) {
    const p = b.getBoundingClientRect(),
      el = document.createElement('div');
    el.className = 'float';
    el.textContent = '+' + Object.values(y)[0] + ' ' + names[areas[j][1]];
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
  if (e.target.id === 'worldname') draft = e.target.value;
  if (e.target.id === 'search') {
    search = e.target.value.trim();
    render();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && e.target.id === 'worldname') dispatch('create');
  if (e.key === 'Enter' && !e.isComposing && e.target.id === 'rename') dispatch('confirmName');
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
  if (!b.dataset.act.startsWith('gather:')) ping();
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
      a.href = Art.sprite(k);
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
      download({ icons: { ...names, grass: '资源包图标' }, aliases }, 'Craftiverse-icons');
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
    case 'info':
      info(k);
      break;
    case 'reserve':
      s.reserve[k] = +v;
      save();
      info(k);
      break;
    case 'view':
      view = k;
      break;
    case 'tab':
      tab = k;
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
      collect(+k);
      break;
    case 'eat':
      CV.eat(s, k);
      break;
    case 'make':
    case 'batch': {
      const before = stage(s),
        r = byId[k],
        n = a === 'batch' ? Math.min(64, afford(s, r.cost)) : 1;
      if (CV.make(s, k, n)) {
        if (k === 'city') celebrate();
        else if (before !== stage(s)) {
          ping(780);
          toast('◆ 进入新阶段 · ' + stages[stage(s)][0]);
        } else toast((r.type === 'item' ? '获得 ' : '已建成 ') + names[r.out || k] + ' ×' + n * r.n);
        save();
      }
      break;
    }
    case 'toggle':
      s.off[k] = !s.off[k];
      save();
      break;
    case 'auto':
      s.auto = !s.auto;
      break;
    case 'rpm':
      s.rpm = +k;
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
    case 'fight':
      challenge();
      break;
    case 'strike': {
      if (!fight || performance.now() - origin < 300) return;
      const result = CV.strike(s, fight, phase);
      if (result === 'win' || result === 'lose') {
        close();
        save();
        toast(
          result === 'win' ? '挑战成功 · 获得' + names[CV.bosses[s.wins - 1][2]] : '挑战未通过，可立即重试',
        );
      } else {
        origin = performance.now();
        $('result').textContent = result === 'hit' ? '精准命中！' : '偏离中心';
        battle();
        ping(result === 'hit' ? 820 : 180);
      }
      break;
    }
  }
  if (s) render();
}
function update() {
  if (!s) return;
  const now = Date.now();
  acc += Math.max(0, now - last);
  last = now;
  if (acc >= 250) {
    CV.advance(s, acc / 1000);
    acc %= 250;
    if (!document.hidden) render();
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
artDB()
  .then(() => {
    if (page === 'home' && !dlg.open) home();
    if (s) render();
  })
  .catch(() => {});
