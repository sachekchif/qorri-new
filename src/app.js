import { receiptData, receiptHtml, downloadReceipt } from './receipt.js';
/* Qorri app: shared helpers + views + boot. Prototype data is made up. */
/* Qorri design samples – THROWAWAY PROTOTYPE. All data is made up. */

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RATE = 1522.5, FEE = 0.018136;
const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtN = n => '₦' + nf.format(n);
const fmtC = n => '¥' + nf.format(n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hhmm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const gl3d = () => (typeof Scene3D !== 'undefined' ? Scene3D : { setSkin() {}, setMode() {}, setProgress() {}, pulse() {}, burst() {} });

function quoteFor(cny) {
  const ngn = cny * RATE, fee = Math.round(ngn * FEE * 100) / 100;
  return { rate: RATE, ngn, fee, total: Math.round((ngn + fee) * 100) / 100 };
}
function maskId(id) {
  if (!id) return '';
  if (id.includes('@')) { const [a, d] = id.split('@'); return a[0] + '•••••' + '@' + d; }
  const dg = id.replace(/\D/g, ''); return dg.length > 5 ? dg.slice(0, 3) + ' •••• ' + dg.slice(-2) : id;
}
function tween(el, from, to, fmt, ms = 420) {
  if (!el) return;
  if (REDUCED || from === to) { (el.value !== undefined ? el.value = fmt(to) : el.textContent = fmt(to)); return; }
  const t0 = performance.now(); cancelAnimationFrame(el._raf);
  el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
  const step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); const v = fmt(from + (to - from) * e); el.value !== undefined ? el.value = v : el.textContent = v; if (k < 1) el._raf = requestAnimationFrame(step); };
  el._raf = requestAnimationFrame(step);
}
/* animated headline: every letter rises in turn */
function splitText(html) {
  let n = 0;
  return html.split('<br>').map(line => line.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="ch" style="--i:${n++}">${esc(c)}</span>`).join('')}</span>`).join(' ')).join('<br>');
}

/* currency flags, drawn as inline SVG */
const star = (cx, cy, r, rot = -90) => Array.from({ length: 10 }, (_, k) => { const a = (rot + k * 36) * Math.PI / 180, rr = k % 2 ? r * .382 : r; return (cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2); }).join(' ');
function flag(c) {
  if (c === 'ng') return '<span class="flag" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><rect width="8" height="24" fill="#008751"/><rect x="16" width="8" height="24" fill="#008751"/></svg></span>';
  return `<span class="flag" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#de2910"/><polygon fill="#ffde00" points="${star(6.5, 7, 4)}"/><polygon fill="#ffde00" points="${star(12.5, 2.6, 1.3, -70)}"/><polygon fill="#ffde00" points="${star(14.6, 5.2, 1.3, -40)}"/><polygon fill="#ffde00" points="${star(14.6, 8.6, 1.3, -10)}"/><polygon fill="#ffde00" points="${star(12.5, 11.2, 1.3, 20)}"/></svg></span>`;
}

const ICON = {
  x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V6a2 2 0 012-2h9"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="3"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
  mail: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  upload: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 16v2a2 2 0 002 2h10a2 2 0 002-2v-2"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  warn: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l9 16H3L12 4z"/><path d="M12 10v4M12 17h.01"/></svg>',
  logo: '<svg viewBox="0 0 32 32" width="26" height="26" fill="none"><circle cx="14" cy="14" r="8" stroke="currentColor" stroke-width="3.4"/><path d="M22 7v19c0 1.6 1 2.4 3 2.4" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>',
};
ICON.download = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>';
ICON.back = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
ICON.refresh = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/></svg>';
const TIER_ICO = ["<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><defs><linearGradient id=\"c1\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#d4e1ff\"/><stop offset=\"1\" stop-color=\"#86a8ff\"/></linearGradient><linearGradient id=\"c2\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#5a85ff\"/><stop offset=\"1\" stop-color=\"#1d4ff0\"/></linearGradient><linearGradient id=\"c3\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#1d4ff0\"/><stop offset=\"1\" stop-color=\"#0b2790\"/></linearGradient></defs><ellipse cx=\"32\" cy=\"58\" rx=\"19\" ry=\"3.4\" fill=\"#0b2790\" opacity=\".22\"/><path d=\"M10 21L32 33V58L10 46z\" fill=\"url(#c2)\"/><path d=\"M54 21L32 33V58L54 46z\" fill=\"url(#c3)\"/><path d=\"M32 9L54 21L32 33L10 21z\" fill=\"url(#c1)\"/><path d=\"M32 9L54 21L32 33L10 21zM10 21V46L32 58L54 46V21M32 33V58\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".45\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/><path d=\"M16 22.5L32 12.5\" stroke=\"#fff\" stroke-opacity=\".8\" stroke-width=\"2\" stroke-linecap=\"round\"/><circle cx=\"21\" cy=\"40\" r=\"3.2\" fill=\"#fff\" opacity=\".9\"/></svg>","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><defs><linearGradient id=\"s1\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7aa0ff\"/><stop offset=\"1\" stop-color=\"#1d4ff0\"/></linearGradient><linearGradient id=\"s2\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b4c9ff\"/><stop offset=\"1\" stop-color=\"#4f7dff\"/></linearGradient></defs><ellipse cx=\"32\" cy=\"60\" rx=\"16\" ry=\"3\" fill=\"#0b2790\" opacity=\".22\"/><path d=\"M32 6L53 13.5V31C53 44.5 44 53.5 32 59C20 53.5 11 44.5 11 31V13.5z\" fill=\"#0b2790\" transform=\"translate(0 3.5)\"/><path d=\"M32 6L53 13.5V31C53 44.5 44 53.5 32 59C20 53.5 11 44.5 11 31V13.5z\" fill=\"url(#s1)\"/><path d=\"M32 12L47 17.3V31C47 41 40.5 48 32 52.5C23.5 48 17 41 17 31V17.3z\" fill=\"url(#s2)\" opacity=\".55\"/><path d=\"M11 13.5L32 6V30C27 28 20 24 11 31z\" fill=\"#fff\" opacity=\".2\"/><path d=\"M22.5 31.5l7 7 13-14\" fill=\"none\" stroke=\"#0b2790\" stroke-opacity=\".45\" stroke-width=\"5.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" transform=\"translate(0 2)\"/><path d=\"M22.5 31.5l7 7 13-14\" fill=\"none\" stroke=\"#fff\" stroke-width=\"5.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><defs><linearGradient id=\"m1\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7aa0ff\"/><stop offset=\"1\" stop-color=\"#1d4ff0\"/></linearGradient><linearGradient id=\"m2\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e9f0ff\"/><stop offset=\"1\" stop-color=\"#9db8ff\"/></linearGradient></defs><path d=\"M17 4h12l8 24-9 4z\" fill=\"#1d4ff0\"/><path d=\"M47 4H35l-8 24 9 4z\" fill=\"#0b2790\"/><circle cx=\"32\" cy=\"43.5\" r=\"17\" fill=\"#0b2790\"/><circle cx=\"32\" cy=\"40\" r=\"17\" fill=\"url(#m1)\"/><circle cx=\"32\" cy=\"40\" r=\"12.5\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"1.6\"/><polygon points=\"32.0,31.6 34.3,37.4 40.6,37.8 35.7,41.8 37.3,47.9 32.0,44.5 26.7,47.9 28.3,41.8 23.4,37.8 29.7,37.4\" fill=\"#0b2790\" opacity=\".35\" transform=\"translate(0 1.6)\"/><polygon points=\"32.0,31.0 34.3,36.8 40.6,37.2 35.7,41.2 37.3,47.3 32.0,43.9 26.7,47.3 28.3,41.2 23.4,37.2 29.7,36.8\" fill=\"url(#m2)\"/><path d=\"M19 33a14 14 0 0 1 11-9\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".7\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><defs><linearGradient id=\"k1\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#8fb0ff\"/><stop offset=\"1\" stop-color=\"#1d4ff0\"/></linearGradient><linearGradient id=\"k2\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4f7dff\"/><stop offset=\"1\" stop-color=\"#0b2790\"/></linearGradient></defs><ellipse cx=\"32\" cy=\"60\" rx=\"20\" ry=\"3\" fill=\"#0b2790\" opacity=\".22\"/><path d=\"M8 20L21 32L32 12L43 32L56 20L51 48H13z\" fill=\"#0b2790\" transform=\"translate(0 4.5)\"/><path d=\"M8 20L21 32L32 12L43 32L56 20L51 48H13z\" fill=\"url(#k1)\"/><path d=\"M8 20L21 32L32 12L32 48H13z\" fill=\"#fff\" opacity=\".18\"/><rect x=\"12\" y=\"45\" width=\"40\" height=\"9\" rx=\"3\" fill=\"url(#k2)\"/><rect x=\"12\" y=\"45\" width=\"40\" height=\"3\" rx=\"1.5\" fill=\"#fff\" opacity=\".35\"/><circle cx=\"8\" cy=\"18\" r=\"4.2\" fill=\"#fff\"/><circle cx=\"32\" cy=\"10\" r=\"4.8\" fill=\"#fff\"/><circle cx=\"56\" cy=\"18\" r=\"4.2\" fill=\"#fff\"/><circle cx=\"32\" cy=\"31\" r=\"3.2\" fill=\"#fff\" opacity=\".9\"/></svg>"];
const ALI = "<svg class=\"brand-ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect width=\"24\" height=\"24\" rx=\"6.5\" fill=\"#1677ff\"/><text x=\"12\" y=\"17.6\" text-anchor=\"middle\" font-size=\"15.5\" font-weight=\"700\" fill=\"#fff\" font-family=\"'Microsoft YaHei','Noto Sans SC','PingFang SC',sans-serif\">支</text></svg>";
const aliChip = (cls = '') => `<span class="chip brand ${cls}">${ALI}Alipay</span>`;

/* ---------- model ---------- */
const TIERS = [
  { name: 'Starter',  text: '¥5 per order · ¥5 per day', day: 5,        how: 'Where everyone begins', time: '' },
  { name: 'Basic',    text: '¥50 per day',                day: 50,       how: 'Verify your BVN', time: 'About 1 minute' },
  { name: 'Standard', text: '¥500 per day',               day: 500,      how: 'Upload one government ID', time: 'Reviewed within 12 hours' },
  { name: 'Full',     text: 'No limit',                   day: Infinity, how: 'Government ID and proof of address', time: 'Reviewed within 12 hours' },
];
const mkOrder = (ref, cny, date, stage) => ({ ref, cny, ...quoteFor(cny), date, stage, rec: { name: 'Li Wei', id: 'l•••••@example.com' } });
const S = {};
function resetState() {
  Object.assign(S, {
    skin: S.skin || 'stage', view: 'signin', signedIn: false, email: '',
    cny: 5, tier: 0, review: null, usedToday: 0,
    rec: { id: '', name: '', file: null, qr: 'none' }, re: '', attest: false,
    order: null, focus: null, prevStep: 1, support: [],
    hist: [mkOrder('QR-47102', 4, '12 Dec, 18:04', 'delivered'), mkOrder('QR-46877', 5, '8 Dec, 09:31', 'delivered'), mkOrder('QR-46990', 5, '14 Dec, 20:52', 'expired')],
  });
  (S.timers || []).forEach(clearTimeout); S.timers = [];
}
function limitState() {
  const t = TIERS[S.tier];
  if (t.day === Infinity) return { max: Infinity, left: Infinity };
  const left = Math.max(0, t.day - S.usedToday);
  return { max: S.tier === 0 ? Math.min(5, left) : left, left };
}

