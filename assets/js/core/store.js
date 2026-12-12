'use strict';
import { clamp } from './dom.js';

const KEY = 'wftk-v2';
const OLD_KEY = 'wf-inventory-v1';

export const INV_STATUSES = ['farming', 'crafting', 'leveling', 'done'];
const slugOk = (s) => typeof s === 'string' && /^[a-z0-9-]{1,120}$/.test(s);
const idOk = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(s);
const nameOk = (s) => typeof s === 'string' && /^[^<>]{1,60}$/.test(s) && s !== '__proto__';
const dict = () => Object.create(null);
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const int = (v, lo, hi, d = 0) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? clamp(n, lo, hi) : d; };

export const RIVEN_TYPES = ['rifle', 'shotgun', 'pistol', 'archgun', 'melee'];
export const RIVEN_LAYOUTS = ['2p0n', '2p1n', '3p0n', '3p1n'];

function cleanCalib(c) {
  const out = {};
  for (const k of ['normal', 'sp', 'honors']) {
    const v = c && c[k];
    if (isObj(v) && Number.isFinite(Number(v.abs)) && Number.isFinite(Number(v.idx))) {
      out[k] = { abs: int(v.abs, 0, 1e6), idx: int(v.idx, 0, 99) };
    }
  }
  return out;
}

function cleanRivenSetup(r) {
  if (!isObj(r) || !RIVEN_TYPES.includes(r.type) || !RIVEN_LAYOUTS.includes(r.layout)) return null;
  const stats = Array.isArray(r.stats) ? r.stats.slice(0, 4).map((s) => (typeof s === 'string' && /^[a-z0-9_]{1,40}$/.test(s) ? s : '')) : [];
  while (stats.length < 4) stats.push('');
  const out = { type: r.type, layout: r.layout, stats };
  if (nameOk(r.name)) out.name = r.name;
  if (r.bow === true && r.type === 'rifle') out.bow = true;
  return out;
}

export function sanitize(p) {
  p = isObj(p) ? p : {};
  const inv = isObj(p.inv) ? p.inv : p; // v1 codes had s/p at the top level
  const status = dict();
  const parts = dict();
  if (isObj(inv.s)) {
    for (const [st, slugs] of Object.entries(inv.s)) {
      if (!INV_STATUSES.includes(st) || !Array.isArray(slugs)) continue;
      for (const slug of slugs) if (slugOk(slug)) status[slug] = st;
    }
  }
  if (isObj(inv.p)) {
    for (const [slug, obj] of Object.entries(inv.p)) {
      if (!slugOk(slug) || !isObj(obj)) continue;
      const clean = dict();
      for (const [name, q] of Object.entries(obj)) {
        const n = int(q, 0, 9);
        if (n > 0 && nameOk(name)) clean[name] = n;
      }
      if (Object.keys(clean).length) parts[slug] = clean;
    }
  }

  const w = isObj(p.weekly) ? p.weekly : {};
  const weekly = { week: int(w.week, 0, 1e6, -1), done: dict(), counts: dict(), hidden: dict(), custom: [] };
  for (const k of Object.keys(isObj(w.done) ? w.done : {})) if (idOk(k) && w.done[k]) weekly.done[k] = true;
  for (const k of Object.keys(isObj(w.hidden) ? w.hidden : {})) if (idOk(k) && w.hidden[k]) weekly.hidden[k] = true;
  for (const [k, v] of Object.entries(isObj(w.counts) ? w.counts : {})) if (idOk(k) && int(v, 0, 99)) weekly.counts[k] = int(v, 0, 99);
  if (Array.isArray(w.custom)) {
    for (const c of w.custom.slice(0, 50)) if (isObj(c) && idOk(c.id) && nameOk(c.name)) weekly.custom.push({ id: c.id, name: c.name });
  }

  const h = isObj(p.honors) ? p.honors : {};
  const honors = { week: int(h.week, 0, 1e6, -1), bought: Boolean(h.bought) };

  const stars = dict();
  for (const k of Object.keys(isObj(p.circuit && p.circuit.stars) ? p.circuit.stars : {})) {
    if (/^[ns]:[^<>]{1,40}$/.test(k) && p.circuit.stars[k]) stars[k] = true;
  }

  const rv = isObj(p.rivens) ? p.rivens : {};
  const saved = [];
  for (const s of Array.isArray(rv.saved) ? rv.saved.slice(0, 50) : []) { const c = cleanRivenSetup(s); if (c && c.name) saved.push(c); }

  return { inv: { status, parts }, weekly, honors, circuit: { stars }, rivens: { last: cleanRivenSetup(rv.last), saved }, calib: cleanCalib(p.calib) };
}

function cleanSettings(s) {
  s = isObj(s) ? s : {};
  const hidden = dict();
  for (const k of Object.keys(isObj(s.hidden) ? s.hidden : {})) if (/^[a-z]{2,20}$/.test(k) && s.hidden[k]) hidden[k] = true;
  return {
    lang: typeof s.lang === 'string' && /^[a-z]{2,5}$|^auto$/.test(s.lang) ? s.lang : 'auto',
    tz: typeof s.tz === 'string' && /^[A-Za-z0-9_+\-\/]{1,60}$/.test(s.tz) ? s.tz : 'auto',
    defaultTool: typeof s.defaultTool === 'string' && /^[a-z]{2,20}$/.test(s.defaultTool) ? s.defaultTool : '',
    hidden,
  };
}

let storageOk = true;
let state = null;
const listeners = new Set();

function load() {
  const empty = { ...sanitize({}), settings: cleanSettings({}), meta: { lastExport: null } };
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch (e) { storageOk = false; return empty; }
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw) {
      const old = localStorage.getItem(OLD_KEY); // migrate the first (inventory-only) version
      if (old) { const o = JSON.parse(old); return { ...sanitize({ inv: legacy(o) }), settings: cleanSettings({}), meta: { lastExport: Number(o && o.meta && o.meta.lastExport) || null } }; }
      return empty;
    }
    const o = JSON.parse(raw);
    return { ...sanitize(o), settings: cleanSettings(o.settings), meta: { lastExport: Number(o && o.meta && o.meta.lastExport) || null }, };
  } catch (e) { return empty; }
}

// old storage: {status:{slug:st}, parts:{...}} -> compact s/p
function legacy(o) {
  const s = {};
  for (const [slug, st] of Object.entries(isObj(o && o.status) ? o.status : {})) (s[st] = s[st] || []).push(slug);
  return { s, p: isObj(o && o.parts) ? o.parts : {} };
}

export function isStorageOk() { return storageOk; }

export function get() { if (!state) state = load(); return state; }

export function save() {
  for (const fn of listeners) fn(state);
  if (!storageOk) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { storageOk = false; }
}

export function update(fn) { fn(get()); save(); }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Compact payload used by the export code (settings are per device and excluded)
export function toPayload() {
  const s = get();
  const byStatus = {};
  for (const [slug, st] of Object.entries(s.inv.status)) (byStatus[st] = byStatus[st] || []).push(slug);
  return { v: 2, inv: { s: byStatus, p: s.inv.parts }, weekly: s.weekly, honors: s.honors, circuit: s.circuit, rivens: s.rivens, calib: s.calib };
}

export function replaceFromPayload(p) {
  const clean = sanitize(p);
  state = { ...clean, settings: get().settings, meta: get().meta };
  save();
}

export function wipe() {
  state = { ...sanitize({}), settings: get().settings, meta: { lastExport: null } };
  save();
}

export function setLastExport() { get().meta.lastExport = Date.now(); save(); }
