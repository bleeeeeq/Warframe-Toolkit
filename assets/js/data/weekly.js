'use strict';
// Weekly Tracker definitions. `pulses`: Search Pulses spent when marked done (5 shared per week).
// `counter`: task with a max count (Netracells). `tool`: link to another tool of this site.
// Names and descriptions live in i18n (weekly.task.<id>.name / .desc, weekly.group.<id>).
export const PULSES_PER_WEEK = 5;

export const WEEKLY_GROUPS = [
  { id: 'endgame', tasks: [
    { id: 'eta', pulses: 2 },
    { id: 'eda', pulses: 2 },
    { id: 'netracells', pulses: 1, counter: 5 },
    { id: 'icebind', counter: 3, badge: 'cryobells' },
    { id: 'ta' },
    { id: 'da' },
    { id: 'archon_hunt' },
    { id: 'bird3' },
    { id: 'descendia_n' },
    { id: 'descendia_sp' },
  ] },
  { id: 'circuit', tasks: [
    { id: 'circuit_n', tool: 'circuit' },
    { id: 'circuit_sp', tool: 'circuit' },
    { id: 'honors', tool: 'steelpath' },
  ] },
  { id: 'kuva', tasks: [
    { id: 'kuva_teshin', counter: 25 },
    { id: 'kuva_yonta' },
    { id: 'kuva_ironwake' },
    { id: 'kuva_flare', counter: 3 },
    { id: 'kuva_acrithis', counter: 3 },
    { id: 'kuva_nightcap', counter: 3 },
    { id: 'kuva_zorba', counter: 7 },
  ] },
  { id: 'other', tasks: [
    { id: 'kahl' },
    { id: 'nightwave' },
    { id: 'ayatan' },
  ] },
];
