/* Transfer receipt: one data object, two renderers (an HTML preview for the modal and a real vector PDF). */
const money = (n, d = 2) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function receiptData(o, { email, rate }) {
  const now = new Date();
  const today = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const date = /^Today,/.test(o.date) ? o.date.replace('Today,', today + ' ·') : o.date.replace(',', ' ·') + ' ' + now.getFullYear();
  let h = 0; for (const ch of o.ref) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return {
    ref: o.ref, no: 'RC-' + o.ref.replace(/\D/g, '') + '-' + h.toString(16).toUpperCase().slice(-4).padStart(4, '0'),
    date, sender: email || 'invited@qorri.app', name: o.rec.name, alipay: o.rec.id,
    cny: money(o.cny), rate: money(rate), fee: money(o.fee), total: money(o.total),
  };
}

const LOGO = '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="8" stroke="currentColor" stroke-width="3.4"/><path d="M22 7v19c0 1.6 1 2.4 3 2.4" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const CK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const STEPS = ['Payment received', 'Payment matched', 'Sent to Alipay', 'Delivered'];

export function receiptHtml(d) {
  return `<article class="rcpt" aria-label="Receipt ${esc(d.no)}">
    <header class="rc-hd"><span class="rc-brand">${LOGO}<b>qorri</b></span><div class="rc-meta"><small>TRANSFER RECEIPT</small><b>No. ${esc(d.no)}</b><span>${esc(d.date)}</span></div></header>
    <section class="rc-amt"><div><small>AMOUNT DELIVERED</small><div class="rc-fig"><i>CNY</i><b>${esc(d.cny)}</b></div><p>Sent to Alipay · ${esc(d.date)}</p></div><span class="rc-pill">${CK}Delivered</span></section>
    <section class="rc-two"><div><small>FROM</small><b>${esc(d.sender)}</b><span>Qorri invited account</span></div><div><small>TO</small><b>${esc(d.name)}</b><span>Alipay · ${esc(d.alipay)}</span></div></section>
    <section class="rc-sec"><small>TRANSACTION DETAILS</small><dl>${[['Reference', d.ref, 'mono'], ['Date and time', d.date], ['Channel', 'Alipay'], ['Amount received', 'CNY ' + d.cny], ['Exchange rate', '1 CNY = NGN ' + d.rate], ['Service fee', 'NGN ' + d.fee]].map(([a, c, k]) => `<div><dt>${a}</dt><dd class="${k || ''}">${esc(c)}</dd></div>`).join('')}</dl></section>
    <section class="rc-total"><div><b>Total paid</b><span>Includes the service fee</span></div><strong>NGN ${esc(d.total)}</strong></section>
    <section class="rc-sec"><small>TRANSFER PROGRESS</small><ol class="rc-tl">${STEPS.map(s => `<li><i>${CK}</i><span>${s}</span></li>`).join('')}</ol></section>
    <footer class="rc-foot"><p>This receipt confirms that your transfer was completed and the yuan was delivered to the recipient’s Alipay account. Keep it for your records.</p><p>Questions? Open Support in the app and quote the reference above. We reply by email within 12 hours.</p><small>Design sample · made-up data · not a real document</small></footer>
  </article>`;
}

