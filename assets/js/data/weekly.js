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
  { id: 'other', tasks: [
    { id: 'kahl' },
    { id: 'nightwave' },
    { id: 'ayatan' },
  ] },
];
