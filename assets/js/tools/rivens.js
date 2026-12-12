'use strict';
import { el, mount } from '../core/dom.js';
import { t, has } from '../core/i18n.js';
import * as store from '../core/store.js';
import { loadCatalog } from '../core/catalog.js';
import { statsFor, statRange, fmtValue } from '../core/riven.js';
import { statIcon } from '../core/statIcons.js';
import { LAYOUTS, TYPES, STAT_BY_KEY } from '../data/rivens.js';
import { SPLICES } from '../data/splices.js';
import { backLink, segmented } from '../core/ui.js';

export const statLabel = (key, type) => (type === 'melee' && has(`riven.stat.${key}.melee`) ? t(`riven.stat.${key}.melee`) : t(`riven.stat.${key}`));
const LAYOUT_KEYS = Object.keys(LAYOUTS);
const DISP = 1.2;

let weapons = null; // [{name, rt, bow}] loaded once

function current() {
  const st = store.get().rivens;
  if (!st.last) st.last = { type: 'rifle', layout: '3p1n', stats: ['', '', '', ''] };
  return st.last;
}

// positives live in slots 0..2, the negative in slot 3
function normalize(s) {
  const L = LAYOUTS[s.layout];
  const out = ['', '', '', ''];
  const used = new Set();
  const take = (slotIdx, sign) => {
    const v = s.stats[slotIdx];
    if (v && !used.has(v) && statRange(v, s.type, s.layout, sign)) { out[slotIdx] = v; used.add(v); }
  };
  for (let i = 0; i < L.pos; i++) take(i, 'pos');
  if (L.neg) take(3, 'neg');
  s.stats = out;
}

const baseText = (r) => (r.unit === 'x' ? `×${(1 + r.base).toFixed(2)}` : fmtBase(r.base, r.unit));
function fmtBase(v, unit) {
  const n = unit === 'm' || unit === 's' ? v.toFixed(2) : v.toFixed(1);
  return `${n}${unit === '%' ? '%' : unit === 'm' ? ' m' : unit === 's' ? ' s' : ''}`;
}
const rangeText = (r) => (r ? `${fmtValue(r.first, r.unit)} → ${fmtValue(r.last, r.unit)}` : '—');
const scopeKey = (scope) => {
  if (scope.length === 5) return 'all';
  if (scope.length === 1) return 'melee';
  if (scope.length === 4) return 'ranged';
  return 'rsp';
};

// Dropdown with icons (a native <select> cannot show them).
function picker({ label, cls, options, value, type, onPick }) {
  const cur = options.find((o) => o.key === value);
  const list = el('ul', { class: 'picker-list', role: 'listbox', hidden: true });
  const btn = el('button', { type: 'button', class: 'picker-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' },
    cur ? statIcon(cur.key, 18) : null,
    el('span', { class: cur ? '' : 'muted' }, cur ? statLabel(cur.key, type) : t('riven.slot_none')),
    el('span', { class: 'caret', 'aria-hidden': 'true' }, '▾'));
  const close = (focus) => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); };
  const items = () => [...list.querySelectorAll('button')];
  const open = () => {
    document.querySelectorAll('.picker-list').forEach((l) => { if (l !== list) l.hidden = true; });
    list.hidden = false; btn.setAttribute('aria-expanded', 'true');
    const on = list.querySelector('[aria-selected="true"]') || items()[0];
    if (on) on.focus();
  };
  const row = (key, text) => el('li', { role: 'none' },
    el('button', {
      type: 'button', role: 'option', class: 'picker-opt', 'aria-selected': String(key === value),
      onclick: () => { close(); onPick(key); },
    }, key ? statIcon(key, 18) : el('span', { class: 'sti-ph' }), el('span', {}, text)));
  list.append(row('', t('riven.slot_none')), ...options.map((o) => row(o.key, statLabel(o.key, type))));
  btn.addEventListener('click', () => (list.hidden ? open() : close()));
  btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
  list.addEventListener('keydown', (e) => {
    const all = items(); const i = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); all[Math.min(all.length - 1, i + 1)].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); all[Math.max(0, i - 1)].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') close();
  });
  return el('div', { class: `slot ${cls}` }, el('span', { class: 'slot-label' }, label), el('div', { class: 'picker' }, btn, list));
}