export async function buildReceipt(d) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: 'Qorri transfer receipt ' + d.ref, subject: 'Transfer receipt', author: 'Qorri', creator: 'Qorri' });
  const BLUE = [29, 79, 240], DEEP = [15, 53, 184], INK = [13, 19, 48], MUTE = [109, 115, 144], LINE = [228, 231, 242], FAINT = [240, 242, 249], PANEL = [243, 246, 253], GREEN = [18, 147, 95], TINT = [200, 214, 255];
  const L = 18, R = 192, W = 210;
  const fill = c => doc.setFillColor(...c), stroke = c => doc.setDrawColor(...c), ink = c => doc.setTextColor(...c);
  const txt = (s, x, y, o = {}) => { if (o.cs) doc.setCharSpace(o.cs); doc.text(String(s), x, y, o.align ? { align: o.align } : undefined); if (o.cs) doc.setCharSpace(0); };
  const font = (style, size, c) => { doc.setFont('helvetica', style); doc.setFontSize(size); ink(c); };
  const check = (x, y, s, c, lw) => { stroke(c); doc.setLineWidth(lw); doc.setLineCap('round'); doc.setLineJoin('round'); doc.lines([[s * .38, s * .38], [s * .72, -s * .8]], x - s * .5, y + s * .02, [1, 1], 'S', false); };

  /* header band */
  fill(BLUE); doc.rect(0, 0, W, 46, 'F');
  fill(DEEP); doc.rect(0, 46, W, 1.4, 'F');
  const s = .42, ox = L, oy = 12.5;
  stroke([255, 255, 255]); doc.setLineCap('round'); doc.setLineWidth(3.4 * s);
  doc.circle(ox + 14 * s, oy + 14 * s, 8 * s, 'S');
  doc.lines([[0, 19 * s], [0, 1.6 * s, 1 * s, 2.4 * s, 3 * s, 2.4 * s]], ox + 22 * s, oy + 7 * s, [1, 1], 'S', false);
  font('bold', 22, [255, 255, 255]); txt('qorri', L + 15.5, 23);
  font('bold', 7.5, TINT); txt('TRANSFER RECEIPT', R, 19.5, { align: 'right', cs: .9 });
  font('bold', 11, [255, 255, 255]); txt('No. ' + d.no, R, 26.5, { align: 'right' });
  font('normal', 8.5, TINT); txt(d.date, R, 32.5, { align: 'right' });

  /* amount */
  font('bold', 7.5, MUTE); txt('AMOUNT DELIVERED', L, 63, { cs: .9 });
  font('bold', 15, MUTE); txt('CNY', L, 79); const cw = doc.getTextWidth('CNY');
  font('bold', 40, INK); txt(d.cny, L + cw + 3, 79);
  fill([226, 246, 238]); doc.roundedRect(R - 36, 58, 36, 9.5, 4.75, 4.75, 'F');
  check(R - 30, 62.6, 3.2, GREEN, .55);
  font('bold', 7.5, GREEN); txt('DELIVERED', R - 25.5, 63.7, { cs: .5 });
  font('normal', 9.5, MUTE); txt('Sent to Alipay  ·  ' + d.date, L, 88);
  stroke(LINE); doc.setLineWidth(.3); doc.line(L, 96, R, 96);

  /* from / to */
  const col2 = 108;
  font('bold', 7, MUTE); txt('FROM', L, 105, { cs: .9 }); txt('TO', col2, 105, { cs: .9 });
  font('bold', 10.5, INK); txt(d.sender, L, 112.5); txt(d.name, col2, 112.5);
  font('normal', 8.5, MUTE); txt('Qorri invited account', L, 118); txt('Alipay  ·  ' + d.alipay, col2, 118);
  stroke(LINE); doc.line(L, 126, R, 126);

  /* details */
  font('bold', 7, MUTE); txt('TRANSACTION DETAILS', L, 135, { cs: .9 });
  const rows = [['Reference', d.ref, 'mono'], ['Date and time', d.date], ['Channel', 'Alipay'], ['Amount received', 'CNY ' + d.cny], ['Exchange rate', '1 CNY = NGN ' + d.rate], ['Service fee', 'NGN ' + d.fee]];
  let y = 143;
  rows.forEach(([a, b, k], i) => {
    font('normal', 9.5, MUTE); txt(a, L, y);
    if (k === 'mono') { doc.setFont('courier', 'bold'); doc.setFontSize(10); ink(INK); } else font('bold', 10, INK);
    txt(b, R, y, { align: 'right' });
    stroke(FAINT); doc.setLineWidth(.25); doc.line(L, y + 4, R, y + 4); y += 10;
  });

  /* total */
  fill(PANEL); doc.roundedRect(L, 207, R - L, 22, 3, 3, 'F');
  fill(BLUE); doc.roundedRect(L, 207, 2.2, 22, 1.1, 1.1, 'F');
  font('bold', 11, INK); txt('Total paid', L + 8, 217.2);
  font('normal', 8.5, MUTE); txt('Includes the service fee', L + 8, 223);
  font('bold', 18, BLUE); txt('NGN ' + d.total, R - 7, 220, { align: 'right' });

  /* progress */
  font('bold', 7, MUTE); txt('TRANSFER PROGRESS', L, 241, { cs: .9 });
  const nx = [32, 80.67, 129.33, 178], ny = 252;
  stroke(GREEN); doc.setLineWidth(.7); doc.line(nx[0], ny, nx[3], ny);
  nx.forEach((x, i) => { fill(GREEN); doc.circle(x, ny, 3.4, 'F'); check(x, ny, 3.2, [255, 255, 255], .5); font('normal', 8, INK); txt(STEPS[i], x, ny + 9, { align: 'center' }); });

  /* footer */
  stroke(LINE); doc.setLineWidth(.3); doc.line(L, 270, R, 270);
  font('normal', 7.8, MUTE);
  const f1 = doc.splitTextToSize('This receipt confirms that your transfer was completed and the yuan was delivered to the recipient’s Alipay account. Keep it for your records.', R - L);
  doc.text(f1, L, 276, { lineHeightFactor: 1.5 });
  const f2 = doc.splitTextToSize('Questions? Open Support in the app and quote the reference above. We reply by email within 12 hours.', R - L);
  doc.text(f2, L, 276 + f1.length * 4 + 1.5, { lineHeightFactor: 1.5 });
  font('normal', 7, [150, 155, 178]); txt('Design sample · made-up data · not a real document', L, 291); txt('Page 1 of 1', R, 291, { align: 'right' });
  fill(BLUE); doc.rect(0, 294, W, 3, 'F');

  return doc;
}

export async function downloadReceipt(d) {
  const doc = await buildReceipt(d);
  doc.save('Qorri-receipt-' + d.ref + '.pdf');
}
