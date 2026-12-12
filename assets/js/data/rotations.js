'use strict';
import { weekNumberOfDate, rotationIndex } from '../core/time.js';

// ---- Steel Path Honors (Teshin): 8-week rotation. Anchor: week of 2026-11-09 = week 1.
// Costs are in Steel Essence. Verify in-game if Digital Extremes changes them.
export const HONORS = {
  anchorWeek: weekNumberOfDate(2026, 11, 9),
  anchorIdx: 0,
  items: [
    { name: 'Umbra Forma Blueprint', cost: 150, featured: true },
    { name: '50,000 Kuva', cost: 55 },
    { name: 'Kitgun Riven Mod', cost: 75 },
    { name: '3× Forma', cost: 75 },
    { name: 'Zaw Riven Mod', cost: 75 },
    { name: '30,000 Endo', cost: 150 },
    { name: 'Rifle Riven Mod', cost: 75 },
    { name: 'Shotgun Riven Mod', cost: 75 },
  ],
};

// ---- Steel Path Circuit (Incarnon Genesis adapters): 9-week rotation. Anchor: week of 2026-06-22 = week 9.
export const SP_CIRCUIT = {
  anchorWeek: weekNumberOfDate(2026, 6, 22),
  anchorIdx: 8,
  weeks: [
    ['Braton', 'Lato', 'Skana', 'Paris', 'Kunai'],
    ['Boar', 'Gammacor', 'Angstrum', 'Gorgon', 'Anku'],
    ['Bo', 'Latron', 'Furis', 'Furax', 'Strun'],
    ['Lex', 'Magistar', 'Boltor', 'Bronco', 'Ceramic Dagger'],
    ['Torid', 'Dual Toxocyst', 'Dual Ichor', 'Miter', 'Atomos'],
    ['Ack & Brunt', 'Soma', 'Vasto', 'Nami Solo', 'Burston'],
    ['Zylok', 'Sibear', 'Dread', 'Despair', 'Hate'],
    ['Dera', 'Sybaris', 'Cestra', 'Sicarus', 'Okina'],
    ['Stug', 'Vectis', 'Ballistica', 'Destreza', 'Obex'],
  ],
};

// ---- Normal Circuit (Warframe blueprints): 12-week cycle. Week 12 is NOT confirmed (null),
// and there is no verified anchor, so the user calibrates it once (see tools/circuit.js).
export const NORMAL_CIRCUIT = {
  weeks: [
    ['Excalibur', 'Trinity', 'Ember'],
    ['Loki', 'Mag', 'Rhino'],
    ['Ash', 'Frost', 'Nyx'],
    ['Saryn', 'Vauban', 'Nova'],
    ['Nekros', 'Valkyr', 'Oberon'],
    ['Hydroid', 'Mirage', 'Limbo'],
    ['Mesa', 'Chroma', 'Atlas'],
    ['Ivara', 'Inaros', 'Titania'],
    ['Nidus', 'Octavia', 'Harrow'],
    ['Gara', 'Khora', 'Revenant'],
    ['Garuda', 'Baruuk', 'Hildryn'],
    null,
  ],
};

// Index of the rotation slot for `week`. `calib` ({abs, idx}) overrides the built-in anchor.
export function slotFor(n, week, anchorWeek, anchorIdx, calib) {
  if (calib) return rotationIndex(week, calib.abs, calib.idx, n);
  if (anchorWeek == null) return null;
  return rotationIndex(week, anchorWeek, anchorIdx, n);
}
