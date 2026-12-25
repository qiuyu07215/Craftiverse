const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const createArt = require('../icons');
const registry = require('../icon-registry');
const CV = require('../engine');
const art = createArt(registry, CV);
const root = path.join(__dirname, '..');

test('all game IDs, UI emblems and small slots have registered assets', () => {
  const expected = new Set([...Object.keys(CV.names), 'grass', ...Object.values(CV.packs).map((p) => p[2])]);
  assert.deepEqual(new Set(art.entries.map((v) => v.id)), expected);
  const compact = new Set([...CV.recipes.flatMap((r) => Object.keys(r.cost)), ...Object.values(CV.packs).map((p) => p[2])]);
  for (const id of compact) assert.match(art.sprite(id, 16), /\/16\//, id);
  for (const { id, key, sizes } of art.entries) {
    assert.equal(art.sprite(id), art.sprite(key));
    assert.equal(art.sprite(id, 64), art.sprite(id, Math.max(...sizes)));
    assert.match(art.icon(id), /width="32" height="32"/);
  }
  assert.equal(art.missing.size, 0);
});

test('registered files are static RGBA PNGs, unique and inside the original-art directory', () => {
  const files = new Set();
  const data = new Set();
  for (const item of art.entries) {
    for (const size of item.sizes) {
      const filename = art.pathFor(item, size);
      assert.match(filename, /^assets\/icons\/[a-z0-9_]+\/(16|32)\/[a-z0-9_]+\.png$/);
      const png = fs.readFileSync(path.join(root, filename));
      assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), size);
      assert.equal(png.readUInt32BE(20), size);
      assert.equal(png.readUInt16BE(24), 0x0806);
      for (let i = 8; i < png.length; i += 12 + png.readUInt32BE(i))
        assert.notEqual(png.toString('ascii', i + 4, i + 8), 'acTL');
      files.add(filename);
      data.add(png.toString('base64'));
    }
  }
  const actual = fs.readdirSync(path.join(root, 'assets/icons'), { recursive: true })
    .filter((f) => f.endsWith('.png')).map((f) => 'assets/icons/' + f.replaceAll('\\', '/'));
  assert.deepEqual(new Set(actual), files);
  assert.equal(files.size, data.size);
});

test('both offline downloads and portable rendering contain only the registered originals', () => {
  const table = fs.readFileSync(path.join(root, 'icon-pngs.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'Craftiverse.html'), 'utf8');
  const urls = {};
  for (const entry of art.entries) {
    for (const size of entry.sizes) {
      const key = art.pathFor(entry, size);
      urls[key] = 'data:image/png;base64,' + fs.readFileSync(path.join(root, key)).toString('base64');
    }
  }
  const data = JSON.parse(table.slice(table.indexOf('{'), table.lastIndexOf('}') + 1));
  assert.deepEqual(Object.keys(data).sort(), Object.keys(urls).sort());
  for (const [key, url] of Object.entries(urls)) assert.equal(data[key], url, key);
  assert.ok(html.includes(table));
  assert.equal((html.match(/data:image\/png;base64,iVBORw0KGgo/g) || []).length, Object.keys(urls).length);
  assert.ok(!/\.art-local|minecraft-client\.jar|assets\/minecraft\/|reference-index\.json/i.test(html));
});

test('missing files and unregistered lookups are explicit and reported once per key', (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const incomplete = createArt(registry, CV, {});
  assert.equal(incomplete.sprite('wood'), '');
  assert.match(incomplete.icon('wood'), /缺失图标/);
  assert.doesNotMatch(incomplete.icon('wood'), /<img/);
  assert.equal(incomplete.sprite('unknown'), '');
  assert.deepEqual([...incomplete.missing], [art.sprite('wood'), 'unknown']);
  assert.equal(log.mock.callCount(), 2);
});

test('registry refuses broken IDs, paths, duplicates and missing UI emblems', () => {
  for (const invalid of [{ id: 'plank' }, { key: 'vanilla:oak_planks' }, { key: '../bad:file' },
    { sizes: [] }, { sizes: [32, 16] }, { sizes: [16, 16] }, { sizes: [20] }]) {
    const groups = structuredClone(registry);
    Object.assign(groups[0].items[0], invalid);
    assert.throws(() => createArt(groups, CV));
  }
  for (const name of ['wood', 'cell', 'grass']) {
    const groups = registry.map((g) => ({ ...g, items: g.items.filter((i) => i.id !== name) }));
    assert.throws(() => createArt(groups, CV), new RegExp('Unregistered game icon: ' + name));
  }
});

test('flat aliases, exact IDs and scoped packs never cross qualified namespaces', () => {
  const match = art.matchFile;
  for (const [alias, id] of Object.entries(art.manifest().aliases)) assert.equal(match(alias + '.png').id, id);
  for (const [alias, id] of Object.entries({ oak_log:'wood', water_wheel:'wheel', stone_pickaxe:'stonePick',
    furnace_front:'kiln', crafting_table_front:'bench', iron_bars:'sheet', dragonsteel_ice_ingot:'steel' }))
    assert.equal(match('texture_pack/' + alias + '.PNG').id, id);
  assert.ok(match('wood.png').rank > match('oak_log.png').rank);
  assert.equal(match('icons/ae2/16/water_wheel.png'), null);
  assert.equal(match('icons/unknown/water_wheel.png'), null);
  assert.equal(match('icons/create/16/water_wheel.png').size, 16);
  assert.equal(match('icons\\create\\32\\water_wheel.png').id, 'wheel');
  assert.equal(match('__proto__.png'), null);
  const next = structuredClone(registry);
  next[0].items.push({id: 'newWheel', key: 'addon:water_wheel', label: 'test', kind:'machine', sizes:[32]});
  const other = createArt(next, CV);
  assert.equal(other.matchFile('water_wheel.png'), null);
  assert.equal(other.matchFile('addon/water_wheel.png').id, 'newWheel');
  assert.equal(other.matchFile('create/water_wheel.png').id, 'wheel');
});

test('old flat IndexedDB rows and new size variants load without changing game state', () => {
  const a = createArt(registry, CV);
  const url = (id, px) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, a.sprite(id, px))).toString('base64');
  const small = url('gem', 16), large = url('kiln', 32);
  const save = CV.fresh('旧世界', ['create']);
  const before = JSON.stringify(save);
  a.restore('wood', large);
  assert.equal(a.sprite('wood', 16), large);
  a.restore('wood', {16: small, 32: large});
  assert.equal(a.sprite('wood', 16), small);
  assert.equal(a.sprite('vanilla:oak_log', 64), large);
  a.restore('gem', 'data:text/html,no');
  a.restore('unknown', small);
  assert.equal(a.custom.size, 1);
  assert.equal(JSON.stringify(save), before);
  a.custom.clear();
  assert.equal(a.sprite('wood', 16), 'assets/icons/vanilla/16/oak_log.png');
});
