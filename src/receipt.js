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

const LOGO = (w = 30) => `<svg viewBox="0 0 32 32" width="${w}" height="${w}" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="8" stroke="currentColor" stroke-width="3.4"/><path d="M22 7v19c0 1.6 1 2.4 3 2.4" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>`;
const CK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

export function receiptHtml(d) {
  return `<article class="rcpt" aria-label="Receipt ${esc(d.no)}">
    <span class="rc-wm" aria-hidden="true">${LOGO(320)}</span>
    <header class="rc-top"><span class="rc-brand">${LOGO(26)}<b>qorri</b></span><span class="rc-no">No. ${esc(d.no)}</span></header>
    <section class="rc-title"><h3>Payment receipt</h3><p>${esc(d.date)}</p><span class="rc-pill">${CK}Completed</span></section>
    <section class="rc-flow">
      <div class="rc-side"><small>YOU SENT</small><strong>NGN ${esc(d.total)}</strong><b>${esc(d.sender)}</b><span>Qorri account</span></div>
      <i class="rc-arr">${ARROW}</i>
      <div class="rc-side to"><small>THEY RECEIVED</small><strong>CNY ${esc(d.cny)}</strong><b>${esc(d.name)}</b><span>Alipay · ${esc(d.alipay)}</span></div>
    </section>
    <section class="rc-sec"><dl>${[['Reference', d.ref, 'mono'], ['Date and time', d.date], ['Channel', 'Alipay'], ['Amount received', 'CNY ' + d.cny], ['Exchange rate', '1 CNY = NGN ' + d.rate], ['Service fee', 'NGN ' + d.fee]].map(([a, c, k]) => `<div><dt>${a}</dt><dd class="${k || ''}">${esc(c)}</dd></div>`).join('')}</dl></section>
    <section class="rc-total"><b>Total paid</b><strong>NGN ${esc(d.total)}</strong></section>
    <footer class="rc-foot"><p>This receipt confirms the transfer above was completed and the yuan was delivered to the recipient’s Alipay account. Questions? Open Support in the app and quote the reference. We reply by email within 12 hours.</p><small>Design sample · made-up data · not a real document</small></footer>
  </article>`;
}

