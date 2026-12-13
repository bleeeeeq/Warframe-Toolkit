'use strict';
// Patch notes. Add a new object at the TOP of the list for each release (newest first).
// type: 'new' | 'improved' | 'fixed'. The first entry's `version` is shown in the footer.
export const PATCHNOTES = [
  {
    version: '1.1.0',
    date: '2026-12-12',
    title: 'Riven grading, Icebind and Kuva list',
    changes: [
      { type: 'new', text: 'Riven Appraiser: a new entry in the hub that links to the external Riven Appraiser community site, which rates rivens per weapon.' },
      { type: 'new', text: 'Weekly Tracker: Icebind with a counter for the 3 weekly Cryobells.' },
      { type: 'new', text: 'Weekly Tracker: new "Weekly Kuva" list (Teshin, Yonta, Iron Wake, Flare, Acrithis, Nightcap and Zorba).' },
      { type: 'fixed', text: 'Weekly Tracker rows with counters now line up with the checkbox rows.' },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-11',
    title: 'First public release',
    changes: [
      { type: 'new', text: 'Weekly Tracker with reset countdown, Search Pulses, Cryobells, Kuva and custom tasks.' },
      { type: 'new', text: 'Steel Path Honors rotation and Circuit calendar (Normal and Steel Path).' },
      { type: 'new', text: 'Riven stat range calculator: all weapon types and layouts, stat icons, spliced stat combos, base value tables and a "How do Rivens work?" guide.' },
      { type: 'new', text: 'Inventory with the full item catalog, parts and acquisition info.' },
      { type: 'new', text: 'Export and import your data with a code, no account needed.' },
    ],
  },
];
