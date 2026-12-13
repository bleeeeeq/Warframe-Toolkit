'use strict';

export const $ = (id) => document.getElementById(id);

export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function debounce(fn, ms = 200) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

// Builds elements without innerHTML (no XSS risk). `onclick: fn` adds listeners,
// boolean props (checked, disabled...) are set as properties.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false && !['checked', 'disabled', 'selected', 'hidden'].includes(k)) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (['checked', 'disabled', 'selected', 'hidden'].includes(k)) node[k] = Boolean(v);
    else if (k === 'value') node.value = v;
    else node.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return node;
}

// Replaces the children of `root`, skipping null/false and flattening arrays
// (Element.replaceChildren would print "null").
export function mount(root, ...children) {
  root.replaceChildren(...children.flat(Infinity).filter((c) => c != null && c !== false));
}

// Small line icons (24x24, stroke based)
const ICONS = {
  inventory: ['M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z', 'M3 7.5 12 12l9-4.5', 'M12 12v9'],
  calendar: ['M4 5h16v15H4z', 'M4 9.5h16', 'M8 3v4', 'M16 3v4', 'm9 14.5 2 2 4-4.5'],
  shield: ['M12 3 4.5 6v5.5c0 4.4 3 7.700 7.500 9.500 4.500-1.800 7.500-5.100 7.500-9.500V6z', 'M12 8v5', 'M12 15.500v.5'],
  loop: ['M4 12a8 8 0 0 1 13.700-5.600L20 8.500', 'M20 4v4.500h-4.500', 'M20 12a8 8 0 0 1-13.700 5.600L4 15.500', 'M4 20v-4.500h4.500'],
  stats: ['M12 3 21 12l-9 9-9-9z', 'M8.500 12h7', 'M12 8.500v7'],
  back: ['M15 5l-7 7 7 7'],
  target: ['M12 4a8 8 0 1 0 .01 0', 'M12 8.5a3.5 3.5 0 1 0 .01 0', 'M12 1.500v3 M12 19.500v3 M1.500 12h3 M19.500 12h3'],
  star: ['M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 16.800l-5.200 2.800 1-5.800-4.300-4.100 5.900-.8z'],
};

export function svgIcon(name, size = 22) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.7');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ICONS[name] || []) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}
