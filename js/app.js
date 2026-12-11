'use strict';

/* ================= Constantes ================= */
const KEY = 'lucbudget.nexus.v1';
const PREF_KEY = 'lucbudget.prefs';
const PALETTES = {
  neon: { name: 'Néon', c: ['#22e5ff', '#8b5cf6', '#a3ff4d', '#ff4d9d'] },
  ocean: { name: 'Océan', c: ['#38bdf8', '#2563eb', '#2dd4bf', '#67e8f9'] },
  aurore: { name: 'Aurore', c: ['#f472b6', '#fb923c', '#facc15', '#f43f5e'] },
  foret: { name: 'Forêt', c: ['#34d399', '#10b981', '#bef264', '#a3e635'] },
  violet: { name: 'Violet', c: ['#c084fc', '#7c3aed', '#f0abfc', '#e879f9'] },
};
const CATS = [
  { id: 'logement', label: 'Logement', icon: '🏠', color: '#8b5cf6' },
  { id: 'alim', label: 'Alimentation', icon: '🛒', color: '#2af5b0' },
  { id: 'resto', label: 'Restaurants', icon: '🍽️', color: '#ff7a59' },
  { id: 'transport', label: 'Transport', icon: '🚆', color: '#38bdf8' },
  { id: 'loisirs', label: 'Loisirs', icon: '🎮', color: '#f472b6' },
  { id: 'sante', label: 'Santé', icon: '💊', color: '#fb7185' },
  { id: 'abos', label: 'Abonnements', icon: '📡', color: '#a3ff4d' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️', color: '#facc15' },
  { id: 'factures', label: 'Factures', icon: '💡', color: '#60a5fa' },
  { id: 'salaire', label: 'Salaire', icon: '💼', color: '#34d399' },
  { id: 'revenus', label: 'Revenus divers', icon: '💰', color: '#2dd4bf' },
  { id: 'epargne', label: 'Épargne', icon: '🏦', color: '#c084fc' },
  { id: 'autre', label: 'Autre', icon: '✨', color: '#94a3b8' },
];
const ACC_COLORS = ['#22e5ff', '#8b5cf6', '#a3ff4d', '#ff4d9d', '#ffc53d', '#38bdf8', '#fb7185'];
const KINDS = { op: 'Opération', recur: 'Récurrence', interest: 'Intérêts', adjust: 'Ajustement', transfer: 'Virement' };
const FREQ = { weekly: 'Hebdo', monthly: 'Mensuelle', quarterly: 'Trimestrielle', yearly: 'Annuelle' };
const FREQ_FACTOR = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };
const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const MONTHS_S = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
const WDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const FAR = '9999-12-31';

/* ================= Utilitaires ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const sum = a => a.reduce((s, x) => s + x, 0);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const P = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = P(s); d.setDate(d.getDate() + n); return iso(d); };
const ym = s => s.slice(0, 7);
const eom = m => { const [y, mm] = m.split('-').map(Number); return iso(new Date(y, mm, 0)); };
const addMonthYM = (m, n) => { const [y, mm] = m.split('-').map(Number); const d = new Date(y, mm - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const addMonthsISO = (s, n) => {
  const d = P(s), day = d.getDate();
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, last));
  return iso(r);
};
const monthLabel = m => { const [y, mm] = m.split('-').map(Number); return `${MONTHS[mm - 1]} ${y}`; };
const daysBetween = (a, b) => Math.round((P(b) - P(a)) / 864e5);
const fmtLong = s => P(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtDay = s => P(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const EUR = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const money = (n, sign = false) => {
  const s = EUR.format(Math.abs(n));
  if (n < 0) return '−' + s;
  return (sign && n > 0 ? '+' : '') + s;
};
const short = v => Math.abs(v) >= 1000 ? (v / 1000).toFixed(1).replace('.0', '') + 'k' : String(Math.round(v));
const CAT_BASE = CATS.map(c => ({ ...c }));
function applyCatOverrides() {
  CATS.splice(0, CATS.length, ...CAT_BASE.map(c => ({ ...c, ...((PR.cats || {})[c.id] || {}) })));
}
const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length - 1];
const catOptions = sel => CATS.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.icon} ${c.label}</option>`).join('');
const accOptions = (sel, list = S.accounts) => list.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)} (${a.type === 'epargne' ? 'épargne' : 'courant'})</option>`).join('');

/* ================= État & persistance ================= */
let S = load();
let PR = loadPrefs();
applyCatOverrides();
function loadPrefs() {
  try { return { name: 'Luc', palette: 'neon', light: false, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; }
  catch (e) { return { name: 'Luc', palette: 'neon', light: false }; }
}
function savePrefs() { localStorage.setItem(PREF_KEY, JSON.stringify(PR)); applyPrefs(); }
function applyPrefs() {
  const pal = PALETTES[PR.palette] || PALETTES.neon, [cy, vi, lime, pink] = pal.c, root = document.documentElement.style;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  root.setProperty('--cy', cy); root.setProperty('--vi', vi); root.setProperty('--lime', lime); root.setProperty('--pink', pink);
  root.setProperty('--cy-rgb', rgb(cy)); root.setProperty('--vi-rgb', rgb(vi)); root.setProperty('--pink-rgb', rgb(pink));
  document.body.classList.toggle('light', !!PR.light);
  document.querySelector('meta[name="theme-color"]').content = PR.light ? '#eef2fb' : '#05070d';
}
const ui = { tab: 'dash', month: ym(today()), year: new Date().getFullYear(), opAcc: 'all', opKind: 'all', opQ: '' };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { accounts: d.accounts || [], ops: d.ops || [], recs: d.recs || [] };
    }
  } catch (e) { console.warn(e); }
  return { accounts: [], ops: [], recs: [] };
}
function commit() {
  normalize();
  localStorage.setItem(KEY, JSON.stringify(S));
}

const acc = id => S.accounts.find(a => a.id === id);
const epargnes = () => S.accounts.filter(a => a.type === 'epargne');
const courants = () => S.accounts.filter(a => a.type === 'courant');

function balanceAt(id, date) {
  const a = acc(id); if (!a) return 0;
  let b = a.initial || 0;
  for (const o of S.ops) if (o.accountId === id && o.date <= date) b += o.amount;
  return r2(b);
}
function balanceOf(type, date) {
  return r2(sum(S.accounts.filter(a => a.type === type).map(a => balanceAt(a.id, date))));
}

