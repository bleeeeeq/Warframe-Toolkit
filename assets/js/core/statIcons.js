'use strict';
// Original line icons for Riven stats (24x24 grid, stroke only). Drawn for this project; they are NOT the game's artwork.
// Each stat key maps to [glyph, tint]. Tints follow the element / faction colours so a row is readable at a glance.
const SHIELD = 'M12 2.5l8 3v6.2c0 4.8-3.3 8.1-8 9.8-4.7-1.7-8-5-8-9.8V5.5z';
const G = {
  target:   ['M12 3a9 9 0 1 0 .01 0', 'M12 8.5a3.5 3.5 0 1 0 .01 0', 'M12 1v4 M12 19v4 M1 12h4 M19 12h4'],
  star:     ['M12 2l2.4 6.2 6.6.5-5.1 4.2 1.7 6.4L12 15.9 6.4 19.3l1.7-6.4L3 8.7l6.6-.5z'],
  multi:    ['M3 6h12 M3 12h16 M3 18h12', 'M17 3.5l4 2.5-4 2.5 M21 10l1 2-1 2 M17 15.5l4 2.5-4 2.5'],
  sword:    ['M5 19L19 5 M13 5h6v6', 'M7 14l3 3 M3.5 20.5l3.5-3.5'],
  chevrons: ['M5 6l6 6-6 6', 'M13 6l6 6-6 6'],
  hex:      ['M12 2l8.5 5v10L12 22l-8.5-5V7z'],
  hexPct:   ['M12 2l8.5 5v10L12 22l-8.5-5V7z', 'M15 9l-6 6 M9 9h.01 M15 15h.01'],
  hexBang:  ['M12 2l8.5 5v10L12 22l-8.5-5V7z', 'M12 8v5 M12 16v.01'],
  clock:    ['M12 3a9 9 0 1 0 .01 0', 'M12 7v5l3.5 2'],
  hourglass:['M6 3h12 M6 21h12 M7 3c0 5 5 6 5 9s-5 4-5 9 M17 3c0 5-5 6-5 9s5 4 5 9'],
  flame:    ['M12 2.5c.8 4 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.2 1-3.6 2.2-4.6.1 2 .9 3 2 3.3-.6-3.6-.2-6 1.3-9.2z'],
  snow:     ['M12 2v20 M3.3 7l17.4 10 M3.3 17l17.4-10', 'M9.5 3.5L12 6l2.5-2.5 M9.5 20.5L12 18l2.5 2.5'],
  bolt:     ['M13.5 2L4.5 14H11l-1 8 9-12h-6.5z'],
  drop:     ['M12 2.5c4 5 6.5 8.2 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3.3 2.5-6.5 6.5-11.5z'],
  blast:    ['M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z'],
  acid:     ['M8 3c2 3 3 4.2 3 6a3 3 0 0 1-6 0c0-1.8 1-3 3-6z', 'M17 10c1.6 2.2 2.3 3.2 2.3 4.6a2.3 2.3 0 0 1-4.6 0c0-1.4.7-2.4 2.3-4.6z', 'M3 21h18 M7 17l1 4 M13 18l1 3'],
  cloud:    ['M7 19a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.5-1.2A4.6 4.6 0 0 1 17.5 19z'],
  magnet:   ['M6 3v8a6 6 0 0 0 12 0V3', 'M6 7h4 M14 7h4'],
  radiat:   ['M12 3a9 9 0 1 0 .01 0', 'M12 12v-8 M12 12l6.9 4 M12 12l-6.9 4', 'M12 13.2a1.2 1.2 0 1 0 .01 0'],
  virus:    ['M12 8a4 4 0 1 0 .01 0', 'M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2.2 2.2 M16.8 16.8L19 19 M19 5l-2.2 2.2 M7.2 16.8L5 19'],
  bullseye: ['M12 3a9 9 0 1 0 .01 0', 'M12 7.5a4.5 4.5 0 1 0 .01 0', 'M12 11.4a.6.6 0 1 0 .01 0'],
  bullUp:   ['M12 3a9 9 0 1 0 .01 0', 'M8 14l4-4 4 4'],
  bullet:   ['M9 21V9l3-5 3 5v12z', 'M9 14h6'],
  bullets:  ['M4 21V11l2-3.5L8 11v10z', 'M10 21V8l2-3.5L14 8v13z', 'M16 21V11l2-3.5 2 3.5v10z'],
  recycle:  ['M20 11a8 8 0 0 0-14-4.5 M4 4v4h4 M4 13a8 8 0 0 0 14 4.5 M20 20v-4h-4'],
  reload:   ['M20 12a8 8 0 1 1-2.4-5.7', 'M20 4v4.5h-4.5'],
  reloadH:  ['M20 11a8 8 0 1 1-2.4-5.7', 'M20 3.5V8h-4.5', 'M5 21h14'],
  mag:      ['M8 3h8v18H8z', 'M8 8h8 M8 13h8'],
  proj:     ['M2 8h6 M1 12h9 M2 16h6', 'M13 6.5l8 5.5-8 5.5z'],
  impact:   ['M12 10.5a1.5 1.5 0 1 0 .01 0', 'M7.5 12a4.5 4.5 0 0 1 4.5-4.5 M16.5 12a4.5 4.5 0 0 1-4.5 4.5', 'M3.5 12A8.5 8.5 0 0 1 12 3.5 M20.5 12a8.5 8.5 0 0 1-8.5 8.5'],
  pierce:   ['M12 2v20', 'M8 8l4-6 4 6', 'M9 14h6 M10 18h4'],
  slash:    ['M5 4l13 15', 'M9 3.5l11 12.5', 'M3.5 9l11 12.5'],
  through:  ['M10 4v16 M14 4v16', 'M2 12h17 M15 8l4 4-4 4'],
  zoom:     ['M10.5 4a6.5 6.5 0 1 0 .01 0', 'M15.5 15.5L21 21', 'M10.5 8v5 M8 10.5h5'],
  zigzag:   ['M2 13l4-7 4 12 4-12 4 7 4-3'],
  skull:    ['M5 11a7 7 0 0 1 14 0v4h-3v4H8v-4H5z', 'M9 11.5h.01 M15 11.5h.01 M11 15.5h2'],
  hammer:   ['M13 3l8 8-4 4-8-8z', 'M12 12L3.5 20.5'],
  down:     ['M12 3v13 M6.5 11l5.5 5.5 5.5-5.5', 'M4 21h16'],
  plusC:    ['M12 3a9 9 0 1 0 .01 0', 'M12 7.5v9 M7.5 12h9'],
  up2:      ['M6 11l6-6 6 6', 'M6 19l6-6 6 6'],
  flag:     ['M5 21V3', 'M5 4h12l-3 4.5L17 13H5'],
  range:    ['M3 12h18', 'M7 8l-4 4 4 4 M17 8l4 4-4 4'],
  angle:    ['M3 20h18 M3 20L15 6', 'M9.5 20a6.5 6.5 0 0 0-2.4-5'],
  slide:    ['M12 3a7 7 0 1 0 .01 0', 'M2 21h20', 'M12 7v6'],
  fShield:  [SHIELD],
  fBars:    [SHIELD, 'M8.5 9.5h7 M8.5 13h7'],
  fEye:     [SHIELD, 'M12 9.2a3.2 3.2 0 1 0 .01 0'],
  fX:       [SHIELD, 'M9 8.5l6 6 M15 8.5l-6 6'],
  fDiamond: [SHIELD, 'M12 7.5l3.5 4.5-3.5 4.5L8.5 12z'],
  fTri:     [SHIELD, 'M12 7.5l4 7H8z'],
  fDots:    [SHIELD, 'M9 10h.01 M15 10h.01 M12 14h.01'],
};
const C = { crit: '#E0B457', dmg: '#E8825A', spd: '#54D6C4', sta: '#B58BE0', util: '#8FA6C4', phys: '#C6D2E1' };
const M = {
  crit_chance: ['target', C.crit], crit_damage: ['star', C.crit],
  multishot: ['multi', C.dmg], damage: ['sword', C.dmg], fire_rate: ['chevrons', C.spd],
  status_chance: ['hexPct', C.sta], status_duration: ['clock', C.sta], status_damage: ['hexBang', C.sta],
  heat: ['flame', '#FF8A3D'], cold: ['snow', '#6EC8FF'], electricity: ['bolt', '#A58CFF'], toxin: ['drop', '#7FD05A'],
  blast: ['blast', '#FF9A5C'], corrosive: ['acid', '#C8D84A'], gas: ['cloud', '#6FCF97'], magnetic: ['magnet', '#5C9DFF'],
  radiation: ['radiat', '#F2D14B'], viral: ['virus', '#E07BD0'],
  weakpoint_crit: ['bullseye', C.crit], weakpoint_damage: ['bullUp', C.dmg],
  ammo_eff: ['recycle', C.util], reload_holstered: ['reloadH', C.spd], reload: ['reload', C.spd], proj_speed: ['proj', C.spd],
  impact: ['impact', C.phys], puncture: ['pierce', C.phys], slash: ['slash', C.phys],
  mag_cap: ['mag', C.util], ammo_max: ['bullets', C.util], punch_through: ['through', C.util],
  vs_grineer: ['fBars', '#D9955A'], vs_corpus: ['fEye', '#5CC8F0'], vs_infested: ['fX', '#8BD06A'],
  vs_orokin: ['fDiamond', '#E0B457'], vs_scaldra: ['fTri', '#E0645C'], vs_techrot: ['fDots', '#B58BE0'],
  zoom: ['zoom', C.util], recoil: ['zigzag', C.util],
  slide_crit: ['slide', C.crit], finisher: ['skull', C.dmg], heavy_eff: ['hammer', C.spd], heavy_dmg: ['hammer', C.dmg],
  extra_combo: ['plusC', C.crit], combo_gain: ['up2', C.crit], combo_duration: ['hourglass', C.crit], initial_combo: ['flag', C.crit],
  range: ['range', C.util], slam: ['down', C.dmg], wind_up: ['clock', C.spd], parry_angle: ['angle', C.util],
};

export function statIcon(key, size = 18) {
  const NS = 'http://www.w3.org/2000/svg';
  const [glyph, tint] = M[key] || ['fShield', C.util];
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', tint);
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'sti');
  for (const d of G[glyph]) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}
export const STAT_ICON_KEYS = Object.keys(M);
