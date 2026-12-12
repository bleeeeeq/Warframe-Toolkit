'use strict';
import { el, svgIcon, mount } from '../core/dom.js';
import { t } from '../core/i18n.js';
import * as store from '../core/store.js';
import { weekNumber, fmtRange } from '../core/time.js';
import { backLink, resetBlock, startTicker, segmented } from '../core/ui.js';
import { NORMAL_CIRCUIT, SP_CIRCUIT, slotFor } from '../data/rotations.js';

const KINDS = {
  n: { key: 'normal', weeks: NORMAL_CIRCUIT.weeks, anchor: null, anchorIdx: 0, calibKey: 'normal' },
  s: { key: 'sp', weeks: SP_CIRCUIT.weeks, anchor: SP_CIRCUIT.anchorWeek, anchorIdx: SP_CIRCUIT.anchorIdx, calibKey: 'sp' },
};

let kind = 's';
let offset = 0; // weeks shown start at current week + offset

const slot = (k, week) => slotFor(KINDS[k].weeks.length, week, KINDS[k].anchor, KINDS[k].anchorIdx, store.get().calib[KINDS[k].calibKey]);
const itemsOf = (k, week) => { const i = slot(k, week); return i == null ? undefined : KINDS[k].weeks[i]; };

export const circuit = {
  id: 'circuit',
  icon: 'loop',
  render(root, ctx) {
    const tz = ctx.tz;
    let stop = () => {};
    let picked = '';
    let calibrating = false;

    const draw = () => {
      stop();
      const st = store.get();
      const stars = st.circuit.stars;
      const week = weekNumber();
      const K = KINDS[kind];
      const needsCalib = kind === 'n' && !st.calib.normal;
      const reset = resetBlock(tz);

      const star = (name) => {
        const key = `${kind}:${name}`;
        const on = Boolean(stars[key]);
        return el('button', {
          type: 'button', class: `chip${on ? ' starred' : ''}`, 'aria-pressed': String(on), title: on ? t('circuit.unstar') : t('circuit.star'),
          onclick: () => { if (on) delete stars[key]; else stars[key] = true; store.save(); draw(); },
        }, svgIcon('star', 14), el('span', {}, name));
      };

      const chips = (arr) => (arr
        ? el('div', { class: 'chips' }, arr.map(star))
        : el('p', { class: 'muted' }, t('circuit.unknown_week')));

      const all = [...new Set(K.weeks.flat().filter(Boolean))].sort((a, b) => a.localeCompare(b));
      const starCount = all.filter((n) => stars[`${kind}:${n}`]).length;

      const findResult = () => {
        if (!picked) return el('p', { class: 'note' }, t('circuit.find_empty'));
        for (let k = 0; k < K.weeks.length; k++) {
          const arr = itemsOf(kind, week + k);
          if (arr && arr.includes(picked)) {
            const idx = slot(kind, week + k) + 1;
            return el('p', { class: 'note ok' }, k === 0
              ? t('circuit.find_now', { name: picked, n: idx })
              : t('circuit.find_in', { name: picked, n: idx, weeks: k, range: fmtRange(week + k, tz) }));
          }
        }
        return el('p', { class: 'note' }, t('circuit.find_none'));
      };

      const select = el('select', { 'aria-label': t('circuit.find_label'), onchange: (e) => { picked = e.target.value; draw(); } },
        el('option', { value: '' }, t('circuit.find_ph')),
        all.map((n) => el('option', { value: n, selected: n === picked }, `${stars[`${kind}:${n}`] ? '★ ' : ''}${n}`)));

      const calibPanel = () => {
        const sel = el('select', { 'aria-label': t('circuit.calib_label') },
          NORMAL_CIRCUIT.weeks.map((w, i) => (w ? el('option', { value: String(i) }, `${t('circuit.week_n', { n: i + 1 })} — ${w.join(', ')}`) : null)));
        return el('section', { class: 'card calib' },
          el('h2', {}, t('circuit.calib_title')),
          el('p', { class: 'muted' }, t('circuit.calib_desc')),
          el('label', {}, t('circuit.calib_label'), sel),
          el('div', { class: 'row' },
            el('button', { class: 'btn', type: 'button', onclick: () => { st.calib.normal = { abs: weekNumber(), idx: Number(sel.value) }; calibrating = false; store.save(); draw(); } }, t('circuit.calib_save')),
            st.calib.normal ? el('button', { class: 'btn ghost', type: 'button', onclick: () => { calibrating = false; draw(); } }, t('common.cancel')) : null));
      };

      const total = K.weeks.length;
      const view = [];
      for (let i = 0; i < 8; i++) view.push(week + offset + i);
      const lastWeek = view[view.length - 1];

      const weekCard = (wk) => {
        const i = slot(kind, wk);
        const isNow = wk === week;
        return el('article', { class: `card rot${isNow ? ' now' : ''}` },
          el('div', { class: 'row between' },
            el('h3', {}, t('circuit.week_n', { n: i + 1 })),
            isNow ? el('span', { class: 'badge hot' }, t('circuit.current')) : null),
          el('div', { class: 'muted small' }, fmtRange(wk, tz)),
          chips(KINDS[kind].weeks[i]));
      };

      const body = needsCalib || calibrating
        ? [calibPanel()]
        : [
          el('section', { class: 'card now-card' },
            el('div', { class: 'row between' },
              el('div', {}, el('span', { class: 'eyebrow hot' }, t('circuit.current_week')), el('h2', {}, `${t('circuit.week_n', { n: slot(kind, week) + 1 })} · ${fmtRange(week, tz)}`)),
              reset.node),
            chips(itemsOf(kind, week))),
          el('section', { class: 'card' },
            el('div', { class: 'row between' }, el('h2', {}, t('circuit.find_title')), el('span', { class: 'badge' }, `★ ${starCount} / ${all.length}`)),
            el('label', {}, t('circuit.find_label'), select),
            findResult(),
            el('p', { class: 'muted small' }, t('circuit.star_hint'))),
          el('div', { class: 'row between' },
            el('div', {}, el('h2', {}, t('circuit.upcoming')), el('p', { class: 'muted small' }, `${fmtRange(view[0], tz)} → ${fmtRange(lastWeek, tz)}`)),
            el('div', { class: 'row tight' },
              el('button', { class: 'btn ghost', type: 'button', disabled: offset <= 0, 'aria-label': t('common.prev'), onclick: () => { offset = Math.max(0, offset - 8); draw(); } }, '←'),
              el('button', { class: 'btn ghost', type: 'button', onclick: () => { offset = 0; draw(); } }, t('circuit.this_week')),
              el('button', { class: 'btn ghost', type: 'button', 'aria-label': t('common.next'), onclick: () => { offset += 8; draw(); } }, '→'))),
          el('div', { class: 'slots' }, view.map(weekCard)),
          kind === 'n'
            ? el('p', { class: 'muted small foot' }, t('circuit.normal_note', { n: total }), ' ', el('button', { class: 'linkbtn', type: 'button', onclick: () => { calibrating = true; draw(); } }, t('circuit.recalibrate')))
            : el('p', { class: 'muted small foot' }, t('circuit.sp_note', { n: total })),
        ];

      mount(root, 
        backLink(),
        el('h1', {}, t('tool.circuit.title')),
        el('p', { class: 'muted' }, t('circuit.intro')),
        segmented([
          { value: 'n', label: t('circuit.normal'), sub: t('circuit.normal_sub') },
          { value: 's', label: t('circuit.sp'), sub: t('circuit.sp_sub') },
        ], kind, (v) => { kind = v; offset = 0; picked = ''; calibrating = false; draw(); }, 'wide'),
        el('p', { class: 'muted' }, kind === 's' ? t('circuit.sp_pick') : t('circuit.normal_pick')),
        ...body,
      );
      stop = startTicker(reset.tick, draw);
    };
    draw();
    return () => stop();
  },
};
