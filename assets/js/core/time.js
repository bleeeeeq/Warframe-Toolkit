'use strict';
import { currentLang } from './i18n.js';

// Warframe weekly reset: Monday 00:00 UTC.
export const WEEK_MS = 7 * 24 * 3600 * 1000;
const EPOCH_MONDAY = Date.UTC(1970, 0, 5);

export const now = () => Date.now();
export const weekNumber = (ms = now()) => Math.floor((ms - EPOCH_MONDAY) / WEEK_MS);
export const weekStart = (n) => EPOCH_MONDAY + n * WEEK_MS;
export const weekNumberOfDate = (y, m, d) => weekNumber(Date.UTC(y, m - 1, d));
export const mod = (a, n) => ((a % n) + n) % n;

// Index into a rotation of length n, where the anchor week has index `anchorIdx`
export function rotationIndex(week, anchorWeek, anchorIdx, n) {
  return mod(anchorIdx + (week - anchorWeek), n);
}

export function timezones() {
  try { if (Intl.supportedValuesOf) return Intl.supportedValuesOf('timeZone'); } catch (e) { /* ignore */ }
  return ['UTC'];
}

export function browserTz() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; }
}

export function effectiveTz(pref) {
  if (pref && pref !== 'auto') {
    try { new Intl.DateTimeFormat('en', { timeZone: pref }); return pref; } catch (e) { /* fall through */ }
  }
  return browserTz();
}

function fmt(ms, tz, opts) {
  return new Intl.DateTimeFormat(currentLang(), { timeZone: tz, ...opts }).format(new Date(ms));
}

export const fmtDay = (ms, tz) => fmt(ms, tz, { month: 'short', day: 'numeric' });
export const fmtFull = (ms, tz) => fmt(ms, tz, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });

// "Nov 9 – Nov 15" (week runs Mon 00:00 UTC -> next Mon; last visible day is the day before the end)
export function fmtRange(week, tz) {
  const a = weekStart(week);
  const b = weekStart(week + 1) - 1;
  return `${fmtDay(a, tz)} – ${fmtDay(b, tz)}`;
}

export function countdown(ms) {
  let s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  return { d, h, m, s };
}

export function fmtCountdown(ms, withSeconds = true) {
  const { d, h, m, s } = countdown(ms);
  const parts = [];
  if (d) parts.push(`${d}d`);
  parts.push(`${h}h`, `${String(m).padStart(2, '0')}m`);
  if (withSeconds) parts.push(`${String(s).padStart(2, '0')}s`);
  return parts.join(' ');
}
