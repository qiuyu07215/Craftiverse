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
  const arenaCache = {};
  function vignette(kind, levels = {}) {
    const k = kind + '-' + Object.values(levels).join('.');
    return (arenaCache[k] ??= arena(kind, levels));
  }
  return {
    town,
    vignette,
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
