'use strict';
import { el, norm, debounce } from '../core/dom.js';
import { t } from '../core/i18n.js';
import * as store from '../core/store.js';
import { loadCatalog } from '../core/catalog.js';
import { backLink, meter } from '../core/ui.js';

const PAGE = 60;
const STATUSES = ['missing', 'farming', 'crafting', 'leveling', 'done'];
const TYPES = ['warframe', 'primary', 'secondary', 'melee', 'archwing', 'archgun', 'archmelee', 'necramech', 'companion', 'companion_weapon', 'amp'];

export const inventory = {
  id: 'inventory',
  icon: 'inventory',
  render(root) {
    const f = { q: '', type: '', cat: '', status: '' };
    let limit = PAGE;
    let items = [];
    let sample = false;

    const statusOf = (slug) => store.get().inv.status[slug] || 'missing';

    const matches = (it) => {
      if (f.q && !norm(it.name).includes(norm(f.q))) return false;
      if (f.type && it.type !== f.type) return false;
      if (f.cat && !it.cats.includes(f.cat)) return false;
      if (f.status && statusOf(it.slug) !== f.status) return false;
      return true;
    };

    const shell = el('div', {});
    const summaryEl = el('section', { class: 'stat-grid', 'aria-label': t('inv.summary') });
    const listEl = el('section', { class: 'grid' });
    const countEl = el('p', { class: 'muted' });
    const moreBtn = el('button', { class: 'btn ghost', type: 'button', hidden: true });
    const noteEl = el('p', { class: 'muted' });

    const select = (label, options, onChange) => el('select', { 'aria-label': label, onchange: (e) => onChange(e.target.value) }, options.map(([v, l]) => el('option', { value: v }, l)));

    const renderSummary = () => {
      const inv = store.get().inv;
      const total = items.length;
      let done = 0; let prog = 0;
      for (const it of items) { const s = statusOf(it.slug); if (s === 'done') done++; else if (s !== 'missing') prog++; }
      const pct = total ? Math.round((done / total) * 100) : 0;
      summaryEl.replaceChildren(
        el('div', { class: 'stat' }, el('span', { class: 'eyebrow' }, t('inv.s_total')), el('strong', { class: 'mono' }, String(total))),
        el('div', { class: 'stat good' }, el('span', { class: 'eyebrow' }, t('inv.s_done')), el('strong', { class: 'mono' }, `${done} · ${pct}%`), meter(pct)),
        el('div', { class: 'stat' }, el('span', { class: 'eyebrow' }, t('inv.s_progress')), el('strong', { class: 'mono' }, String(prog))),
        el('div', { class: 'stat' }, el('span', { class: 'eyebrow' }, t('inv.s_tracked')), el('strong', { class: 'mono' }, String(Object.keys(inv.status).length))));
    };

    const partRow = (it, [name, need]) => {
      const inv = store.get().inv;
      const have = (inv.parts[it.slug] && inv.parts[it.slug][name]) || 0;
      const qty = el('span', { class: `qty mono${have >= need ? ' full' : ''}` }, `${have}/${need}`);
      const set = (n) => {
        const parts = inv.parts[it.slug] || (inv.parts[it.slug] = Object.create(null));
        const v = Math.max(0, Math.min(9, n));
        if (v) parts[name] = v; else delete parts[name];
        if (!Object.keys(parts).length) delete inv.parts[it.slug];
        store.save();
        const now = (inv.parts[it.slug] && inv.parts[it.slug][name]) || 0;
        qty.textContent = `${now}/${need}`;
        qty.classList.toggle('full', now >= need);
      };
      return el('li', {},
        el('span', {}, name),
        el('button', { class: 'mini', type: 'button', 'aria-label': t('common.decrease'), onclick: () => set((((inv.parts[it.slug] || {})[name]) || 0) - 1) }, '−'),
        qty,
        el('button', { class: 'mini', type: 'button', 'aria-label': t('common.increase'), onclick: () => set((((inv.parts[it.slug] || {})[name]) || 0) + 1) }, '+'));
    };

    // "Category: detail" -> bold category + detail
    const acqRow = (line) => {
      const i = line.indexOf(':');
      return i > 0 && i < 30
        ? el('li', {}, el('strong', {}, line.slice(0, i)), line.slice(i))
        : el('li', {}, el('strong', {}, line));
    };

    const card = (it) => {
      const status = statusOf(it.slug);
      const art = el('article', { class: 'item', 'data-status': status });
      const sel = el('select', { 'aria-label': t('inv.status'), onchange: (e) => {
        const v = e.target.value;
        const inv = store.get().inv;
        if (v === 'missing') delete inv.status[it.slug]; else inv.status[it.slug] = v;
        store.save(); art.dataset.status = v; renderSummary();
        if (f.status) render();
      } }, STATUSES.map((s) => el('option', { value: s, selected: s === status }, t(`inv.status.${s}`))));
      art.append(
        el('div', { class: 'row between' }, el('h3', {}, it.name), sel),
        el('div', { class: 'badges' },
          el('span', { class: 'badge' }, t(`inv.type.${it.type}`)),
          it.mr ? el('span', { class: 'badge' }, `MR ${it.mr}`) : null,
          it.cats.map((c) => el('span', { class: `badge${c === 'Prime' ? ' prime' : ''}` }, c)),
          el('a', { class: 'badge link', href: `https://wiki.warframe.com/w/${encodeURIComponent(it.name.replace(/ /g, '_'))}`, target: '_blank', rel: 'noopener noreferrer', title: t('inv.wiki_title') }, 'Wiki ↗')),
        it.acq.length ? el('details', {}, el('summary', {}, t('inv.acq', { n: it.acq.length })), el('ul', { class: 'sources' }, it.acq.map(acqRow))) : '',
        it.parts.length ? el('details', {}, el('summary', {}, t('inv.parts', { n: it.parts.length })), el('ul', { class: 'comps' }, it.parts.map((p) => partRow(it, p)))) : '');
      return art;
    };

    const render = () => {
      const list = items.filter(matches);
      countEl.textContent = t('inv.count', { shown: Math.min(limit, list.length), n: list.length });
      listEl.replaceChildren(...list.slice(0, limit).map(card));
      moreBtn.hidden = list.length <= limit;
      moreBtn.textContent = t('inv.more', { n: list.length - limit });
      if (!list.length) listEl.replaceChildren(el('p', { class: 'muted' }, t('inv.empty')));
    };

    const lastExport = store.get().meta.lastExport;
    noteEl.textContent = lastExport ? t('inv.last_backup', { date: new Date(lastExport).toLocaleDateString() }) : t('inv.no_backup');

    const typeSel = select(t('inv.type'), [['', t('inv.all_types')], ...TYPES.map((v) => [v, t(`inv.type.${v}`)])], (v) => { f.type = v; limit = PAGE; render(); });
    const statusSel = select(t('inv.status'), [['', t('inv.any_status')], ...STATUSES.map((s) => [s, t(`inv.status.${s}`)])], (v) => { f.status = v; limit = PAGE; render(); });
    const catSel = select(t('inv.category'), [['', t('inv.all_cats')]], (v) => { f.cat = v; limit = PAGE; render(); });
    const q = el('input', { type: 'search', placeholder: t('inv.search'), 'aria-label': t('inv.search') });
    q.addEventListener('input', debounce(() => { f.q = q.value; limit = PAGE; render(); }, 150));
    moreBtn.addEventListener('click', () => { limit += PAGE; render(); });

    shell.append(
      backLink(),
      el('h1', {}, t('tool.inventory.title')),
      noteEl,
      el('div', { id: 'inv-banner' }),
      summaryEl,
      el('section', { class: 'card filters' }, q, typeSel, catSel, statusSel),
      countEl, listEl, el('div', { class: 'more' }, moreBtn),
      el('p', { class: 'muted footer-note' }, t('inv.credit'), ' ', el('a', { href: 'https://github.com/WFCD/warframe-items', target: '_blank', rel: 'noopener noreferrer' }, 'warframe-items'), '.'));
    root.replaceChildren(shell);

    loadCatalog().then((c) => {
      items = c.items; sample = c.sample;
      const cats = [...new Set(items.flatMap((i) => i.cats))].sort();
      catSel.replaceChildren(el('option', { value: '' }, t('inv.all_cats')), ...cats.map((v) => el('option', { value: v }, v)));
      if (sample) shell.querySelector('#inv-banner').replaceChildren(el('p', { class: 'alert info' }, t('inv.sample_banner')));
      renderSummary(); render();
    }).catch(() => {
      shell.querySelector('#inv-banner').replaceChildren(el('p', { class: 'alert' }, t('inv.load_failed')));
    });
    return () => {};
  },
};