/* ---------- overlays, toasts, button morph ---------- */
let overlays = [];
function overlay(kind, { title, sub = '', html, bind }) {
  const wrap = document.createElement('div');
  wrap.className = 'ov ov-' + kind;
  wrap.innerHTML = `<div class="backdrop"></div><div class="panel ${kind}" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
    <header class="ov-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="icon-btn" data-close aria-label="Close">${ICON.x}</button></header>
    <div class="ov-body">${html}</div></div>`;
  document.body.appendChild(wrap);
  const prev = document.activeElement;
  const api = {
    el: wrap, body: $('.ov-body', wrap),
    close() { if (api.closed) return; api.closed = true; overlays = overlays.filter(x => x !== api); wrap.classList.add('closing'); setTimeout(() => { wrap.remove(); prev && prev.focus && prev.focus(); }, REDUCED ? 0 : 230); },
    set(h) { api.body.innerHTML = h; },
  };
  wrap.addEventListener('click', e => { if (e.target.classList.contains('backdrop') || e.target.closest('[data-close]')) api.close(); });
  overlays.push(api);
  requestAnimationFrame(() => { wrap.classList.add('open'); const p = $('.panel', wrap); p && p.focus({ preventScroll: true }); });
  bind && bind(api);
  return api;
}
const drawer = o => overlay('drawer', o);
const modal = o => overlay('modal', o);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlays.length) overlays[overlays.length - 1].close(); });

function toast(msg, kind = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.innerHTML = `<span class="ti">${kind === 'ok' ? ICON.check : ICON.info}</span><span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 320); }, 2800);
}

async function morph(btn, ms = 900) {
  gl3d().pulse(1.4);
  btn.dataset.label = btn.innerHTML;
  btn.style.width = btn.offsetWidth + 'px'; btn.disabled = true;
  await sleep(20);
  btn.classList.add('is-loading'); btn.style.width = btn.offsetHeight + 'px';
  btn.innerHTML = '<span class="spin"></span>';
  await sleep(ms);
  btn.classList.remove('is-loading'); btn.classList.add('is-done'); btn.innerHTML = ICON.check;
  await sleep(520);
}
function unmorph(btn) { btn.classList.remove('is-loading', 'is-done'); btn.style.width = ''; btn.innerHTML = btn.dataset.label || btn.innerHTML; btn.disabled = false; }

function pixels(loading) {
  const on = new Set(['1,3', '2,4', '3,5', '4,4', '5,3', '6,2', '7,1']); let h = '';
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
    const d = Math.hypot(c - 4, r - 3);
    h += `<i class="${on.has(c + ',' + r) ? 'on' : 'bg'}" style="--d:${Math.round(d * 75)}ms;--o:${Math.max(.05, .28 - d * .05).toFixed(2)}"></i>`;
  }
  return `<div class="pixels${loading ? ' loading' : ''}" aria-hidden="true">${h}</div>`;
}
function lagosLeft() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const g = t => +p.find(x => x.type === t).value;
  const left = 86400 - (g('hour') * 3600 + g('minute') * 60 + g('second'));
  return `${Math.floor(left / 3600)}h ${Math.floor(left % 3600 / 60)}m`;
}

/* ---------- shells (one per option) ---------- */
const FLOW = ['signin', 'quote', 'recipient', 'review', 'pay', 'status'];
const ORDER = ['signin', 'quote', 'recipient', 'review', 'pay', 'status', 'limits', 'history', 'support'];
const kindOf = v => FLOW.includes(v) ? 'flow' : 'page';
let mountedKey = '', disposers = [], busy = false;
const onLeave = fn => disposers.push(fn);
const layoutKey = () => S.skin + (S.skin === 'orbit' ? '' : '-' + kindOf(S.view));

const inviteTag = (cls = '') => `<span class="tag ${cls}"><i class="m3"><svg class="mail3d" viewBox="0 0 44 36" aria-hidden="true"><defs><linearGradient id="mB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c3d3ff"/></linearGradient><linearGradient id="mF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7aa0ff"/><stop offset="1" stop-color="#1d4ff0"/></linearGradient><linearGradient id="mS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8efff"/><stop offset="1" stop-color="#9db8ff"/></linearGradient></defs><path d="M3 11Q22 5 41 12L41 30Q22 36 3 29Z" fill="#0c2a9a"/><path d="M3 8.5Q22 2.5 41 9.5L41 27.5Q22 33.5 3 26.5Z" fill="url(#mB)"/><path d="M3 26.5L16 15 8.5 21.5z" fill="url(#mS)"/><path d="M41 27.5L28 15.5 35.5 22z" fill="url(#mS)"/><path d="M3 9.5Q3 8.6 3.6 8.5Q22 2.5 41 9.5Q41 10.5 40.4 11L23.3 22.4Q22 23.2 20.7 22.4L3.6 11Q3 10.5 3 9.5z" fill="url(#mF)"/><path d="M6 8.2Q22 3.8 38 8.8" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg></i>Invite only</span>`;
const NAVI = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NAVON = d => `<svg class="on" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${d}</svg>`;
const HAND = (d, w = 2) => `<path d="${d}" fill="none" stroke="var(--ih,#fff)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const NAVSOLID = {
  quote: NAVON('<path d="M1.95 9.32c-.52-.17-.53-.46.01-.63L21.04 2.32c.53-.18.83.12.68.64l-5.45 19.08c-.15.53-.46.55-.68.05L12 14l6-8-8 6-8.05-2.69z"/>'),
  history: NAVON('<circle cx="12" cy="12" r="10"/>' + HAND('M12 6.8V12l3.6 2.1')),
  limits: NAVON('<path d="M12 3a10 10 0 0 0-8.6 15.1 1.6 1.6 0 0 0 1.4.9h14.4a1.6 1.6 0 0 0 1.4-.9A10 10 0 0 0 12 3z"/>' + HAND('M12 14.2l3.5-4.6', 2.2) + '<circle cx="12" cy="14.2" r="1.6" fill="var(--ih,#fff)"/>'),
  support: NAVON('<path d="M5 3h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7.6L7 20.6a.6.6 0 0 1-1-.5V17H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>' + HAND('M8 8.6h8M8 12h5')),
};
const NAVICO = { quote: NAVI('<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/>'), history: NAVI('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'), limits: NAVI('<path d="M4.5 18a8.5 8.5 0 1 1 15 0"/><path d="M12 14l3.8-4.6"/><circle cx="12" cy="14" r="1.2"/>'), support: NAVI('<path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/><path d="M8.5 10h7"/>') };
function topbar() {
  const nav = S.signedIn ? `<nav aria-label="Main">${[['quote', 'Send'], ['history', 'History'], ['limits', 'Limits'], ['support', 'Support']].map(([v, t]) => `<button class="navbtn" data-go="${v}" data-nav="${v}" aria-label="${t}">${NAVICO[v]}${NAVSOLID[v]}<span>${t}</span></button>`).join('')}</nav>` : '';
  return `<header class="topbar"><button class="logo" data-go="${S.signedIn ? 'quote' : 'signin'}" aria-label="Qorri home">${ICON.logo}<span>qorri</span></button>${nav}<span class="badge">Design sample · made-up data</span></header>`;
}
function shell() {
  const kind = kindOf(S.view);
  if (S.skin === 'orbit') return `<div class="shell orbit">${topbar()}<main class="orbit-main"><h2 class="orbit-title t1" id="otitle" aria-live="polite"></h2><div class="card ${kind === 'page' ? 'wide' : ''}" id="card"><div id="slot"></div></div><h2 class="orbit-title t2" id="otitle2" aria-hidden="true"></h2></main></div>`;
  if (S.skin === 'stage') return `<div class="shell stage ${kind}">${topbar()}<section class="stage-art"><div class="art-band"><video class="art-video" src="/stage-ref.mp4" autoplay muted loop playsinline preload="auto"></video></div><div class="art-copy"><h2 id="art-h"></h2><p id="art-p"></p></div></section><section class="stage-panel"><div class="panel-inner"><div id="slot"></div></div></section></div>`;
  if (kind === 'flow') return `<div class="shell desk flow">${topbar()}<main class="desk-main"><section class="desk-left" id="side"><div id="chart"></div></section><section class="desk-card"><div id="slot"></div></section></main></div>`;
  return `<div class="shell desk page">${topbar()}<main class="desk-main single"><section class="desk-card wide"><div id="slot"></div></section></main></div>`;
}

const ART = {
  signin: ['Private transfers,<br>Lagos to Guangzhou.', 'Invited customers only, while we’re in pilot.'],
  quote: ['Tell us what<br>they receive.', 'We show the exact naira before you commit to anything.'],
  recipient: ['Who is<br>receiving?', 'Alipay details, exactly as they appear.'],
  review: ['Check it<br>twice.', 'Yuan sent to the wrong account usually can’t be recovered.'],
  pay: ['One transfer.<br>We handle the rest.', 'Your rate is held while the timer runs.'],
  status: ['On its way.', 'Every step, as it happens.'],
  limits: ['Your limit,<br>in plain sight.', 'See what you can send and what unlocks next.'],
  history: ['Every transfer,<br>one place.', 'Open any order to see where it stands.'],
  support: ['A human reads<br>every message.', 'Replies come by email. No bots, no ticket maze.'],
};
const ORB = { signin: 'Welcome in.', quote: 'Naira in.<br>Yuan out.', recipient: 'Who gets<br>the yuan?', review: 'Check it<br>twice.', pay: 'One transfer.<br>That’s it.', status: 'On its way.', limits: 'Your limit.', history: 'Your transfers.', support: 'Ask us<br>anything.' };
const PROGRESS = { signin: 0, quote: .08, recipient: .3, review: .52, pay: .74, status: .9, limits: .45, history: .55, support: .6 };
function updateSide() {
  const delivered = S.view === 'status' && S.focus && S.focus.stage === 'delivered';
  const key = S.view + (S.view === 'status' && S.focus ? S.focus.stage : '');
  if (S.skin === 'orbit') {
    const el = $('#otitle');
    if (el && el.dataset.k !== key) { el.dataset.k = key; const [a, b] = (delivered ? 'Delivered.' : ORB[S.view]).split('<br>'); el.innerHTML = splitText(a); const t2 = $('#otitle2'); if (t2) t2.innerHTML = b ? splitText(b) : ''; }
    const gg = gl3d(); gg.setMode && gg.setMode(S.view === 'signin' ? 0 : 1);
  }
  if (S.skin === 'stage') {
    const hh = $('#art-h'), pp = $('#art-p');
    if (hh && hh.dataset.k !== key) {
      hh.dataset.k = key;
      const [h, p] = delivered ? ['Delivered.', 'The yuan has reached the recipient’s Alipay.'] : ART[S.view];
      hh.innerHTML = splitText(h); pp.textContent = p; pp.classList.remove('swap'); void pp.offsetWidth; pp.classList.add('swap');
    }
  }
  let pr = PROGRESS[S.view]; if (S.view === 'status' && S.focus) pr = { awaiting: .78, checking: .82, sending: .92, delivered: 1, expired: .4 }[S.focus.stage] ?? .9;
  gl3d().setProgress(pr);
  if (S.skin === 'desk' && $('#chart') && window.deskChart) window.deskChart();
}