/* ----- Récurrences ----- */
function recDates(r, to) {
  const out = [];
  for (let k = 0; k < 3000; k++) {
    const s = r.freq === 'weekly' ? addDays(r.start, 7 * k)
      : addMonthsISO(r.start, ({ monthly: 1, quarterly: 3, yearly: 12 }[r.freq] || 1) * k);
    if (s > to) break;
    if (r.end && s > r.end) break;
    out.push(s);
  }
  return out;
}
function syncRecurrences() {
  const t = today();
  for (const r of S.recs) {
    if (!r.done) r.done = [];
    for (const d of recDates(r, t)) {
      if (!r.done.includes(d)) {
        S.ops.push({ id: uid(), accountId: r.accountId, date: d, label: r.label, amount: r.amount, category: r.category, kind: 'recur', recId: r.id });
        r.done.push(d);
      }
    }
  }
}
// Récurrences du compte courant non encore passées (à venir jusqu'à `to`)
function pendingRecs(from, to) {
  const out = [];
  for (const r of S.recs) {
    const a = acc(r.accountId);
    if (!a || a.type !== 'courant') continue;
    const done = r.done || [];
    for (const d of recDates(r, to)) if (d > from && !done.includes(d)) out.push({ rec: r, date: d, amount: r.amount, label: r.label, accountId: r.accountId, category: r.category });
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}

/* ----- Intérêts mensuels (épargne) : recalculés de façon déterministe ----- */
function syncInterest() {
  const cur = ym(today());
  for (const a of S.accounts) {
    if (a.type !== 'epargne' || !(a.rate > 0)) continue;
    let m = ym(a.openDate || today());
    while (m < cur) {
      const end = eom(m);
      const b = balanceAt(a.id, end);
      let i = b > 0 ? r2(b * a.rate / 100 / 12) : 0;
      if (a.cap && b + i > a.cap) i = r2(Math.max(0, a.cap - b));
      if (i > 0) S.ops.push({ id: uid(), accountId: a.id, date: end, label: `Intérêts ${monthLabel(m)}`, amount: i, category: 'epargne', kind: 'interest' });
      m = addMonthYM(m, 1);
    }
  }
}
function normalize() {
  S.ops = S.ops.filter(o => o.kind !== 'interest');
  S.ops = S.ops.filter(o => acc(o.accountId));
  S.recs = S.recs.filter(r => acc(r.accountId));
  syncRecurrences();
  syncInterest();
}

/* ----- Flux ----- */
function isFlow(o) {
  if (o.kind === 'transfer' || o.kind === 'adjust') return false;
  const a = acc(o.accountId); if (!a) return false;
  return a.type === 'courant' || o.kind === 'interest';
}
function monthStats(m) {
  const r = { inc: 0, exp: 0, cat: {} };
  for (const o of S.ops) {
    if (ym(o.date) !== m || !isFlow(o)) continue;
    if (o.amount >= 0) r.inc += o.amount;
    else { r.exp += -o.amount; r.cat[o.category] = (r.cat[o.category] || 0) - o.amount; }
  }
  r.inc = r2(r.inc); r.exp = r2(r.exp); r.net = r2(r.inc - r.exp);
  return r;
}
function checkLimits(a, delta, excludeId) {
  if (a.type !== 'epargne') return null;
  let b = balanceAt(a.id, FAR);
  if (excludeId) { const o = S.ops.find(x => x.id === excludeId); if (o && o.accountId === a.id && o.kind !== 'interest') b -= o.amount; }
  const nb = r2(b + delta);
  if (nb < 0) return 'Le solde de l’épargne ne peut pas être négatif.';
  if (a.cap && nb > a.cap) return `Plafond de ${money(a.cap)} dépassé.`;
  return null;
}

/* ================= Graphiques SVG maison ================= */
function lineSVG(pts, opt = {}) {
  if (!pts.length) return '';
  const W = 340, H = opt.h || 160, pl = 6, pr = 8, pt = 12, pb = opt.labels === false ? 6 : 20;
  const vals = pts.map(p => p.v);
  let min = Math.min(0, ...vals), max = Math.max(0, ...vals);
  if (min === max) max = min + 1;
  const X = i => pl + (W - pl - pr) * (pts.length === 1 ? 0.5 : i / (pts.length - 1));
  const Y = v => pt + (H - pt - pb) * (max - v) / (max - min);
  const ai = pts.map((_, i) => i).filter(i => !pts[i].f);
  const fi = pts.map((_, i) => i).filter(i => pts[i].f);
  if (fi.length && ai.length) fi.unshift(ai[ai.length - 1]);
  const path = idx => idx.map((i, k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)},${Y(pts[i].v).toFixed(1)}`).join('');
  const gid = 'g' + Math.random().toString(36).slice(2, 8);
  const col = opt.color || '#22e5ff';
  const area = ai.length > 1 ? `${path(ai)}L${X(ai[ai.length - 1]).toFixed(1)},${Y(min).toFixed(1)}L${X(ai[0]).toFixed(1)},${Y(min).toFixed(1)}Z` : '';
  const last = ai.length ? ai[ai.length - 1] : pts.length - 1;
  let labels = '';
  pts.forEach((p, i) => { if (p.l) labels += `<text x="${X(i).toFixed(1)}" y="${H - 4}" class="axis" text-anchor="middle">${esc(p.l)}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" preserveAspectRatio="none" style="height:${H}px">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".42"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
    <line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(255,255,255,.14)" stroke-dasharray="3 4"/>
    ${area ? `<path d="${area}" fill="url(#${gid})"/>` : ''}
    ${ai.length > 1 ? `<path d="${path(ai)}" class="ln" stroke="${col}"/>` : ''}
    ${fi.length > 1 ? `<path d="${path(fi)}" class="ln" stroke="#ff4d9d" stroke-dasharray="5 5"/>` : ''}
    <circle cx="${X(last).toFixed(1)}" cy="${Y(pts[last].v).toFixed(1)}" r="4" fill="${col}"><animate attributeName="r" values="3;6;3" dur="2s" repeatCount="indefinite"/></circle>
    ${labels}</svg>`;
}
function barsSVG(labels, series, opt = {}) {
  const W = 340, H = opt.h || 180, pl = 30, pb = 20, pt = 8, pr = 4;
  const all = series.flatMap(s => s.values);
  let max = Math.max(0, ...all), min = Math.min(0, ...all);
  if (max === min) max = min + 1;
  const Y = v => pt + (H - pt - pb) * (max - v) / (max - min);
  const n = labels.length, gw = (W - pl - pr) / n, bw = gw * 0.72 / series.length;
  let g = '';
  for (let k = 0; k <= 3; k++) {
    const v = min + (max - min) * k / 3;
    g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${pl - 5}" y="${Y(v) + 3}" class="axis" text-anchor="end">${short(v)}</text>`;
  }
  labels.forEach((l, i) => {
    const x0 = pl + i * gw + gw * 0.14;
    series.forEach((s, j) => {
      const v = s.values[i] || 0;
      const yy = Y(Math.max(v, 0)), y0 = Y(Math.min(v, 0));
      g += `<rect class="bar" x="${(x0 + j * bw).toFixed(1)}" y="${yy.toFixed(1)}" width="${(bw * 0.92).toFixed(1)}" height="${Math.max(1, y0 - yy).toFixed(1)}" rx="3" fill="${s.color}"><title>${esc(s.name)} · ${esc(l)} : ${money(v)}</title></rect>`;
    });
    g += `<text x="${(pl + i * gw + gw / 2).toFixed(1)}" y="${H - 4}" class="axis" text-anchor="middle">${esc(l)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${g}</svg>`;
}
function donutSVG(items, centerTop, centerBottom) {
  const total = sum(items.map(i => i.value));
  const R = 56, C = 2 * Math.PI * R;
  let off = 0, segs = '';
  if (total > 0) items.forEach(it => {
    const len = C * it.value / total;
    segs += `<circle r="${R}" cx="80" cy="80" fill="none" stroke="${it.color}" stroke-width="18" stroke-dasharray="${Math.max(0, len - 2).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 80 80)" style="filter:drop-shadow(0 0 6px ${it.color})"><title>${esc(it.label)} : ${money(it.value)}</title></circle>`;
    off += len;
  });
  return `<svg viewBox="0 0 160 160" width="160" height="160" class="chart" style="width:160px;height:160px;flex:none">
    <circle r="${R}" cx="80" cy="80" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="18"/>${segs}
    <text x="80" y="76" text-anchor="middle" fill="#e8edff" font-size="13" font-weight="700">${esc(centerTop)}</text>
    <text x="80" y="95" text-anchor="middle" fill="#7d8aa8" font-size="9">${esc(centerBottom)}</text></svg>`;
}
function ringHTML(pct, color = 'var(--cy)', label = '', size = 74) {
  const p = Math.max(0, Math.min(100, pct));
  const R = 32, C = 2 * Math.PI * R;
  return `<div class="ring-wrap" style="width:${size}px;height:${size}px"><svg viewBox="0 0 80 80" width="${size}" height="${size}">
    <circle r="${R}" cx="40" cy="40" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="7"/>
    <circle r="${R}" cx="40" cy="40" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * p / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 40 40)" style="filter:drop-shadow(0 0 5px ${color})"/></svg>
    <span>${label}</span></div>`;
}
function hbarsHTML(items, total) {
  if (!items.length) return '<div class="empty"><b>∅</b>Aucune dépense</div>';
  const max = Math.max(...items.map(i => i.value), 1);
  return items.map(it => `<div class="hbar"><span>${it.icon} ${esc(it.label)}</span>
    <div class="track"><div style="width:${(it.value / max * 100).toFixed(1)}%;background:${it.color};color:${it.color}"></div></div>
    <span>${total ? Math.round(it.value / total * 100) : 0}%</span></div>`).join('');
}
function heatHTML(year, map) {
  const start = P(`${year}-01-01`);
  const wd = (start.getDay() + 6) % 7;
  const days = (new Date(year, 1, 29).getMonth() === 1) ? 366 : 365;
  const max = Math.max(1, ...Object.values(map));
  let cells = '';
  for (let i = 0; i < wd; i++) cells += '<i class="ph"></i>';
  for (let d = 0; d < days; d++) {
    const k = iso(new Date(year, 0, 1 + d));
    const v = map[k] || 0;
    const lvl = v === 0 ? 0 : Math.min(4, Math.ceil(v / max * 4));
    cells += `<i class="l${lvl}" title="${fmtDay(k)} · ${money(v)}"></i>`;
  }
  return `<div class="heat">${cells}</div>`;
}
function insightHTML(icon, text) { return `<div class="insight"><i>${icon}</i><span>${text}</span></div>`; }

/* ================= Vues ================= */
const views = { dash: viewDash, ops: viewOps, comptes: viewComptes, epargne: viewEpargne, recur: viewRecur, stats: viewStats };

function render() {
  $('#view').innerHTML = views[ui.tab]();
  document.querySelectorAll('.dock [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
}

/* ----- Tableau de bord ----- */
function viewDash() {
  const t = today(), em = eom(ym(t));
  const cur = balanceOf('courant', t);
  const pend = pendingRecs(t, em);
  const pendNet = r2(sum(pend.map(p => p.amount)));
  const futOps = S.ops.filter(o => { const a = acc(o.accountId); return a && a.type === 'courant' && o.date > t && o.date <= em; });
  const futNet = r2(sum(futOps.map(o => o.amount)));
  const endM = r2(cur + pendNet + futNet);
  const dLeft = daysBetween(t, em) + 1;
  const dayOfM = +t.slice(8), dim = dLeft + dayOfM - 1;
  const budgetDay = Math.max(0, endM) / dLeft;

  // Série : 30 jours passés + prévision jusqu'à fin de mois
  const deltas = {};
  for (const o of S.ops) { const a = acc(o.accountId); if (a && a.type === 'courant' && o.date > t && o.date <= em) deltas[o.date] = (deltas[o.date] || 0) + o.amount; }
  for (const p of pend) deltas[p.date] = (deltas[p.date] || 0) + p.amount;
  const pts = [];
  let run = balanceOf('courant', addDays(t, -30));
  for (let i = -29; i <= 0; i++) {
    const d = addDays(t, i);
    run = r2(run + S.ops.filter(o => o.date === d && isCourantOp(o)).reduce((s, o) => s + o.amount, 0));
    pts.push({ v: run, l: i % 7 === 0 ? fmtDay(d).split(' ').slice(1).join(' ') : '' });
  }
  for (let i = 1; i <= daysBetween(t, em); i++) {
    const d = addDays(t, i);
    run = r2(run + (deltas[d] || 0));
    pts.push({ v: run, f: true, l: i === daysBetween(t, em) ? 'Fin' : '' });
  }

  // Épargne (à part)
  const sav = balanceOf('epargne', t);
  const savInt = epargnes().reduce((s, a) => {
    const b = balanceAt(a.id, t);
    let i = a.rate ? b * a.rate / 100 / 12 : 0;
    if (a.cap) i = Math.min(i, Math.max(0, a.cap - b));
    return s + Math.max(0, i);
  }, 0);
  const savYear = S.ops.filter(o => o.kind === 'interest' && o.date.startsWith(String(new Date().getFullYear()))).reduce((s, o) => s + o.amount, 0);

  // Flux 6 mois
  const months = Array.from({ length: 6 }, (_, i) => addMonthYM(ym(t), i - 5));
  const ms = months.map(monthStats);
  const flow = barsSVG(months.map(m => MONTHS_S[+m.slice(5) - 1]), [
    { name: 'Revenus', color: '#2af5b0', values: ms.map(m => m.inc) },
    { name: 'Dépenses', color: '#ff5d7a', values: ms.map(m => -m.exp) },
  ]);

  // Dépenses du mois
  const cur_ms = ms[5];
  const catItems = Object.entries(cur_ms.cat).map(([id, v]) => ({ ...catOf(id), label: catOf(id).label, value: v })).sort((a, b) => b.value - a.value);
  const donut = donutSVG(catItems.map(c => ({ label: c.label, value: c.value, color: c.color })), money(cur_ms.exp), 'dépensé ce mois');

  // Insights
  const prev = ms[4];
  const insights = [];
  if (endM < 0) insights.push(insightHTML('⚠️', `Solde fin de mois négatif (${money(endM)}). Réduis les dépenses ou reporte une récurrence.`));
  else insights.push(insightHTML('🎯', `Tu peux dépenser environ <b>${money(budgetDay)}</b> par jour jusqu'à la fin du mois.`));
  if (prev.exp > 0 && cur_ms.exp > 0) {
    const d = Math.round((cur_ms.exp / prev.exp - 1) * 100);
    insights.push(insightHTML(d > 0 ? '📈' : '📉', `Dépenses ${d > 0 ? 'en hausse' : 'en baisse'} de <b>${Math.abs(d)}%</b> par rapport au mois dernier.`));
  }
  if (epargnes().length) insights.push(insightHTML('🏦', `Intérêts estimés ce mois : <b>${money(r2(savInt))}</b>, capitalisés en fin de mois.`));

  // Comptes
  const cards = courants().map(a => accCard(a, t)).join('') || `<div class="card empty"><b>▣</b>Ajoute un compte courant pour commencer.</div>`;
  const savCards = epargnes().map(a => {
    const b = balanceAt(a.id, t);
    const pct = a.cap ? b / a.cap * 100 : 0;
    return `<div class="op" style="--c:${a.color}"><div class="ico" style="background:${a.color}22;color:${a.color}">◆</div>
      <div class="grow"><b>${esc(a.name)}</b><small>${a.rate ? a.rate + ' % / an' : 'Sans taux'}${a.cap ? ' · plafond ' + money(a.cap) : ''}</small>
      ${a.cap ? `<div class="progress"><div style="width:${Math.min(100, pct).toFixed(1)}%"></div></div>` : ''}</div>
      <div class="amt" style="color:${a.color}">${money(b)}</div></div>`;
  }).join('') || '<div class="empty">Aucun compte épargne</div>';

  // À venir 30 jours
  const upcoming = pendingRecs(t, addDays(t, 30)).slice(0, 8);
  const upHTML = upcoming.map(p => opRow({ label: p.label, amount: p.amount, category: p.category, accountId: p.accountId, kind: 'recur', date: p.date }, false)).join('') || '<div class="empty">Rien de prévu sur 30 jours.</div>';

  const recent = [...S.ops].sort((a, b) => b.date.localeCompare(a.date) || (b.id > a.id ? 1 : -1)).slice(0, 6);

  return `<div class="view">
    <div class="head"><div><small>${fmtLong(t)}</small><h1>Bonjour${PR.name ? ' ' + esc(PR.name) : ''}</h1></div>
      <button class="btn sm" data-act="op-new">+ Opération</button></div>

    <section class="card glow">
      <div class="hero-top">
        <div><small>SOLDE DU JOUR · COURANTS</small><div class="big grad">${money(cur)}</div></div>
        ${ringHTML(dayOfM / dim * 100, 'var(--cy)', Math.round(dayOfM / dim * 100) + '%<small>du mois</small>')}
      </div>
      <div class="fin">
        <div><small>Solde fin de mois</small><b class="${endM < 0 ? 'neg' : 'pos'}">${money(endM)}</b></div>
        <div><small>± Récurrences restantes (net)</small><b class="${pendNet < 0 ? 'neg' : 'pos'}">${money(pendNet, true)}</b></div>
        <div><small>± Opérations planifiées</small><b>${money(futNet, true)}</b></div>
        <div><small>Budget / jour</small><b>${money(budgetDay)}</b></div>
      </div>
      ${lineSVG(pts, { h: 150, color: '#22e5ff' })}
      <small>30 derniers jours · pointillés = prévision jusqu'à fin de mois</small>
    </section>

    <div class="section-h"><h2>Épargne · à part</h2><small>${money(sav)} · intérêts estimés ${money(r2(savInt))}/mois</small></div>
    <div class="card">${savCards}<div class="row-line"><span>Intérêts versés cette année</span><b class="pos">${money(r2(savYear), true)}</b></div></div>

    <div class="section-h"><h2>Comptes courants</h2><button class="btn sm ghost" data-act="acc-new">+ Compte</button></div>
    <div class="scroll-x">${cards}</div>

    <div class="grid2">
      <div class="card"><h3>Flux · 6 derniers mois</h3>${flow}
        <div class="legend"><div><span class="dot" style="background:#2af5b0;color:#2af5b0"></span><span>Revenus</span><b>${money(cur_ms.inc)}</b></div>
        <div><span class="dot" style="background:#ff5d7a;color:#ff5d7a"></span><span>Dépenses</span><b>${money(-cur_ms.exp)}</b></div></div></div>
      <div class="card"><h3>Dépenses du mois</h3>
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:center">${donut}
        <div class="legend" style="flex:1;min-width:150px">${catItems.slice(0, 5).map(c => `<div><span class="dot" style="background:${c.color};color:${c.color}"></span><span>${c.icon} ${c.label}</span><b>${money(-c.value)}</b></div>`).join('') || '<small>Aucune dépense ce mois</small>'}</div></div></div>
    </div>

    <div class="section-h"><h2>Analyse</h2></div>
    <div class="card">${insights.join('')}</div>

    <div class="section-h"><h2>À venir · 30 jours</h2></div>
    <div class="card">${upHTML}</div>

    <div class="section-h"><h2>Dernières opérations</h2><button class="btn sm ghost" data-tab="ops">Tout voir</button></div>
    <div class="card">${recent.map(o => opRow(o, true)).join('') || '<div class="empty"><b>☰</b>Aucune opération</div>'}</div>
  </div>`;
}
function isCourantOp(o) { const a = acc(o.accountId); return a && a.type === 'courant'; }

function accCard(a, t) {
  const b = balanceAt(a.id, t);
  const em = eom(ym(t));
  const pend = pendingRecs(t, em).filter(p => p.accountId === a.id);
  const endA = r2(balanceAt(a.id, em) + sum(pend.map(p => p.amount)));
  const spark = [];
  for (let i = 5; i >= 0; i--) spark.push({ v: balanceAt(a.id, eom(addMonthYM(ym(t), -i))) });
  const nOps = S.ops.filter(o => o.accountId === a.id && ym(o.date) === ym(t)).length;
  return `<div class="card acc" style="--c:${a.color};margin:0">
    <div class="acc-head"><div class="acc-name"><span class="dot" style="background:${a.color};color:${a.color}"></span><b>${esc(a.name)}</b></div>
      <span class="pill">${nOps} op. ce mois</span></div>
    <div class="mid ${b < 0 ? 'neg' : ''}">${money(b)}</div>
    <div class="sub-line">Fin de mois prévu : <b class="${endA < 0 ? 'neg' : ''}">${money(endA)}</b></div>
    <div class="spark">${lineSVG(spark.map((p, i) => ({ v: p.v, l: '' })), { h: 46, color: a.color, labels: false })}</div>
    <div class="actions-row"><button class="btn sm ghost" data-act="op-new" data-acc="${a.id}">+ Opé</button>
      <button class="btn sm ghost" data-act="acc-adjust" data-id="${a.id}">Solde</button>
      <button class="icon-btn sm" data-act="acc-edit" data-id="${a.id}">✎</button></div>
  </div>`;
}

function opRow(o, showAcc = true) {
  const c = catOf(o.category);
  const a = acc(o.accountId);
  const kindTag = o.kind && o.kind !== 'op' ? `<span class="pill">${KINDS[o.kind] || ''}</span>` : '';
  const actions = o.kind === 'interest' ? '' : `<div class="acts">
      <button class="icon-btn sm" data-act="op-edit" data-id="${o.id}" title="Modifier">✎</button>
      <button class="icon-btn sm danger" data-act="op-del" data-id="${o.id}" title="Supprimer">🗑</button></div>`;
  return `<div class="op">
    <div class="ico" style="background:${c.color}22;color:${c.color}">${c.icon}</div>
    <div class="grow"><b>${esc(o.label)}</b><small>${showAcc && a ? esc(a.name) + ' · ' : ''}${fmtDay(o.date)} ${kindTag}</small></div>
    <div class="amt ${o.amount < 0 ? 'neg' : 'pos'}">${money(o.amount, true)}</div>${actions}</div>`;
}

/* ----- Opérations ----- */
function viewOps() {
  return `<div class="view">
    <div class="head"><div><h1>Opérations</h1><small>Historique, édition et suppression</small></div>
      <div style="display:flex;gap:6px"><button class="btn sm ghost" data-act="transfer">Virement</button><button class="btn sm" data-act="op-new">+ Opé</button></div></div>
    <div class="card toolbar">
      <div class="mnav"><button class="icon-btn" data-act="nav-month" data-dir="-1">‹</button><b>${monthLabel(ui.month)}</b><button class="icon-btn" data-act="nav-month" data-dir="1">›</button></div>
      <select data-set="opAcc"><option value="all">Tous les comptes</option>${S.accounts.map(a => `<option value="${a.id}" ${ui.opAcc === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>
      <select data-set="opKind"><option value="all">Tous les types</option>${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${ui.opKind === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <input placeholder="Rechercher…" value="${esc(ui.opQ)}" data-set="opQ">
    </div>
    <div id="opsList">${opsListHTML()}</div>
  </div>`;
}
function opsListHTML() {
  const q = ui.opQ.trim().toLowerCase();
  const list = S.ops.filter(o => ym(o.date) === ui.month
    && (ui.opAcc === 'all' || o.accountId === ui.opAcc)
    && (ui.opKind === 'all' || o.kind === ui.opKind)
    && (!q || (o.label + ' ' + catOf(o.category).label + ' ' + (acc(o.accountId)?.name || '')).toLowerCase().includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.id > a.id ? 1 : -1));
  if (!list.length) return `<div class="card empty"><b>☰</b>Aucune opération pour ces filtres.</div>`;
  const inc = r2(sum(list.filter(o => o.amount > 0).map(o => o.amount)));
  const out = r2(sum(list.filter(o => o.amount < 0).map(o => o.amount)));
  let html = `<div class="card" style="display:flex;justify-content:space-around;text-align:center;padding:12px">
    <div><small>Entrées</small><div class="pos"><b>${money(inc)}</b></div></div>
    <div><small>Sorties</small><div class="neg"><b>${money(out)}</b></div></div>
    <div><small>Solde net</small><div><b>${money(r2(inc + out), true)}</b></div></div></div>`;
  let lastDay = '';
  for (const o of list) {
    if (o.date !== lastDay) { lastDay = o.date; html += `<div class="op-day">${fmtLong(o.date)}</div>`; }
    html += opRow(o, true);
  }
  return html;
}

/* ----- Comptes courants ----- */
function viewComptes() {
  const t = today(), em = eom(ym(t));
  const cs = courants();
  const tot = balanceOf('courant', t);
  const pendTot = r2(sum(pendingRecs(t, em).map(p => p.amount)));
  return `<div class="view">
    <div class="head"><div><h1>Comptes courants</h1><small>Solde manuel, opérations et récurrences</small></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn sm ghost" data-act="transfer">Virement</button><button class="btn sm" data-act="acc-new">+ Compte</button></div></div>
    <div class="kpis">
      <div class="kpi" style="--c:var(--cy)"><small>Solde total</small><b>${money(tot)}</b></div>
      <div class="kpi" style="--c:var(--ok)"><small>Fin de mois prévu</small><b>${money(r2(tot + pendTot + S.ops.filter(o => isCourantOp(o) && o.date > t && o.date <= em).reduce((s, o) => s + o.amount, 0)))}</b></div>
      <div class="kpi" style="--c:var(--pink)"><small>Récurrences restantes (net)</small><b class="${pendTot < 0 ? 'neg' : 'pos'}">${money(pendTot, true)}</b></div>
      <div class="kpi" style="--c:var(--vi)"><small>Comptes</small><b>${cs.length}</b></div>
    </div>
    <div class="grid2">${cs.map(a => accCard(a, t)).join('') || '<div class="card empty"><b>▣</b>Aucun compte. Crée ton premier compte courant.</div>'}</div>
    <div class="section-h"><h2>Gestion</h2></div>
    <div class="card">${cs.map(a => `<div class="row-line"><span><span class="dot" style="background:${a.color};color:${a.color};display:inline-block;margin-right:8px"></span>${esc(a.name)}</span>
      <span class="acts"><button class="btn sm ghost" data-act="acc-edit" data-id="${a.id}">Modifier</button><button class="btn sm danger" data-act="acc-del" data-id="${a.id}">Supprimer</button></span></div>`).join('') || '<small>—</small>'}</div>
  </div>`;
}

/* ----- Épargne ----- */
function viewEpargne() {
  const t = today(), y = ui.year, ys = String(y);
  const ep = epargnes();
  const curY = new Date().getFullYear();
  const intOf = (id, m) => r2(sum(S.ops.filter(o => o.accountId === id && o.kind === 'interest' && ym(o.date) === m).map(o => o.amount)));
  const months = Array.from({ length: 12 }, (_, i) => `${ys}-${pad(i + 1)}`);
  const totalSav = balanceOf('epargne', t);
  const yearInt = r2(sum(S.ops.filter(o => o.kind === 'interest' && o.date.startsWith(ys)).map(o => o.amount)));
  const avgRate = ep.length ? ep.reduce((s, a) => s + (a.rate || 0), 0) / ep.length : 0;
  const cap = ep.reduce((s, a) => s + (a.cap || 0), 0);

  const series = ep.map(a => ({ name: a.name, color: a.color, values: months.map(m => intOf(a.id, m)) }));
  const barChart = ep.length ? barsSVG(months.map((m, i) => MONTHS_S[i]), series, { h: 170 }) : '';

  // Projection 36 mois (intérêts composés mensuels + plafond)
  const proj = [];
  for (let n = 0; n <= 36; n++) {
    let tot = 0;
    for (const a of ep) {
      let b = balanceAt(a.id, t);
      for (let k = 0; k < n; k++) { let i = b > 0 ? b * (a.rate || 0) / 100 / 12 : 0; if (a.cap) i = Math.min(i, Math.max(0, a.cap - b)); b += i; }
      tot += b;
    }
    proj.push({ v: r2(tot), f: n > 0, l: n % 12 === 0 ? (n === 0 ? 'Auj.' : '+' + n / 12 + 'a') : '' });
  }

  // Tableau mensuel
  const rows = months.map((m, i) => {
    const end = eom(m);
    const contrib = r2(sum(S.ops.filter(o => ym(o.date) === m && epargnes().some(a => a.id === o.accountId) && o.kind !== 'interest').map(o => o.amount)));
    const intr = r2(sum(ep.map(a => intOf(a.id, m))));
    const bal = end <= t ? balanceOf('epargne', end) : null;
    return `<tr><td>${MONTHS[i]}</td><td class="${contrib < 0 ? 'neg' : contrib > 0 ? 'pos' : ''}">${contrib ? money(contrib, true) : '—'}</td><td class="pos">${intr ? money(intr, true) : '—'}</td><td>${bal === null ? '<small>—</small>' : money(bal)}</td></tr>`;
  }).join('');

  // Statistiques annuelles
  const firstY = Math.min(curY, ...ep.map(a => +ym(a.openDate || t).slice(0, 4)));
  const yrRows = [];
  for (let yy = curY; yy >= firstY; yy--) {
    const it = r2(sum(S.ops.filter(o => o.kind === 'interest' && o.date.startsWith(String(yy))).map(o => o.amount)));
    const endB = balanceOf('epargne', `${yy}-12-31`);
    const startB = balanceOf('epargne', `${yy - 1}-12-31`);
    const growth = startB > 0 ? (endB - startB) / startB * 100 : null;
    yrRows.push(`<tr><td>${yy}</td><td class="pos">${money(it, true)}</td><td>${money(endB)}</td><td>${growth === null ? '—' : (growth >= 0 ? '+' : '') + growth.toFixed(2) + ' %'}</td></tr>`);
  }

  const accs = ep.map(a => {
    const b = balanceAt(a.id, t);
    const pct = a.cap ? b / a.cap * 100 : 0;
    const iy = r2(sum(S.ops.filter(o => o.accountId === a.id && o.kind === 'interest' && o.date.startsWith(ys)).map(o => o.amount)));
    const nextI = r2(a.rate ? Math.min(b * a.rate / 100 / 12 || 0, a.cap ? Math.max(0, a.cap - b) : Infinity) : 0);
    return `<div class="card acc" style="--c:${a.color}">
      <div class="acc-head"><div class="acc-name"><span class="dot" style="background:${a.color};color:${a.color}"></span><b>${esc(a.name)}</b></div>
        <span class="pill on">${a.rate || 0} % / an</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;position:relative;margin-top:8px">
        <div><div class="mid">${money(b)}</div><small>Intérêts ${ys} : <b class="pos">${money(iy, true)}</b></small></div>
        ${a.cap ? ringHTML(pct, a.color, Math.round(pct) + '%<small>plafond</small>', 80) : ''}</div>
      <div class="sub-line" style="margin-top:8px">${a.cap ? `Plafond ${money(a.cap)} · reste ${money(a.cap - b)}` : 'Sans plafond'} · prochain intérêt estimé ${money(nextI)}</div>
      <div class="actions-row"><button class="btn sm" data-act="op-new" data-acc="${a.id}">+ Versement</button>
        <button class="btn sm ghost" data-act="acc-adjust" data-id="${a.id}">Solde</button>
        <button class="btn sm ghost" data-act="acc-edit" data-id="${a.id}">Modifier</button>
        <button class="btn sm danger" data-act="acc-del" data-id="${a.id}">Supprimer</button></div>
    </div>`;
  }).join('') || `<div class="card empty"><b>◆</b>Crée un compte épargne (nom, plafond, taux annuel). Les intérêts sont calculés chaque mois.</div>`;

  return `<div class="view">
    <div class="head"><div><h1>Épargne</h1><small>Taux annuel appliqué chaque mois</small></div>
      <div style="display:flex;gap:6px"><button class="btn sm ghost" data-act="transfer">Virement</button><button class="btn sm" data-act="acc-new">+ Épargne</button></div></div>
    <div class="card toolbar" style="justify-content:center"><div class="mnav"><button class="icon-btn" data-act="nav-year" data-dir="-1">‹</button><b style="min-width:80px">${ys}</b><button class="icon-btn" data-act="nav-year" data-dir="1">›</button></div></div>
    <div class="kpis">
      <div class="kpi" style="--c:var(--lime)"><small>Épargne totale</small><b>${money(totalSav)}</b></div>
      <div class="kpi" style="--c:var(--ok)"><small>Intérêts ${ys}</small><b class="pos">${money(yearInt, true)}</b></div>
      <div class="kpi" style="--c:var(--cy)"><small>Taux moyen</small><b>${avgRate.toFixed(2)} %</b></div>
      <div class="kpi" style="--c:var(--pink)"><small>Plafonds cumulés</small><b>${cap ? money(cap) : '—'}</b></div>
    </div>
    <div class="grid2">${accs}</div>
    <div class="section-h"><h2>Intérêts mensuels · ${ys}</h2></div>
    <div class="card">${barChart || '<div class="empty">Aucune donnée</div>'}</div>
    <div class="grid2">
      <div class="card"><h3>Mois par mois · ${ys}</h3>
        <div style="overflow-x:auto"><table class="tbl"><tr><th>Mois</th><th>Versements</th><th>Intérêts</th><th>Solde fin</th></tr>${rows}</table></div></div>
      <div class="card"><h3>Statistiques par année</h3>
        <div style="overflow-x:auto"><table class="tbl"><tr><th>Année</th><th>Intérêts</th><th>Solde 31/12</th><th>Évol.</th></tr>${yrRows.join('') || '<tr><td colspan="4">—</td></tr>'}</table></div></div>
    </div>
    <div class="section-h"><h2>Projection · 3 ans (intérêts composés)</h2></div>
    <div class="card">${proj.length > 1 ? lineSVG(proj, { h: 170, color: '#a3ff4d' }) : '<div class="empty">Ajoute un taux pour voir la projection</div>'}
      <small>Hypothèse : aucun versement supplémentaire, capitalisation mensuelle, plafonds respectés.</small></div>
  </div>`;
}

/* ----- Récurrences ----- */
function viewRecur() {
  const t = today();
  const active = S.recs.filter(r => acc(r.accountId)?.type === 'courant' && (!r.end || r.end >= t));
  const eq = r => r.amount * (FREQ_FACTOR[r.freq] || 1);
  const monthlyIn = r2(sum(active.filter(r => r.amount > 0).map(eq)));
  const monthlyOut = r2(sum(active.filter(r => r.amount < 0).map(eq)));
  const byCat = {};
  active.filter(r => r.amount < 0).forEach(r => { byCat[r.category] = (byCat[r.category] || 0) + -eq(r); });
  const items = Object.entries(byCat).map(([id, v]) => ({ ...catOf(id), label: catOf(id).label, value: r2(v) })).sort((a, b) => b.value - a.value);
  const donut = donutSVG(items.map(i => ({ label: i.label, value: i.value, color: i.color })), money(-monthlyOut), 'par mois');

  const list = S.recs.map(r => {
    const next = recDates(r, addDays(t, 800)).find(d => d > t);
    const c = catOf(r.category);
    const a = acc(r.accountId);
    return `<div class="op" style="${r.end && r.end < t ? 'opacity:.5' : ''}">
      <div class="ico" style="background:${c.color}22;color:${c.color}">${c.icon}</div>
      <div class="grow"><b>${esc(r.label)}</b><small>${FREQ[r.freq]} · ${esc(a?.name || '')} · prochaine ${next ? fmtDay(next) : 'terminée'}</small></div>
      <div class="amt ${r.amount < 0 ? 'neg' : 'pos'}">${money(r.amount, true)}</div>
      <div class="acts"><button class="icon-btn sm" data-act="rec-edit" data-id="${r.id}">✎</button><button class="icon-btn sm danger" data-act="rec-del" data-id="${r.id}">🗑</button></div></div>`;
  }).join('');

  const timeline = pendingRecs(t, addDays(t, 60));
  const tl = {};
  timeline.forEach(p => { (tl[p.date] = tl[p.date] || []).push(p); });
  const tlHTML = Object.keys(tl).map(d => `<div class="op-day">${fmtLong(d)}</div>` + tl[d].map(p => opRow({ label: p.label, amount: p.amount, category: p.category, accountId: p.accountId, kind: 'recur', date: p.date }, false)).join('')).join('')
    || '<div class="empty">Aucune échéance sur 60 jours.</div>';

  return `<div class="view">
    <div class="head"><div><h1>Récurrences</h1><small>Compte courant · appliquées automatiquement à leur date</small></div>
      <button class="btn sm" data-act="rec-new">+ Récurrence</button></div>
    <div class="kpis">
      <div class="kpi" style="--c:var(--ok)"><small>Entrées / mois</small><b class="pos">${money(monthlyIn, true)}</b></div>
      <div class="kpi" style="--c:var(--pink)"><small>Charges / mois</small><b class="neg">${money(monthlyOut)}</b></div>
      <div class="kpi" style="--c:var(--cy)"><small>Solde net / mois</small><b>${money(r2(monthlyIn + monthlyOut), true)}</b></div>
      <div class="kpi" style="--c:var(--vi)"><small>Actives</small><b>${active.length}</b></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>Répartition des charges</h3>
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center">${donut}
          <div class="legend" style="flex:1;min-width:140px">${items.slice(0, 6).map(c => `<div><span class="dot" style="background:${c.color};color:${c.color}"></span><span>${c.icon} ${c.label}</span><b>${money(-c.value)}</b></div>`).join('') || '<small>Aucune charge</small>'}</div></div></div>
      <div class="card"><h3>Échéances · 60 jours</h3>${tlHTML}</div>
    </div>
    <div class="section-h"><h2>Toutes les récurrences</h2></div>
    <div class="card">${list || '<div class="empty"><b>↻</b>Aucune récurrence. Ajoute ton salaire, ton loyer, tes abonnements…</div>'}</div>
  </div>`;
}

/* ----- Statistiques ----- */
function viewStats() {
  const t = today(), y = ui.year, ys = String(y), curY = new Date().getFullYear();
  const months = Array.from({ length: 12 }, (_, i) => `${ys}-${pad(i + 1)}`);
  const ms = months.map(monthStats);
  const lastIdx = y === curY ? +t.slice(5, 7) - 1 : (y < curY ? 11 : -1);
  const inc = r2(sum(ms.map(m => m.inc))), exp = r2(sum(ms.map(m => m.exp)));
  const net = r2(inc - exp);
  const rate = inc > 0 ? Math.round(net / inc * 100) : 0;
  const active = ms.slice(0, lastIdx + 1).filter(m => m.inc || m.exp);
  const avgExp = active.length ? r2(sum(active.map(m => m.exp)) / active.length) : 0;
  let best = null; ms.forEach((m, i) => { if (i <= lastIdx && (best === null || m.net > ms[best].net)) best = i; });

  const bars = barsSVG(months.map((m, i) => MONTHS_S[i]), [
    { name: 'Revenus', color: '#2af5b0', values: ms.map(m => m.inc) },
    { name: 'Dépenses', color: '#ff5d7a', values: ms.map(m => -m.exp) },
  ], { h: 190 });

  let cum = 0;
  const cumPts = months.map((m, i) => { if (i > lastIdx) return null; cum = r2(cum + ms[i].net); return { v: cum, l: MONTHS_S[i][0] }; }).filter(Boolean);
  const cumChart = cumPts.length > 1 ? lineSVG(cumPts, { h: 150, color: '#c084fc' }) : '<div class="empty">Pas assez de données</div>';

  const catTotals = {};
  ms.forEach(m => Object.entries(m.cat).forEach(([id, v]) => catTotals[id] = (catTotals[id] || 0) + v));
  const catItems = Object.entries(catTotals).map(([id, v]) => ({ ...catOf(id), label: catOf(id).label, value: r2(v) })).sort((a, b) => b.value - a.value);

  // Carte de chaleur des dépenses quotidiennes
  const dayMap = {}, wdMap = [0, 0, 0, 0, 0, 0, 0];
  const yearOps = S.ops.filter(o => o.date.startsWith(ys) && isFlow(o) && o.amount < 0);
  yearOps.forEach(o => { dayMap[o.date] = (dayMap[o.date] || 0) - o.amount; wdMap[(P(o.date).getDay() + 6) % 7] += -o.amount; });
  const wdMax = Math.max(1, ...wdMap);

  const top = [...yearOps].sort((a, b) => a.amount - b.amount).slice(0, 5);

  // Mois de la semaine : jours avec le plus de dépenses
  const dayCount = yearOps.length;
  const avgTx = dayCount ? r2(-sum(yearOps.map(o => o.amount)) / dayCount) : 0;

  return `<div class="view">
    <div class="head"><div><h1>Statistiques</h1><small>Lecture annuelle de tes flux</small></div></div>
    <div class="card toolbar" style="justify-content:center"><div class="mnav"><button class="icon-btn" data-act="nav-year" data-dir="-1">‹</button><b style="min-width:80px">${ys}</b><button class="icon-btn" data-act="nav-year" data-dir="1">›</button></div></div>
    <div class="kpis">
      <div class="kpi" style="--c:var(--ok)"><small>Revenus</small><b class="pos">${money(inc)}</b></div>
      <div class="kpi" style="--c:var(--pink)"><small>Dépenses</small><b class="neg">${money(-exp)}</b></div>
      <div class="kpi" style="--c:var(--cy)"><small>Taux d'épargne</small><b>${rate} %</b></div>
      <div class="kpi" style="--c:var(--vi)"><small>Dépense moy. / mois</small><b>${money(avgExp)}</b></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>Revenus vs dépenses</h3>${bars}</div>
      <div class="card"><h3>Trajectoire du net cumulé</h3>${cumChart}
        <small>${best !== null && ms[best].net ? `Meilleur mois : ${MONTHS[best]} (${money(ms[best].net, true)})` : 'Pas encore de mois notable'}</small></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>Répartition annuelle des dépenses</h3>${hbarsHTML(catItems, exp)}</div>
      <div class="card"><h3>Top 5 des dépenses</h3>${top.map((o, i) => `<div class="row-line"><span>${i + 1}. ${catOf(o.category).icon} ${esc(o.label)}<br><small>${fmtDay(o.date)}</small></span><b class="neg">${money(o.amount)}</b></div>`).join('') || '<div class="empty">Aucune dépense</div>'}
        <div class="row-line"><span>Dépense moyenne</span><b>${money(-avgTx)}</b></div></div>
    </div>
    <div class="section-h"><h2>Carte de chaleur · ${ys}</h2><small>Dépenses par jour</small></div>
    <div class="card">${heatHTML(y, dayMap)}
      <div class="row-line" style="margin-top:10px"><small>Moins</small><div style="display:flex;gap:4px"><i class="heat" style="display:inline-block;width:11px;height:11px;border-radius:3px;background:rgba(255,255,255,.05)"></i><i style="width:11px;height:11px;border-radius:3px;background:rgba(34,229,255,.22)"></i><i style="width:11px;height:11px;border-radius:3px;background:rgba(34,229,255,.45)"></i><i style="width:11px;height:11px;border-radius:3px;background:rgba(139,92,246,.7)"></i><i style="width:11px;height:11px;border-radius:3px;background:linear-gradient(135deg,var(--pink),var(--vi))"></i></div><small>Plus</small></div></div>
    <div class="section-h"><h2>Rythme de la semaine</h2></div>
    <div class="card">${WDAYS.map((w, i) => `<div class="hbar"><span>${w}</span><div class="track"><div style="width:${(wdMap[i] / wdMax * 100).toFixed(1)}%;background:linear-gradient(90deg,var(--cy),var(--vi));color:var(--cy)"></div></div><span>${money(-wdMap[i])}</span></div>`).join('')}
      ${insightHTML('🧭', `Ton jour le plus coûteux : <b>${WDAYS[wdMap.indexOf(wdMax)]}</b>.`)}</div>
  </div>`;
}

/* ================= Modales & formulaires ================= */
function modal(title, body, onSubmit, opts = {}) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${esc(title)}</b><button type="button" class="icon-btn" data-close>✕</button></div>
    <form id="mform" class="form">${body}
      <div class="actions-row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Annuler</button>
      <button class="btn" type="submit">${opts.submit || 'Enregistrer'}</button></div></form></div>`;
  m.classList.add('open');
  $('#mform').onsubmit = e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    const err = onSubmit(fd);
    if (err) { toast(err, 'bad'); return; }
    closeModal(); render(); toast('Enregistré', 'ok');
  };
}
function closeModal() { $('#modal').classList.remove('open'); $('#modal').innerHTML = ''; }

function opForm(op = {}) {
  const isEdit = !!op.id;
  const sign = op.amount !== undefined ? (op.amount < 0 ? -1 : 1) : -1;
  const amount = op.amount !== undefined ? Math.abs(op.amount) : '';
  const accId = op.accountId || (ui.opAcc !== 'all' ? ui.opAcc : '') || S.accounts[0]?.id || '';
  if (!S.accounts.length) return toast('Crée d’abord un compte', 'bad');
  modal(isEdit ? 'Modifier l’opération' : 'Nouvelle opération', `
    <label>Libellé<input name="label" required value="${esc(op.label || '')}" placeholder="Ex : Courses Carrefour"></label>
    <div class="row2"><label>Type<select name="sign"><option value="-1" ${sign < 0 ? 'selected' : ''}>Dépense</option><option value="1" ${sign > 0 ? 'selected' : ''}>Revenu / versement</option></select></label>
    <label>Montant (€)<input name="amount" type="number" step="0.01" min="0" required value="${amount}"></label></div>
    <div class="row2"><label>Compte<select name="accountId">${accOptions(accId)}</select></label>
    <label>Date<input name="date" type="date" required value="${op.date || today()}"></label></div>
    <label>Catégorie<select name="category">${catOptions(op.category || 'autre')}</select></label>`,
    fd => {
      const amt = r2(Math.abs(parseFloat(fd.amount)));
      if (!(amt > 0)) return 'Montant invalide';
      const a = acc(fd.accountId); if (!a) return 'Compte introuvable';
      if (isEdit && op.kind === 'transfer') return 'Un virement ne se modifie pas : supprime-le et recrée-le.';
      const delta = r2(amt * Number(fd.sign));
      const err = checkLimits(a, delta, op.id); if (err) return err;
      const data = { label: fd.label.trim() || 'Opération', amount: delta, accountId: a.id, date: fd.date, category: fd.category };
      if (isEdit) { const o = S.ops.find(x => x.id === op.id); if (!o) return 'Opération introuvable'; Object.assign(o, data); }
      else S.ops.push({ id: uid(), kind: 'op', ...data });
      commit(); return null;
    }, { submit: isEdit ? 'Mettre à jour' : 'Ajouter' });
}

function accForm(a = {}) {
  const isEdit = !!a.id;
  const type = a.type || 'courant';
  modal(isEdit ? 'Modifier le compte' : 'Nouveau compte', `
    <label>Nom<input name="name" required value="${esc(a.name || '')}" placeholder="Ex : Compte principal, Livret A"></label>
    <div class="row2"><label>Type<select name="type"><option value="courant" ${type === 'courant' ? 'selected' : ''}>Compte courant</option><option value="epargne" ${type === 'epargne' ? 'selected' : ''}>Épargne</option></select></label>
    <label>Date d'ouverture<input name="openDate" type="date" value="${a.openDate || today()}"></label></div>
    <div class="row2"><label>Solde initial (€)<input name="initial" type="number" step="0.01" value="${a.initial ?? 0}"></label>
    <label>Couleur<select name="color">${ACC_COLORS.map(c => `<option value="${c}" ${c === (a.color || ACC_COLORS[0]) ? 'selected' : ''} style="color:${c}">● ${c}</option>`).join('')}</select></label></div>
    <div class="row2"><label>Taux annuel épargne (%)<input name="rate" type="number" step="0.01" min="0" value="${a.rate ?? ''}" placeholder="Ex : 3"></label>
    <label>Plafond épargne (€)<input name="cap" type="number" step="1" min="0" value="${a.cap || ''}" placeholder="Vide = illimité"></label></div>
    <small>Taux et plafond ne concernent que les comptes épargne. Les intérêts sont calculés chaque mois sur le solde de fin de mois.</small>`,
    fd => {
      const name = fd.name.trim(); if (!name) return 'Nom requis';
      const data = { name, type: fd.type, initial: r2(parseFloat(fd.initial) || 0), openDate: fd.openDate || today(), color: fd.color };
      if (fd.type === 'epargne') { data.rate = parseFloat(fd.rate) || 0; data.cap = parseFloat(fd.cap) || 0; }
      else { data.rate = 0; data.cap = 0; }
      if (isEdit) { const target = acc(a.id); if (!target) return 'Compte introuvable'; Object.assign(target, data); }
      else S.accounts.push({ id: uid(), ...data });
      commit(); return null;
    });
}

function adjustForm(a) {
  const cur = balanceAt(a.id, today());
  modal(`Solde · ${a.name}`, `
    <p class="hint">Solde actuel : <b>${money(cur)}</b>. Saisis le solde réel constaté : un ajustement est créé automatiquement.</p>
    <label>Nouveau solde réel (€)<input name="target" type="number" step="0.01" required value="${cur}"></label>`,
    fd => {
      const target = parseFloat(fd.target); if (isNaN(target)) return 'Montant invalide';
      const delta = r2(target - cur); if (delta === 0) return 'Le solde est déjà à ce montant';
      const err = checkLimits(a, delta); if (err) return err;
      S.ops.push({ id: uid(), accountId: a.id, date: today(), label: 'Ajustement de solde', amount: delta, category: 'autre', kind: 'adjust' });
      commit(); return null;
    }, { submit: 'Ajuster' });
}

function transferForm() {
  if (S.accounts.length < 2) return toast('Il faut au moins deux comptes', 'bad');
  modal('Virement', `
    <div class="row2"><label>De<select name="from">${accOptions(S.accounts[0].id)}</select></label>
    <label>Vers<select name="to">${accOptions(S.accounts[1].id)}</select></label></div>
    <div class="row2"><label>Montant (€)<input name="amount" type="number" step="0.01" min="0" required></label>
    <label>Date<input name="date" type="date" value="${today()}" required></label></div>
    <label>Libellé<input name="label" placeholder="Ex : Épargne mensuelle"></label>`,
    fd => {
      const amt = r2(parseFloat(fd.amount));
      if (!(amt > 0)) return 'Montant invalide';
      if (fd.from === fd.to) return 'Choisis deux comptes différents';
      const a = acc(fd.from), b = acc(fd.to);
      const e1 = checkLimits(a, -amt), e2 = checkLimits(b, amt);
      if (e1 || e2) return e1 || e2;
      const pid = uid(), label = fd.label.trim() || `Virement vers ${b.name}`;
      S.ops.push(
        { id: uid(), pairId: pid, accountId: a.id, date: fd.date, label, amount: -amt, category: 'epargne', kind: 'transfer' },
        { id: uid(), pairId: pid, accountId: b.id, date: fd.date, label, amount: amt, category: 'epargne', kind: 'transfer' });
      commit(); return null;
    }, { submit: 'Virer' });
}

function recForm(r = {}) {
  const courantList = courants();
  if (!courantList.length) return toast('Crée d’abord un compte courant', 'bad');
  const isEdit = !!r.id;
  const sign = r.amount !== undefined ? (r.amount < 0 ? -1 : 1) : -1;
  modal(isEdit ? 'Modifier la récurrence' : 'Nouvelle récurrence', `
    <label>Libellé<input name="label" required value="${esc(r.label || '')}" placeholder="Ex : Salaire, Loyer, Netflix"></label>
    <div class="row2"><label>Type<select name="sign"><option value="-1" ${sign < 0 ? 'selected' : ''}>Charge</option><option value="1" ${sign > 0 ? 'selected' : ''}>Revenu</option></select></label>
    <label>Montant (€)<input name="amount" type="number" step="0.01" min="0" required value="${r.amount !== undefined ? Math.abs(r.amount) : ''}"></label></div>
    <div class="row2"><label>Compte courant<select name="accountId">${accOptions(r.accountId || courantList[0].id, courantList)}</select></label>
    <label>Catégorie<select name="category">${catOptions(r.category || 'autre')}</select></label></div>
    <div class="row2"><label>Fréquence<select name="freq">${Object.entries(FREQ).map(([k, v]) => `<option value="${k}" ${(r.freq || 'monthly') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Première échéance<input name="start" type="date" required value="${r.start || today()}"></label></div>
    <label>Fin (optionnel)<input name="end" type="date" value="${r.end || ''}"></label>
    <small>Les échéances passées sont appliquées automatiquement au compte. Les futures apparaissent dans le solde de fin de mois.</small>`,
    fd => {
      const amt = r2(Math.abs(parseFloat(fd.amount)));
      if (!(amt > 0)) return 'Montant invalide';
      if (!acc(fd.accountId)) return 'Compte introuvable';
      const data = { label: fd.label.trim(), amount: r2(amt * Number(fd.sign)), accountId: fd.accountId, category: fd.category, freq: fd.freq, start: fd.start, end: fd.end || null };
      if (data.end && data.end < data.start) return 'La fin est avant le début';
      if (isEdit) { const t = S.recs.find(x => x.id === r.id); if (!t) return 'Récurrence introuvable'; Object.assign(t, data); }
      else S.recs.push({ id: uid(), done: [], ...data });
      commit(); return null;
    });
}

function openSettings() {
  modal('Réglages & données', `
    <p class="hint">Tes données restent dans ce navigateur (stockage local). Exporte régulièrement une sauvegarde JSON.</p>
    <h3 style="margin-top:14px">Profil & apparence</h3>
    <label>Prénom<input name="pname" value="${esc(PR.name)}" maxlength="20" placeholder="Ton prénom"></label>
    <div class="pal-row">${Object.entries(PALETTES).map(([id, p]) => `<button type="button" class="pal ${PR.palette === id ? 'on' : ''}" data-act="pal" data-id="${id}" title="${p.name}" style="--a:${p.c[0]};--b:${p.c[1]}"><span></span>${p.name}</button>`).join('')}</div>
    <button type="button" class="btn ghost" data-act="bio">${PR.bio ? '🔓 Désactiver la biométrie' : '🔒 Activer la biométrie'}</button>
    <button type="button" class="btn ghost" data-act="light">${PR.light ? '🌙 Passer en mode sombre' : '☀️ Passer en mode clair'}</button>
    <h3 style="margin-top:14px">Catégories</h3>
    <div class="cat-edit">${CATS.map(c => `<div class="cat-row"><span class="cat-ic" style="background:${c.color}22;border-color:${c.color}">${c.icon}</span>
      <input type="text" name="cn_${c.id}" value="${esc(c.label)}" maxlength="24" style="flex:1"><input type="color" name="cc_${c.id}" value="${c.color}"></div>`).join('')}</div>
    <p class="hint">Renomme ou recolore une catégorie. Les modifications s'appliquent partout.</p>
    <h3 style="margin-top:14px">Données</h3>
    <div class="grid2" style="gap:10px">
      <button type="button" class="btn ghost" data-act="export">⬇ Exporter (JSON)</button>
      <button type="button" class="btn ghost" data-act="import">⬆ Importer (JSON)</button>
      <button type="button" class="btn ghost" data-act="import-csv">⬆ Importer (CSV)</button>
      <button type="button" class="btn ghost" data-act="pdf">📄 Rapport PDF · ${monthLabel(ui.month)}</button>
      <button type="button" class="btn ghost" data-act="demo">✦ Charger des données démo</button>
      <button type="button" class="btn danger" data-act="reset">Tout effacer</button>
    </div>
    <small>${S.accounts.length} compte(s) · ${S.ops.length} opération(s) · ${S.recs.length} récurrence(s)</small>`,
    fd => {
      PR.name = (fd.pname || '').trim();
      PR.cats = {};
      CAT_BASE.forEach(c => {
        const label = (fd['cn_' + c.id] || '').trim() || c.label, color = fd['cc_' + c.id] || c.color;
        if (label !== c.label || color !== c.color) PR.cats[c.id] = { label, color };
      });
      applyCatOverrides(); savePrefs(); return null;
    }, { submit: 'Enregistrer' });
}

/* ================= Actions ================= */
const ACT = {
  'op-new': d => opForm({ accountId: d.acc }),
  'op-edit': d => opForm(S.ops.find(o => o.id === d.id) || {}),
  'op-del': d => {
    const o = S.ops.find(x => x.id === d.id); if (!o) return;
    if (!confirm('Supprimer cette opération ?')) return;
    S.ops = S.ops.filter(x => x.id !== o.id && !(o.pairId && x.pairId === o.pairId));
    commit(); render(); toast('Opération supprimée', 'ok');
  },
  'transfer': () => transferForm(),
  'pal': d => { PR.palette = d.id; savePrefs(); render(); openSettings(); },
  'bio': async () => { if (PR.bio) { PR.bio = null; savePrefs(); render(); openSettings(); } else enableBio(); },
  'light': () => { PR.light = !PR.light; savePrefs(); render(); openSettings(); },
  'acc-new': () => accForm(),
  'acc-edit': d => accForm(acc(d.id) || {}),
  'acc-adjust': d => { const a = acc(d.id); if (a) adjustForm(a); },
  'acc-del': d => {
    const a = acc(d.id); if (!a) return;
    if (!confirm(`Supprimer « ${a.name} » et toutes ses opérations et récurrences ?`)) return;
    S.accounts = S.accounts.filter(x => x.id !== a.id);
    S.ops = S.ops.filter(o => o.accountId !== a.id);
    S.recs = S.recs.filter(r => r.accountId !== a.id);
    commit(); render(); toast('Compte supprimé', 'ok');
  },
  'rec-new': () => recForm(),
  'rec-edit': d => recForm(S.recs.find(r => r.id === d.id) || {}),
  'rec-del': d => {
    if (!confirm('Supprimer cette récurrence ? Les opérations déjà appliquées sont conservées.')) return;
    S.recs = S.recs.filter(r => r.id !== d.id);
    commit(); render(); toast('Récurrence supprimée', 'ok');
  },
  'nav-month': d => { ui.month = addMonthYM(ui.month, +d.dir); render(); },
  'nav-year': d => { ui.year += +d.dir; render(); },
  'settings': () => openSettings(),
  'pdf': () => exportMonthPDF(ui.month),
  'export': () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `lucbudget-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  'import': () => $('#importFile').click(),
  'import-csv': () => $('#csvFile').click(),
  'demo': () => {
    if (!confirm('Remplacer les données actuelles par une démo ?')) return;
    seedDemo(); commit(); closeModal(); render(); toast('Démo chargée', 'ok');
  },
  'reset': () => {
    if (!confirm('Effacer toutes les données ? Cette action est irréversible.')) return;
    S = { accounts: [], ops: [], recs: [] }; commit(); closeModal(); render(); toast('Données effacées', 'ok');
  },
};

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { ui.tab = tab.dataset.tab; render(); window.scrollTo({ top: 0 }); return; }
  const b = e.target.closest('[data-act]');
  if (b) { const fn = ACT[b.dataset.act]; if (fn) fn(b.dataset, b); return; }
  if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal();
});
document.addEventListener('change', e => {
  const k = e.target.dataset.set;
  if (k === 'opQ') { ui.opQ = e.target.value; $('#opsList').innerHTML = opsListHTML(); return; }
  if (k) { ui[k] = e.target.value; render(); }
});
document.addEventListener('input', e => {
  if (e.target.dataset.set === 'opQ') { ui.opQ = e.target.value; const l = $('#opsList'); if (l) l.innerHTML = opsListHTML(); }
});
$('#importFile').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      if (!Array.isArray(d.accounts) || !Array.isArray(d.ops) || !Array.isArray(d.recs)) throw new Error('format');
      S = { accounts: d.accounts, ops: d.ops, recs: d.recs.map(r => ({ done: [], ...r })) };
      commit(); closeModal(); render(); toast('Import réussi', 'ok');
    } catch (err) { toast('Fichier invalide', 'bad'); }
    e.target.value = '';
  };
  reader.readAsText(f);
});

/* Import CSV : date;libellé;montant;compte;catégorie (séparateur ; ou , détecté).
   Montant négatif = dépense, positif = revenu. Compte inconnu -> premier compte. */
function parseCSV(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
  const split = l => { const out = []; let cur = '', q = false;
    for (const ch of l) {
      if (ch === '"') q = !q;
      else if (ch === sep && !q) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim()); return out; };
  return lines.map(split);
}
const norm = v => (v || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function parseDate(v) {
  const m1 = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/), m2 = v.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/);
  if (m1) return `${m1[1]}-${pad(+m1[2])}-${pad(+m1[3])}`;
  if (m2) { const y = m2[3].length === 2 ? '20' + m2[3] : m2[3]; return `${y}-${pad(+m2[2])}-${pad(+m2[1])}`; }
  return null;
}
// Alias de catégories fréquentes (export d'autres apps) -> catégories LucBudget
const CAT_ALIAS = { assurance: 'factures', remboursement: 'revenus', 'revenus divers': 'revenus', salaire: 'salaire', sante: 'sante', 'santé': 'sante', shopping: 'shopping', logement: 'logement', alimentation: 'alim', autre: 'autre' };
function importCSV(text) {
  const rows = parseCSV(text);
  if (!rows.length) return toast('Fichier vide', 'bad');
  const fallback = S.accounts[0];
  if (!fallback) return toast('Crée d’abord un compte', 'bad');
  // Colonnes par nom d'en-tête ; sinon ordre : date;libellé;montant;compte;catégorie
  let col = { date: 0, label: 1, amount: 2, account: 3, cat: 4 }, body = rows;
  const head = rows[0].map(norm);
  const find = names => head.findIndex(h => names.includes(h));
  if (find(['date']) >= 0 && find(['montant', 'amount']) >= 0) {
    col = { date: find(['date']), label: find(['libelle', 'libellé', 'label', 'description', 'nom']), amount: find(['montant', 'amount']), account: find(['compte', 'account']), cat: find(['categorie', 'catégorie', 'category']) };
    body = rows.slice(1);
  }
  let ok = 0, bad = 0;
  for (const r of body) {
    const date = parseDate(r[col.date] || '');
    const amount = parseFloat(((r[col.amount] || '').replace(/\s/g, '').replace(',', '.')));
    if (!date || isNaN(amount)) { bad++; continue; }
    const accName = norm(r[col.account]);
    const a = S.accounts.find(x => norm(x.name) === accName) || fallback;
    const key = norm(r[col.cat]);
    const cat = CATS.find(c => c.id === key || norm(c.label) === key) || CATS.find(c => c.id === CAT_ALIAS[key]);
    S.ops.push({ id: uid(), kind: 'op', label: (r[col.label] || '').trim() || 'Opération', amount: r2(amount), accountId: a.id, date, category: cat ? cat.id : 'autre' });
    ok++;
  }
  commit(); closeModal(); render();
  toast(`${ok} opération(s) importée(s)${bad ? `, ${bad} ignorée(s)` : ''}`, ok ? 'ok' : 'bad');
}
$('#csvFile').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = () => { try { importCSV(reader.result); } catch (err) { toast('CSV illisible', 'bad'); } e.target.value = ''; };
  reader.readAsText(f);
});

