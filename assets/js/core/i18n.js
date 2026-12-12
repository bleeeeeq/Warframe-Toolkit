'use strict';
// Tiny i18n layer. To add a language: create assets/js/i18n/<code>.js (same keys as en.js)
// and register it in LANGS below. Missing keys fall back to English.
import en from '../i18n/en.js';

const LANGS = {
  en: { label: 'English', dict: en },
};

let current = 'en';

export function languages() {
  return Object.entries(LANGS).map(([code, l]) => ({ code, label: l.label }));
}

export function resolveLang(pref) {
  if (pref && pref !== 'auto' && LANGS[pref]) return pref;
  const wanted = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'])
    .map((l) => String(l).slice(0, 2).toLowerCase());
  return wanted.find((c) => LANGS[c]) || 'en';
}

export function setLang(pref) {
  current = resolveLang(pref);
  document.documentElement.lang = current;
  return current;
}

export function currentLang() { return current; }

// t('key', {name: 'x'})  ->  replaces {name}
export function t(key, vars) {
  let s = LANGS[current].dict[key];
  if (s === undefined) s = LANGS.en.dict[key];
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  return s;
}

export function has(key) { return LANGS[current].dict[key] !== undefined || LANGS.en.dict[key] !== undefined; }

// tn('key', 3) uses 'key.one' or 'key.other'
export function tn(key, n, vars = {}) {
  return t(`${key}.${n === 1 ? 'one' : 'other'}`, { n, ...vars });
}

// Applies data-i18n / data-i18n-ph / data-i18n-aria attributes in static HTML
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.setAttribute('placeholder', t(n.dataset.i18nPh)); });
  root.querySelectorAll('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
  document.title = t('app.title');
}