/* ---------- mount, render, navigate ---------- */
const VIEWS = {};
function mount(dir) {
  $('#app').innerHTML = shell();
  mountedKey = layoutKey();
  renderView(dir);
}
function renderView(dir) {
  disposers.forEach(f => f()); disposers = [];
  document.documentElement.dataset.kind = kindOf(S.view); document.documentElement.dataset.view = S.view;
  const slot = $('#slot'), v = VIEWS[S.view];
  slot.innerHTML = `<div class="view ${dir ? 'in-' + dir : 'in-fade'}" data-view="${S.view}">${v.html()}</div>`;
  v.bind && v.bind(slot.firstElementChild);
  updateSide(); updateNav();
  const c = $('#card'); if (c) c.classList.toggle('wide', kindOf(S.view) === 'page'); if (c) c.classList.toggle('calc', S.view === 'quote');
  window.scrollTo({ top: 0 }); $$('.stage-panel').forEach(p => p.scrollTo && p.scrollTo({ top: 0 }));
}
function updateNav() {
  const key = FLOW.includes(S.view) ? 'quote' : S.view;
  $$('[data-nav]').forEach(b => b.toggleAttribute('aria-current', b.dataset.nav === key));
}
async function go(view) {
  if (busy || view === S.view) return;
  busy = true; gl3d().pulse(.9);
  const dir = ORDER.indexOf(view) >= ORDER.indexOf(S.view) ? 'fwd' : 'back';
  const cur = $('#slot .view');
  if (cur && !REDUCED) { cur.classList.add('out-' + dir); await sleep(170); }
  S.view = view;
  if (layoutKey() !== mountedKey) mount(dir); else renderView(dir);
  busy = false;
}
function setSkin(k) {
  if (!['orbit', 'stage', 'desk'].includes(k) || (k === S.skin && mountedKey)) return;
  const apply = () => { S.skin = k; document.documentElement.dataset.skin = k; gl3d().setSkin(k); mount(); updateSwitcher(); try { history.replaceState(null, '', '#' + k); } catch (e) {} };
  if (document.startViewTransition && !REDUCED) document.startViewTransition(apply); else apply();
}
function updateSwitcher() {
  const sw = $('#switcher'), b = $(`[data-skin="${S.skin}"]`, sw), ind = $('.ind', sw);
  $$('[data-skin]', sw).forEach(x => x.setAttribute('aria-selected', x === b));
  ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`;
}


/* Views for the Qorri samples. Shared by all three options. */

const FL = ['quote', 'recipient', 'review', 'pay'], FLN = ['Quote', 'Recipient', 'Review', 'Pay'];
const stepper = n => `<div class="stephead">${n > 1 ? `<button class="backbtn" data-go="${FL[n - 2]}" aria-label="Back to ${FLN[n - 2]}">${ICON.back}<span>Back</span></button>` : '<span class="backbtn ghost"></span>'}<span class="stepcount"><b>Step ${n} of 4</b> · ${FLN[n - 1]}</span></div><div class="segs" aria-hidden="true">${FL.map((_, i) => `<i class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}"></i>`).join('')}</div>`;
function animStepper(r, n) { S.prevStep = n; }
const validId = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^\+?\d[\d\s-]{6,}$/.test(v);
const chipFor = st => ({ awaiting: ['info', 'Awaiting payment'], checking: ['info', 'Checking transfer'], sending: ['info', 'Sending yuan'], delivered: ['ok', 'Delivered'], expired: ['muted', 'Expired'] }[st]);

/* ---------- sign in ---------- */
VIEWS.signin = {
  html: () => `<div class="pass-head">${inviteTag()}<span class="route">${flag('ng')}<i></i>${flag('cn')}</span></div>
    <h1>Send naira. Receive yuan.</h1>
    <p class="sub">Lock a rate, pay by bank transfer, and track your payout to Alipay, all in one place. Sign in with the email you were invited with.</p>
    <div class="perf" aria-hidden="true"></div>
    <form id="fin" novalidate>
      <div class="field"><label for="email">Invited email</label>
        <div class="input">${ICON.mail}<input id="email" type="email" placeholder="you@company.com" autocomplete="email" value="${esc(S.email)}"></div>
        <small class="err" id="emerr" hidden>Enter a valid email address.</small></div>
      <button class="btn primary block" type="submit"><span>Send my sign-in link</span>${ICON.right}</button>
    </form>
    <p class="reason">No passwords. The link works for 15 minutes.<br>No invite yet? Ask your account manager.</p>`,
  bind(r) {
    const f = $('#fin', r), em = $('#email', r);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) { $('#emerr', r).hidden = false; const i = em.closest('.input'); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake', 'bad'); return; }
      S.email = em.value.trim();
      await morph($('.btn', f));
      toast('Sign-in link sent to ' + S.email + ' (sample: skipping the inbox)');
      await sleep(700);
      S.signedIn = true; mountedKey = ''; S.view = 'quote'; mount('fwd');
    });
  },
};

/* ---------- quote ---------- */
VIEWS.quote = {
  html() {
    const q = quoteFor(S.cny || 0), t = TIERS[S.tier];
    return `${stepper(1)}
    <div class="ratebar"><div class="seg"><span class="lbl on">Live rate</span><button class="sw" type="button" id="sw" aria-label="Switch between live and held rate"><i></i></button><span class="lbl">Held 15 min</span></div><button class="refresh" id="upd" type="button" aria-label="Update the rate"><small>Update</small>${ICON.refresh}</button></div>
    <h1>How much should they receive?</h1>
    <button class="limit-pill" data-go="limits"><span class="tico">${TIER_ICO[S.tier]}</span><span>${t.name} · ${t.day === Infinity ? 'No limit' : fmtC(t.day) + ' a day'}</span>${ICON.right}</button>
    <div class="pair">
      <div class="acard"><label for="cny">They receive <em>${ALI} to Alipay</em></label><div class="arow"><span class="sym">¥</span><span class="amt"><i class="ghost" aria-hidden="true"></i><input id="cny" inputmode="decimal" autocomplete="off" value="${S.cny}" aria-describedby="limit-note"></span><span class="cur-pill">${flag('cn')}<b>CNY</b><small>Chinese yuan</small></span></div><div class="mm"><span>Min ¥1 <i class="dn">▾</i> · Max ${TIERS[S.tier].day === Infinity ? 'No limit' : fmtC(TIERS[S.tier].day)} <i class="up">▴</i></span><b id="usdc">$${nf.format((S.cny || 0) * .138)}</b></div></div>
      <div class="knob" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20V5M3.5 8.5 7 5l3.5 3.5M17 4v15M13.5 15.5 17 19l3.5-3.5"/></svg></div>
      <div class="acard pay"><label for="ngn">You send <em>· by bank transfer</em></label><div class="arow"><span class="sym">₦</span><span class="amt"><i class="ghost" aria-hidden="true"></i><input id="ngn" inputmode="decimal" autocomplete="off" value="${nf.format(q.total)}"></span><span class="cur-pill">${flag('ng')}<b>NGN</b><small>Nigerian naira</small></span></div><div class="mm"><span>Min ${fmtN(quoteFor(1).total)} <i class="dn">▾</i> · Max ${TIERS[S.tier].day === Infinity ? 'No limit' : fmtN(quoteFor(TIERS[S.tier].day).total)} <i class="up">▴</i></span><b id="usdn">$${nf.format(q.total * .138 / RATE)}</b></div></div>
    </div>
    <div class="dest">${ALI}<div><small>Delivered to</small><b>Their Alipay account</b></div></div>
    <dl class="rows"><div><dt>Live rate <span class="live" title="Sample rate"></span></dt><dd>1 CNY = ${fmtN(RATE)}</dd></div><div><dt>Fee</dt><dd id="fee">${fmtN(q.fee)}</dd></div><div><dt>Rate is held</dt><dd>15 minutes once you continue</dd></div></dl>
    <p class="updline">Last updated ${hhmm()} · rates refresh every 5 seconds in the live app</p>
    ${TIERS[S.tier].day === Infinity ? '' : spendHtml(S.usedToday, TIERS[S.tier].day, Math.min(100, S.usedToday / TIERS[S.tier].day * 100), true)}
    <div id="limit-note" aria-live="polite"></div>
    <button class="btn primary block" id="next"><span>Continue</span>${ICON.right}</button><p class="reason" id="reason"></p>`;
  },
  bind(r) {
    animStepper(r, 1);
    const inp = $('#cny', r), ngn = $('#ngn', r), usdc = $('#usdc', r), usdn = $('#usdn', r), fee = $('#fee', r), note = $('#limit-note', r), next = $('#next', r), reason = $('#reason', r);
    let shown = quoteFor(S.cny || 0).total;
    const paintUsd = () => { usdc.textContent = '$' + nf.format(S.cny * .138); usdn.textContent = '$' + nf.format(quoteFor(S.cny).total * .138 / RATE); };
    $('#sw', r).addEventListener('click', e => { const sg = e.currentTarget.parentElement; sg.classList.toggle('alt'); $$('.lbl', sg).forEach((l, i) => l.classList.toggle('on', (i === 1) === sg.classList.contains('alt'))); });
    const check = () => {
      const v = S.cny, L = limitState(); let msg = '', ok = true, why = '';
      if (!(v > 0)) { ok = false; why = 'Enter an amount to continue'; }
      else if (v > L.max) { ok = false; msg = L.left <= 0 ? 'You’ve used today’s limit. It resets at midnight, Lagos time.' : `Your ${TIERS[S.tier].name} limit allows ${fmtC(L.max)} ${S.tier === 0 ? 'per order' : 'right now'}.`; }
      note.innerHTML = msg ? `<div class="note warn pop">${ICON.warn}<div><p>${msg}</p><button class="link" data-go="limits">Raise your limit ${ICON.right}</button></div></div>` : '';
      next.disabled = !ok; reason.textContent = why;
    };
    inp.addEventListener('input', () => {
      let s = inp.value.replace(/[^\d.]/g, ''); const p = s.split('.');
      if (p.length > 2) s = p[0] + '.' + p.slice(1).join(''); if (p[1] && p[1].length > 2) s = p[0] + '.' + p[1].slice(0, 2);
      if (s !== inp.value) inp.value = s;
      S.cny = parseFloat(s) || 0; const q = quoteFor(S.cny);
      tween(ngn, shown, q.total, v => nf.format(v)); shown = q.total; fee.textContent = fmtN(q.fee); paintUsd(); check();
    });
    ngn.addEventListener('input', () => {
      let t = ngn.value.replace(/[^\d.]/g, ''); const p = t.split('.'); if (p.length > 2) t = p[0] + '.' + p.slice(1).join(''); if (p[1] && p[1].length > 2) t = p[0] + '.' + p[1].slice(0, 2);
      ngn.value = t; const n = parseFloat(t) || 0; S.cny = Math.round(n / (RATE * (1 + FEE)) * 100) / 100; inp.value = S.cny ? String(S.cny) : '';
      const q = quoteFor(S.cny); shown = q.total; fee.textContent = fmtN(q.fee); paintUsd(); check();
    });
    ngn.addEventListener('blur', () => { ngn.value = nf.format(quoteFor(S.cny).total); });
    $('#upd', r).addEventListener('click', e => { const b = e.currentTarget; b.classList.remove('turning'); void b.offsetWidth; b.classList.add('turning'); gl3d().pulse(.7); toast('Rate refreshed · 1 CNY = ' + fmtN(RATE)); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !next.disabled) next.click(); });
    next.addEventListener('click', async () => { if (busy) return; await morph(next, 650); go('recipient'); });
    const fitW = el => { const g = el.previousElementSibling; if (g && g.classList.contains("ghost")) g.textContent = el.value || "0"; };
    (function loop() { if (!inp.isConnected) return; fitW(inp); fitW(ngn); requestAnimationFrame(loop); })();
    check();
  },
};

/* ---------- recipient ---------- */
const rpHtml = () => { const R = S.rec, ok = R.id && R.name && R.qr === 'ok', pf = S.pref && PREFS.find(p => p[0] === S.pref); return `<span class="rc-q" aria-hidden="true">${ICON.logo}</span><div class="rc-top">${ALI}<b>Alipay</b><span class="rc-st ${ok ? 'ok' : ''}">${ok ? 'Ready to send' : R.qr === 'scanning' ? 'Reading QR…' : 'Waiting for details'}</span></div><div class="rc-name">${R.name ? esc(R.name) : 'Recipient name'}</div><div class="rc-id">${R.id ? esc(maskId(R.id)) : 'Alipay account'}</div>${pf ? `<div class="rc-pref">${pf[1]}<span>${pf[0]}</span></div>` : ''}<div class="rc-av">${R.name ? esc(R.name.trim()[0].toUpperCase()) : ICON.user}</div>`; };
const QRSVG = "<svg viewBox=\"0 0 21 21\" aria-hidden=\"true\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M9 0h1v1h-1zM12 0h1v1h-1zM8 1h1v1h-1zM10 1h1v1h-1zM11 1h1v1h-1zM12 1h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM10 2h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM11 3h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM12 4h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM10 5h1v1h-1zM11 5h1v1h-1zM12 5h1v1h-1zM10 6h1v1h-1zM11 7h1v1h-1zM12 7h1v1h-1zM0 8h1v1h-1zM1 8h1v1h-1zM4 8h1v1h-1zM8 8h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM0 9h1v1h-1zM1 9h1v1h-1zM3 9h1v1h-1zM5 9h1v1h-1zM6 9h1v1h-1zM7 9h1v1h-1zM10 9h1v1h-1zM11 9h1v1h-1zM13 9h1v1h-1zM15 9h1v1h-1zM19 9h1v1h-1zM20 9h1v1h-1zM1 10h1v1h-1zM6 10h1v1h-1zM8 10h1v1h-1zM11 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM15 10h1v1h-1zM16 10h1v1h-1zM17 10h1v1h-1zM18 10h1v1h-1zM3 11h1v1h-1zM5 11h1v1h-1zM7 11h1v1h-1zM9 11h1v1h-1zM12 11h1v1h-1zM16 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM20 11h1v1h-1zM1 12h1v1h-1zM2 12h1v1h-1zM3 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM15 12h1v1h-1zM17 12h1v1h-1zM18 12h1v1h-1zM20 12h1v1h-1zM8 13h1v1h-1zM9 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM14 13h1v1h-1zM15 13h1v1h-1zM19 13h1v1h-1zM20 13h1v1h-1zM9 14h1v1h-1zM10 14h1v1h-1zM12 14h1v1h-1zM16 14h1v1h-1zM17 14h1v1h-1zM18 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM9 15h1v1h-1zM12 15h1v1h-1zM13 15h1v1h-1zM14 15h1v1h-1zM19 15h1v1h-1zM20 15h1v1h-1zM8 16h1v1h-1zM10 16h1v1h-1zM12 16h1v1h-1zM15 16h1v1h-1zM17 16h1v1h-1zM20 16h1v1h-1zM10 17h1v1h-1zM11 17h1v1h-1zM12 17h1v1h-1zM13 17h1v1h-1zM14 17h1v1h-1zM15 17h1v1h-1zM17 17h1v1h-1zM18 17h1v1h-1zM19 17h1v1h-1zM20 17h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM19 18h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM12 19h1v1h-1zM17 19h1v1h-1zM18 19h1v1h-1zM20 19h1v1h-1zM11 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM18 20h1v1h-1zM0 0h7v7h-7zM1 1v5h5v-5zM14 0h7v7h-7zM15 1v5h5v-5zM0 14h7v7h-7zM1 15v5h5v-5zM2 2h3v3h-3zM16 2h3v3h-3zM2 16h3v3h-3z\"/></svg>";
const PREFS = [['Alipay', ALI], ['WeChat Pay', "<svg class=\"brand-ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect width=\"24\" height=\"24\" rx=\"6.5\" fill=\"#07c160\"/><ellipse cx=\"10\" cy=\"10.4\" rx=\"5.4\" ry=\"4.5\" fill=\"#fff\"/><ellipse cx=\"15.3\" cy=\"14.3\" rx=\"4.6\" ry=\"3.8\" fill=\"#fff\" stroke=\"#07c160\" stroke-width=\"1.1\"/><circle cx=\"8.3\" cy=\"9.4\" r=\".8\" fill=\"#07c160\"/><circle cx=\"11.7\" cy=\"9.4\" r=\".8\" fill=\"#07c160\"/></svg>"], ['Bank transfer', "<svg class=\"brand-ico bank\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect width=\"24\" height=\"24\" rx=\"6.5\" fill=\"#0d1330\"/><path d=\"M12 5.5l7 3.2v1.3H5V8.7zM6.8 11h1.6v5H6.8zm4.2 0h2v5h-2zm4.6 0h1.6v5h-1.6zM5.5 17h13v1.6h-13z\" fill=\"#fff\"/></svg>"], ['Other', "<svg class=\"brand-ico other\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect width=\"24\" height=\"24\" rx=\"6.5\" fill=\"#e3e8f6\"/><circle cx=\"7.5\" cy=\"12\" r=\"1.6\" fill=\"#0d1330\"/><circle cx=\"12\" cy=\"12\" r=\"1.6\" fill=\"#0d1330\"/><circle cx=\"16.5\" cy=\"12\" r=\"1.6\" fill=\"#0d1330\"/></svg>"]];
const CAM = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.2" r="3.4"/></svg>';
const isTouch = () => matchMedia('(pointer:coarse)').matches || innerWidth <= 640;
const pickBtns = (alt) => isTouch() ? `<span class="sc-btns"><button type="button" class="sc-btn ${alt ? 'alt' : ''}" data-pick="cam">${CAM}Take photo</button><button type="button" class="sc-btn alt" data-pick="file">${ICON.upload}Upload</button></span>` : `<span class="sc-btn ${alt ? 'alt' : ''}">${alt ? 'Replace image' : ICON.upload + 'Choose image'}</span>`;
const vfHtml = inner => `<div class="vf"><i></i><i></i><i></i><i></i>${inner}</div>`;
const dropHtml = () => {
  const R = S.rec, f = R.file;
  if (R.qr === 'none') return vfHtml(`<span class="qrph">${QRSVG}</span><span class="scanline idle"></span>`) + `<div class="sc-t"><b>Scan their Alipay QR</b><small>${isTouch() ? 'Snap it with your camera or pick one from your phone.' : 'Drop it here or tap to choose. PNG or JPG, up to 5 MB.'}</small>${pickBtns(false)}</div>`;
  const kb = (f.size / 1048576).toFixed(1) + ' MB', img = f.url ? `<img class="thumb" src="${f.url}" alt="">` : `<span class="qrph">${QRSVG}</span>`;
  if (R.qr === 'scanning') return vfHtml(`${img}<span class="scanline"></span>`) + `<div class="sc-t"><b>Reading the QR…</b><small>${esc(f.name)} · ${kb}</small><span class="spin dark"></span></div>`;
  return vfHtml(`${img}<span class="okbadge">${ICON.check}</span>`) + `<div class="sc-t"><b>QR read. Name matches.</b><small>${esc(f.name)} · ${kb}</small>${pickBtns(true)}</div>`;
};
VIEWS.recipient = {
  html() {
    const R = S.rec;
    return `${stepper(2)}<h1>Who is receiving?</h1>
    <p class="sub">Upload their Alipay QR and we read the name from it. Then check the details match.</p>
    <div class="field"><div class="scanbox ${R.qr}" id="drop" tabindex="0" role="button" aria-label="Upload the recipient’s Alipay QR">${dropHtml()}</div><input type="file" id="qrfile" accept="image/*" hidden><input type="file" id="qrcam" accept="image/*" capture="environment" hidden><small class="err" id="qrerr" hidden></small></div>
    <div class="rcard" id="rp">${rpHtml()}</div>
    <div class="two">
      <div class="input fl" id="i-aid">${ICON.user}<div><label for="aid">Alipay account</label><input id="aid" value="${esc(R.id)}" placeholder="Phone or email" autocomplete="off"></div><span class="vtick">${ICON.check}</span></div>
      <div class="input fl" id="i-aname">${ICON.user}<div><label for="aname">Full name</label><input id="aname" value="${esc(R.name)}" placeholder="As shown on Alipay" autocomplete="off"></div><span class="vtick">${ICON.check}</span></div>
    </div>
    <div class="prefs"><p class="pq">Payment method <em>(optional)</em></p><div class="pchips">${PREFS.map(([n, ic]) => `<button type="button" class="pchip ${S.pref === n ? 'on' : ''}" data-pref="${n}">${ic}<span>${n}</span></button>`).join('')}</div><p class="fine">Doesn’t change this order. <button type="button" class="link" id="pskip">Skip</button></p></div>
    <p class="fine">Sample: any picture is accepted.</p>
    <button class="btn primary block" id="next" disabled><span>Continue to review</span>${ICON.right}</button><p class="reason" id="reason"></p>`;
  },
  bind(r) {
    animStepper(r, 2);
    const R = S.rec, aid = $('#aid', r), an = $('#aname', r), drop = $('#drop', r), file = $('#qrfile', r), next = $('#next', r), why = $('#reason', r), rp = $('#rp', r), qerr = $('#qrerr', r);
    const refresh = (bump) => {
      rp.innerHTML = rpHtml(); if (bump) { rp.classList.remove('pop'); void rp.offsetWidth; rp.classList.add('pop'); }
      $('#i-aid', r).classList.toggle('valid', validId(R.id)); $('#i-aname', r).classList.toggle('valid', R.name.trim().length >= 2);
      const miss = !validId(R.id) ? 'Add the Alipay account ID' : R.name.trim().length < 2 ? 'Add the recipient’s name' : R.qr !== 'ok' ? (R.qr === 'scanning' ? 'Reading the QR code…' : 'Add the recipient’s QR code') : '';
      next.disabled = !!miss; why.textContent = miss;
    };
    aid.addEventListener('input', () => { R.id = aid.value.trim(); refresh(true); });
    an.addEventListener('input', () => { R.name = an.value; refresh(true); });
    const takeFile = async f => {
      qerr.hidden = true;
      if (!f) return;
      if (!f.type.startsWith('image/')) { qerr.textContent = 'Please upload a PNG or JPG image.'; qerr.hidden = false; return; }
      if (f.size > 5 * 1048576) { qerr.textContent = 'That file is over 5 MB.'; qerr.hidden = false; return; }
      R.file = { name: f.name, size: f.size, url: URL.createObjectURL(f) }; R.qr = 'scanning';
      drop.className = 'scanbox scanning'; drop.innerHTML = dropHtml(); refresh();
      await sleep(1700);
      if (!drop.isConnected) { R.qr = 'ok'; return; }
      R.qr = 'ok'; drop.className = 'scanbox ok'; drop.innerHTML = dropHtml(); if (!R.name.trim()) { R.name = 'Li Wei'; an.value = R.name; } if (!validId(R.id)) { R.id = '+86 138 0013 2468'; aid.value = R.id; } refresh(true);
    };
    const cam = $('#qrcam', r);
    drop.addEventListener('click', e => { if (R.qr === 'scanning') return; const pk = e.target.closest('[data-pick]'); if (pk) { e.stopPropagation(); (pk.dataset.pick === 'cam' ? cam : file).click(); return; } if (isTouch()) return; file.click(); });
    cam.addEventListener('change', () => takeFile(cam.files[0]));
    drop.addEventListener('keydown', e => { if (e.target === drop && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); file.click(); } });
    file.addEventListener('change', () => takeFile(file.files[0]));
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => takeFile(e.dataTransfer.files[0]));
    $$('[data-pref]', r).forEach(b => b.addEventListener('click', () => { S.pref = S.pref === b.dataset.pref ? '' : b.dataset.pref; $$('[data-pref]', r).forEach(x => x.classList.toggle('on', x.dataset.pref === S.pref)); refresh(true); }));
    $('#pskip', r).addEventListener('click', () => { S.pref = ''; $$('[data-pref]', r).forEach(x => x.classList.remove('on')); refresh(true); toast('Skipped'); });
    next.addEventListener('click', async () => { if (busy) return; await morph(next, 650); go('review'); });
    refresh();
  },
};

/* ---------- review + lock ---------- */
function initSlide(r, onDone) {
  const s = $('#slide', r), h = $('#handle', r), f = $('.slide-fill', r); let x = 0, drag = false, st = 0;
  const max = () => s.clientWidth - h.offsetWidth - 8;
  const set = v => { x = Math.max(0, Math.min(max(), v)); h.style.transform = `translateX(${x}px)`; f.style.width = (x + h.offsetWidth + 4) + 'px'; };
  const finish = async () => { set(max()); s.classList.add('done'); h.innerHTML = ICON.check; await onDone(); };
  h.addEventListener('pointerdown', e => { if (s.classList.contains('disabled')) return; drag = true; st = e.clientX - x; h.setPointerCapture(e.pointerId); s.classList.add('drag'); });
  h.addEventListener('pointermove', e => { if (drag) set(e.clientX - st); });
  const end = () => { if (!drag) return; drag = false; s.classList.remove('drag'); if (x > max() * .86) finish(); else { s.classList.add('back'); set(0); setTimeout(() => s.classList.remove('back'), 320); } };
  h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
  h.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !s.classList.contains('disabled')) { e.preventDefault(); finish(); } });
}
function lockOrder() {
  const q = quoteFor(S.cny);
  const o = { ref: 'QR-' + (48000 + Math.floor(Math.random() * 999)), cny: S.cny, ...q, date: 'Today, ' + hhmm(), stage: 'awaiting', rec: { name: S.rec.name, id: maskId(S.rec.id) }, deadline: Date.now() + 15 * 60 * 1000 };
  S.order = S.focus = o; S.usedToday += S.cny; S.hist.unshift(o);
}
VIEWS.review = {
  html() {
    const q = quoteFor(S.cny), R = S.rec, first = (R.name.trim().split(/\s+/)[0]) || 'They', slide = S.skin === 'orbit';
    return `${stepper(3)}<h1>Review and lock your rate</h1>
    <p class="sub">Yuan transfers can’t be reversed. Check everything once more.</p>
    <div class="sum2"><div class="s2-who"><div class="rp-av on">${esc((R.name.trim()[0] || '?').toUpperCase())}</div><div class="rp-t"><b>${esc(R.name)}</b><span>${esc(maskId(R.id))}</span></div>${aliChip('ok')}</div>
      <div class="s2-amt"><small>${esc(first)} receives</small><b>${fmtC(S.cny)}</b></div>
      <div class="s2-line"><span>Rate</span><span>1 CNY = ${fmtN(RATE)}</span></div><div class="s2-line"><span>Fee</span><span>${fmtN(q.fee)}</span></div>
      <div class="s2-total"><span>You pay</span><b>${fmtN(q.total)}</b></div></div>
    <div class="field"><label for="reid">Re-enter the Alipay account ID</label><div class="input" id="reinp">${ICON.lock}<input id="reid" value="${esc(S.re)}" autocomplete="off" placeholder="Type it again to confirm"><span class="vtick">${ICON.check}</span></div><small class="err" id="reerr" hidden>This doesn’t match the ID you entered. Check both and try again.</small></div>
    <label class="check" id="att"><input type="checkbox" id="attest" ${S.attest ? 'checked' : ''}><span class="box">${ICON.check}</span><span>I confirm these details are correct. Money sent to a wrong account usually can’t be recovered.</span></label>
    ${slide ? `<div class="slide disabled" id="slide"><div class="slide-fill"></div><span class="slide-t">Slide to lock your rate</span><button class="slide-h" id="handle" aria-label="Lock rate">${ICON.right}</button></div>`
      : `<button class="btn primary block noicon" id="lock" disabled><span>Lock rate</span></button>`}
    <p class="reason" id="reason">You’ll have 15 minutes to pay. The rate is held until then.</p>
    <button class="btn ghost block" id="startover">Start over</button>`;
  },
  bind(r) {
    animStepper(r, 3);
    const re = $('#reid', r), err = $('#reerr', r), box = $('#reinp', r), att = $('#attest', r), lock = $('#lock', r), slide = $('#slide', r);
    const ok = () => S.re.trim() !== '' && S.re.trim() === S.rec.id && S.attest;
    let touched = false;
    re.addEventListener('blur', () => { touched = true; paint(); });
    const paint = () => {
      const match = S.re.trim() === S.rec.id, wrong = S.re.trim() !== '' && !match && (touched || S.re.trim().length >= S.rec.id.length);
      box.classList.toggle('valid', match && S.re.trim() !== ''); box.classList.toggle('bad', wrong); err.hidden = !wrong;
      if (lock) lock.disabled = !ok(); if (slide) slide.classList.toggle('disabled', !ok());
    };
    re.addEventListener('input', () => { S.re = re.value; paint(); });
    att.addEventListener('change', () => { S.attest = att.checked; paint(); });
    if (lock) lock.addEventListener('click', async () => { await morph(lock, 1000); lockOrder(); go('pay'); });
    if (slide) initSlide(r, async () => { await sleep(700); lockOrder(); go('pay'); });
    $('#startover', r).addEventListener('click', () => modal({
      title: 'Start over?', sub: 'This clears the recipient details and the amount.',
      html: `<div class="btn-row"><button class="btn ghost" data-close>Keep going</button><button class="btn danger" id="so">Start over</button></div>`,
      bind: api => $('#so', api.el).addEventListener('click', () => { api.close(); S.rec = { id: '', name: '', file: null, qr: 'none' }; S.re = ''; S.attest = false; S.cny = 5; S.prevStep = 1; go('quote'); }),
    }));
    paint();
  },
};

/* ---------- pay ---------- */
const skeleton = `<div class="sk-wrap" aria-busy="true"><div class="sk" style="height:78px"></div><div class="sk" style="height:240px"></div><div class="sk" style="height:52px"></div><p class="reason">Creating a one-time account for this order…</p></div>`;
function payBody(o) {
  const rows = [['Bank', 'Sample Bank', 'Sample Bank'], ['Account number', '0123 456 789', '0123456789'], ['Amount', fmtN(o.total), o.total.toFixed(2)], ['Reference', o.ref, o.ref]];
  return `<div class="timer"><div class="clockwrap"><svg viewBox="0 0 72 72" class="ring" aria-hidden="true"><circle class="trk" cx="36" cy="36" r="30"/><circle class="arc" id="arc" cx="36" cy="36" r="30"/></svg><span class="sweep"><i></i></span></div><div><small>Time left to pay</small><b id="clock">15:00</b></div><span class="chip ok">Rate held</span></div>
    <div class="copylist">${rows.map(([l, v, c], i) => `<div class="copyrow" style="--i:${i}"><div><small>${l}</small><b>${v}</b></div><button class="copybtn" data-copy="${c}" aria-label="Copy ${l}">${ICON.copy}<span>Copy</span></button></div>`).join('')}</div>
    
    <div class="note soft">${ICON.info}<p>Sending ${fmtC(o.cny)} to ${esc(o.rec.name)} on Alipay. This account expires when the timer ends.</p></div>
    <button class="btn primary block" id="sent"><span>I’ve sent the payment</span></button>
    <button class="btn ghost block" data-go="history">I’ll pay later</button>`;
}
VIEWS.pay = {
  html() { const o = S.order; return `${stepper(4)}<h1>Transfer the exact amount</h1><p class="payamt">${o ? fmtN(o.total) : ''}</p><p class="sub">One transfer, from your own bank app.</p><div id="pay-body">${skeleton}</div>`; },
  bind(r) {
    animStepper(r, 4);
    const o = S.order; if (!o) { go('quote'); return; }
    S.focus = o;
    const body = $('#pay-body', r);
    const t = setTimeout(() => {
      body.innerHTML = payBody(o);
      const arc = $('#arc', r), clock = $('#clock', r), C = 2 * Math.PI * 30; arc.style.strokeDasharray = C;
      const tick = () => {
        const left = Math.max(0, o.deadline - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
        clock.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
        arc.style.strokeDashoffset = C * (1 - left / 900000); arc.classList.toggle('low', left < 120000);
        if (left <= 0) { clearInterval(iv); o.stage = 'expired'; body.innerHTML = `<div class="center-state"><div class="big-ico warn">${ICON.clock}</div><h2>Time’s up</h2><p class="sub">The rate was released and nothing was taken. Get a fresh quote to continue.</p><button class="btn primary block" id="renew"><span>Get a new quote</span></button></div>`; $('#renew', r).onclick = () => { S.prevStep = 1; go('quote'); }; }
      };
      const iv = setInterval(tick, 250); tick(); onLeave(() => clearInterval(iv));
      $('#sent', r).addEventListener('click', async e => { clearInterval(iv); await morph(e.currentTarget, 900); o.stage = 'checking'; startSettle(o); go('status'); });
    }, REDUCED ? 0 : 950);
    onLeave(() => clearTimeout(t));
  },
};

/* ---------- status ---------- */
function startSettle(o) {
  S.timers.push(setTimeout(() => { o.stage = 'sending'; refreshOrder(o); toast('Payment matched · ' + fmtN(o.total)); }, 4200));
  S.timers.push(setTimeout(() => { o.stage = 'delivered'; refreshOrder(o); toast(fmtC(o.cny) + ' delivered to Alipay'); }, 10500));
}
function refreshOrder(o) {
  if (S.view === 'status' && S.focus === o) { paintStatus($('[data-view="status"]')); updateSide(); }
  if (S.view === 'history') { const l = $('#hist'); if (l) l.innerHTML = histRows(); }
}
const STEPS = o => [
  ['Your transfer', { awaiting: `Waiting for ${fmtN(o.total)}`, checking: 'Looking for your transfer…', sending: `${fmtN(o.total)} received`, delivered: `${fmtN(o.total)} received`, expired: 'Nothing was received' }[o.stage]],
  ['Payment matched', { awaiting: 'We match it automatically', checking: 'Matching to this order', sending: 'Matched to this order', delivered: 'Matched to this order', expired: '—' }[o.stage]],
  [`Sending ${fmtC(o.cny)} to Alipay`, { awaiting: 'Starts once payment is matched', checking: 'Starts once payment is matched', sending: `Our team is sending to Alipay`, delivered: 'Sent to Alipay', expired: '—' }[o.stage]],
  ['Delivered', { delivered: 'Your receipt is ready', expired: '—' }[o.stage] || 'You’ll get a receipt when it’s done'],
];
const DONE = { awaiting: 0, checking: 0, sending: 2, delivered: 4, expired: 0 }, ACTIVE = { awaiting: 0, checking: 0, sending: 2, delivered: -1, expired: -1 };
function paintStatus(r) {
  const o = S.focus; if (!r || !o) return;
  const [kind, label] = chipFor(o.stage), chip = $('#st-chip', r);
  const txt = { awaiting: [`Pay ${fmtN(o.total)}`, 'Your rate is held until the timer ends.'], checking: ['Looking for your payment', 'This usually takes a moment.'], sending: [`Sending ${fmtC(o.cny)}`, 'Our team is sending the yuan to Alipay.'], delivered: [`${fmtC(o.cny)} delivered`, 'Sent to Alipay.'], expired: ['This quote expired', 'No payment was matched to this order.'] }[o.stage];
  chip.className = 'chip ' + kind; chip.textContent = label; $('#st-h', r).textContent = txt[0]; $('#st-sub', r).textContent = txt[1];
  if (o.stage === 'delivered' && !o.burst) { o.burst = true; gl3d().burst(); }
  $('#st-ico', r).innerHTML = o.stage === 'delivered' ? pixels() : o.stage === 'expired' ? `<div class="big-ico warn">${ICON.clock}</div>` : pixels(true);
  STEPS(o).forEach(([t, s], i) => {
    const li = $$('.tl li', r)[i], done = i < DONE[o.stage], act = i === ACTIVE[o.stage] || (o.stage === 'awaiting' && i === 0);
    li.className = done ? 'done' : act ? 'act' : '';
    $('.dot', li).innerHTML = done ? ICON.check : ''; $('b', li).textContent = t; $('p', li).textContent = s;
  });
  $('.tl', r).style.setProperty('--n', Math.min(DONE[o.stage], 3) / 3);
  const ex = $('#st-extra', r);
  if (o.stage === 'awaiting') ex.innerHTML = `<button class="btn primary block" id="showpay"><span>Show payment details</span>${ICON.right}</button>`;
  else if (o.stage === 'delivered') ex.innerHTML = `<button class="btn primary block" id="receipt"><span>View receipt</span></button><button class="btn ghost block" id="another">Send another</button>`;
  else if (o.stage === 'expired') ex.innerHTML = `<button class="btn primary block" id="another"><span>Start a new quote</span></button>`;
  else ex.innerHTML = `<p class="reason">Sample only: these steps advance on a timer. Live, they follow the real payment and payout.</p>`;
  const b = (id, fn) => { const e = $(id, ex); if (e) e.onclick = fn; };
  b('#showpay', () => { S.order = o; go('pay'); });
  b('#another', () => { S.prevStep = 1; go('quote'); });
  b('#receipt', () => {
    const d = receiptData(o, { email: S.email, rate: RATE });
    modal({
      title: 'Receipt', sub: 'Sample receipt · not a real document',
      html: `<div class="rcpt-scroll">${receiptHtml(d)}</div><div class="rcpt-actions"><button class="btn ghost" data-close>Done</button><button class="btn primary" id="rdl"><span>Download PDF</span>${ICON.download}</button></div>`,
      bind(api) {
        $('.panel', api.el).classList.add('rcpt-modal');
        const dl = $('#rdl', api.el);
        dl.addEventListener('click', async () => { dl.disabled = true; try { await downloadReceipt(d); toast('Receipt saved as PDF'); } catch (e) { toast('Could not make the PDF. Try again.'); } dl.disabled = false; });
      },
    });
  });
}
VIEWS.status = {
  html() {
    const o = S.focus; if (!o) return '<p>No order selected.</p>';
    return `<p class="eyebrow">Order ${esc(o.ref)} · ${esc(o.date)}</p>
    <div class="st-top"><div class="st-ico" id="st-ico"></div><div><span class="chip" id="st-chip"></span><h1 id="st-h"></h1><p class="sub" id="st-sub"></p></div></div>
    <ol class="tl" id="tl">${[0, 1, 2, 3].map(() => `<li><span class="dot"></span><div><b></b><p></p></div></li>`).join('')}</ol><div id="st-extra"></div>`;
  },
  bind(r) { if (!S.focus) { go('history'); return; } paintStatus(r); },
};

/* ---------- history ---------- */
const histRows = () => S.hist.map(o => { const [k, l] = chipFor(o.stage); return `<li><button class="hxrow" data-ref="${o.ref}"><span class="hx-ic">${ALI}</span><span class="hx-m"><b>${esc(o.rec.name)}</b><small>${esc(o.date)}</small></span><span class="hx-r"><b>${fmtC(o.cny)}</b><em class="st ${k}"><i></i>${l}</em></span></button></li>`; }).join('');
VIEWS.history = {
  html: () => `<p class="eyebrow">Your account</p><div class="head-row"><h1>Transfers</h1><button class="btn primary sm" data-go="quote"><span>New transfer</span></button></div>
    <ul class="hist" id="hist">${histRows()}</ul>`,
  bind(r) {
    $('#hist', r).addEventListener('click', e => {
      const b = e.target.closest('[data-ref]'); if (!b) return; const o = S.hist.find(x => x.ref === b.dataset.ref); const [k, l] = chipFor(o.stage);
      drawer({
        title: esc(o.ref), sub: esc(o.date),
        html: `<span class="chip ${k}">${l}</span><dl class="rows flush" style="margin-top:16px">${[['Recipient', o.rec.name], ['Alipay', o.rec.id], ['They receive', fmtC(o.cny)], ['Rate', '1 CNY = ' + fmtN(RATE)], ['Fee', fmtN(o.fee)], ['You pay', fmtN(o.total)]].map(([a, c]) => `<div><dt>${a}</dt><dd>${esc(c)}</dd></div>`).join('')}</dl><button class="btn primary block" id="vs"><span>View status</span>${ICON.right}</button>`,
        bind: api => $('#vs', api.el).addEventListener('click', () => { api.close(); S.focus = o; go('status'); }),
      });
    });
  },
};

/* ---------- limits ---------- */
let prevUsedPct = 0;
const spendHtml = (used, max, pct, mini = false) => `<div class="spend${mini ? ' mini' : ''}"><small>Daily spending limit</small><div class="sp-row"><b>${fmtC(used)}</b><span>used from ${fmtC(max)}</span></div><div class="bar"><i data-pct="${pct}" style="width:${mini ? pct : prevUsedPct}%"></i></div></div>`;
function limHtml() {
  const t = TIERS[S.tier], used = S.usedToday, pct = t.day === Infinity ? 0 : Math.min(100, used / t.day * 100);
  const rungs = TIERS.map((x, i) => {
    const cur = i === S.tier, done = i < S.tier, inReview = S.review === i, next = i === S.tier + 1 && !inReview;
    const cls = cur ? 'current' : done ? 'done' : inReview ? 'review' : next ? 'next' : 'locked';
    const big = x.day === Infinity ? 'No limit' : fmtC(x.day);
    const eq = x.day === Infinity ? 'Send what you need' : `≈ ${fmtN(x.day * RATE)} ${i === 0 ? 'per order and per day' : 'per day'}`;
    const tag = cur ? '<span class="chip ok">You</span>' : inReview ? '<span class="chip info">In review</span>' : '';
    let more = '';
    if (next) more = `<div class="rmore"><p class="need"><b>${x.how}</b>${x.time ? ' · ' + x.time : ''}</p><button class="btn primary sm" data-act="${i === 1 ? 'bvn' : 'id'}" data-t="${i}"><span>${i === 1 ? 'Verify BVN' : 'Upload ID'}</span>${ICON.right}</button></div>`;
    if (inReview) more = `<div class="rmore"><p class="need"><b>Reviewed within 12 hours</b></p><p class="muted">We’ll email you, and the result shows here. Your limit stays the same until then.</p><button class="link" data-act="approve">Sample only: approve this review now</button></div>`;
    if (cls === 'locked') more = `<p class="muted rlock">Available after ${TIERS[i - 1].name}</p>`;
    return `<li class="rung ${cls}" style="--i:${i}"><span class="node">${TIER_ICO[i]}${done ? `<i class="nchk">${ICON.check}</i>` : ''}</span><div class="rbody"><div class="rhead"><small class="tn">${x.name}</small>${tag}</div><b class="tbig">${big}</b><small class="eq">${eq}</small>${more}</div></li>`;
  }).join('');
  return `${t.day === Infinity ? `<div class="hero-lim"><small>You can send up to</small><b class="hl">No limit</b></div>` : ''}
  ${t.day === Infinity ? '' : spendHtml(used, t.day, pct) + `<small class="muted" style="display:block;margin:-4px 0 6px">Resets at midnight, Lagos time · in ${lagosLeft()}</small>`}
  <ol class="ladder">${rungs}</ol>`;
}
function refreshLimits(climb) {
  const el = $('#lim'); if (!el) return;
  el.innerHTML = limHtml(); paintBar(); const c = $('.rung.current', el); if (climb && c) { c.classList.add('climb'); }
}
function paintBar() { const i = $('#lim .bar i'); if (!i) return; requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = i.dataset.pct + '%'; prevUsedPct = +i.dataset.pct; })); }

const otp = () => `<div class="otp">${[0, 1, 2, 3, 4, 5].map(i => `<input inputmode="numeric" maxlength="1" aria-label="Digit ${i + 1}" data-i="${i}">`).join('')}</div>`;
function openBvn() {
  drawer({
    title: 'Verify your BVN', sub: 'Raises your limit to ¥50 a day',
    html: '<div id="bv"></div>',
    bind(api) {
      const root = $('#bv', api.el);
      const show = n => { root.innerHTML = STEP[n](); root.classList.remove('swap'); void root.offsetWidth; root.classList.add('swap'); BIND[n](); };
      const succeed = () => { S.tier = Math.max(S.tier, 1); S.review === 1 && (S.review = null); show(4); };
      const STEP = {
        1: () => `<div class="note soft">${ICON.lock}<p>We look up your BVN and send a code to the phone number on that record. Only Qorri compliance can see it.</p></div>
          <div class="field"><label for="bvn">BVN</label><div class="input"><input id="bvn" inputmode="numeric" maxlength="11" placeholder="11 digits" autocomplete="off"><span class="count" id="bc">0/11</span></div></div>
          <button class="btn primary block" id="sc" disabled><span>Send SMS code</span></button>`,
        2: () => `<h3>Enter the 6-digit code</h3><p class="sub">Sent to the phone number on your BVN record. Sample: any 6 digits work.</p>${otp()}<p class="reason" id="otpm"></p>
          <div class="split"><button class="link" id="resend">Resend code</button><button class="link" id="nocode">Didn’t get the code?</button></div>`,
        3: () => `<h3>Confirm your date of birth</h3><p class="sub">If the number on your BVN record is out of date, we can check your date of birth instead.</p>
          <div class="field"><label for="dob">Date of birth</label><div class="input"><input id="dob" type="date"></div></div>
          <button class="btn primary block" id="vd" disabled><span>Verify</span></button><div class="split"><button class="link" id="bk">Back to the code</button><button class="link" id="sup">Talk to support</button></div>`,
        4: () => `<div class="center-state">${pixels()}<h2>BVN verified</h2><p class="sub">You can now send up to ${fmtC(50)} a day, about ${fmtN(50 * RATE)}.</p><button class="btn primary block" id="dn"><span>Done</span></button></div>`,
      };
      const BIND = {
        1() {
          const b = $('#bvn', root), c = $('#sc', root);
          b.addEventListener('input', () => { b.value = b.value.replace(/\D/g, ''); $('#bc', root).textContent = b.value.length + '/11'; c.disabled = b.value.length !== 11; });
          c.addEventListener('click', async () => { await morph(c, 800); show(2); });
          b.focus();
        },
        2() {
          const ins = $$('.otp input', root); ins[0].focus();
          const check = async () => {
            if (ins.some(i => !i.value)) return;
            $('.otp', root).classList.add('busy'); $('#otpm', root).textContent = 'Checking…'; await sleep(1000); succeed();
          };
          ins.forEach((el, i) => {
            el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, ''); if (el.value && ins[i + 1]) ins[i + 1].focus(); check(); });
            el.addEventListener('keydown', e => { if (e.key === 'Backspace' && !el.value && ins[i - 1]) ins[i - 1].focus(); });
            el.addEventListener('paste', e => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (!d) return; e.preventDefault(); [...d].forEach((ch, k) => ins[k] && (ins[k].value = ch)); check(); });
          });
          $('#nocode', root).onclick = () => show(3); $('#resend', root).onclick = () => toast('Code sent again (sample)');
        },
        3() {
          const d = $('#dob', root), v = $('#vd', root);
          d.addEventListener('input', () => v.disabled = !d.value);
          v.addEventListener('click', async () => { await morph(v, 900); succeed(); });
          $('#bk', root).onclick = () => show(2); $('#sup', root).onclick = () => { api.close(); go('support'); };
        },
        4() { $('#dn', root).onclick = () => { api.close(); refreshLimits(true); toast('Limit raised to ¥50 a day'); }; },
      };
      show(1);
    },
  });
}
function openId(target) {
  const full = target === 3;
  drawer({
    title: full ? 'Get full access' : 'Raise your limit to ¥500 a day',
    sub: 'A person reviews this, within 12 hours',
    html: '<div id="idr"></div>',
    bind(api) {
      const root = $('#idr', api.el); let f = null;
      root.innerHTML = `<div class="note soft">${ICON.info}<p>${full ? 'Upload a government ID and a proof of address.' : 'Upload one government ID.'} Sample only: the accepted document types below are placeholders.</p></div>
        <div class="chips">${(full ? ['Government ID', 'Utility bill', 'Bank statement'] : ['National ID', 'Driver’s licence', 'Passport', 'Voter’s card']).map((x, i) => `<button class="chip pick ${i === 0 ? 'on' : ''}" type="button">${x}</button>`).join('')}</div>
        <div class="drop" id="idd" tabindex="0" role="button"><span class="drop-ico">${ICON.upload}</span><b>Upload your document</b><small>PNG, JPG or PDF · up to 5 MB</small></div><input type="file" id="idf" hidden accept="image/*,.pdf">
        <button class="btn primary block" id="ids" disabled><span>Submit for review</span></button>`;
      $$('.pick', root).forEach(c => c.onclick = () => { $$('.pick', root).forEach(x => x.classList.remove('on')); c.classList.add('on'); });
      const d = $('#idd', root), inp = $('#idf', root), s = $('#ids', root);
      d.onclick = () => inp.click(); d.onkeydown = e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), inp.click());
      inp.onchange = () => { f = inp.files[0]; if (!f) return; d.classList.add('ok'); d.innerHTML = `<span class="ok-dot">${ICON.check}</span><div class="drop-t"><b>${esc(f.name)}</b><small>${(f.size / 1048576).toFixed(1)} MB · ready to submit</small></div>`; s.disabled = false; };
      s.onclick = async () => {
        await morph(s, 900);
        root.innerHTML = `<div class="center-state"><div class="big-ico">${ICON.clock}</div><h2>Submitted for review</h2><p class="sub">A person will review it within 12 hours. We’ll email you, and the result will show on your Limits page.</p><button class="btn primary block" id="dn"><span>Done</span></button></div>`;
        $('#dn', root).onclick = () => { S.review = target; api.close(); refreshLimits(); };
      };
    },
  });
}
VIEWS.limits = {
  html: () => `<p class="eyebrow">Your account</p><h1>Your sending limit</h1><div id="lim">${limHtml()}</div>`,
  bind(r) {
    paintBar();
    $('#lim', r).addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'bvn') openBvn();
      if (b.dataset.act === 'id') openId(+b.dataset.t);
      if (b.dataset.act === 'approve') { S.tier = S.review; S.review = null; refreshLimits(true); toast('Approved · email sent (sample)'); }
    });
  },
};

/* ---------- support ---------- */
const msgsHtml = () => S.support.length ? S.support.map(m => `<li class="msg"><div><b>${esc(m.subject)}</b><small>${esc(m.time)} · Delivered</small></div><p>${esc(m.body)}</p><span class="chip">We’ll reply by email</span></li>`).join('') : `<li class="empty">${ICON.info}<b>No messages yet</b><small>When you contact us, the conversation appears here.</small></li>`;
VIEWS.support = {
  html: () => `<p class="eyebrow">Help and support</p><h1>Contact support</h1>
    <p class="sub"><b>A human reads every message.</b> Include your order number if you have one.</p>
    <div class="sup-info"><div><small>Reply time</small><b>Within 12 hours</b></div><div><small>Open</small><b>Mon–Sat, Lagos time</b></div><div><small>We reply by</small><b>Email</b></div></div>
    <form id="sf" novalidate><div class="field"><label for="ssub">Subject</label><div class="input"><input id="ssub" autocomplete="off"></div></div>
    <div class="field"><label for="sbody">How can we help?</label><div class="input area"><textarea id="sbody" rows="4"></textarea></div></div>
    <button class="btn primary block" id="ssend" type="submit" disabled><span>Send message</span></button></form>
    <h3 class="gap">Your messages</h3><ul class="msgs" id="msgs">${msgsHtml()}</ul>
    <h3 class="gap">Quick answers</h3><div class="faq">${[
      ['How long is my rate held?', 'For 15 minutes once you lock it. Pay inside that time.'],
      ['How do I raise my limit?', 'Open Limits. Verify your BVN, then upload an ID, then add proof of address.'],
      ['When does my daily limit reset?', 'At midnight, Lagos time.'],
      ['I sent to the wrong account.', 'Message us now with your order number. Money sent to a wrong account usually can’t be recovered.'],
    ].map(([q, a]) => `<details><summary>${q}${ICON.right}</summary><p>${a}</p></details>`).join('')}</div>`,
  bind(r) {
    const a = $('#ssub', r), b = $('#sbody', r), s = $('#ssend', r);
    const upd = () => s.disabled = !(a.value.trim() && b.value.trim());
    a.oninput = b.oninput = upd;
    $('#sf', r).addEventListener('submit', async e => {
      e.preventDefault(); if (s.disabled) return; await morph(s, 800);
      S.support.unshift({ subject: a.value.trim(), body: b.value.trim(), time: 'Today, ' + hhmm() });
      a.value = b.value = ''; unmorph(s); s.disabled = true; $('#msgs', r).innerHTML = msgsHtml(); $('#msgs li', r).classList.add('pop'); toast('Message sent. Replies come by email.');
    });
  },
};

/* ---------- Desk: sample rate chart ---------- */
let deskRange = '1D';
function series(rg) {
  const n = { '1H': 60, '1D': 72, '1W': 84 }[rg], r = rng({ '1H': 11, '1D': 23, '1W': 37 }[rg]);
  let v = RATE * (1 + (r() - .5) * .01); const o = [];
  for (let i = 0; i < n; i++) { v += (r() - .5) * RATE * .0014; o.push(v); }
  const d = RATE - o[n - 1]; return o.map(x => x + d);
}
window.deskChart = function () {
  const el = $('#chart'); if (!el) return;
  const locked = S.view === 'pay' || S.view === 'status';
  if (el.dataset.range === deskRange && el.firstChild) { el.classList.toggle('locked', locked); const t = $('#lk', el); if (t) t.textContent = locked ? 'Your locked rate' : 'Live rate'; return; }
  el.dataset.range = deskRange;
  const d = series(deskRange), W = 640, H = 320, pr = 70, pt = 14, pb = 30, n = d.length;
  const mn = Math.min(...d), mx = Math.max(...d), pad = (mx - mn) * .15, lo = mn - pad, hi = mx + pad;
  const X = i => i * (W - pr) / (n - 1), Y = v => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const line = d.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
  const grid = [0, 1, 2, 3].map(k => { const v = lo + (hi - lo) * k / 3, y = Y(v); return `<line x1="0" x2="${W - pr}" y1="${y}" y2="${y}" class="gl"/><text x="${W - pr + 10}" y="${y + 4}" class="gt">${v.toFixed(0)}</text>`; }).join('');
  const labels = { '1H': ['-60m', '-40m', '-20m', 'now'], '1D': ['-24h', '-16h', '-8h', 'now'], '1W': ['-7d', '-5d', '-3d', 'now'] }[deskRange];
  const xl = labels.map((t, k) => `<text x="${k * (W - pr) / 3}" y="${H - 8}" class="gt" text-anchor="${k === 0 ? 'start' : k === 3 ? 'end' : 'middle'}">${t}</text>`).join('');
  const chg = (d[n - 1] - d[0]) / d[0] * 100, yl = Y(RATE);
  el.classList.toggle('locked', locked);
  el.innerHTML = `<div class="chart-head"><div><small>NGN per CNY · sample rate history</small><div class="rate-row"><b class="rate">${fmtN(RATE)}</b><span class="chg ${chg >= 0 ? 'up' : 'dn'}">${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%</span></div></div>
    <div class="ranges" role="group" aria-label="Range">${['1H', '1D', '1W'].map(k => `<button data-range="${k}" aria-pressed="${k === deskRange}">${k}</button>`).join('')}</div></div>
    <div class="chart-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sample NGN per CNY rate over time"><defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent)" stop-opacity=".32"/><stop offset="1" style="stop-color:var(--accent)" stop-opacity="0"/></linearGradient></defs>
      ${grid}${xl}<path d="${line}L${X(n - 1)} ${H - pb}L0 ${H - pb}Z" fill="url(#ar)"/><path d="${line}" class="ln" pathLength="1"/>
      <g class="lkg"><line x1="0" x2="${W - pr}" y1="${yl}" y2="${yl}" class="lkl"/><rect x="${W - pr + 4}" y="${yl - 11}" width="62" height="22" rx="11" class="lkr"/><text x="${W - pr + 35}" y="${yl + 4}" text-anchor="middle" class="lkt">${RATE.toFixed(0)}</text></g>
      <g class="cross" hidden><line class="cx" y1="${pt}" y2="${H - pb}"/><circle r="5" class="cd"/></g><rect class="hit" x="0" y="0" width="${W - pr}" height="${H}"/></svg><div class="tip" hidden></div></div>
    <div class="chart-foot"><span class="live"></span><span id="lk">${locked ? 'Your locked rate' : 'Live rate'}</span><span class="sep-dot">·</span><span>Sample data. Live history needs a rate-history feed from the backend.</span></div>`;
  const svg = $('svg', el), cross = $('.cross', el), tip = $('.tip', el), wrap = $('.chart-wrap', el);
  $('.hit', el).addEventListener('pointermove', e => {
    const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, i = Math.max(0, Math.min(n - 1, Math.round(x / ((W - pr) / (n - 1)))));
    cross.hidden = false; $('.cx', el).setAttribute('x1', X(i)); $('.cx', el).setAttribute('x2', X(i)); $('.cd', el).setAttribute('cx', X(i)); $('.cd', el).setAttribute('cy', Y(d[i]));
    tip.hidden = false; tip.textContent = fmtN(d[i]); tip.style.left = Math.min(b.width - 90, Math.max(0, X(i) / W * b.width - 40)) + 'px'; tip.style.top = (Y(d[i]) / H * b.height - 40) + 'px';
  });
  $('.hit', el).addEventListener('pointerleave', () => { cross.hidden = true; tip.hidden = true; });
  $$('[data-range]', el).forEach(b => b.addEventListener('click', () => { deskRange = b.dataset.range; el.dataset.range = ''; window.deskChart(); }));
};


async function copyText(btn) {
  const v = btn.dataset.copy; let ok = false;
  try { await navigator.clipboard.writeText(v); ok = true; } catch (e) {
    try { const t = document.createElement('textarea'); t.value = v; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch (e2) {}
  }
  if (!ok) { toast('Couldn’t copy. Select the text and copy it.', 'info'); return; }
  const was = btn.innerHTML; btn.classList.add('copied'); btn.innerHTML = ICON.check + '<span>Copied</span>';
  setTimeout(() => { btn.classList.remove('copied'); btn.innerHTML = was; }, 1500);
}
function restart() { overlays.slice().forEach(o => o.close()); resetState(); mountedKey = ''; mount(); toast('Sample restarted'); }

document.addEventListener('click', e => {
  const cp = e.target.closest('[data-copy]'); if (cp) { copyText(cp); return; }
  if (e.target.closest('[data-reset]')) { restart(); return; }
  const sk = e.target.closest('#switcher [data-skin]'); if (sk) { setSkin(sk.dataset.skin); return; }
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); overlays.slice().forEach(o => o.close()); if (g.dataset.go === 'quote' && S.view !== 'quote') S.prevStep = 1; go(g.dataset.go); }
});

resetState();
const h0 = location.hash.slice(1);
S.skin = ['orbit', 'stage', 'desk'].includes(h0) ? h0 : 'stage';
document.documentElement.dataset.skin = S.skin;
gl3d().setSkin(S.skin);
mount();

/* small tactile details: magnetic primary buttons, tilting card in Orbit */
if (!REDUCED) {
  document.addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.btn.primary:not(:disabled):not(.is-loading)');
    $$('.btn.primary.mag').forEach(x => { if (x !== b) { x.classList.remove('mag'); x.style.translate = ''; } });
    if (b && b.classList.contains('block')) { const r = b.getBoundingClientRect(); b.classList.add('mag'); b.style.translate = `${((e.clientX - r.left) / r.width - .5) * 10}px ${((e.clientY - r.top) / r.height - .5) * 6}px`; }
    const c = $('.orbit .card');
    if (c) { c.style.setProperty('--ry', ((e.clientX / innerWidth - .5) * 5).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((e.clientY / innerHeight - .5) * -4).toFixed(2) + 'deg'); }
  });
}
updateSwitcher();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateSwitcher);
addEventListener('resize', updateSwitcher);
addEventListener('hashchange', () => setSkin(location.hash.slice(1)));


/* fit the cropped clip (x 0-386, y 44-362 of the 800x500 source) to the width of the art area */
function fitBand(){
  document.querySelectorAll('.art-band').forEach(b=>{
    const v=b.firstElementChild, W=b.parentElement.clientWidth, s=W/386;
    b.style.height=(318*s)+'px'; v.style.width=(800*s)+'px'; v.style.height=(500*s)+'px'; v.style.left='0'; v.style.top=(-44*s)+'px';
  });
}
addEventListener('resize',fitBand); new MutationObserver(fitBand).observe(document.getElementById('app'),{childList:true,subtree:true}); fitBand();

/* every primary button carries the same trailing icon chip, so none looks unbalanced */
function balanceButtons() {
  document.querySelectorAll('.btn.primary').forEach(b => {
    if (b.classList.contains('is-loading') || b.classList.contains('is-done') || b.classList.contains('noicon')) return;
    if (![...b.children].some(c => c.tagName.toLowerCase() === 'svg')) b.insertAdjacentHTML('beforeend', ICON.right);
  });
}
new MutationObserver(balanceButtons).observe(document.getElementById('app'), { childList: true, subtree: true }); balanceButtons();

/* "fill this first": Continue/Lock pressed while something is missing -> scroll to it and say so */
function nudge() {
  const v = S.view; let el = null, msg = '';
  if (v === 'quote') { if ($('#limit-note .note')) { el = $('#limit-note'); } else { el = $('#cny'); msg = 'Please enter an amount first.'; } }
  else if (v === 'recipient') {
    const R = S.rec;
    if (R.qr === 'scanning') { el = $('#drop'); msg = 'Reading the QR. One moment.'; }
    else if (R.qr !== 'ok') { el = $('#drop'); msg = 'Please add their QR code first.'; }
    else if (!validId(R.id)) { el = $('#i-aid'); msg = 'Please fill in the Alipay account first.'; }
    else { el = $('#i-aname'); msg = 'Please add their full name first.'; }
  } else if (v === 'review') {
    if (S.re.trim() === '' || S.re.trim() !== S.rec.id) { el = $('#reinp'); msg = 'Please re-enter the account ID first.'; }
    else { el = $('#att'); msg = 'Please tick this first.'; }
  }
  if (!el) return;
  document.querySelectorAll('.nudge').forEach(n => n.remove());
  const host = el.closest('.two') || el.closest('.field') || el.closest('.acard') || el;
  let p = null;
  if (msg) { p = document.createElement('p'); p.className = 'nudge'; p.setAttribute('role', 'alert'); p.textContent = msg; host.insertAdjacentElement('afterend', p); }
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const inp = el.matches('input') ? el : el.querySelector('input:not([type=checkbox])'); if (inp) setTimeout(() => inp.focus({ preventScroll: true }), 350);
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  const off = () => { if (p) p.remove(); el.classList.remove('shake'); };
  setTimeout(off, 5000); host.addEventListener('input', off, { once: true }); host.addEventListener('change', off, { once: true });
}
document.addEventListener('click', e => {
  const b = [...document.querySelectorAll('.btn.primary:disabled:not(.is-loading):not(.is-done)')].find(x => { const r = x.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
  if (b && (b.id === 'next' || b.id === 'lock')) nudge();
}, true);
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#handle') && $('#slide.disabled')) nudge(); }, true);
