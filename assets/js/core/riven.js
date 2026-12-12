'use strict';
import { STATS, STAT_BY_KEY, TYPES, LAYOUTS, DISPOSITION, BOW_FIRE_RATE_MULT } from '../data/rivens.js';

export function statsFor(type) {
  const i = TYPES.indexOf(type);
  return STATS.filter((s) => s.bases[i] != null);
}

// Range of one stat, as the displayed numbers.
// sign: 'pos' | 'neg'. Returns null when the stat cannot roll with that sign / type / layout.
// { lo, hi, center, base, unit, mult }  with lo/hi as displayed (faction: multiplier; recoil: sign inverted)
export function statRange(key, type, layout, sign, opts = {}) {
  const s = STAT_BY_KEY[key];
  const L = LAYOUTS[layout];
  const i = TYPES.indexOf(type);
  if (!s || !L || i < 0 || s.bases[i] == null) return null;
  const mult = sign === 'pos' ? L.posMult : L.negMult;
  if (mult == null) return null;
  if (sign === 'pos' && !s.pos) return null;
  if (sign === 'neg' && !s.neg) return null;

  let base = s.bases[i];
  if (opts.bow && type === 'rifle' && key === 'fire_rate') base *= BOW_FIRE_RATE_MULT;
  const raw = base * DISPOSITION * mult;          // value at quality 100% midpoint (W = 1)
  let a = raw * 0.9;
  let b = raw * 1.1;
  let center = raw;
  let sgn = sign === 'pos' ? 1 : -1;
  if (s.inv) sgn = -sgn;                          // recoil: a positive trait lowers recoil
  if (s.unit === 'x') {                           // faction damage is shown as x(1 + v)
    a = 1 + sgn * a; b = 1 + sgn * b; center = 1 + sgn * center;
  } else {
    a *= sgn; b *= sgn; center *= sgn;
  }
  return { lo: Math.min(a, b), hi: Math.max(a, b), first: a, last: b, center, base: base * DISPOSITION, unit: s.unit, mult };
}

export function fmtValue(v, unit) {
  if (unit === 'x') return `×${v.toFixed(2)}`;
  const num = v.toFixed(unit === 'm' || unit === 's' ? 2 : 1);
  const sign = v > 0 ? '+' : '';
  const suffix = unit === '%' ? '%' : unit === 'm' ? ' m' : unit === 's' ? ' s' : '';
  return `${sign}${num}${suffix}`;
}

export function layoutInfo(layout) { return LAYOUTS[layout]; }
