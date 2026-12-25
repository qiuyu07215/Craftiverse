'use strict';

// The same resolver drives index.html, the portable build and pack imports. A game ID is never
// rewritten to an asset key in a world or in the legacy IndexedDB override map.
function createArt(groups, game, bundle = null) {
  const entries = groups.flatMap((group) => group.items);
  const byId = new Map(), byKey = new Map(), namespaces = new Set();
  const labels = Object.create(null), aliases = Object.create(null);
  const custom = new Map(), missing = new Set();
  const candidates = new Map();
  for (const entry of entries) {
    const { id, key, sizes, kind, label } = entry;
    if (!/^[a-z][a-zA-Z0-9]*$/.test(id) || byId.has(id)) throw Error('Invalid or duplicate icon ID: ' + id);
    if (!/^[a-z0-9_]+:[a-z0-9_]+$/.test(key) || byKey.has(key)) throw Error('Invalid or duplicate icon key: ' + key);
    if (!kind || !sizes?.length || sizes.some((v, i) => ![16, 32].includes(v) || (i && sizes[i - 1] >= v)))
      throw Error('Invalid kind or resolutions for ' + id);
    if (!Object.hasOwn(game.names, id) && !label) throw Error('Icon has no game item or UI label: ' + id);
    labels[id] = label || game.names[id];
    byId.set(id, entry);
    byKey.set(key, entry);
    const [ns, name] = key.split(':');
    namespaces.add(ns);
    for (const alias of [name, ...(entry.aliases || [])]) {
      // Unqualified collisions are deliberately ambiguous. Both qualified keys still work.
      if (candidates.has(alias) && candidates.get(alias) !== id) candidates.set(alias, null);
      else candidates.set(alias, id);
    }
  }
  for (const [name, id] of candidates)
    if (id && (!byId.has(name) || name === id)) aliases[name] = id;
  const required = new Set([...Object.keys(game.names), 'grass', ...Object.values(game.packs).map((p) => p[2])]);
  for (const id of required) if (!byId.has(id)) throw Error('Unregistered game icon: ' + id);

  function pathFor(entry, size) {
    const [ns, name] = entry.key.split(':');
    return 'assets/icons/' + ns + '/' + size + '/' + name + '.png';
  }

  function reportMissing(key) {
    if (!missing.has(key)) console.error('Missing item artwork:', key);
    missing.add(key);
  }

  function sprite(id, size = 32) {
    const entry = byId.get(id) || byKey.get(id);
    if (!entry) {
      reportMissing(id);
      return '';
    }
    const override = custom.get(entry.id);
    if (typeof override === 'string') return override;
    if (override) return override[size <= 16 ? 16 : 32] || override[32] || override[16];
    const native = entry.sizes.find((n) => n >= size) || entry.sizes.at(-1);
    const path = pathFor(entry, native);
    if (!bundle) return path;
    if (bundle[path]) return bundle[path];
    reportMissing(path);
    return '';
  }

  function icon(id, cl = '') {
    const entry = byId.get(id) || byKey.get(id);
    const size = cl === 'mini' ? 16 : cl === 'xl' ? 64 : cl === 'huge' ? 96 : 32;
    const url = sprite(id, size);
    if (!url) return '<span role="img" class="warn" aria-label="缺失图标">缺图</span>';
    return '<img class="pixel ' + cl + '" data-icon="' + entry.id + '" width="' + size +
      '" height="' + size + '" alt="" draggable="false" src="' + url + '">';
  }

  // Legacy flat packs use exact IDs before aliases. Explicit namespace folders outrank both.
  // A resolution folder is only meaningful immediately inside a namespace.
  function matchFile(path) {
    const parts = path.replaceAll('\\', '/').split('/');
    const filename = parts.pop();
    if (!/\.png$/i.test(filename)) return null;
    const name = filename.slice(0, -4);
    const sized = /^(16|32)$/.test(parts.at(-1)) && parts.length >= 2;
    const ns = parts.at(sized ? -2 : -1);
    const strict = sized || parts.at(-2) === 'icons';
    if (strict || namespaces.has(ns)) {
      const entry = byKey.get(ns + ':' + name);
      if (entry) return { id: entry.id, size: sized ? Number(parts.at(-1)) : 0, rank: 4 };
      const id = byId.has(name) ? name : aliases[name];
      if (!id || !byId.get(id).key.startsWith(ns + ':')) return null;
      return { id, size: sized ? Number(parts.at(-1)) : 0, rank: name === id ? 3 : 2 };
    }
    if (byId.has(name)) return { id: name, size: 0, rank: 2 };
    return aliases[name] ? { id: aliases[name], size: 0, rank: 1 } : null;
  }

  function restore(id, value) {
    const png = (v) => typeof v === 'string' && /^data:image\/png;base64,iVBORw0KGgo[a-z0-9+/=]+$/i.test(v);
    if (!byId.has(id)) return;
    if (png(value)) custom.set(id, value);
    else if (value && typeof value === 'object') {
      const variants = {};
      for (const size of [16, 32]) if (png(value[size])) variants[size] = value[size];
      if (Object.keys(variants).length) custom.set(id, variants);
    }
  }

  function manifest() {
    return {
      icons: labels, aliases,
      resources: entries.map(({ id, key, kind, sizes }) => ({ id, key, kind, sizes })),
    };
  }
  return { entries, labels, pathFor, sprite, icon, matchFile, manifest, custom, restore, missing, reportMissing };
}

const Art = typeof IconRegistry !== 'undefined' ? createArt(IconRegistry, CV, /* @icon-bundle */ null) : null;
if (typeof module !== 'undefined') module.exports = createArt;
