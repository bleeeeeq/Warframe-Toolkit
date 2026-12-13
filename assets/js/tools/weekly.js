'use strict';
import { el, mount } from '../core/dom.js';
import { t } from '../core/i18n.js';
import * as store from '../core/store.js';
import { weekNumber } from '../core/time.js';
import { backLink, resetBlock, startTicker, meter, segmented } from '../core/ui.js';
import { WEEKLY_GROUPS, PULSES_PER_WEEK } from '../data/weekly.js';

let filter = 'all';
let showHidden = false;
let notice = '';

function ensureWeek() {
  const w = store.get().weekly;
  if (w.week !== weekNumber()) { w.week = weekNumber(); w.done = Object.create(null); w.counts = Object.create(null); store.save(); }
  return w;
}

const allTasks = () => WEEKLY_GROUPS.flatMap((g) => g.tasks);
const isDone = (w, task) => (task.counter ? (w.counts[task.id] || 0) >= task.counter : Boolean(w.done[task.id]));

function pulsesUsed(w) {
  let used = 0;
  for (const task of allTasks()) {
    if (!task.pulses) continue;
    used += task.counter ? (w.counts[task.id] || 0) * task.pulses : (w.done[task.id] ? task.pulses : 0);
  }
  return used;
}

export const weekly = {
  id: 'weekly',
  icon: 'calendar',
  render(root, ctx) {
    let w = ensureWeek();
    let stopTicker = () => {};
    const tz = ctx.tz;

    const draw = () => {
      stopTicker();
      w = ensureWeek();
      const used = pulsesUsed(w);
      const free = PULSES_PER_WEEK - used;

      const groups = WEEKLY_GROUPS.map((g) => ({ id: g.id, tasks: g.tasks.map((task) => ({ ...task, name: t(`weekly.task.${task.id}.name`), desc: t(`weekly.task.${task.id}.desc`) })) }));
      groups.push({ id: 'custom', tasks: w.custom.map((c) => ({ id: c.id, name: c.name, desc: '', custom: true })) });

      const visible = (task) => showHidden || !w.hidden[task.id];
      const counted = groups.flatMap((g) => g.tasks).filter((task) => !w.hidden[task.id]);
      const doneCount = counted.filter((task) => isDone(w, task)).length;
      const hiddenCount = groups.flatMap((g) => g.tasks).filter((task) => w.hidden[task.id]).length;

      const reset = resetBlock(tz);

      const setDone = (task, on) => {
        if (on && task.pulses && used + task.pulses > PULSES_PER_WEEK) { notice = t('weekly.no_pulses', { n: free }); draw(); return; }
        notice = '';
        if (on) w.done[task.id] = true; else delete w.done[task.id];
        store.save(); draw();
      };
      const bump = (task, d) => {
        const cur = w.counts[task.id] || 0;
        if (d > 0 && task.pulses && used + task.pulses > PULSES_PER_WEEK) { notice = t('weekly.no_pulses', { n: free }); draw(); return; }
        notice = '';
        const next = Math.max(0, Math.min(task.counter, cur + d));
        if (next) w.counts[task.id] = next; else delete w.counts[task.id];
        store.save(); draw();
      };
      const markAll = (task) => {
        const cur = w.counts[task.id] || 0;
        const room = task.pulses ? Math.floor(free / task.pulses) : task.counter;
        const next = Math.min(task.counter, cur + room);
        notice = next < task.counter ? t('weekly.no_pulses', { n: free }) : '';
        if (next) w.counts[task.id] = next;
        store.save(); draw();
      };

      const row = (task) => {
        const done = isDone(w, task);
        const left = [
          el('div', { class: 'task-title' },
            el('strong', {}, task.name),
            task.pulses ? el('span', { class: 'badge' }, task.counter ? t('weekly.pulse_per_run', { n: task.pulses }) : t('weekly.pulses', { n: task.pulses })) : null,
            task.badge ? el('span', { class: 'badge' }, t(`weekly.badge.${task.badge}`)) : null,
            task.tool ? el('a', { class: 'badge link', href: `#/${task.tool}` }, t('weekly.open_tool')) : null),
          task.desc ? el('p', { class: 'muted' }, task.desc) : null,
        ];
        const controls = [];
        if (task.counter) {
          const c = w.counts[task.id] || 0;
          controls.push(
            el('button', { class: 'mini', type: 'button', 'aria-label': t('common.decrease'), disabled: c === 0, onclick: () => bump(task, -1) }, '−'),
            el('span', { class: 'qty mono' + (done ? ' full' : '') }, `${c}/${task.counter}`),
            el('button', { class: 'mini', type: 'button', 'aria-label': t('common.increase'), disabled: c >= task.counter, onclick: () => bump(task, 1) }, '+'),
            el('button', { class: 'mini txt', type: 'button', disabled: c >= task.counter, onclick: () => markAll(task) }, t('weekly.mark_done')),
          );
        }
        if (task.custom) {
          controls.push(el('button', { class: 'mini txt', type: 'button', onclick: () => { w.custom = w.custom.filter((c) => c.id !== task.id); delete w.done[task.id]; store.save(); draw(); } }, t('common.delete')));
        } else {
          const isHidden = Boolean(w.hidden[task.id]);
          controls.push(el('button', { class: 'mini txt', type: 'button', onclick: () => { if (isHidden) delete w.hidden[task.id]; else w.hidden[task.id] = true; store.save(); draw(); } }, isHidden ? t('common.show') : t('common.hide')));
        }
        return el('li', { class: `task${done ? ' is-done' : ''}${w.hidden[task.id] ? ' is-hidden' : ''}` },
          task.counter
            ? el('span', { class: `box${done ? ' on' : ''}`, 'aria-hidden': 'true' })
            : el('label', { class: 'check task-box' },
              el('input', { type: 'checkbox', checked: done, 'aria-label': task.name, onchange: (e) => setDone(task, e.target.checked) })),
          el('div', { class: 'task-main' }, left),
          el('div', { class: 'task-ctl' }, controls));
      };

      const groupCard = (g) => {
        const shown = g.tasks.filter((task) => visible(task)).filter((task) => (filter === 'all' ? true : filter === 'done' ? isDone(w, task) : !isDone(w, task)));
        if (!shown.length && g.id !== 'custom') return null;
        const active = g.tasks.filter((task) => !w.hidden[task.id]);
        const d = active.filter((task) => isDone(w, task)).length;
        return el('section', { class: 'card group' },
          el('header', {}, el('h2', {}, t(`weekly.group.${g.id}`)), el('span', { class: 'mono muted' }, `${d} / ${active.length}`)),
          g.id === 'custom' ? addForm() : null,
          el('ul', { class: 'tasks' }, shown.map(row)));
      };

      const addForm = () => {
        const input = el('input', { type: 'text', maxlength: '60', placeholder: t('weekly.custom_ph'), 'aria-label': t('weekly.custom_ph') });
        const add = () => {
          const name = input.value.trim().replace(/[<>]/g, '');
          if (!name || w.custom.length >= 50) return;
          w.custom.push({ id: `c${Date.now().toString(36)}`, name });
          store.save(); draw();
        };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        return el('div', { class: 'row add-task' }, input, el('button', { class: 'btn ghost', type: 'button', onclick: add }, t('weekly.custom_add')));
      };

      mount(root, 
        backLink(),
        el('section', { class: 'hero' },
          el('div', { class: 'hero-main' },
            el('h1', {}, t('tool.weekly.title')),
            el('p', { class: 'muted' }, t('weekly.intro')),
            el('div', { class: 'progress-line' }, el('strong', {}, t('weekly.completed', { done: doneCount, total: counted.length })), meter(counted.length ? (doneCount / counted.length) * 100 : 0)),
            el('p', { class: 'muted small' }, t('weekly.reset_note'))),
          reset.node),
        el('div', { class: 'toolbar' },
          segmented([{ value: 'all', label: t('weekly.f.all') }, { value: 'todo', label: t('weekly.f.todo') }, { value: 'done', label: t('weekly.f.done') }], filter, (v) => { filter = v; draw(); }),
          el('div', { class: 'row tight' },
            hiddenCount ? el('button', { class: 'btn ghost', type: 'button', onclick: () => { showHidden = !showHidden; draw(); } }, showHidden ? t('weekly.hide_hidden') : t('weekly.show_hidden', { n: hiddenCount })) : null,
            el('button', { class: 'btn ghost', type: 'button', onclick: () => { w.done = Object.create(null); w.counts = Object.create(null); notice = ''; store.save(); draw(); } }, t('weekly.clear')))),
        el('section', { class: `card pulses${free === 0 ? ' empty' : ''}` },
          el('header', {}, el('h2', {}, t('weekly.pulses_title')), el('span', { class: 'mono' }, `${used} / ${PULSES_PER_WEEK}`)),
          el('p', { class: 'muted' }, t('weekly.pulses_desc', { n: PULSES_PER_WEEK })),
          notice ? el('p', { class: 'alert', role: 'status' }, notice) : null),
        ...groups.map(groupCard),
      );
      stopTicker = startTicker(reset.tick, draw);
    };

    draw();
    return () => stopTicker();
  },
};
