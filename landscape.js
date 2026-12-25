'use strict';
// The scene is painted at a low internal resolution. Only the moving details are redrawn.
const Landscape = (() => {
  const canvas = document.querySelector('#sky'),
    ctx = canvas.getContext('2d');
  const bg = document.createElement('canvas');
  let g,
    W,
    H,
    seed,
    windX,
    windY,
    motion = true,
    last = 0;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function box(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  }
  function oval(x, y, rx, ry, c) {
    for (let i = -ry; i <= ry; i++) {
      let d = Math.round(rx * Math.sqrt(1 - (i * i) / (ry * ry)));
      box(x - d, y + i, d * 2 + 1, 1, c);
    }
  }
  function line(x, y, u, v, c, b = 1) {
    let n = Math.max(Math.abs(u - x), Math.abs(v - y), 1);
    for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, b, b, c);
  }
  function cloud(x, y, k) {
    const parts = [
      [0, 0, 37, 4],
      [5, -4, 30, 7],
      [10, -9, 14, 9],
      [15, -13, 8, 10],
      [23, -6, 6, 8],
      [32, -2, 9, 4],
      [42, 2, 5, 1],
      [-6, 2, 9, 1],
    ];
    for (const [i, j, w, h] of parts) box(x + i * k, y + j * k, w * k, h * k, '#fff9da');
    for (const [i, j, w, h] of [
      [0, 2, 37, 2],
      [6, 0, 24, 3],
      [9, -2, 9, 2],
      [13, -5, 7, 4],
      [22, -1, 6, 1],
      [30, 1, 8, 2],
    ])
      box(x + i * k, y + j * k, w * k, h * k, '#d3e9e8');
    box(x + 7 * k, y + 4 * k, 27 * k, k, '#a8d6e1');
  }
  function mountain(x, y, r, shadow, light, snow) {
    let h = 0;
    for (let i = -r; i <= r; i++) {
      h = 0.84 * h + rand() * 4 - 2;
      let t = Math.round(y + Math.abs(i) * 0.91 + h + 3 * Math.sin(i * 0.25));
      let ridge = i + Math.sin(i * 0.15) * 5;
      box(x + i, t, 1, 210 - t, shadow);
      if (ridge < 0) box(x + i, t, 1, -ridge * 0.9 + rand() * 4, light);
      if (snow && t < y + 30) {
        let n = Math.max(0, 17 + 4 * Math.sin(i * 0.4) + Math.sin(i * 1.2) * 2 - (t - y) * 0.55);
        box(x + i, t, 1, n, ridge < 0 ? '#fff7db' : '#c6e9f0');
      }
      if (rand() < 0.46) box(x + i, t + 20 + rand() * 20, 1, rand() * 6, shadow);
    }
  }
  function pine(x, y, h, c, d) {
    box(x - 1, y - h, 2, h, c);
    for (let j = 0; j < 5; j++) {
      const w = h * (0.086 + j * 0.022),
        t = y - h + j * h * 0.139;
      for (let i = -Math.round(w); i <= w; i++) {
        const a = t + Math.abs(i) * 1.32 + rand() * 2;
        box(x + i, a, 1, Math.max(1, t + h * (0.22 + j * 0.017) - a + rand() * 3), i > 0 && d ? d : c);
      }
    }
  }
  function foliage(x, y, r, pal) {
    oval(x, y, r, Math.ceil(r * 0.77), pal[0]);
    for (let i = 0; i < r * r * 0.66; i++) {
      let u = (rand() - 0.5) * 2,
        v = (rand() - 0.5) * 1.55;
      if (u * u + v * v * 1.5 > 1) continue;
      let col = pal[Math.max(0, Math.min(pal.length - 1, Math.floor(1.45 - v * 2 + u + rand() * 1.5)))];
      box(x + u * r, y + v * r, 1 + rand() * 3, 1 + rand() * 2, col);
    }
  }
  function oak(x, y, k) {
    let pal = ['#163f40', '#235746', '#377540', '#609d3d', '#a1c943'];
    box(x - 3 * k, y - 35 * k, 7 * k, 35 * k, '#442e31');
    box(x + 2 * k, y - 32 * k, 2 * k, 31 * k, '#90503c');
    line(x, y - 12 * k, x - 13 * k, y - 26 * k, '#492f31', 3 * k);
    line(x, y - 17 * k, x + 14 * k, y - 31 * k, '#603736', 3 * k);
    for (const [u, v, r] of [
      [-14, -28, 13],
      [12, -30, 15],
      [-3, -36, 18],
      [8, -43, 13],
      [-9, -44, 10],
    ])
      foliage(x + u * k, y + v * k, r * k, pal);
  }
  function island(x, y, w) {
    for (let i = -w; i <= w; i++) {
      let h = (w - Math.abs(i)) * 0.8 + rand() * 4,
        t = y + Math.floor(Math.sin(i * 0.18) * 2);
      box(x + i, t, 1, h + 3, i < 0 ? '#65758b' : '#8e8990');
      box(x + i, t, 1, h * 0.55, '#598688');
      box(x + i, t, 1, 3, '#7fb567');
      box(x + i, t, 1, 1, '#c5dc71');
    }
    for (let i = 0; i < 5; i++) pine(x + (rand() - 0.5) * w * 1.6, y, 5 + rand() * w, '#3c7f76', '#509b78');
    box(x + 3, y + 2, 4, 49, '#87daec');
    box(x + 4, y + 2, 1, 48, '#e3ffff');
  }
  function house(x, y, w, h) {
    box(x, y - h, w, h, '#67393a');
    box(x + 2, y - h, w - 4, h - 2, '#e3a65e');
    for (let i = 0; i < w; i += 8) box(x + i, y - h, 2, h, '#754131');
    box(x + 4, y - h - 10, 4, 10, '#583741');
    box(x + 3, y - h - 10, 6, 2, '#ac5941');
    for (let j = 0; j <= h * 0.8; j++) {
      let u = Math.floor(j * 0.94);
      box(x - 4 + u, y - h - j, w + 8 - 2 * u, 1, '#6b3240');
      if (j > 1) box(x - 2 + u, y - h - j, w + 4 - 2 * u, 1, ['#b34232', '#df5629', '#ed7534'][j % 3]);
      box(x + w + 1 - u, y - h - j, 3, 1, '#ffbe51');
    }
    for (let i = 4; i < w - 5; i += 9) {
      box(x + i, y - 9, 5, 7, '#563443');
      box(x + i + 1, y - 8, 3, 4, '#ffe87c');
      box(x + i + 2, y - 8, 1, 4, '#c37445');
    }
  }
  function mill(x, y) {
    for (let j = 0; j < 47; j++) {
      const a = Math.floor(j / 9);
      box(x - 14 + a, y - j, 29 - a * 2, 1, '#573641');
      box(x - 12 + a, y - j, 25 - a * 2, 1, '#cc8f5b');
      box(x - 5 + a, y - j, 17 - a * 2, 1, '#ffe1a0');
      if (j % 12 === 1) box(x - 13 + a, y - j, 28 - a * 2, 2, '#814332');
    }
    for (let j = 0; j < 18; j++) {
      let w = 14 - Math.floor(j * 0.8);
      box(x - w, y - 45 - j, 2 * w + 1, 2, '#752f34');
      box(x - w * 0.5, y - 46 - j, 1.5 * w, 1, j % 3 ? '#cf422d' : '#ef682b');
      box(x + w - 1, y - 46 - j, 2, 1, '#ffab39');
    }
    box(x - 3, y - 11, 7, 12, '#593033');
    box(x - 2, y - 24, 5, 7, '#563546');
    box(x - 1, y - 23, 3, 4, '#ffd562');
    windX = x;
    windY = y - 41;
  }
  function sails(a) {
    const x = windX,
      y = windY;
    for (let n = 0; n < 4; n++, a += Math.PI / 2) {
      let u = Math.sin(a),
        v = Math.cos(a);
      for (let i = 3; i <= 32; i++) {
        if (i > 10)
          line(
            x + i * u,
            y + i * v,
            x + i * u + v * 6,
            y + i * v - u * 6,
            i % 6 === 2 || i === 32 ? '#9a5535' : '#fff4c8',
            2,
          );
        box(x + i * u, y + i * v, 2, 2, '#69383a');
      }
    }
    oval(x + 1, y + 1, 4, 4, '#522b36');
    box(x, y, 3, 3, '#efaa4d');
  }
  function paint() {
    H = 288;
    W = Math.max(220, Math.round((H * innerWidth) / innerHeight));
    canvas.width = bg.width = W;
    canvas.height = bg.height = H;
    g = bg.getContext('2d');
    seed = 68754;
    let sky = g.createLinearGradient(0, 0, 0, 190);
    ['#397dc7', '#52afe3', '#82d8ed', '#ffe7b0'].forEach((c, i) => sky.addColorStop(i / 3, c));
    box(0, 0, W, H, sky);
    let sun = W * 0.756;
    for (let r = 57; r > 17; r -= 10) oval(sun, 40, r, r, '#fff4b321');
    oval(sun, 40, 14, 14, '#fffcd3');
    for (let i = 0; i < W / 60; i++) cloud(i * 64 - 36, 82 + rand() * 49, 1 + rand() * 1.4);
    cloud(-32, 46, 2.45);
    cloud(W - 61, 38, 2);
    cloud(W * 0.67, 83, 1);
    cloud(W * 0.15, 67, 1.14);
    cloud(W * 0.27, 22, 0.65);
    for (let j = 0; j < W / 65 + 1; j++) mountain(j * 65, 91 + rand() * 33, 83, '#77aecb', '#a3d1dc', true);
    mountain(W * 0.83, 86, 103, '#5688b4', '#80b7d0', true);
    mountain(W * 0.11, 97, 91, '#5489b7', '#87b8ce', true);
    island(W * 0.19, 99, 15);
    island(W * 0.73, 116, 10);
    for (let l = 0; l < 3; l++) {
      for (let x = 0; x < W; x++) {
        let t = 149 + 15 * l + Math.sin(x * 0.042 + l * 3) * 8 + Math.sin(x * 0.018 + l) * 6;
        let c = ['#4687a2', '#2d7886', '#246669'][l];
        box(x, t, 1, 205 - t, c);
        if (rand() < 0.36) pine(x, t + 2, rand() * 12 + 3, c);
      }
    }
    let lake = g.createLinearGradient(0, 180, 0, 288);
    lake.addColorStop(0, '#98e6e3');
    lake.addColorStop(0.35, '#37adcd');
    lake.addColorStop(1, '#195998');
    box(0, 185, W, 104, lake);
    for (let i = 0; i < W * 2; i++)
      box(rand() * W, 185 + rand() * 100, rand() * 15 + 1, 1, rand() < 0.6 ? '#cfffff60' : '#12599636');
    for (let side = 0; side < 2; side++) {
      let end = W * (side ? 0.34 : 0.39);
      for (let i = 0; i < end; i++) {
        let x = side ? W - 1 - i : i,
          t = Math.floor(180 + 38 * (i / end) ** 2 + Math.sin(i * 0.062) * 4);
        let h = Math.round(234 + 6 * Math.sin(i * 0.04) - (12 * i) / end);
        box(x, t, 1, h - t, '#3b4252');
        box(x, t, 1, (h - t) * 0.58 + rand() * 3, rand() < 0.3 ? '#725045' : '#885941');
        box(x, t, 1, 9 + rand() * 6, '#4e8737');
        box(x, t, 1, 6 + rand() * 3, '#85bd36');
        box(x, t, 1, 3, '#d6e95b');
        if (i % 5 === 0) box(x, h, 8, 1, '#98eeec');
        if (i < end * 0.66 && rand() < 0.24) pine(x, t + 2, rand() * 39 + 16, '#144c54', '#246956');
      }
    }
    const x = Math.round(W * 0.148),
      y = Math.floor(180 + 38 * (x / (W * 0.39)) ** 2 + Math.sin(x * 0.062) * 4) + 2;
    mill(x, y);
    house(x + 11, y + 7, 30, 16);
    house(x - 28, y, 19, 12);
    for (let i = 0; i < 6; i++) {
      let a = x + 30 + i * 6,
        b = y + 8 + i;
      box(a, b - 6, 2, 8, '#784635');
      box(a, b - 4, 7, 2, '#ba7439');
    }
    oak(W * 0.91, 193, 1.48);
    oak(W * 0.982, 183, 2.22);
    for (let x = 0; x < W; x++) {
      const t = 254 + 21 * Math.cos((x / W - 0.5) * Math.PI * 1.6) + 4 * Math.sin(x * 0.056) + rand() * 3;
      box(x, t, 1, 68, '#102f3d');
      box(x, t, 1, 4 + rand() * 7, '#245445');
      box(x, t, 1, rand() * 4, '#559239');
      if (rand() < 0.21) {
        box(x, t - 5, 1, 7, '#72a839');
        box(x - 1, t - 6, 3, 2, ['#ffcf35', '#ff7647', '#fff1c5'][Math.floor(rand() * 3)]);
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = i * 7;
      pine(x - 7, 258 - x * 0.18, 130 - i * 10, '#103841', '#185347');
      pine(W - x + 9, 259 - x * 0.2, 103 - i * 7, '#103441', '#124b43');
    }
    for (let i = 0; i < W / 6; i++) {
      const x = rand() * W;
      if (Math.abs(x / W - 0.5) < 0.33) continue;
      foliage(x, 246 + Math.sin(x * 0.093) * 7, 6 + Math.floor(rand() * 12), [
        '#112f3c',
        '#17443d',
        '#226043',
        '#448039',
        '#78a735',
      ]);
    }
    frame(0, true);
  }
  function frame(t, force = false) {
    if (!force && (!motion || document.hidden || t - last < 55)) return;
    last = t;
    g = ctx;
    g.drawImage(bg, 0, 0);
    sails(t * 0.00021 + 0.62);
    for (let i = 0; i < 7; i++) {
      let x = (W * 0.68 + i * 9 + t * 0.003) % W,
        y = 55 + Math.sin(i * 2) * 6 + Math.cos(i + t * 0.002) * 2;
      let h = Math.sin(t * 0.006 + i) > 0 ? 1 : -1;
      box(x, y, 2, 1, '#2a536b');
      box(x - 2, y - h, 2, 1, '#2a536b');
      box(x + 2, y - h, 2, 1, '#2a536b');
    }
    for (let i = 0; i < 38; i++) {
      let x = (i * 139 + t * 0.006) % W,
        y = 210 + Math.sin(i * 5 + t * 0.001) * 32 + Math.sin(i * 27) * 16;
      if (Math.sin(i + t * 0.003) > 0.1) box(x, y, 1, 1, '#fffa9b');
    }
  }
  function loop(t) {
    frame(t);
    requestAnimationFrame(loop);
  }
  addEventListener('resize', paint);
  paint();
  requestAnimationFrame(loop);
  const scenes = {};
  function town(level) {
    if (scenes[level]) return scenes[level];
    const [old, ox, oy, os] = [g, windX, windY, seed];
    const city = document.createElement('canvas');
    city.width = 212;
    city.height = 69;
    g = city.getContext('2d');
    seed = 3007;
    let sky = g.createLinearGradient(0, 0, 0, 62);
    sky.addColorStop(0, level >= 5 ? '#484174' : '#4ca4db');
    sky.addColorStop(1, level >= 5 ? '#fd9d8d' : '#fbe8ab');
    box(0, 0, 212, 69, sky);
    oval(162, 18, 9, 9, '#fff6c4');
    cloud(5, 13, 0.69);
    cloud(78, 23, 0.49);
    cloud(174, 18, 0.8);
    mountain(48, 12, 53, '#668ca6', '#9dc5cf', true);
    mountain(119, 19, 61, '#668ca6', '#9dc5cf', true);
    for (let j = 0; j < 88; j++) pine(rand() * 212, 57, 10 + rand() * 20, '#286563', '#337c63');
    box(0, 53, 212, 16, '#619136');
    box(0, 56, 212, 3, '#9ac443');
    for (let j = 0; j < 86; j++)
      box(rand() * 211, 57 + rand() * 12, 1 + rand() * 3, 1, rand() > 0.4 ? '#366336' : '#bcce49');
    oak(22, 55, 0.74);
    oak(199, 56, 0.99);
    if (level >= 1) house(47, 56, 23, 14);
    if (level >= 2) {
      house(73, 55, 17, 10);
      for (let j = 0; j < 4; j++) box(77 + j * 2, 32 - j * 4, 3 + j, 3, '#e9edf0a1');
    }
    if (level >= 3) {
      mill(117, 56);
      sails(0.75);
      house(123, 57, 23, 12);
      // A millrace and the workshop's paddle wheel.
      for (let i = 0; i < 13; i++) {
        const x = 61 - Math.floor(i * i / 10);
        box(x, 56 + i, 16 + i, 1, '#396f8c');
        box(x + 4 + (i * 7) % 12, 56 + i, 5, 1, '#77cacc');
      }
      oval(68, 50, 10, 10, '#432c34');
      oval(68, 50, 8, 8, '#d49548');
      oval(68, 50, 6, 6, '#4c3840');
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * i / 4;
        line(68, 50, 68 + Math.cos(a) * 8, 50 + Math.sin(a) * 8, '#d48b45');
        box(67 + Math.cos(a) * 9, 49 + Math.sin(a) * 9, 3, 2, '#855336');
      }
      box(66, 48, 5, 5, '#e3ab61');
      box(67, 49, 3, 3, '#56383c');
      box(64, 60, 8, 1, '#fff3ca');
    }
    if (level >= 4) {
      box(151, 32, 3, 23, '#623d35');
      box(147, 34, 11, 2, '#503237');
      line(119, 23, 151, 34, '#563c45');
      line(151, 34, 203, 24, '#553e47');
    }
    if (level >= 5) {
      box(161, 32, 17, 24, '#352a54');
      box(164, 35, 11, 20, '#a958e9');
      box(167, 37, 4, 16, '#dd89fe');
    }
    if (level >= 6) {
      box(95, 0, 4, 58, '#68ffffca');
      box(96, 0, 2, 58, '#eeffff');
      box(90, 55, 14, 4, '#3e6882');
    }
    if (level >= 7) {
      house(28, 57, 20, 22);
      house(177, 58, 21, 18);
      house(62, 63, 19, 13);
    }
    for (let j = 0; j < 5; j++) {
      box(26 + j * 5, 54, 2, 6, '#8e572f');
      box(26 + j * 5, 56, 5, 1, '#bf8134');
    }
    for (let j = 0; j < 10; j++) {
      let x = rand() * 210;
      box(x, 62, 1, 5, '#2f662e');
      box(x - 1, 61, 3, 2, j % 2 ? '#ffcb42' : '#fffbcf');
    }
    g = old;
    windX = ox;
    windY = oy;
    seed = os;
    return (scenes[level] = city.toDataURL());
  }
  function arena(kind, levels) {
    const [old, os] = [g, seed];
    const c = document.createElement('canvas');
    c.width = 208;
    c.height = 63;
    g = c.getContext('2d');
    seed = 35183;
    const [top, bottom, rock, crest, body, shine] = [
      ['#aa5c56', '#ffc578', '#74413b', '#ee9b54', '#b6633e', '#ffe193'],
      ['#292848', '#8f78d6', '#493e7a', '#88b2e7', '#665cac', '#9cf8fd'],
      ['#381f3a', '#ea5136', '#432337', '#fa7735', '#973545', '#ffe968'],
      ['#214970', '#c2f2eb', '#324764', '#75afb4', '#407578', '#a8d2b5'],
    ][kind];
    const fill = g.createLinearGradient(0, 0, 0, 58);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    box(0, 0, 208, 63, fill);
    oval(37, 20, 12, 12, shine);
    for (let i = 0; i < 54; i++) box(rand() * 208, rand() * 40, 1 + rand(), 1, shine);
    for (let i = 0; i < 7; i++) mountain(i * 38, 22 + rand() * 18, 45, rock, body, false);
    for (let i = 0; i < 208; i++) {
      const y = 53 + Math.round(2 * Math.sin(i * 0.087));
      box(i, y, 1, 13, rock);
      box(i, y, 1, 2 + rand() * 3, crest);
    }
    for (let i = 0; i < 70; i++) box(rand() * 208, 55 + rand() * 10, 1 + rand() * 4, 1, body);
    const dark = '#281e31';
    function tile(x, y, w, h, col) {
      box(x - 1, y - 1, w + 2, h + 2, dark);
      box(x, y, w, h, col);
      box(x, y, w, 1, shine);
    }
    if (kind === 0) {
      for (let j = 0; j < 10; j++) {
        const x = 63 + j * 6,
          y = 55 - Math.sin(j * 0.24) * 31;
        oval(x, y, 8, 8, dark);
        oval(x, y, 7, 7, body);
        oval(x, y - 2, 6, 4, crest);
        box(x - 1, y - 6, 3, 2, shine);
        if (j % 2 === 0) line(x - 1, y - 5, x - 5, y - 12, shine, 3);
      }
      tile(111, 21, 20, 17, body);
      tile(115, 18, 14, 5, crest);
      box(119, 26, 11, 5, dark);
      box(124, 26, 4, 3, '#faff91');
      line(130, 23, 139, 19, shine, 3);
      line(138, 19, 141, 26, shine, 2);
      line(130, 36, 139, 38, shine, 3);
      line(139, 38, 141, 33, shine, 2);
    } else if (kind < 3) {
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          tile(98 + sign * (25 + j * 6), 25 + j * 7, 11, 10, j === 0 ? crest : body);
        tile(98 + sign * 12, 40, 10, 13, body);
        tile(97 + sign * 13, 51, 13, 4, crest);
        line(100 + sign * 12, 23, 100 + sign * 26, 6, crest, 4);
        line(100 + sign * 26, 6, 100 + sign * 28, 18, shine, 2);
      }
      tile(86, 20, 36, 22, body);
      tile(92, 9, 24, 15, crest);
      box(95, 14, 18, 7, dark);
      box(99, 16, 10, 3, shine);
      for (let j = -8; j <= 8; j++) {
        let w = 8 - Math.abs(j);
        box(104 - w, 33 + j, w * 2 + 1, 1, rock);
        if (w > 2) box(107 - w, 33 + j, w * 2 - 5, 1, shine);
      }
    } else {
      ['fire', 'frost'].forEach((type, i) => {
        const lev = levels[type],
          x = i ? 148 : 60,
          skin = i ? '#50d5ec' : '#fb6840',
          light = i ? '#ecffff' : '#ffcf66',
          d = i ? -1 : 1;
        oval(x, 54, 22, 4, dark);
        if (!lev) {
          oval(x, 46, 8, 10, skin);
          box(x - 4, 40, 4, 6, light);
          box(x + 1, 47, 4, 4, light);
          return;
        }
        const y = 45 - lev * 3;
        line(x, y + 8, x - d * 24, 48, skin, 4);
        line(x - d * 24, 48, x - d * 29, 41, light, 3);
        for (let a = 0; a < lev * 4; a++) box(x - d * a, y - a - 3, 2, 4 + a, skin);
        oval(x, y + 7, 10, 9, skin);
        box(x - 5, y + 9, 4, 43 - y, skin);
        box(x + 4, y + 9, 4, 43 - y, skin);
        box(x + d * 7 - 6, y - 7, 15, 12, skin);
        box(x + d * 15 - 4, y, 10, 6, skin);
        box(x + d * 9, y - 4, 3, 3, dark);
        line(x + d * 4, y - 6, x - d * 2, y - 12, light, 2);
        box(x + d * 3, y + 6, 3, 6, light);
      });
    }
    g = old;
    seed = os;
    return c.toDataURL();
  }
  // A strip of landscape per destination. These scenes share the title-screen
  // palette and drawing primitives, but never its mutable sky or clock.
  const postcards = new Map();
  function panorama(zone, foe = '', enraged = false) {
    const key = [zone, foe, enraged].join('-');
    if (postcards.has(key)) return postcards.get(key);
    const old = [g, seed, windX, windY];
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 62;
    g = c.getContext('2d');
    seed = 4759;
    const sunset = zone === 'ruins', high = zone === 'sky';
    const sky = g.createLinearGradient(0, 0, 0, 54);
    sky.addColorStop(0, sunset ? '#45203d' : high ? '#292556' : '#4192ca');
    sky.addColorStop(1, sunset ? '#ff9850' : high ? '#b996eb' : '#f9ecc7');
    box(0, 0, 240, 62, sky);
    const bright = sunset ? '#ffe18a' : high ? '#d9fbff' : '#fffbcc';
    oval(183, 19, high ? 14 : 9, high ? 14 : 9, bright);
    if (high || sunset) {
      for (let i = 0; i < 80; i++) {
        const x = rand() * 240, y = rand() * 48;
        box(x, y, 1, 1, rand() > 0.3 ? bright : '#ffbf80');
        if (high && i % 12 === 0) {
          box(x - 1, y, 3, 1, bright);
          box(x, y - 2, 1, 5, bright);
        }
      }
    } else {
      cloud(10, 15, 0.66);
      cloud(68, 10, 0.39);
      cloud(185, 24, 0.61);
    }
    if (high) {
      for (let i = 0; i < 11; i++) cloud(24 * i - 6, 50 + rand() * 9, 0.82);
      island(44, 30, 15);
      island(199, 42, 24);
      island(152, 46, 7);
      for (const x of [0, 218]) {
        box(x, 49, 22, 14, '#2b2850');
        box(x, 47, 22, 3, '#69c6a6');
        box(x + 7, 19, 7, 28, '#44406d');
        box(x + 8, 20, 2, 26, '#8880b0');
        box(x + 5, 17, 11, 4, '#302c57');
        line(x + 10, 8, x + 10, 14, '#88faff', 2);
      }
      if (!foe) {
        island(113, 37, 24);
        for (const x of [102, 120]) {
          box(x, 13, 6, 25, '#402a63');
          box(x + 1, 14, 2, 21, '#a79ac4');
          box(x - 1, 11, 8, 3, '#594684');
        }
        box(100, 9, 28, 3, '#ffbe68');
        line(113, 19, 109, 24, '#6ef7f2', 2);
        line(113, 19, 117, 24, '#6ef7f2', 2);
        line(109, 24, 113, 29, '#6ef7f2', 2);
        line(117, 24, 113, 29, '#6ef7f2', 2);
      }
    } else {
      for (let i = 0; i < 6; i++)
        mountain(18 + i * 46, 14 + rand() * 14, 62, sunset ? '#70334b' : '#5686a6',
          sunset ? '#bc5844' : '#8ec1c7', !sunset);
      if (sunset) {
        for (let i = 0; i < 18; i++) {
          const x = i * 14 - 3, y = 21 + rand() * 25;
          box(x, y, 9, 34, '#432438');
          box(x, y, 2, 32, '#863644');
          box(x - 2, y, 13, 3, '#532a41');
          box(x - 2, y, 13, 1, '#dc7145');
        }
        box(0, 45, 240, 18, '#562539');
        box(0, 50, 240, 12, '#f45726');
        for (let i = 0; i < 90; i++)
          box(rand() * 240, 50 + rand() * 12, rand() * 10, 1, i % 3 ? '#ffad35' : '#99223a');
        for (const x of [23, 195]) {
          box(x, 24, 20, 24, '#2a1f33');
          box(x + 2, 26, 16, 9, '#8f3441');
          box(x + 4, 30, 12, 5, '#f36c27');
          box(x + 6, 32, 8, 3, '#ffe77d');
          box(x - 3, 21, 26, 4, '#462439');
          for (let j = 0; j < 3; j++) box(x + j * 8, 15 - j * 3, 4, 8 + j * 3, '#2e1f37');
        }
        for (let x = 58; x < 177; x++)
          box(x, 48 + Math.floor(Math.sin(x / 4)) * 2, 1, 27, '#311e35');
        if (!foe) {
          for (const x of [90, 139]) {
            box(x, 13, 10, 37, '#301c2f');
            box(x, 14, 2, 31, '#835049');
            box(x-2, 11, 14, 4, '#432037');
          }
          box(86, 9, 67, 4, '#3b2238');
          box(90, 8, 59, 1, '#ee9861');
          box(118, 13, 3, 9, '#372335');
          for (let i = 0; i < 16; i++) {
            const w = 6 + Math.floor(i*i / 39);
            box(119 - w, 19 + i, w*2, 1, '#7d382c');
            box(120 - w, 19 + i, w, 1, '#f49938');
          }
          box(105, 35, 28, 3, '#ffb54c');
          oval(119, 39, 3, 3, '#763034');
        }
      } else {
        for (let j = 0; j < 55; j++) pine(rand() * 240, 51, 8 + rand() * 19, '#246260', '#347967');
        box(0, 47, 240, 16, '#459eae');
        for (let j = 0; j < 56; j++) box(rand() * 240, 47 + rand() * 16, 2 + rand() * 6, 1, '#86d4cf');
        for (let i = 0; i < 240; i++) {
          if (zone !== 'village' && i > 72 && i < 167) continue;
          const y = 42 + Math.round(2 * Math.sin(i / 10)) + rand();
          box(i, y, 1, 24, zone === 'village' ? '#778b35' : '#523e3f');
          box(i, y, 1, 8, '#4d7836');
          box(i, y, 1, 3, '#b5cd51');
        }
        if (zone === 'village') {
          for (let j = 0; j < 3; j++) {
            box(0, 50 + j * 5, 240, 3, '#70452f');
            for (let i = 0; i < 240; i += 3) {
              box(i, 48 + j * 5, 2, 3, '#d1952c');
              box(i, 46 + j * 5 + rand() * 2, 1, 3, '#ffdd58');
            }
          }
          for (const x of [37, 62, 133, 175]) house(x, 44, 27, x === 133 ? 17 : 13);
          oak(102, 44, 0.68);
          for (let j = 0; j < 20; j++) box(114 - j, 44 + j, 4 + j, 1, '#dba257');
        } else {
          for (let j = 0; j < 4; j++) {
            const x = 68 + j * 32;
            box(x, 40, 4, 21, '#50303b');
            box(x + 1, 39, 2, 18, '#966039');
          }
          for (let i = 63; i < 177; i += 5) box(i, 42, 4, 4, '#a36336');
          box(60, 41, 120, 2, '#eed797');
          box(60, 45, 120, 3, '#4f3636');
          house(36, 42, 23, 10);
        }
        if (zone === 'rail') {
          box(9, 39, 218, 2, '#312938');
          for (let i = 0; i < 4; i++) {
            const x = 47 + i * 30, engine = i === 3;
            box(x, 24, 28, 12, '#332739');
            box(x + 2, 25, 24, 8, engine ? '#257072' : '#b25532');
            box(x + 2, 32, 24, 1, '#ffce6e');
            for (let j = 0; j < 3; j++) box(x + 4 + j * 7, 26, 5, 4, engine ? '#bdded0' : '#74343b');
            for (const dx of [6, 20]) {
              oval(x + dx, 36, 4, 4, '#272637');
              oval(x + dx, 36, 2, 2, '#928787');
            }
          }
          box(138, 17, 13, 9, '#194955');
          box(137, 16, 15, 2, '#302736');
          box(140, 19, 6, 4, '#ffd784');
          box(157, 15, 4, 10, '#322535');
          box(155, 15, 8, 3, '#46283a');
          box(164, 26, 3, 5, '#ffe580');
          for (let j = 0; j < 13; j++) oval(159 - j * 4, 12 - j * 0.56, 1 + Math.floor(j/3), 2, '#faf0d7');
        }
        for (const x of [5, 17, 217, 231]) pine(x, 54, 36 + rand() * 29, '#143e44', '#205641');
      }
    }
    const ink = '#211c34', aqua = '#75ffe0', gold = '#ffcc57';
    function stroke(x, y, u, v, color, w) {
      line(x-1, y-1, u-1, v-1, ink, w+2);
      line(x, y, u, v, color, w);
    }
    if (foe === 'crab') {
      for (const d of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          stroke(118 + d * 13, 35, 118 + d * (19 + j * 6), 41-j, '#985136', 3);
        stroke(118 + d * 17, 31, 118 + d * 32, 21, '#b9462c', 4);
        oval(120 + d * 34, 20, 9, 7, ink);
        oval(120 + d * 34, 19, 8, 6, '#e96535');
        line(120 + d * 34, 20, 120 + d * 43, 16, '#284045', 2);
      }
      oval(120, 29, 22, 13, ink);
      oval(120, 29, 20, 12, '#a84633');
      oval(120, 26, 18, 9, '#e67c41');
      line(106, 23, 113, 20, '#ffdb87', 3);
      for (const x of [109, 125]) {
        box(x, 25, 6, 7, ink);
        box(x+1, 26, 3, 3, '#fffbbb');
      }
    } else if (foe === 'keeper') {
      for (const d of [-1, 1]) {
        stroke(116 + d * 9, 34, 116 + d * 10, 45, '#6c4761', 7);
        stroke(116 + d * 15, 22, 116 + d * 22, 33, '#75364a', 8);
      }
      box(102, 19, 36, 19, ink);
      box(104, 21, 32, 15, '#995555');
      box(108, 10, 24, 14, ink);
      box(110, 11, 20, 5, '#a17665');
      box(112, 18, 16, 2, '#ffcd51');
      for (let i = 0; i < 4; i++) box(111 + i*5, 27, 3, 6, '#ff9e32');
      stroke(140, 41, 148, 13, '#c18645', 3);
      box(138, 9, 24, 10, ink);
      box(139, 10, 22, 6, '#b7b3b4');
      box(139, 10, 8, 2, bright);
    } else if (foe === 'ray') {
      for (let j=0; j<48; j++) {
        const w = 48-j, y = Math.round(27 - j*j/160);
        box(120-j, y, 1, w/3, '#212445');
        box(120+j, y, 1, w/3, '#212445');
        box(120-j, y+1, 1, w/4, '#5e59ad');
        box(120+j, y+1, 1, w/4, '#5e59ad');
        if (w % 8 < 3) {
          box(120-j, y+1, 1, 2, aqua);
          box(120+j, y+1, 1, 2, aqua);
        }
      }
      stroke(120, 38, 110, 51, '#604fa3', 2);
      stroke(110, 51, 99, 48, '#59a6ec', 2);
      oval(120, 29, 14, 10, '#302f68');
      oval(120, 26, 12, 7, '#7870bd');
      for (const x of [112, 125]) box(x, 27, 4, 3, aqua);
    } else if (foe === 'bell') {
      // An overgrown, broken bronze bell hanging between two spectral hands.
      const fire = enraged ? '#ff6442' : '#e391ff';
      for (const d of [-1, 1]) {
        stroke(119 + d * 9, 16, 119 + d * 19, 6, '#3d273b', 2);
        stroke(119 + d * 18, 8, 119 + d * 30, 10, '#814d50', 2);
        stroke(119 + d * 25, 10, 119 + d * 28, 3, '#51273d', 2);
        for (let i = 0; i < 3; i++)
          stroke(118+d*(32+i*6), 28+i, 118+d*(36+i*5), 39+i, '#764676', 3);
        oval(120 + d * 37, 42, 9, 5, ink);
        oval(120 + d * 37, 41, 7, 4, '#a96fb4');
        oval(120 + d * 37, 39, 3, 3, fire);
        for (let i = 0; i < 5; i++) box(120 + d * 36 + rand()*9, 14 + rand()*12, 2, 2, fire);
      }
      oval(120, 52, 24, 3, '#171628');
      oval(120, 46, 5, 5, '#a85aaa');
      oval(119, 44, 3, 4, fire);
      for (let j = 0; j < 30; j++) {
        const w = 13 + Math.floor((j / 10)**2) - Math.max(0, 6-j);
        box(119 - w, 12+j, w*2+2, 1, ink);
        box(120 - w, 12+j, w*2, 1, '#734451');
        box(120 - w, 12+j, w, 1, '#b96b42');
        box(123 - w, 12+j, 3, 1, '#eaa74a');
        if (j % 16 < 2) box(119 - w, 12+j, w*2+1, 1, gold);
      }
      box(96, 39, 48, 5, ink);
      box(97, 39, 46, 2, gold);
      oval(120, 24, 10, 6, ink);
      oval(120, 24, 5, 5, fire);
      box(119, 21, 2, 6, ink);
      line(123, 28, 120, 34, ink, 2);
      line(120, 34, 125, 39, ink, 2);
    } else if (foe === 'gale') {
      const light = enraged ? '#ffc461' : aqua, teal = enraged ? '#ab4769' : '#14727b';
      // Two fin-like sails, a coiling body, paired antlers and long whiskers.
      for (const d of [-1, 1]) {
        for (let j = 0; j < 44; j++) {
          const x = 120 + (15 + j) * d, y = 25 - Math.floor(j * 0.5);
          const len = 1 + Math.round((44-j) * 0.45 * (0.76 + 0.24*Math.cos(j*0.43)));
          box(x, y, 1, len+2, ink);
          box(x, y+1, 1, len, j % 12 === 1 ? '#fff3b9' : '#5ac9c5');
          box(x, y, 1, 2, gold);
        }
      }
      // Trace each bend from tail to neck. Ink the silhouette first so the
      // rings of the scales don't turn into black stripes at phone size.
      const bend = ([x0,y0], [x1,y1], [x2,y2], [x3,y3], r0, r1) => {
        const curve = [];
        for (let i = 0; i <= 88; i++) {
          const t = i/88, u = 1-t;
          const point = (a,b,c,d) => Math.round(u**3*a + 3*u*u*t*b + 3*u*t*t*c + t**3*d);
          curve.push([point(x0,x1,x2,x3), point(y0,y1,y2,y3), Math.round(r0*u+r1*t)]);
        }
        for (const [x,y,r] of curve) oval(x, y, r+1, r+1, ink);
        for (const [x,y,r] of curve) oval(x, y, r, r, teal);
        for (const [x,y,r] of curve) {
          box(x, y-r, 1, r > 4 ? 2 : 1, light);
          box(x, y+r-1, 1, 2, '#ffdc82');
        }
        for (let i = 8; i < 82; i += 10) {
          const [x,y,r] = curve[i];
          box(x, y-r+2, 2, 1, gold);
          if (r > 4) box(x+1, y-r+3, 1, 1, light);
        }
      };
      bend([170, 40], [163, 60], [144, 50], [127, 44], 1, 4);
      bend([127, 44], [76, 25], [67, 58], [107, 49], 4, 6);
      bend([107, 49], [134, 44], [162, 34], [124, 27], 6, 8);
      line(169, 40, 175, 37, gold, 2);
      line(169, 40, 169, 34, light, 2);
      for (const d of [-1, 1]) {
        stroke(119+d*5, 16, 119+d*16, 4, gold, 2);
        stroke(119+d*13, 9, 119+d*21, 9, gold, 2);
        stroke(119+d*6, 21, 119+d*20, 16, teal, 3);
        line(119+d*6, 29, 119+d*27, 23, '#fff1a9');
        line(119+d*27, 23, 119+d*36, 29, '#fff1a9');
      }
      oval(120, 20, 13, 9, ink);
      oval(120, 20, 12, 8, teal);
      oval(120, 28, 8, 6, ink);
      oval(120, 27, 7, 5, light);
      for (const d of [-1, 1]) {
        line(119+d*5, 21, 119+d*9, 19, ink, 3);
        box(119+d*7, 20, 2, 2, '#fff87a');
        box(119+d*3, 27, 2, 2, ink);
      }
      box(119, 13, 3, 5, gold);
    }
    [g, seed, windX, windY] = old;
    const url = c.toDataURL();
    postcards.set(key, url);
    return url;
  }
  const arenaCache = {};
  function vignette(kind, levels = {}) {
    const k = kind + '-' + Object.values(levels).join('.');
    return (arenaCache[k] ??= arena(kind, levels));
  }
  return {
    town,
    vignette,
    panorama,
    animate(v) {
      motion = v;
    },
  };
})();
function logo(canvas) {
  const font = {
    C: ['01111', '11000', '11000', '11000', '11000', '11000', '01111'],
    R: ['11110', '11001', '11001', '11110', '11100', '11010', '11001'],
    A: ['01110', '11001', '11001', '11111', '11001', '11001', '11001'],
    F: ['11111', '11000', '11000', '11110', '11000', '11000', '11000'],
    T: ['111111', '001100', '001100', '001100', '001100', '001100', '001100'],
    I: ['1111', '0110', '0110', '0110', '0110', '0110', '1111'],
    V: ['11001', '11001', '11001', '11001', '11001', '01010', '00100'],
    E: ['11111', '11000', '11000', '11110', '11000', '11000', '11111'],
    S: ['01111', '11000', '11000', '01110', '00011', '00011', '11110'],
  };
  const g = canvas.getContext('2d'),
    word = 'CRAFTIVERSE',
    pts = [];
  let x = 5;
  for (let l of word) {
    font[l].forEach((row, y) =>
      [...row].forEach((v, i) => {
        if (v === '1') pts.push([x + i * 4, y * 4 + 4]);
      }),
    );
    x += font[l][0].length * 4 + 5;
  }
  canvas.width = x + 1;
  canvas.height = 42;
  function draw(d, b, c) {
    g.fillStyle = c;
    for (let [x, y] of pts) g.fillRect(x - b, y + d - b, 4 + 2 * b, 4 + 2 * b);
  }
  for (let i = 5; i >= 0; i--) draw(i, 3, '#142435');
  draw(5, 1, '#422d2b');
  draw(3, 1, '#905032');
  draw(2, 0, '#c37b41');
  draw(0, 1, '#422d29');
  const fill = g.createLinearGradient(0, 4, 0, 32);
  ['#fffff9', '#fff8db', '#ffebad', '#ffd16e'].forEach((c, i) => fill.addColorStop(i / 3, c));
  draw(0, 0, fill);
  let set = new Set(pts.map((p) => p.join()));
  for (const [a, b] of pts) {
    if (!set.has([a, b - 4].join())) {
      g.fillStyle = 'white';
      g.fillRect(a, b, 4, 1);
    }
    if (!set.has([a, b + 4].join())) {
      g.fillStyle = '#e79744';
      g.fillRect(a, b + 3, 4, 1);
    }
  }
}