let toastTimer;
function toast(msg, type = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ================= Données de démo ================= */
function seedDemo() {
  const t = today(), cm = ym(t);
  const cId = uid(), lId = uid(), pId = uid();
  S = {
    accounts: [
      { id: cId, name: 'Compte principal', type: 'courant', initial: 1250, color: '#22e5ff', openDate: addMonthsISO(t, -12), rate: 0, cap: 0 },
      { id: lId, name: 'Livret A', type: 'epargne', initial: 4200, color: '#a3ff4d', openDate: addMonthsISO(t, -14), rate: 3, cap: 22950 },
      { id: pId, name: 'Projet vacances', type: 'epargne', initial: 800, color: '#c084fc', openDate: addMonthsISO(t, -8), rate: 2.5, cap: 6000 },
    ],
    ops: [], recs: [],
  };
  const dayOf = (m, d) => `${m}-${pad(d)}`;
  const start = addMonthYM(cm, -8);
  S.recs = [
    { id: uid(), accountId: cId, label: 'Salaire', amount: 2450, category: 'salaire', freq: 'monthly', start: dayOf(start, 27), end: null, done: [] },
    { id: uid(), accountId: cId, label: 'Loyer', amount: -820, category: 'logement', freq: 'monthly', start: dayOf(start, 5), end: null, done: [] },
    { id: uid(), accountId: cId, label: 'Électricité', amount: -68, category: 'factures', freq: 'monthly', start: dayOf(start, 15), end: null, done: [] },
    { id: uid(), accountId: cId, label: 'Netflix', amount: -15.99, category: 'abos', freq: 'monthly', start: dayOf(start, 12), end: null, done: [] },
    { id: uid(), accountId: cId, label: 'Salle de sport', amount: -29.9, category: 'loisirs', freq: 'monthly', start: dayOf(start, 2), end: null, done: [] },
    { id: uid(), accountId: cId, label: 'Assurance auto', amount: -186, category: 'transport', freq: 'quarterly', start: dayOf(addMonthYM(cm, -6), 10), end: null, done: [] },
    { id: uid(), accountId: cId, label: 'Taxe foncière', amount: -340, category: 'logement', freq: 'yearly', start: dayOf(addMonthYM(cm, -10), 20), end: null, done: [] },
  ];
  const pool = [
    ['Carrefour', 'alim', [42.8, 67.2, 53.1, 88.4]], ['Restaurant', 'resto', [24, 38.5, 52]],
    ['Essence', 'transport', [61, 72.4]], ['Pharmacie', 'sante', [18.3, 6.9]],
    ['Vinted', 'shopping', [34, 19.5]], ['Cinéma', 'loisirs', [14.5]], ['Boulangerie', 'alim', [4.2, 3.8, 5.1]],
  ];
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 8; i >= 0; i--) {
    const m = addMonthYM(cm, -i);
    for (let k = 0; k < 9; k++) {
      const [label, cat, amts] = pool[Math.floor(rnd() * pool.length)];
      const amt = -amts[Math.floor(rnd() * amts.length)];
      const day = 1 + Math.floor(rnd() * 27);
      const d = dayOf(m, day);
      if (d > t) continue;
      S.ops.push({ id: uid(), accountId: cId, date: d, label, amount: amt, category: cat, kind: 'op' });
    }
  }
  const tr = (from, to, amt, date, label) => {
    const pid = uid();
    S.ops.push({ id: uid(), pairId: pid, accountId: from, date, label, amount: -amt, category: 'epargne', kind: 'transfer' },
      { id: uid(), pairId: pid, accountId: to, date, label, amount: amt, category: 'epargne', kind: 'transfer' });
  };
  for (let i = 8; i >= 1; i--) tr(cId, lId, 150, dayOf(addMonthYM(cm, -i), 3), 'Épargne mensuelle');
  tr(cId, pId, 120, dayOf(addMonthYM(cm, -2), 4), 'Vacances');
}

/* ================= Démarrage ================= */
normalize();
applyPrefs();
render();
setupLock();

/* ================= Biométrie (WebAuthn, authentificateur de la plateforme) ================= */
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const bioOK = () => !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
function setupLock() {
  if (!PR.bio) return;
  const lock = $('#lock');
  lock.hidden = false;
  $('#lockBtn').onclick = unlock;
  unlock();
}
async function unlock() {
  $('#lockErr').textContent = '';
  try {
    await navigator.credentials.get({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: unb64(PR.bio) }],
      userVerification: 'required', timeout: 60000 } });
    $('#lock').hidden = true;
  } catch (e) { $('#lockErr').textContent = 'Échec de la vérification. Réessaie.'; }
}
async function enableBio() {
  if (!bioOK()) return toast('Biométrie indisponible (HTTPS ou localhost requis)', 'bad');
  try {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'LucBudget', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'lucbudget', displayName: PR.name || 'LucBudget' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000 } });
    PR.bio = b64(cred.rawId); savePrefs(); render(); openSettings();
    toast('Biométrie activée', 'ok');
  } catch (e) { toast('Activation annulée', 'bad'); }
}