export const rivens = {
  id: 'rivens',
  icon: 'stats',
  render(root) {
    let nameText = '';
    let msg = '';
    let dataList = null;
    // UI state that must survive re-renders
    const ui = { splice: false, saved: false, base: false, how: false, baseSign: 'pos', baseType: null, spliceTab: 'all' };

    const onDocClick = (e) => {
      if (e.target.closest && e.target.closest('.picker')) return;
      document.querySelectorAll('.picker-list').forEach((l) => { l.hidden = true; });
    };
    document.addEventListener('click', onDocClick);

    const draw = () => {
      const s = current();
      normalize(s);
      const L = LAYOUTS[s.layout];
      const saveState = () => { store.save(); draw(); };
      const bowOpt = (type) => ({ bow: Boolean(s.bow) && type === 'rifle' });

      const nameInput = el('input', { type: 'search', list: 'wf-weapons', value: nameText, placeholder: t('riven.weapon_ph'), autocomplete: 'off', 'aria-label': t('riven.weapon_label') });
      nameInput.addEventListener('input', () => {
        nameText = nameInput.value;
        const hit = (weapons || []).find((w) => w.name.toLowerCase() === nameText.trim().toLowerCase());
        if (hit && (hit.rt !== s.type || Boolean(hit.bow) !== Boolean(s.bow))) { s.type = hit.rt; s.bow = Boolean(hit.bow); saveState(); }
      });

      const slotPicker = (idx, sign, label, cls) => picker({
        label, cls, type: s.type, value: s.stats[idx],
        options: statsFor(s.type).filter((x) => statRange(x.key, s.type, s.layout, sign, bowOpt(s.type)) && !s.stats.some((v, i) => v === x.key && i !== idx)),
        onPick: (key) => { s.stats[idx] = key; saveState(); },
      });
      const slots = [];
      for (let i = 0; i < L.pos; i++) slots.push(slotPicker(i, 'pos', t('riven.positive_n', { n: i + 1 }), 'slot-pos'));
      if (L.neg) slots.push(slotPicker(3, 'neg', t('riven.negative_n', { n: 1 }), 'slot-neg'));

      const chosen = s.stats.map((key, i) => (key ? { key, sign: i === 3 ? 'neg' : 'pos' } : null)).filter(Boolean);
      const chosenKeys = new Set(chosen.map((c) => c.key));

      const card = (key, sign) => {
        const r = statRange(key, s.type, s.layout, sign, bowOpt(s.type));
        const lay = sign === 'pos' ? L.posMult : L.negMult;
        const center = r.unit === 'x' ? `×${r.center.toFixed(2)}` : fmtValue(r.center, r.unit);
        return el('article', { class: `card rv ${sign}` },
          el('div', { class: 'rv-head' },
            el('h3', {}, statIcon(key, 22), el('span', {}, statLabel(key, s.type))),
            el('span', { class: 'muted small' }, `${sign === 'pos' ? t('riven.positive') : t('riven.negative')} · ${t('riven.base', { v: baseText(r) })}`)),
          el('div', { class: 'range' }, el('strong', { class: 'mono' }, fmtValue(r.first, r.unit)), el('span', { class: 'muted' }, ` ${t('riven.to')} `), el('strong', { class: 'mono' }, fmtValue(r.last, r.unit))),
          el('div', { class: 'bar' }, el('i')),
          el('p', { class: 'muted small mono' }, t('riven.center', { center, base: baseText(r), layout: lay })));
      };

      /* ---------- spliced combos ---------- */
      const spliceTabs = ['all', ...TYPES];
      const spliceCards = () => {
        const type = ui.spliceTab;
        const out = [];
        for (const sp of SPLICES) {
          if (type !== 'all' && !sp.scope.includes(type)) continue;
          const recipes = type === 'all'
            ? sp.from
            : sp.from.filter(([a, b]) => STAT_BY_KEY[a].bases[TYPES.indexOf(type)] != null && STAT_BY_KEY[b].bases[TYPES.indexOf(type)] != null);
          if (!recipes.length || (type !== 'all' && STAT_BY_KEY[sp.key].bases[TYPES.indexOf(type)] == null)) continue;
          const lblType = type === 'all' ? (sp.scope.length === 1 ? sp.scope[0] : 'rifle') : type;
          const mine = recipes.some(([a, b]) => chosenKeys.has(a) && chosenKeys.has(b));
          out.push(el('article', { class: `sp-card${mine ? ' mine' : ''}` },
            el('div', { class: 'sp-head' }, el('h4', {}, statIcon(sp.key, 20), el('span', {}, statLabel(sp.key, lblType))), el('span', { class: 'muted small' }, t(`riven.scope.${scopeKey(sp.scope)}`))),
            recipes.map(([a, b], i) => el('div', { class: 'sp-recipe' },
              i ? el('div', { class: 'sp-or muted small' }, t('riven.or')) : null,
              el('div', { class: 'sp-pair' },
                el('span', { class: 'sp-ing' }, statIcon(a, 16), statLabel(a, lblType)), el('span', { class: 'muted' }, '+'),
                el('span', { class: 'sp-ing' }, statIcon(b, 16), statLabel(b, lblType)))),
            ),
            mine ? el('span', { class: 'sp-on' }, t('riven.on_yours')) : null));
        }
        return out;
      };
      const splicePanel = ui.splice ? el('section', { class: 'card panel splice' },
        el('h2', {}, t('riven.splice_title')),
        el('p', { class: 'muted small' }, t('riven.splice_intro')),
        segmented(spliceTabs.map((v) => ({ value: v, label: v === 'all' ? t('riven.splice_all') : t(`riven.type.${v}`) })), ui.spliceTab, (v) => { ui.spliceTab = v; draw(); }, 'compact'),
        el('div', { class: 'sp-grid' }, spliceCards()),
        el('p', { class: 'muted small' }, t('riven.splice_note'))) : null;

      /* ---------- base stat values table ---------- */
      const baseTable = () => {
        const bt = ui.baseType || s.type;
        const sign = ui.baseSign;
        const o = bowOpt(bt);
        const rows = statsFor(bt).map((x) => {
          const probe = statRange(x.key, bt, '3p1n', sign, o);
          if (!probe) return null;
          const cells = LAYOUT_KEYS.map((lk) => {
            const r = statRange(x.key, bt, lk, sign, o);
            return el('td', { class: `mono ${sign}` }, rangeText(r).replace(' → ', ' to '));
          });
          return el('tr', { class: chosenKeys.has(x.key) && bt === s.type ? 'sel' : '' },
            el('th', { scope: 'row' }, el('span', { class: 'stat-name' }, statIcon(x.key, 18), statLabel(x.key, bt))),
            el('td', { class: 'mono' }, baseText(probe)),
            cells);
        }).filter(Boolean);
        return el('div', { class: 'table-wrap' }, el('table', { class: 'base-table' },
          el('thead', {}, el('tr', {}, el('th', {}, t('riven.stat')), el('th', {}, t('riven.base_col')), LAYOUT_KEYS.map((lk) => el('th', {}, lk)))),
          el('tbody', {}, rows)));
      };
      const basePanel = el('details', { class: 'card fold fold-violet', open: ui.base ? 'open' : null },
        el('summary', {}, t('riven.base_title')),
        el('p', { class: 'muted small' }, t('riven.base_intro')),
        segmented([{ value: 'pos', label: t('riven.pos_ranges') }, { value: 'neg', label: t('riven.neg_ranges') }], ui.baseSign, (v) => { ui.baseSign = v; draw(); }, 'compact two'),
        segmented(TYPES.map((v) => ({ value: v, label: t(`riven.type.${v}`) })), ui.baseType || s.type, (v) => { ui.baseType = v; draw(); }, 'compact'),
        baseTable(),
        el('p', { class: 'muted small' }, t('riven.base_note', { disp: DISP })));
      basePanel.addEventListener('toggle', () => { ui.base = basePanel.open; });

      /* ---------- how rivens work ---------- */
      const how = () => {
        const dmg = statRange('damage', 'rifle', '3p1n', 'pos');
        const dBase = dmg.base; // 198
        const posC = dBase * LAYOUTS['3p1n'].posMult;
        const negBase = 90 * DISP;
        const negC = negBase * LAYOUTS['3p1n'].negMult;
        const f1 = (v) => `${v.toFixed(1)}%`;
        const fs = (v) => `${v < 0 ? '-' : ''}${Math.abs(v).toFixed(1)}%`;
        const ex = (name, base, mult, c) => [
          el('p', {}, el('strong', {}, name)),
          el('div', { class: 'callout mono' },
            el('div', {}, t('riven.how.center', { expr: `${+base.toFixed(1)} × ${mult < 0 ? `(${mult})` : mult}`, v: fs(c) })),
            el('div', {}, t('riven.how.low', { expr: `${fs(c)} × 0.9`, v: fs(c * 0.9) })),
            el('div', {}, t('riven.how.high', { expr: `${fs(c)} × 1.1`, v: fs(c * 1.1) }))),
        ];
        const meaning = (L2) => t('riven.how.mean', { pct: +(LAYOUTS[L2].posMult * 100).toFixed(2) });
        const d = el('details', { class: 'card fold fold-gold', open: ui.how ? 'open' : null },
          el('summary', {}, t('riven.how_title')),
          el('div', { class: 'how' },
            el('h4', {}, t('riven.how.formula_t')),
            el('div', { class: 'callout' }, el('strong', {}, t('riven.how.formula'))),
            el('p', {}, t('riven.how.formula_p')),
            el('h4', {}, t('riven.how.s1_t')), el('p', {}, t('riven.how.s1')),
            el('h4', {}, t('riven.how.s2_t')), el('p', {}, t('riven.how.s2')),
            el('div', { class: 'table-wrap' }, el('table', {},
              el('thead', {}, el('tr', {}, ['layout', 'pos', 'neg', 'meaning'].map((k) => el('th', {}, t(`riven.how.col_${k}`))))),
              el('tbody', {}, LAYOUT_KEYS.map((lk) => el('tr', {},
                el('td', {}, t(`riven.layout.${lk}`)),
                el('td', { class: 'mono pos' }, String(LAYOUTS[lk].posMult)),
                el('td', { class: 'mono neg' }, LAYOUTS[lk].negMult == null ? t('riven.how.none') : `-${LAYOUTS[lk].negMult}`),
                el('td', {}, meaning(lk))))))),
            el('p', {}, t('riven.how.s2b')),
            el('h4', {}, t('riven.how.s3_t')), el('p', {}, t('riven.how.s3')),
            el('h4', {}, t('riven.how.ex_t')), el('p', { class: 'muted' }, t('riven.how.ex_intro')),
            ex(t('riven.how.ex_pos', { base: f1(dBase) }), dBase, LAYOUTS['3p1n'].posMult, posC),
            ex(t('riven.how.ex_neg', { base: f1(negBase) }), negBase, -LAYOUTS['3p1n'].negMult, -negC),
            el('p', { class: 'muted small' }, t('riven.how.ex_note')),
            el('p', { class: 'muted small' }, t('riven.how.disp'))));
        d.addEventListener('toggle', () => { ui.how = d.open; });
        return d;
      };

      /* ---------- actions ---------- */
      const copyStats = async () => {
        const lines = chosen.map((c) => { const r = statRange(c.key, s.type, s.layout, c.sign, bowOpt(s.type)); return `${statLabel(c.key, s.type)}: ${fmtValue(r.first, r.unit)} ${t('riven.to')} ${fmtValue(r.last, r.unit)}`; });
        const head = `${t(`riven.type.${s.type}`)} · ${t(`riven.layout.${s.layout}`)}`;
        try { await navigator.clipboard.writeText([head, ...lines].join('\n')); msg = t('riven.copied'); } catch (e) { msg = t('riven.copy_failed'); }
        draw();
      };

      const saved = store.get().rivens.saved;
      const savedList = saved.length
        ? el('ul', { class: 'saved' }, saved.map((sv, i) => el('li', {},
          el('span', {}, `${sv.name} `, el('small', { class: 'muted' }, `${t(`riven.type.${sv.type}`)} · ${t(`riven.layout.${sv.layout}`)}`)),
          el('span', { class: 'row tight' },
            el('button', { class: 'mini txt', type: 'button', onclick: () => { Object.assign(s, { type: sv.type, layout: sv.layout, stats: [...sv.stats], bow: Boolean(sv.bow) }); msg = ''; saveState(); } }, t('riven.load')),
            el('button', { class: 'mini txt', type: 'button', onclick: () => { saved.splice(i, 1); saveState(); } }, t('common.delete'))))))
        : el('p', { class: 'muted small' }, t('riven.no_saved'));

      const saveName = el('input', { type: 'text', maxlength: '40', placeholder: t('riven.save_ph'), 'aria-label': t('riven.save_ph') });
      const doSave = () => {
        const name = saveName.value.trim().replace(/[<>]/g, '') || nameText.trim().replace(/[<>]/g, '') || t('riven.unnamed');
        if (saved.length >= 50) { msg = t('riven.save_full'); draw(); return; }
        saved.push({ name: name.slice(0, 40), type: s.type, layout: s.layout, stats: [...s.stats], ...(s.bow ? { bow: true } : {}) });
        msg = t('riven.saved_ok'); saveState();
      };

      const savedPanel = ui.saved ? el('div', { class: 'saved-box' }, el('div', { class: 'eyebrow' }, t('riven.saved_title', { n: saved.length })), savedList) : null;

      mount(root,
        backLink(),
        el('h1', {}, t('tool.rivens.title')),
        el('p', { class: 'muted' }, t('riven.intro')),
        el('section', { class: 'card panel' },
          el('label', {}, t('riven.weapon_label'), nameInput),
          dataList,
          el('div', { class: 'two-col setup' },
            el('div', {}, el('div', { class: 'eyebrow' }, t('riven.weapon_type')),
              segmented(TYPES.map((v) => ({ value: v, label: t(`riven.type.${v}`) })), s.type, (v) => { s.type = v; if (v !== 'rifle') s.bow = false; saveState(); }, 'compact'),
              s.type === 'rifle' ? el('label', { class: 'check bow' }, el('input', { type: 'checkbox', checked: Boolean(s.bow), onchange: (e) => { s.bow = e.target.checked; saveState(); } }), t('riven.bow')) : null),
            el('div', {}, el('div', { class: 'eyebrow' }, t('riven.layout')), segmented(LAYOUT_KEYS.map((v) => ({ value: v, label: t(`riven.layout.${v}`) })), s.layout, (v) => { s.layout = v; saveState(); }, 'compact grid2')))),
        el('section', { class: 'card panel' },
          el('div', { class: 'row between' }, el('div', { class: 'eyebrow' }, t('riven.stats_on')), el('button', { class: 'btn ghost small', type: 'button', onclick: () => { s.stats = ['', '', '', '']; msg = ''; saveState(); } }, t('riven.clear'))),
          el('div', { class: 'slot-grid' }, slots),
          el('div', { class: 'actions' },
            el('button', { class: 'btn ghost', type: 'button', disabled: chosen.length === 0, onclick: copyStats }, t('riven.copy')),
            el('button', { class: 'btn ghost', type: 'button', onclick: doSave }, t('riven.save')),
            el('button', { class: 'btn ghost', type: 'button', onclick: () => { ui.saved = !ui.saved; draw(); } }, t('riven.load_saved')),
            el('button', { class: `btn ghost gold${ui.splice ? ' on' : ''}`, type: 'button', 'aria-expanded': String(ui.splice), onclick: () => { ui.splice = !ui.splice; draw(); } }, t('riven.view_splice'))),
          el('div', { class: 'row' }, saveName),
          msg ? el('p', { class: 'muted small', role: 'status' }, msg) : null,
          savedPanel),
        splicePanel,
        chosen.length ? chosen.map((c) => card(c.key, c.sign)) : el('p', { class: 'card empty muted small' }, t('riven.empty')),
        basePanel,
        how(),
        el('p', { class: 'muted small foot' }, t('riven.footer', { disp: '1.2' }), ' ', el('a', { href: 'https://wiki.warframe.com/w/Riven_Mod', target: '_blank', rel: 'noopener noreferrer' }, t('riven.wiki'))),
      );
      nameInput.value = nameText;
    };

    draw();
    loadCatalog().then((c) => {
      weapons = c.items.filter((i) => i.rt).map((i) => ({ name: i.name, rt: i.rt, bow: Boolean(i.bow) }));
      dataList = el('datalist', { id: 'wf-weapons' }, weapons.slice(0, 2000).map((w) => el('option', { value: w.name })));
      draw();
    }).catch(() => { /* weapon search is optional */ });
    return () => { document.removeEventListener('click', onDocClick); };
  },
};
