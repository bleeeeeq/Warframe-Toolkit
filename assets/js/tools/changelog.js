'use strict';
import { el, mount } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { backLink } from '../core/ui.js';
import { PATCHNOTES } from '../data/patchnotes.js';

// Not a hub tool: reached from the footer link (#/changelog).
export const changelog = {
  id: 'changelog',
  render(root) {
    mount(root,
      backLink(),
      el('h1', {}, t('changelog.title')),
      el('p', { class: 'muted' }, t('changelog.intro')),
      PATCHNOTES.map((r, i) => el('article', { class: `card patch${i === 0 ? ' latest' : ''}` },
        el('div', { class: 'row between' },
          el('h2', {}, `v${r.version}`, r.title ? ` · ${r.title}` : ''),
          el('span', { class: 'muted small mono' }, r.date)),
        el('ul', { class: 'patch-list' }, r.changes.map((c) => el('li', {},
          el('span', { class: `tag ${c.type}` }, t(`changelog.${c.type}`)), ' ', c.text))))));
  },
};
