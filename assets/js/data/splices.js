'use strict';
// Spliced (combined) Riven stats. Each one needs two ordinary stats on the riven; a Riven Splicer consumes them,
// producing the spliced stat plus one random stat. Only one spliced stat can be on a riven.
// scope: which weapon types can have it. from: list of alternative ingredient pairs ("either pair works").
// Ingredient keys are stat keys from data/rivens.js. 'damage' is shown as "Melee Damage" on melee weapons.
const ALL = ['rifle', 'shotgun', 'pistol', 'archgun', 'melee'];
const RANGED = ['rifle', 'shotgun', 'pistol', 'archgun'];
export const SPLICES = [
  { key: 'gas',              scope: ALL,    from: [['toxin', 'heat']] },
  { key: 'corrosive',        scope: ALL,    from: [['toxin', 'electricity']] },
  { key: 'viral',            scope: ALL,    from: [['toxin', 'cold']] },
  { key: 'radiation',        scope: ALL,    from: [['heat', 'electricity']] },
  { key: 'blast',            scope: ALL,    from: [['heat', 'cold']] },
  { key: 'magnetic',         scope: ALL,    from: [['electricity', 'cold']] },
  { key: 'vs_orokin',        scope: ALL,    from: [['vs_corpus', 'vs_grineer']] },
  { key: 'vs_techrot',       scope: ALL,    from: [['vs_corpus', 'vs_infested']] },
  { key: 'vs_scaldra',       scope: ALL,    from: [['vs_infested', 'vs_grineer']] },
  { key: 'status_damage',    scope: ALL,    from: [['damage', 'status_chance']] },
  { key: 'weakpoint_damage', scope: RANGED, from: [['damage', 'zoom'], ['damage', 'multishot']] },
  { key: 'weakpoint_crit',   scope: RANGED, from: [['crit_chance', 'zoom'], ['crit_chance', 'multishot']] },
  { key: 'ammo_eff',         scope: RANGED, from: [['mag_cap', 'reload'], ['recoil', 'ammo_max']] },
  { key: 'reload_holstered', scope: ['rifle', 'shotgun', 'pistol'], from: [['ammo_max', 'reload'], ['ammo_max', 'mag_cap']] },
  { key: 'slam',             scope: ['melee'], from: [['damage', 'fire_rate']] },
  { key: 'parry_angle',      scope: ['melee'], from: [['fire_rate', 'range']] },
  { key: 'wind_up',          scope: ['melee'], from: [['heavy_eff', 'combo_duration']] },
  { key: 'heavy_dmg',        scope: ['melee'], from: [['heavy_eff', 'extra_combo']] },
];
