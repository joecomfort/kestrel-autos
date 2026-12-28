// Shared by Kestrel Manager, the buyer's page and the owner's page
// The web app address of the Apps Script behind this website. It must end in /exec.
const API_URL = location.hostname === 'localhost' ? '/api' : 'https://script.google.com/macros/s/AKfycbxq1tlm9O-U5JRn62cdWzN4vvDYEWlfnS71M8I7tF-JaPD2nHynAhq37b2TXfpZPZoL1g/exec';

const $ = id => document.getElementById(id);
const naira = n => { const v = Math.round(Number(n || 0)); return (v < 0 ? '- ' : '') + '₦' + Math.abs(v).toLocaleString('en-NG'); };
const el = (tag, props = {}, ...kids) => {
  const { attrs, ...rest } = props, e = Object.assign(document.createElement(tag), rest);
  for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
  e.append(...kids.flat(3).filter(k => k !== null && k !== undefined && k !== '' && k !== false));
  return e;
};
const store = {
  get(k, or) { try { return JSON.parse(localStorage.getItem('kestrel_' + k)) ?? or; } catch (e) { return or; } },
  set(k, v) { try { localStorage.setItem('kestrel_' + k, JSON.stringify(v)); } catch (e) { /* private browsing: works without saving */ } },
};
const nowMinute = () => Math.floor(Date.now() / 60000) + 60; // Minutes on a Lagos clock, counted from 1970
const say = (day, o) => new Date(day * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
const clock = m => { const h = Math.floor(m % 1440 / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
const when = m => say(Math.floor(m / 1440), { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + clock(m);
/** A time limit in plain words: midnight reads as the end of the day before. */
const until = m => m % 1440 === 0 || m % 1440 === 1439 ? 'the end of ' + say(Math.floor((m - 1) / 1440), { weekday: 'long', day: 'numeric', month: 'long' }) : when(m);
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const digits = v => { const d = String(v).replace(/\D/g, ''); return d ? Number(d) : ''; };

const M = 1e6, inMillions = n => (n / M).toFixed(n % M ? 1 : 0) + 'm';
const PAINT = { black: '#2B2E35', white: '#F7F8FA', silver: '#B4BAC3', grey: '#7F8792', gray: '#7F8792', blue: '#3C64A8', red: '#B3282D', gold: '#B99B5C', brown: '#6E4E3A', green: '#3D6B4D' };
/** The car from the front, with one or two short words written on the windscreen. */
function front(c, words) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  const add = (tag, at, words) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); if (words) e.textContent = words; svg.append(e); };
  const tall = /SUV|Bus|Pickup/.test(c.body), top = tall ? 6 : 22, paint = PAINT[c.colour.toLowerCase()] || '#8A93A3', edge = '#1A2242';
  svg.setAttribute('viewBox', '0 0 200 164'); svg.setAttribute('class', 'front'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Drawing of a ' + c.colour.toLowerCase() + ' ' + (tall ? 'SUV' : 'car') + ' with ' + words.join(' ') + ' written on the windscreen');
  [24, 150].forEach(x => add('rect', { x, y: 128, width: 26, height: 30, rx: 5, fill: '#14182A' }));
  add('path', { d: `M52 ${top}h96q9 0 12 8l20 ${80 - top}H20l20-${80 - top}q3-8 12-8z`, fill: paint, stroke: edge, 'stroke-width': 2.5 });
  [[4, 1], [196, -1]].forEach(([x, k]) => add('path', { d: `M${x} 70h${14 * k}q${6 * k} 0 ${6 * k} 6v8h${-20 * k}q${-3 * k}-9 0-14z`, fill: paint, stroke: edge, 'stroke-width': 2.5 }));
  add('path', { d: `M54 ${top + 7}h92q5 0 7 5l16 ${70 - top}H31l16-${70 - top}q2-5 7-5z`, fill: '#1F2C63' }); // The windscreen
  add('path', { d: 'M20 86h160q12 6 12 22v22q0 10-10 10H18q-10 0-10-10v-22q0-16 12-22z', fill: paint, stroke: edge, 'stroke-width': 2.5 });
  [16, 152].forEach(x => add('rect', { x, y: 104, width: 32, height: 13, rx: 6, fill: '#FFFBE3', stroke: edge, 'stroke-width': 2 }));
  add('rect', { x: 62, y: 103, width: 76, height: tall ? 20 : 15, rx: 4, fill: '#14182A' });
  add('rect', { x: 78, y: 127, width: 44, height: 10, rx: 2, fill: '#fff', stroke: edge, 'stroke-width': 1.5 });
  const mid = (top + 7 + 82) / 2, size = w => Math.min(34, 190 / w.length);
  if (words.length > 1) { add('text', { x: 100, y: mid - 3, 'font-size': Math.min(21, size(words[0])) }, words[0]); add('text', { x: 100, y: mid + 23, 'font-size': Math.min(30, size(words[1])) }, words[1]); }
  else add('text', { x: 100, y: mid + 11, 'font-size': size(words[0]) }, words[0]);
  return svg;
}

async function api(action, ...args) {
  let res;
  try {
    // Plain text avoids a browser check that Apps Script cannot answer
    res = await fetch(API_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, args }) });
    res = await res.json();
  } catch (e) { throw new Error('No answer came back. Check your network and try again.'); }
  if (!res.ok) throw Object.assign(new Error(res.error), { refresh: res.refresh });
  return res.result;
}
const day = d => d === '' || d === undefined ? '' : say(d, { day: 'numeric', month: 'short', year: 'numeric' });
const rows = list => el('dl', { className: 'rows' }, list.filter(r => r && r[1] !== '' && r[1] !== undefined).map(([k, v, cls]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v, className: (cls || '') + (/^(- )?₦[\d,]+$/.test(v) ? ' sumcell' : '') }))));
const field = (label, props, hint) => { const i = el(props.rows ? 'textarea' : 'input', { className: 'in', ...props }); return [i, el('label', { className: 'f' }, label, hint ? el('small', { textContent: ' ' + hint }) : null, i)]; };
const amount = (label, value, required, hint) => field(label, { inputMode: 'numeric', value: value ? naira(value) : '', required: !!required, placeholder: '₦', oninput() { const d = digits(this.value); this.value = d ? naira(d) : ''; } }, hint);
/** Runs work() when the form is sent, and keeps what was typed if it fails. */
function form(button, work, ...kids) {
  const error = el('p', { className: 'err', attrs: { role: 'alert' } }), go = el('button', { className: 'main', type: 'submit', textContent: button });
  return el('form', { async onsubmit(e) {
    e.preventDefault(); if (go.disabled) return;
    error.textContent = ''; go.disabled = true; go.textContent = 'Saving…';
    try { await work(); } catch (x) { error.textContent = x.message; if (x.wrongPin) this.dispatchEvent(new Event('wrongpin')); }
    go.disabled = false; go.textContent = button;
  } }, ...kids, error, go);
}