export async function buildReceipt(d) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: 'Qorri receipt ' + d.ref, subject: 'Payment receipt', author: 'Qorri', creator: 'Qorri' });
  const BLUE = [29, 79, 240], INK = [13, 19, 48], MUTE = [109, 115, 144], LINE = [228, 231, 242], FAINT = [240, 242, 249], PANEL = [246, 248, 254], GREEN = [18, 147, 95], WM = [226, 235, 254];
  const L = 20, R = 190, W = 210;
  const fill = c => doc.setFillColor(...c), stroke = c => doc.setDrawColor(...c), ink = c => doc.setTextColor(...c);
  const txt = (s, x, y, o = {}) => { if (o.cs) doc.setCharSpace(o.cs); doc.text(String(s), x, y, o.align ? { align: o.align } : undefined); if (o.cs) doc.setCharSpace(0); };
  const font = (style, size, c) => { doc.setFont('helvetica', style); doc.setFontSize(size); ink(c); };
  const check = (x, y, s, c, lw) => { stroke(c); doc.setLineWidth(lw); doc.setLineCap('round'); doc.setLineJoin('round'); doc.lines([[s * .38, s * .38], [s * .72, -s * .8]], x - s * .5, y + s * .02, [1, 1], 'S', false); };
  const qmark = (ox, oy, s, c) => { stroke(c); doc.setLineCap('round'); doc.setLineWidth(3.4 * s); doc.circle(ox + 14 * s, oy + 14 * s, 8 * s, 'S'); doc.lines([[0, 19 * s], [0, 1.6 * s, 1 * s, 2.4 * s, 3 * s, 2.4 * s]], ox + 22 * s, oy + 7 * s, [1, 1], 'S', false); };

  /* the big Q sits behind everything, bleeding off the top right */
  qmark(72, -46, 5.0, WM);

  /* brand + receipt number */
  qmark(L, 14, .4, BLUE);
  font('bold', 19, BLUE); txt('qorri', L + 14.5, 24);
  font('normal', 8.5, MUTE); txt('Receipt no.', R, 19.5, { align: 'right' });
  font('bold', 10.5, INK); txt(d.no, R, 25.5, { align: 'right' });

  /* title */
  font('bold', 27, INK); txt('Payment receipt', L, 58);
  fill(BLUE); doc.roundedRect(L, 63, 14, 1.3, .65, .65, 'F');
  font('normal', 10, MUTE); txt(d.date, L, 72);
  fill([226, 246, 238]); doc.roundedRect(R - 31, 52.5, 31, 9, 4.5, 4.5, 'F');
  check(R - 25.4, 57, 3, GREEN, .5);
  font('bold', 8, GREEN); txt('COMPLETED', R - 21.5, 58.1, { cs: .4 });

  /* who -> who */
  const top = 84, h = 56;
  doc.setGState(new doc.GState({ opacity: .62 })); fill(PANEL); doc.roundedRect(L, top, R - L, h, 4, 4, 'F'); doc.setGState(new doc.GState({ opacity: 1 }));
  const mid = (L + R) / 2;
  /* left: sent */
  const colL = L + 9, colR = mid + 12;
  font('bold', 7, MUTE); txt('YOU SENT', colL, top + 12, { cs: .9 }); txt('THEY RECEIVED', colR, top + 12, { cs: .9 });
  font('bold', 11, MUTE); txt('NGN', colL, top + 25); const nw = doc.getTextWidth('NGN'); txt('CNY', colR, top + 25); const cw2 = doc.getTextWidth('CNY');
  font('bold', 21, INK); txt(d.total, colL + nw + 2.5, top + 25);
  font('bold', 21, BLUE); txt(d.cny, colR + cw2 + 2.5, top + 25);
  stroke(LINE); doc.setLineWidth(.3); doc.line(colL, top + 32, mid - 12, top + 32); doc.line(colR, top + 32, R - 9, top + 32);
  font('bold', 10.5, INK); txt(d.sender, colL, top + 41); txt(d.name, colR, top + 41);
  font('normal', 8.8, MUTE); txt('Qorri account', colL, top + 47); txt('Alipay  ·  ' + d.alipay, colR, top + 47);
  /* arrow between */
  fill([255, 255, 255]); stroke(LINE); doc.setLineWidth(.4); doc.circle(mid, top + h / 2, 6, 'FD');
  stroke(BLUE); doc.setLineWidth(.7); doc.setLineCap('round'); doc.setLineJoin('round');
  doc.line(mid - 2.6, top + h / 2, mid + 2.6, top + h / 2); doc.lines([[1.5, -1.5], [-1.5, -1.5]], mid + 1.1, top + h / 2 + 1.5, [1, 1], 'S', false);

  /* details */
  const rows = [['Reference', d.ref, 'mono'], ['Date and time', d.date], ['Channel', 'Alipay'], ['Amount received', 'CNY ' + d.cny], ['Exchange rate', '1 CNY = NGN ' + d.rate], ['Service fee', 'NGN ' + d.fee]];
  let y = 158;
  rows.forEach(([a, b, k]) => {
    font('normal', 9.8, MUTE); txt(a, L, y);
    if (k === 'mono') { doc.setFont('courier', 'bold'); doc.setFontSize(10.2); ink(INK); } else font('bold', 10, INK);
    txt(b, R, y, { align: 'right' });
    stroke(FAINT); doc.setLineWidth(.25); doc.line(L, y + 4.2, R, y + 4.2); y += 10.5;
  });

  /* total */
  fill(BLUE); doc.roundedRect(L, 228, R - L, 20, 4, 4, 'F');
  font('bold', 11, [255, 255, 255]); txt('Total paid', L + 8, 240.2);
  font('bold', 18, [255, 255, 255]); txt('NGN ' + d.total, R - 8, 241, { align: 'right' });

  /* footer */
  stroke(LINE); doc.setLineWidth(.3); doc.line(L, 266, R, 266);
  font('normal', 7.8, MUTE);
  const f1 = doc.splitTextToSize('This receipt confirms the transfer above was completed and the yuan was delivered to the recipient’s Alipay account. Questions? Open Support in the app and quote the reference. We reply by email within 12 hours.', R - L);
  doc.text(f1, L, 272, { lineHeightFactor: 1.5 });
  font('normal', 7, [150, 155, 178]); txt('Design sample · made-up data · not a real document', L, 287); txt('Page 1 of 1', R, 287, { align: 'right' });
  return doc;
}

export async function downloadReceipt(d) {
  const doc = await buildReceipt(d);
  doc.save('Qorri-receipt-' + d.ref + '.pdf');
}
