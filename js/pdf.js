/* Rapport mensuel en PDF, généré sans bibliothèque externe (Helvetica, WinAnsi). */
(function () {
'use strict';

const PW = 595, PH = 842, MG = 40, TOP = 50, BOTTOM = PH - 60;
const PC = {
  ink: '#1b2033', mut: '#6b7390', line: '#e3e7f2', band: '#0a0e1f', cy: '#0aa5c2',
  pink: '#e0407f', ok: '#12a36b', vi: '#7c4dff', bg: '#f4f6fb', lime: '#6aa800',
};

function pdfRGB(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => (v / 255).toFixed(3)).join(' ');
}
function pdfEnc(s) {
  return String(s)
    .replace(/[\u2212\u2013]/g, '-')
    .replace(/[\u202f\u00a0]/g, ' ')
    .replace(/\u20ac/g, '\x80')
    .replace(/[\u2019\u2018]/g, "'")
    .replace(/[^\x00-\xff]/g, '?')
    .replace(/[\\()]/g, m => '\\' + m);
}

let pages = [], P = [], Y = 0, runHeader = null;

function newPage() {
  P = []; pages.push(P); Y = TOP;
  if (runHeader) runHeader();
}
function need(h) {
  if (Y + h > BOTTOM) newPage();
}
function rect(x, y, w, h, fill) {
  P.push(`${pdfRGB(fill)} rg ${x.toFixed(2)} ${(PH - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
}
function text(x, y, s, o = {}) {
  const size = o.size || 9, bold = !!o.bold, color = o.color || PC.ink;
  const w = String(s).length * size * (bold ? 0.56 : 0.5);
  if (o.align === 'r') x -= w; else if (o.align === 'c') x -= w / 2;
  P.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${pdfRGB(color)} rg ${x.toFixed(2)} ${(PH - y).toFixed(2)} Td (${pdfEnc(s)}) Tj ET`);
}
function hline(x1, x2, y, color = PC.line, w = 0.6) {
  P.push(`${pdfRGB(color)} RG ${w} w ${x1} ${(PH - y).toFixed(2)} m ${x2} ${(PH - y).toFixed(2)} l S`);
}
function section(title) {
  need(44);
  text(MG, Y, title.toUpperCase(), { size: 9, color: PC.cy, bold: true });
  hline(MG, PW - MG, Y + 6, PC.line);
  Y += 22;
}
function tableRow(cols, o = {}) {
  need(18);
  cols.forEach(c => text(c.x, Y, c.t, { size: o.size || 8.5, bold: o.bold, color: o.color || PC.ink, align: c.a }));
  Y += 16;
  hline(MG, PW - MG, Y - 9, PC.line);
}
function short(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

function buildPDF() {
  const n = pages.length;
  const objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + 2 * i} 0 R`).join(' ')}] /Count ${n} >>`;
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((ops, i) => {
    const c = ops.join('\n');
    objs[5 + 2 * i] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + 2 * i} 0 R >>`;
    objs[6 + 2 * i] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`;
  });
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const off = [];
  for (let k = 1; k < objs.length; k++) { off[k] = out.length; out += `${k} 0 obj\n${objs[k]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes = new Uint8Array(out.length);
  for (let k = 0; k < out.length; k++) bytes[k] = out.charCodeAt(k) & 255;
  return new Blob([bytes], { type: 'application/pdf' });
}

function buildReport(m) {
  pages = []; P = []; runHeader = null;
  const end = eom(m);
  const st = monthStats(m);
  const curEnd = balanceOf('courant', end);
  const savEnd = balanceOf('epargne', end);
  const interest = r2(sum(S.ops.filter(o => o.kind === 'interest' && ym(o.date) === m).map(o => o.amount)));
  const cs = courants(), ep = epargnes();
  const monthOps = S.ops.filter(o => ym(o.date) === m).sort((a, b) => a.date.localeCompare(b.date) || (a.id > b.id ? 1 : -1));

  // Page 1 : en-tête
  newPage();
  rect(0, 0, PW, 118, PC.band);
  text(MG, 40, 'LUCBUDGET', { size: 10, color: PC.cy, bold: true });
  text(MG, 78, monthLabel(m), { size: 26, color: '#ffffff', bold: true });
  text(MG, 100, 'Rapport mensuel · comptes, épargne et dépenses', { size: 9.5, color: '#9aa6c7' });
  text(PW - MG, 40, 'Généré le', { size: 8, color: '#9aa6c7', align: 'r' });
  text(PW - MG, 56, fmtLong(today()), { size: 9.5, color: '#ffffff', align: 'r' });
  Y = 146;

  // Indicateurs
  const kpis = [
    ['Revenus', money(st.inc), PC.ok],
    ['Dépenses', money(-st.exp), PC.pink],
    ['Solde net', money(st.net, true), st.net >= 0 ? PC.cy : PC.pink],
    ['Épargne fin de mois', money(savEnd), PC.vi],
  ];
  const kw = (PW - 2 * MG - 3 * 10) / 4;
  kpis.forEach(([l, v, c], i) => {
    const x = MG + i * (kw + 10);
    rect(x, Y, kw, 62, PC.bg);
    rect(x, Y, 3, 62, c);
    text(x + 12, Y + 20, l, { size: 7.5, color: PC.mut });
    text(x + 12, Y + 43, v, { size: 12.5, bold: true, color: c });
  });
  Y += 80;
  text(MG, Y, `Solde courant fin de mois : ${money(curEnd)} · Intérêts crédités ce mois : ${money(interest, true)}`, { size: 8.5, color: PC.mut });
  Y += 26;

  // Comptes courants
  section('Comptes courants');
  const cA = { x: MG, a: undefined }, cB = { x: 380, a: 'r' }, cC = { x: PW - MG, a: 'r' };
  tableRow([{ ...cA, t: 'Compte' }, { ...cB, t: 'Opérations' }, { ...cC, t: 'Solde fin de mois' }], { bold: true, size: 7.5, color: PC.mut });
  cs.forEach(a => {
    const cnt = monthOps.filter(o => o.accountId === a.id).length;
    tableRow([{ ...cA, t: a.name }, { ...cB, t: String(cnt) }, { ...cC, t: money(balanceAt(a.id, end)) }]);
  });
  if (!cs.length) { need(18); text(MG, Y, 'Aucun compte courant.', { size: 8.5, color: PC.mut }); Y += 18; }
  Y += 10;

  // Épargne
  section('Épargne · intérêts du mois');
  const eA = { x: MG }, eB = { x: 290, a: 'r' }, eC = { x: 375, a: 'r' }, eD = { x: 465, a: 'r' }, eE = { x: PW - MG, a: 'r' };
  tableRow([{ ...eA, t: 'Compte' }, { ...eB, t: 'Versements' }, { ...eC, t: 'Intérêts' }, { ...eD, t: 'Solde fin' }, { ...eE, t: 'Taux' }], { bold: true, size: 7.5, color: PC.mut });
  ep.forEach(a => {
    const contrib = r2(sum(monthOps.filter(o => o.accountId === a.id && o.kind !== 'interest').map(o => o.amount)));
    const intr = r2(sum(monthOps.filter(o => o.accountId === a.id && o.kind === 'interest').map(o => o.amount)));
    tableRow([{ ...eA, t: a.name }, { ...eB, t: money(contrib, true) }, { ...eC, t: money(intr, true) }, { ...eD, t: money(balanceAt(a.id, end)) }, { ...eE, t: (a.rate || 0) + ' %' }]);
  });
  if (!ep.length) { need(18); text(MG, Y, 'Aucun compte épargne.', { size: 8.5, color: PC.mut }); Y += 18; }
  Y += 10;

  // Dépenses par catégorie
  section('Dépenses par catégorie');
  const items = Object.entries(st.cat).map(([id, v]) => ({ c: catOf(id), v })).sort((a, b) => b.v - a.v);
  const max = Math.max(1, ...items.map(i => i.v));
  items.forEach(it => {
    need(18);
    text(MG, Y + 3, it.c.label, { size: 8.5 });
    rect(190, Y - 4, 230, 7, PC.line);
    rect(190, Y - 4, Math.max(2, 230 * it.v / max), 7, it.c.color);
    text(PW - MG - 62, Y + 3, st.exp ? Math.round(it.v / st.exp * 100) + ' %' : '', { size: 8, color: PC.mut, align: 'r' });
    text(PW - MG, Y + 3, money(-it.v), { size: 8.5, bold: true, align: 'r' });
    Y += 18;
  });
  if (!items.length) { need(18); text(MG, Y, 'Aucune dépense ce mois.', { size: 8.5, color: PC.mut }); Y += 18; }
  Y += 10;

  // Opérations du mois
  const hdr = () => {
    const x = { d: MG, l: 100, c: 330, m: PW - MG };
    tableRow([{ x: x.d, t: 'Date' }, { x: x.l, t: 'Libellé' }, { x: x.c, t: 'Compte' }, { x: x.m, t: 'Montant', a: 'r' }], { bold: true, size: 7.5, color: PC.mut });
  };
  section(`Opérations · ${monthOps.length}`);
  runHeader = () => {
    text(MG, 34, `LUCBUDGET · ${monthLabel(m)}`, { size: 8, color: PC.mut, bold: true });
    hline(MG, PW - MG, 42, PC.line);
    Y = 58; hdr();
  };
  hdr();
  monthOps.forEach(o => {
    need(18);
    const a = acc(o.accountId);
    text(MG, Y, fmtDay(o.date), { size: 8 });
    text(100, Y, short(o.label, 40), { size: 8 });
    text(330, Y, short(a ? a.name : '', 26), { size: 8, color: PC.mut });
    text(PW - MG, Y, money(o.amount, true), { size: 8, bold: true, color: o.amount < 0 ? PC.pink : PC.ok, align: 'r' });
    Y += 16; hline(MG, PW - MG, Y - 9, PC.line);
  });
  if (!monthOps.length) { need(18); text(MG, Y, 'Aucune opération ce mois.', { size: 8.5, color: PC.mut }); }

  // Pieds de page
  runHeader = null;
  pages.forEach((ops, i) => {
    P = ops;
    hline(MG, PW - MG, PH - 40, PC.line);
    text(MG, PH - 26, 'LucBudget · rapport ' + monthLabel(m), { size: 7.5, color: PC.mut });
    text(PW - MG, PH - 26, `Page ${i + 1} / ${pages.length}`, { size: 7.5, color: PC.mut, align: 'r' });
  });
  return buildPDF();
}

function exportMonthPDF(m = ui.month) {
  const blob = buildReport(m);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lucbudget-rapport-${m}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Rapport PDF créé', 'ok');
}
window.exportMonthPDF = exportMonthPDF;
})();
