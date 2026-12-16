'use strict';
const Art = (() => {
  const cache = {},
    custom = new Map();
  const colors = ['#ffcb65', '#87da87', '#6dd9ec', '#ef8b69', '#c494ff', '#e4dfc2'];
  const schemes = {
    grass: '#73bb4a',
    wood: '#b46835',
    plank: '#de9650',
    stick: '#ba7741',
    stone: '#929daf',
    coal: '#474759',
    iron: '#cdd8df',
    ore: '#e6ad7e',
    dust: '#fe4847',
    grain: '#f5c331',
    bread: '#db8732',
    gem: '#51eae2',
    glass: '#9bdcee',
    sand: '#f5d989',
    crystal: '#e8dcff',
    gold: '#ffbd2b',
    brick: '#b18378',
    gear: '#f7a84b',
    circuit: '#e24745',
    star: '#ffeb81',
    rf: '#ffbc2a',
    sheet: '#b5c5d2',
    alloy: '#ffb963',
    chip: '#a377ff',
    oxygen: '#62cfff',
    clump: '#b99877',
    dirty: '#a68d69',
    powder: '#d0c9b5',
    slag: '#807368',
    veg: '#fc8434',
    cut: '#ffb43d',
    soup: '#ff8a43',
    compost: '#8f5e36',
    soil: '#74452e',
    scale: '#3db9a3',
    fireEgg: '#fb6641',
    iceEgg: '#5bceff',
    fire: '#f75635',
    frost: '#4fcff9',
    steel: '#8d91ce',
    fang: '#e8c38a',
    sigil: '#d77544',
    pearl: '#72ddff',
    eye: '#cc70fb',
    heart: '#f15e44',
    wheel: '#bf7840',
    cpu: '#ae80ff',
    cell: '#ff734b',
    pot: '#a6bec7',
    bench: '#d28848',
    kiln: '#8c91a0',
    grid: '#e84244',
    portal: '#a877ff',
    city: '#f5b458',
    beacon: '#65eaff',
    pick: '#bc7c43',
    stonePick: '#adbaca',
    ironPick: '#e3edee',
    axe: '#9fa9b8',
  };
  function sprite(id) {
    if (custom.has(id)) return custom.get(id);
    if (cache[id]) return cache[id];
    const c = document.createElement('canvas');
    c.width = c.height = 20;
    const g = c.getContext('2d'),
      r = CV.byId[id],
      code = [...id].reduce((n, l) => n + l.charCodeAt(0), 0);
    const col = schemes[id] || colors[code % 6];
    function tone(n) {
      return (
        '#' +
        col
          .slice(1)
          .match(/../g)
          .map((x) =>
            Math.min(255, Math.floor(parseInt(x, 16) * n))
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')
      );
    }
    const D = '#182334',
      B = tone(0.5),
      M = tone(0.76),
      L = tone(1.28),
      W = '#fff6bf';
    function box(x, y, w, h, p) {
      g.fillStyle = p;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function edge(x, y, w, h, p) {
      box(x - 1, y - 1, w + 2, h + 2, D);
      box(x, y, w, h, p);
    }
    function gem() {
      for (let i = 0; i < 13; i++) {
        let a = Math.floor(Math.abs(i - 5) * 0.75);
        box(3 + a, 4 + i, 14 - a * 2, 1, D);
        box(4 + a, 4 + i, 12 - a * 2, 1, M);
        box(5 + a, 4 + i, 6 - a, 1, col);
      }
      box(6, 3, 8, 1, D);
      box(9, 17, 2, 1, D);
      box(5, 8, 10, 1, L);
      box(7, 5, 3, 2, 'white');
      box(9, 9, 2, 5, L);
    }
    function block() {
      for (let j = 0; j < 8; j++) {
        let a = Math.floor(j / 2);
        box(2 + j, 5 - a, 1, 11 + 2 * a, D);
        box(17 - j, 5 - a, 1, 11 + 2 * a, D);
      }
      for (let j = 0; j < 7; j++) {
        let a = Math.floor((j + 1) / 2);
        box(3 + j, 6 - a, 1, 9 + 2 * a, id === 'grass' ? '#b2784a' : M);
        box(16 - j, 6 - a, 1, 9 + 2 * a, id === 'grass' ? '#815034' : B);
        box(3 + j, 6 - a, 1, 1 + 2 * a, col);
        box(16 - j, 6 - a, 1, 1 + 2 * a, col);
      }
      box(8, 3, 4, 1, L);
      for (let i = 0; i < 7; i++) box(4 + ((i * 7) % 11), 9 + ((i * 5) % 6), 2, 1, i % 2 ? col : M);
    }
    function gear() {
      for (let i = 0; i < 8; i++)
        edge(8 + Math.sin((i * Math.PI) / 4) * 6, 8 + Math.cos((i * Math.PI) / 4) * 6, 4, 4, M);
      edge(5, 5, 10, 10, col);
      box(6, 6, 8, 2, L);
      edge(8, 8, 4, 4, B);
      box(9, 9, 2, 2, D);
    }
    if (['gem', 'crystal', 'pearl', 'eye', 'oxygen', 'scale', 'clump'].includes(id)) gem();
    else if (id === 'wheel' || id === 'gear' || id === 'sigil') gear();
    else if (['fireEgg', 'iceEgg', 'fire', 'frost'].includes(id)) {
      for (let i = 0; i < 15; i++) {
        let w = Math.round(Math.sqrt(1 - ((i - 8) / 8) ** 2) * 6);
        box(9 - w, 2 + i, 2 * w + 2, 1, D);
        box(10 - w, 3 + i, 2 * w, 1, M);
      }
      box(6, 7, 6, 7, col);
      box(7, 5, 3, 3, L);
      box(5, 10, 3, 2, L);
      box(11, 12, 3, 2, B);
      box(7, 17, 6, 1, D);
      if (id.length < 6) {
        edge(3, 3, 2, 5, W);
        edge(13, 3, 2, 5, W);
        box(6, 10, 8, 2, D);
      }
    } else if (['iron', 'gold', 'alloy', 'steel', 'sheet', 'plank', 'brick', 'bread'].includes(id)) {
      for (let i = 0; i < (id === 'plank' ? 3 : 1); i++) {
        let y = id === 'plank' ? 3 + i * 4 : 6;
        edge(5, y, 12, 5, M);
        edge(3, y + 2, 12, 5, B);
        box(4, y + 1, 12, 3, col);
        box(5, y, 10, 1, L);
        box(4, y + 4, 4, 2, M);
        box(5, y + 2, 3, 1, L);
      }
    } else if (id === 'wood') {
      edge(5, 5, 10, 12, M);
      box(6, 7, 2, 9, col);
      box(10, 9, 1, 8, B);
      box(13, 8, 2, 7, B);
      edge(5, 3, 10, 5, '#f7c477');
      box(7, 4, 6, 3, B);
      box(8, 5, 4, 1, '#ffc97b');
    } else if (['pick', 'stonePick', 'ironPick', 'axe', 'stick', 'fang'].includes(id)) {
      for (let i = 0; i < 12; i++) box(2 + i, 14 - i, 4, 4, D);
      for (let i = 0; i < 12; i++) {
        box(3 + i, 15 - i, 2, 2, id === 'fang' ? col : '#b06e39');
        box(3 + i, 15 - i, 1, 1, '#ffc882');
      }
      if (!['stick', 'fang'].includes(id)) {
        edge(6, 3, 9, 2, col);
        edge(13, 5, 3, 3, M);
        edge(15, 7, 2, 6, col);
        box(12, 4, 3, 3, col);
        box(7, 3, 6, 1, L);
        if (id === 'axe') edge(7, 4, 6, 5, col);
      }
    } else if (id === 'grain' || id === 'veg') {
      for (let i = 0; i < 11; i++) box(5 + i * 0.48, 16 - i, 2, 2, '#86ba46');
      for (let i = 0; i < 4; i++) {
        edge(4 + i, 10 - i * 2, 3, 2, col);
        edge(10 + i, 11 - i * 2, 3, 2, M);
      }
      edge(10, 2, 2, 5, L);
    } else if (['coal', 'dust', 'powder', 'slag', 'dirty', 'cut', 'ironDust'].includes(id)) {
      edge(3, 12, 14, 3, M);
      edge(5, 8, 9, 5, col);
      edge(8, 5, 5, 4, col);
      box(7, 10, 5, 4, col);
      box(9, 6, 3, 2, L);
      box(6, 10, 2, 2, L);
      box(12, 12, 3, 3, B);
    } else if (['star', 'rf', 'heart', 'beacon'].includes(id)) {
      for (let i = -8; i <= 8; i++) {
        let w = Math.floor(7 / (Math.abs(i) + 1));
        box(9 - w, 10 + i, 2 * w + 2, 1, col);
      }
      box(8, 8, 4, 4, 'white');
      box(4, 4, 2, 2, L);
      box(14, 14, 2, 2, L);
    } else if (['pot', 'soup'].includes(id)) {
      edge(2, 8, 16, 3, B);
      edge(5, 10, 10, 6, M);
      box(4, 8, 12, 2, '#ff953b');
      box(6, 11, 2, 4, L);
      box(6, 4, 1, 3, W);
      box(10, 2, 2, 4, W);
      box(13, 4, 1, 2, W);
    } else if (['chip', 'cpu', 'circuit', 'cell', 'grid'].includes(id)) {
      for (let i = 4; i <= 14; i += 3) {
        box(i, 2, 2, 16, '#f8bf5a');
        box(2, i, 16, 2, '#f8bf5a');
      }
      edge(4, 4, 12, 12, B);
      edge(6, 6, 8, 8, col);
      box(7, 7, 6, 2, L);
      box(9, 9, 3, 3, M);
    } else if (id === 'bench') {
      edge(4, 7, 3, 10, B);
      edge(13, 7, 3, 10, B);
      edge(2, 4, 16, 5, M);
      box(2, 4, 16, 2, L);
      box(6, 4, 1, 5, B);
      box(12, 4, 1, 5, B);
      box(7, 12, 6, 2, col);
    } else if (
      [
        'logger',
        'field',
        'garden',
        'mine',
        'quarry',
        'deep',
        'redMine',
        'starMine',
        'shop',
        'city',
        'nest',
        'train',
        'mill',
      ].includes(id)
    ) {
      edge(4, 8, 12, 9, '#865039');
      box(5, 9, 10, 7, '#d89c59');
      box(8, 11, 4, 6, D);
      box(13, 10, 2, 3, W);
      for (let j = 0; j < 6; j++) {
        box(1 + j, 8 - j, 18 - 2 * j, 1, D);
        box(2 + j, 8 - j, 16 - 2 * j, 1, j % 2 ? col : M);
      }
      if (['field', 'garden'].includes(id)) {
        box(1, 15, 18, 3, '#70ac34');
        for (let i = 0; i < 6; i++) box(1 + i * 3, 12, 1, 5, W);
      }
      if (['mine', 'deep', 'redMine', 'starMine', 'quarry'].includes(id)) {
        box(6, 10, 8, 7, D);
        box(3, 16, 14, 2, '#838596');
        box(8, 14, 3, 2, col);
      }
    } else if (['portal', 'spire', 'hatch', 'astral', 'relic', 'tide'].includes(id)) {
      edge(4, 3, 12, 14, B);
      edge(6, 5, 8, 10, M);
      box(7, 6, 6, 8, col);
      box(9, 6, 3, 7, L);
      box(2, 16, 16, 2, D);
      box(4, 3, 12, 1, L);
    } else if (r && r.type !== 'item') {
      edge(3, 5, 14, 12, '#524555');
      edge(4, 3, 12, 3, M);
      box(5, 3, 10, 1, L);
      edge(5, 8, 10, 7, '#293448');
      box(4, 15, 12, 2, M);
      box(6, 9, 2, 4, col);
      if (id === 'kiln' || id === 'smelt') {
        box(6, 12, 8, 2, '#ff6926');
        box(9, 10, 3, 4, '#ffeb82');
      } else {
        box(9, 9, 5, 2, col);
        box(12, 11, 2, 2, L);
        if (code % 2) box(12, 1, 3, 3, M);
        if (code % 3 === 0) box(5, 1, 2, 3, B);
      }
    } else {
      block();
      if (id === 'ore') {
        box(5, 9, 3, 2, L);
        box(7, 13, 2, 2, col);
        box(12, 10, 3, 2, col);
      }
    }
    return (cache[id] = c.toDataURL());
  }
  function icon(id, cl = '') {
    return '<img class="pixel ' + cl + '" alt="" src="' + sprite(id) + '">';
  }
  return { sprite, icon, custom };
})();
