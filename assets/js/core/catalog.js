'use strict';
let cache = null;

const fetchJson = (url) => fetch(url, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });

// Sources of an item: manual items[name] > rules[prefix] > Prime default > automatic (acquisition_auto.json) > rules with "fallback": true > item.src
function buildAcq(it, acq, auto) {
  const byName = acq.items[it.name.toLowerCase()];
  if (byName) return byName;
  const rule = acq.rules.find((r) => !r.fallback && it.name.startsWith(r.prefix));
  if (rule) return rule.src;
  if (it.cats.includes('Prime')) return ['Relic Drop'];
  if (auto[it.name.toLowerCase()]) return auto[it.name.toLowerCase()];
  const fb = acq.rules.find((r) => r.fallback && it.name.startsWith(r.prefix));
  return fb ? fb.src : it.src || [];
}

function cleanAcq(raw) {
  const out = { rules: [], items: Object.create(null) };
  const lines = (a) => (Array.isArray(a) ? a.filter((s) => typeof s === 'string' && s.length < 160).map((s) => s.trim()).filter(Boolean) : []);
  for (const r of Array.isArray(raw && raw.rules) ? raw.rules : []) {
    if (r && typeof r.prefix === 'string' && r.prefix) out.rules.push({ prefix: r.prefix, src: lines(r.src), fallback: Boolean(r.fallback) });
  }
  for (const [k, v] of Object.entries((raw && raw.items) || {})) out.items[k.toLowerCase()] = lines(v);
  return out;
}

// Loads data/items.json once (plus the optional data/acquisition.json). Resolves to {items, sample, generated}
export async function loadCatalog() {
  if (cache) return cache;
  cache = Promise.all([fetchJson('data/items.json'), fetchJson('data/acquisition.json').catch(() => null), fetchJson('data/acquisition_auto.json').catch(() => null)])
    .then(([d, a, autoRaw]) => {
      const acq = cleanAcq(a);
      const auto = cleanAcq(autoRaw).items;
      const items = (Array.isArray(d.items) ? d.items : []).map((it) => ({ ...it, cats: it.cats || [], parts: it.parts || [], acq: buildAcq({ ...it, cats: it.cats || [] }, acq, auto) }));
      return { items, sample: Boolean(d.sample), generated: d.generated || '' };
    })
    .catch((e) => { cache = null; throw e; });
  return cache;
}
