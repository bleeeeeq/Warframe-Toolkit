'use strict';
import { el, svgIcon } from './dom.js';
import { t } from './i18n.js';
import { weekNumber, weekStart, now, fmtCountdown, fmtFull } from './time.js';

export function backLink() {
  return el('a', { class: 'btn ghost back', href: '#/' }, svgIcon('back', 14), ' ', t('common.back'));
}

// Segmented button row. options: [{value,label,sub?}]
export function segmented(options, value, onPick, cls = '') {
  return el('div', { class: `seg ${cls}`, role: 'group' },
    options.map((o) => el('button', {
      type: 'button', class: `seg-btn${o.value === value ? ' on' : ''}`, 'aria-pressed': String(o.value === value),
      onclick: () => onPick(o.value),
    }, el('span', {}, o.label), o.sub ? el('small', {}, o.sub) : null)));
}

// Countdown to the next weekly reset + the local date of that reset.
export function resetBlock(tz, labelKey = 'common.next_reset') {
  const cd = el('div', { class: 'cd mono' });
  const dt = el('div', { class: 'muted small' });
  const node = el('div', { class: 'reset' }, el('div', { class: 'eyebrow' }, t(labelKey)), cd, dt);
  const tick = () => {
    const end = weekStart(weekNumber() + 1);
    cd.textContent = fmtCountdown(end - now(), true);
    dt.textContent = fmtFull(end, tz);
  };
  tick();
  return { node, tick };
}

// Runs fn every second until the returned stop() is called; re-renders if the week rolls over.
export function startTicker(tick, onNewWeek) {
  let shown = weekNumber();
  const id = setInterval(() => {
    tick();
    if (weekNumber() !== shown) { shown = weekNumber(); onNewWeek(); }
  }, 1000);
  return () => clearInterval(id);
}

export function meter(pct) {
  return el('div', { class: 'meter', role: 'presentation' }, el('i', { style: `width:${Math.max(0, Math.min(100, pct))}%` }));
}
