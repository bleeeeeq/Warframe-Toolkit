'use strict';
import { el, mount } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { backLink } from '../core/ui.js';
import { LINKS } from '../data/links.js';

// This tool only points to an external community site. Nothing is graded here.
export const appraiser = {
  id: 'appraiser',
  icon: 'target',
  render(root) {
    mount(root,
      backLink(),
      el('h1', {}, t('tool.appraiser.title')),
      el('p', { class: 'muted' }, t('appr.intro')),
      el('aside', { class: 'card ext-card' },
        el('div', {},
          el('h2', {}, t('appr.ext_title')),
          el('p', { class: 'muted small' }, t('appr.ext_text')),
          el('p', { class: 'muted small' }, t('appr.ext_note'))),
        el('a', { class: 'btn ghost gold', href: LINKS.appraiser, target: '_blank', rel: 'noopener noreferrer' }, t('appr.ext_btn'))));
  },
};
