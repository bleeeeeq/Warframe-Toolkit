'use strict';
import { $, el, svgIcon, mount } from './core/dom.js';
import { t, setLang, applyStatic, languages } from './core/i18n.js';
import * as store from './core/store.js';
import { encodeCode, decodeCode } from './core/code.js';
import { timezones, effectiveTz, browserTz } from './core/time.js';
import { weekly } from './tools/weekly.js';
import { steelpath } from './tools/steelpath.js';
import { circuit } from './tools/circuit.js';
import { rivens } from './tools/rivens.js';
import { inventory } from './tools/inventory.js';
import { appraiser } from './tools/appraiser.js';
import { changelog } from './tools/changelog.js';
import { PATCHNOTES } from './data/patchnotes.js';
import { LINKS } from './data/links.js';

const TOOLS = [weekly, steelpath, circuit, rivens, appraiser, inventory];
const BY_ID = Object.fromEntries([...TOOLS, changelog].map((x) => [x.id, x]));
const app = $('app');
let cleanup = () => {};

const settings = () => store.get().settings;

// ---------------- clipboard / messages ----------------
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fallback below */ }
  try {
    const ta = el('textarea', { style: 'position:fixed;opacity:0' });
    ta.value = text; document.body.append(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (e) { return false; }
}

function setMsg(node, text, bad = false) { node.textContent = text; node.style.color = bad ? 'var(--danger)' : ''; }
const errText = (e) => (e && /^code\./.test(e.message) ? t(e.message) : t('code.corrupt'));

// ---------------- header selects ----------------
function buildSelects() {
  const lang = $('sel-lang');
  lang.replaceChildren(el('option', { value: 'auto' }, t('app.auto_browser')), ...languages().map((l) => el('option', { value: l.code }, l.label)));
  lang.value = settings().lang;
  lang.onchange = () => { settings().lang = lang.value; store.save(); setLang(lang.value); applyStatic(); buildSelects(); $('ver-link').textContent = t('changelog.link', { v: PATCHNOTES[0].version }); route(); };

  const tz = $('sel-tz');
  tz.replaceChildren(el('option', { value: 'auto' }, t('app.auto_tz', { tz: browserTz() })), ...timezones().map((z) => el('option', { value: z }, z.replace(/_/g, ' '))));
  tz.value = settings().tz;
  if (tz.value !== settings().tz) tz.value = 'auto';
  tz.onchange = () => { settings().tz = tz.value; store.save(); route(); };
}

// ---------------- hub ----------------
function renderHub() {
  const s = settings();
  const visible = TOOLS.filter((x) => !s.hidden[x.id]);
  const hidden = TOOLS.filter((x) => s.hidden[x.id]);

  const card = (x) => el('article', { class: 'tool-card' },
    el('a', { class: 'tool-main', href: `#/${x.id}` },
      el('span', { class: 'tool-icon' }, svgIcon(x.icon, 22)),
      el('h3', {}, t(`tool.${x.id}.title`)),
      el('p', { class: 'muted' }, t(`tool.${x.id}.desc`))),
    el('div', { class: 'tool-foot' },
      el('label', { class: 'check' },
        el('input', { type: 'checkbox', checked: s.defaultTool === x.id, onchange: (e) => { s.defaultTool = e.target.checked ? x.id : ''; store.save(); renderHub(); } }),
        t('hub.default')),
      el('button', { type: 'button', class: 'hide-btn', onclick: () => { s.hidden[x.id] = true; if (s.defaultTool === x.id) s.defaultTool = ''; store.save(); renderHub(); } }, t('hub.hide'))));

  mount(app, 
    el('h1', { class: 'hub-title' }, t('hub.title')),
    el('p', { class: 'muted' }, t('hub.subtitle')),
    el('div', { class: 'tools' }, visible.map(card)),
    hidden.length ? el('details', { class: 'card' }, el('summary', {}, t('hub.hidden', { n: hidden.length })),
      el('div', { class: 'row' }, hidden.map((x) => el('button', { class: 'btn ghost', type: 'button', onclick: () => { delete s.hidden[x.id]; store.save(); renderHub(); } }, `${t('hub.show')} ${t(`tool.${x.id}.title`)}`)))) : null,
    el('p', { class: 'muted small' }, t('hub.more_soon')));
}

// ---------------- router ----------------
function route() {
  cleanup();
  cleanup = () => {};
  const id = location.hash.replace(/^#\/?/, '').split('/')[0];
  window.scrollTo(0, 0);
  const tool = BY_ID[id];
  if (!tool) { renderHub(); return; }
  const out = tool.render(app, { tz: effectiveTz(settings().tz) });
  if (typeof out === 'function') cleanup = out;
}

// ---------------- export / import ----------------
const dlgExp = $('dlg-export');
const dlgImp = $('dlg-import');
let lastCode = '';

async function openExport() {
  const msg = $('exp-msg');
  $('exp-code').value = '';
  setMsg(msg, t('export.working'));
  dlgExp.showModal();
  lastCode = await encodeCode(store.toPayload());
  $('exp-code').value = lastCode;
  store.setLastExport();
  const ok = await copyText(lastCode);
  setMsg(msg, ok ? t('export.copied') : t('export.copy_failed'), !ok);
}

$('btn-export').onclick = openExport;
$('exp-copy').onclick = async () => setMsg($('exp-msg'), (await copyText(lastCode)) ? t('export.copied') : t('export.copy_failed'), false);
$('exp-download').onclick = () => {
  const a = el('a', { href: URL.createObjectURL(new Blob([lastCode], { type: 'text/plain' })), download: `warframe-toolkit-${new Date().toISOString().slice(0, 10)}.txt` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

$('btn-import').onclick = () => { $('imp-code').value = ''; $('imp-file').value = ''; setMsg($('imp-msg'), ''); dlgImp.showModal(); };
$('imp-file').onchange = async (e) => { const f = e.target.files[0]; if (f && f.size < 2e6) $('imp-code').value = await f.text(); };
$('imp-go').onclick = async () => {
  const msg = $('imp-msg');
  try {
    const payload = await decodeCode($('imp-code').value);
    if (!window.confirm(t('import.confirm'))) return;
    store.replaceFromPayload(payload);
    setMsg(msg, t('import.done'));
    route();
  } catch (e) { setMsg(msg, errText(e), true); }
};
$('imp-wipe').onclick = () => {
  if (!window.confirm(t('import.wipe_confirm'))) return;
  store.wipe(); setMsg($('imp-msg'), t('import.wiped')); route();
};

// ---------------- footer links / AI disclaimer ----------------
function setupFooter() {
  for (const [id, url] of [['lnk-feedback', LINKS.feedback], ['lnk-twitch', LINKS.twitch]]) {
    const a = $(id);
    if (/^https:\/\//.test(url)) a.href = url;
    else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.classList.add('disabled'); }
  }
  $('btn-ai').onclick = () => $('dlg-ai').showModal();
}

// ---------------- start ----------------
function start() {
  setLang(settings().lang);
  applyStatic();
  buildSelects();
  $('ver-link').textContent = t('changelog.link', { v: PATCHNOTES[0].version });
  setupFooter();
  if (!store.isStorageOk()) {
    const b = $('banner'); b.hidden = false; b.className = 'alert';
    b.textContent = t('app.no_storage');
  }
  if (!location.hash && settings().defaultTool && BY_ID[settings().defaultTool]) location.hash = `#/${settings().defaultTool}`;
  window.addEventListener('hashchange', route);
  route();
}
start();
