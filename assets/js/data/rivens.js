'use strict';
// Riven stat bases (rank 8 values, before Disposition) from the Warframe Wiki "Riven Mod" page.
// Order of numbers: rifle, shotgun, pistol, archgun, melee  (null = the stat does not exist for that type).
// unit: '%' percent | 'x' multiplier (faction damage) | 'm' meters | 's' seconds | '' raw number.
// neg: false => positive only. inv: sign is inverted (recoil: lower is better).
// Bows: the rifle Fire Rate base is doubled (BOW_FIRE_RATE_MULT).
export const BOW_FIRE_RATE_MULT = 2;
export const TYPES = ['rifle', 'shotgun', 'pistol', 'archgun', 'melee'];
export const DISPOSITION = 1.2; // fixed for every weapon since Riven Disposition was normalized

// [key, unit, [rifle, shotgun, pistol, archgun, melee], flags]
// Order follows the in-game / reference tables. flags: neg:false = cannot be a negative stat.
const NO_NEG = { neg: false };
const S = [
  ['crit_chance',      '%', [149.998, 90, 149.998, 99.9, 180]],
  ['crit_damage',      '%', [119.997, 90, 90, 80.1, 90]],
  ['multishot',        '%', [90, 119.7, 119.7, 60.3, null]],
  ['damage',           '%', [165, 164.7, 219.6, 99.9, 164.7]],
  ['fire_rate',        '%', [60.03, 90, 74.7, 60.03, 54.9]],
  ['status_chance',    '%', [90, 90, 90, 60.3, 90]],
  ['status_duration',  '%', [99.99, 99.99, 99.99, 99.99, 99.99]],
  ['status_damage',    '%', [90, 90, 90, 90, 90], NO_NEG],
  ['heat',             '%', [90, 90, 90, 119.7, 90], NO_NEG],
  ['cold',             '%', [90, 90, 90, 119.7, 90], NO_NEG],
  ['electricity',      '%', [90, 90, 90, 119.7, 90], NO_NEG],
  ['toxin',            '%', [90, 90, 90, 119.7, 90], NO_NEG],
  ['blast',            '%', [90, 90, 90, 90, 90], NO_NEG],
  ['corrosive',        '%', [90, 90, 90, 90, 90], NO_NEG],
  ['gas',              '%', [90, 90, 90, 90, 90], NO_NEG],
  ['magnetic',         '%', [90, 90, 90, 90, 90], NO_NEG],
  ['radiation',        '%', [90, 90, 90, 90, 90], NO_NEG],
  ['viral',            '%', [90, 90, 90, 90, 90], NO_NEG],
  ['weakpoint_crit',   '%', [247.5, 247.5, 247.5, 247.5, null], NO_NEG],
  ['weakpoint_damage', '%', [225, 225, 225, 225, null], NO_NEG],
  ['ammo_eff',         '%', [45, 45, 45, 45, null], NO_NEG],
  ['reload_holstered', '%', [90, 90, 90, null, null], NO_NEG],
  ['reload',           '%', [49.995, 49.995, 49.995, 99.9, null]],
  ['proj_speed',       '%', [90, 90, 90, null, null]],
  ['impact',           '%', [119.97, 119.97, 119.97, 90, 119.7]],
  ['puncture',         '%', [119.997, 119.997, 119.997, 90, 119.997]],
  ['slash',            '%', [119.97, 119.97, 119.97, 90, 119.7]],
  ['mag_cap',          '%', [49.995, 49.995, 49.995, 60.3, null]],
  ['ammo_max',         '%', [49.95, 90, 90, 99.9, null]],
  ['punch_through',    'm', [2.7, 2.7, 2.7, 2.7, null], NO_NEG],
  ['vs_corpus',        'x', [0.45, 0.45, 0.45, 0.45, 0.45]],
  ['vs_grineer',       'x', [0.45, 0.45, 0.45, 0.45, 0.45]],
  ['vs_infested',      'x', [0.45, 0.45, 0.45, 0.45, 0.45]],
  ['vs_orokin',        'x', [0.45, 0.45, 0.45, 0.45, 0.45], NO_NEG],
  ['vs_scaldra',       'x', [0.45, 0.45, 0.45, 0.45, 0.45], NO_NEG],
  ['vs_techrot',       'x', [0.45, 0.45, 0.45, 0.45, 0.45], NO_NEG],
  ['zoom',             '%', [59.99, 41.994, 80.1, 59.99, null]],
  ['recoil',           '%', [90, 90, 90, 90, null], { inv: true }],
  // melee only
  ['slide_crit',       '%', [null, null, null, null, 120]],
  ['finisher',         '%', [null, null, null, null, 119.7]],
  ['heavy_eff',        '%', [null, null, null, null, 73.44]],
  ['extra_combo',      '%', [null, null, null, null, 58.77]],
  ['combo_gain',       '%', [null, null, null, null, 104.85]],
  ['combo_duration',   's', [null, null, null, null, 8.1]],
  ['initial_combo',    '',  [null, null, null, null, 24.5]],
  ['range',            'm', [null, null, null, null, 1.94]],
  ['slam',             '%', [null, null, null, null, 119.7], NO_NEG],
  ['wind_up',          '%', [null, null, null, null, 119.7], NO_NEG],
  ['heavy_dmg',        '%', [null, null, null, null, 119.7], NO_NEG],
  ['parry_angle',      '%', [null, null, null, null, 81], NO_NEG],
];

export const STATS = S.map(([key, unit, bases, flags = {}]) => ({ key, unit, bases, pos: flags.pos !== false, neg: flags.neg !== false, inv: Boolean(flags.inv) }));
export const STAT_BY_KEY = Object.fromEntries(STATS.map((s) => [s.key, s]));

// Layout multipliers: positive and negative (malus) per layout
export const LAYOUTS = {
  '2p0n': { pos: 2, neg: 0, posMult: 0.99, negMult: null },
  '2p1n': { pos: 2, neg: 1, posMult: 1.2375, negMult: 0.495 },
  '3p0n': { pos: 3, neg: 0, posMult: 0.75, negMult: null },
  '3p1n': { pos: 3, neg: 1, posMult: 0.9375, negMult: 0.75 },
};
