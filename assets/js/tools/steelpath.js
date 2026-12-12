'use strict';
import { el, mount } from '../core/dom.js';
import { t } from '../core/i18n.js';
import * as store from '../core/store.js';
import { weekNumber, weekStart, fmtRange, fmtFull } from '../core/time.js';
import { backLink, resetBlock, startTicker } from '../core/ui.js';
import { HONORS, slotFor } from '../data/rotations.js';

const N = HONORS.items.length;
const idxFor = (week) => slotFor(N, week, HONORS.anchorWeek, HONORS.anchorIdx, store.get().calib.honors);

export const steelpath = {
  id: 'steelpath',
  icon: 'shield',
  render(root, ctx) {
    const tz = ctx.tz;
    let stop = () => {};

    const draw = () => {
      stop();
      const st = store.get();
      const week = weekNumber();
      if (st.honors.week !== week) { st.honors.week = week; st.honors.bought = false; store.save(); }
      const idx = idxFor(week);
      const cur = HONORS.items[idx];
      const next = HONORS.items[(idx + 1) % N];
      const reset = resetBlock(tz, 'honors.changes_in');

      const costLine = (it) => el('div', { class: 'cost' }, el('strong', { class: 'mono' }, String(it.cost)), ' ', el('span', { class: 'muted' }, t('honors.steel_essence')));

      const check = el('input', { type: 'checkbox', checked: st.honors.bought, onchange: (e) => { st.honors.bought = e.target.checked; store.save(); draw(); } });

      const slots = HONORS.items.map((it, k) => {
        const wk = week + k;
        const slot = (idx + k) % N;
        const item = HONORS.items[slot];
        return el('article', { class: `card slot${k === 0 ? ' now' : ''}` },
          el('div', { class: 'row between' }, el('span', { class: 'eyebrow' }, t('honors.week_n', { n: slot + 1 })), k === 0 ? el('span', { class: 'badge hot' }, t('honors.now')) : k === 1 ? el('span', { class: 'badge' }, t('honors.next')) : null),
          el('h3', {}, item.name),
          costLine(item),
          el('div', { class: 'muted small' }, fmtFull(weekStart(wk), tz)));
      });

      const umbraIn = HONORS.items.findIndex((i) => i.featured);
      const umbraWeeks = (umbraIn - idx + N) % N;

      mount(root, 
        backLink(),
        el('div', { class: 'title-row' },
          el('div', {}, el('h1', {}, t('tool.steelpath.title')), el('p', { class: 'muted' }, t('honors.intro'))),
          el('span', { class: 'badge hot' }, t('honors.rotation_badge', { n: N }))),
        el('div', { class: 'two-col' },
          el('section', { class: `card hero-card${st.honors.bought ? ' bought' : ''}` },
            el('div', { class: 'row between' }, el('span', { class: 'eyebrow' }, t('honors.this_week')), el('span', { class: 'badge hot' }, t('honors.week_n', { n: idx + 1 }))),
            el('h2', { class: 'big' }, cur.name),
            costLine(cur),
            el('div', { class: 'divider' }),
            el('div', { class: 'row between' },
              el('label', { class: 'check' }, check, t('honors.mark_bought')),
              el('span', { class: 'muted small' }, fmtRange(week, tz)))),
          el('section', { class: 'card' },
            el('span', { class: 'eyebrow' }, t('honors.next_week')),
            el('h2', { class: 'big' }, next.name),
            costLine(next),
            el('div', { class: 'divider' }),
            reset.node)),
        el('div', { class: 'row between' },
          el('div', {}, el('h2', {}, t('honors.schedule')), el('p', { class: 'muted' }, t('honors.schedule_desc', { n: N - 1 }))),
          el('span', { class: 'muted small' }, umbraWeeks === 0 ? t('honors.umbra_now') : t('honors.umbra_in', { n: umbraWeeks }))),
        el('div', { class: 'slots' }, slots),
        el('p', { class: 'muted small foot' }, t('honors.footer'), ' ', el('a', { href: 'https://wiki.warframe.com/w/The_Steel_Path', target: '_blank', rel: 'noopener noreferrer' }, t('honors.wiki'))),
      );
      stop = startTicker(reset.tick, draw);
    };
    draw();
    return () => stop();
  },
};
