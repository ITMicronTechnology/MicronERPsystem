import { DeliveryAdvice } from '../../api/storeTypes';

/**
 * Printing a Delivery Advice.
 *
 * The advice is rendered into a hidden iframe as a standalone document rather
 * than printed from the page. Printing the live DOM meant fighting the app
 * shell: the preview sits inside a fixed-position modal whose panel scrolls
 * with its own max-height, and a shared `body * { visibility:hidden }` rule
 * sits over everything. An iframe carries none of that — what is written
 * below is exactly what comes out.
 *
 * Same technique the Product Acceptance Form and the stock stickers use.
 */

const COMPANY = {
  name: 'Micron Tech Holdings',
  legal: 'Micron Technology Holdings (Pvt) Ltd',
  address: '1003A, Pahalawela Road, Palawatte, Battaramulla',
  email: 'service@microntechholdings.com',
  phone: '077 24 26 241',
};

/** Never write user text into HTML unescaped. */
const esc = (v: unknown): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Blank fields print as a rule to write on, not as an empty gap. */
const val = (v: unknown): string => {
  const t = String(v ?? '').trim();
  return t ? esc(t) : '&nbsp;';
};

const dateText = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleDateString('en-GB') : '';

const row = (label: string, value: unknown) =>
  `<div class="r"><span class="k">${esc(label)}</span><span class="v">${val(value)}</span></div>`;

/** Status stamp colours — same as the on-screen preview. */
const STAMP: Record<string, { bg: string; fg: string; border: string }> = {
  DRAFT: { bg: '#fff8e6', fg: '#92650a', border: '#e8b64a' },
  ISSUED: { bg: '#eaf2ff', fg: '#1d4f9e', border: '#5c8fe0' },
  DELIVERED: { bg: '#eaf8ee', fg: '#1e6b39', border: '#4caf6f' },
  CANCELLED: { bg: '#fdeceb', fg: '#a02c22', border: '#e07268' },
};

export function printAdvice(a: DeliveryAdvice, logoSrc: string): void {
  const stamp = STAMP[a.status] ?? STAMP.DRAFT;
  const totalQty = a.lines.reduce((s, l) => s + (Number(l.quantity) || 0), 0);

  /* Same rows as the on-screen document. */
  const lineRows = a.lines.length
    ? a.lines
      .map((l, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${esc(l.itemCode ?? '')}</td>
          <td>${esc(l.description ?? '')}</td>
          <td>${esc(l.serialNo ?? '')}</td>
          <td class="num">${esc(l.quantity ?? '')}</td>
          <td>${esc(l.warranty ?? '')}</td>
        </tr>`)
      .join('')
    : '<tr><td colspan="6" style="text-align:center;color:#999">No items</td></tr>';

  /* The printed page is a copy of the "created delivery advice" view on screen:
     same markup, same measurements, same colours (.da-* styles, inlined here
     so the standalone print document looks identical). */
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Delivery Advice ${esc(a.adviceNo)}</title>
<style>
  @page { size:A4; margin:14mm; }
  html, body, * {
    box-sizing:border-box;
    -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; color-adjust:exact !important;
  }
  body { margin:0; background:#fff; }

  .da-doc {
    max-width:100%; margin:0 auto; background:#fff; color:#1c1c1c;
    padding:0; font-family:'Segoe UI', Arial, Helvetica, sans-serif;
  }
  .da-letterhead {
    display:flex; align-items:center; justify-content:space-between;
    border-bottom:3px solid #B3231F; padding-bottom:14px; margin-bottom:18px;
  }
  .da-brand { display:flex; align-items:center; gap:12px; }
  .da-brand img { height:52px; width:auto; }
  .da-brand-text .name { font-size:20px; font-weight:800; letter-spacing:.5px; color:#B3231F; line-height:1.1; }
  .da-brand-text .sub { font-size:12px; color:#555; margin-top:2px; }

  .da-title-block { text-align:right; }
  .da-title-block .title { font-size:15px; font-weight:700; letter-spacing:1.5px; color:#333; }
  .da-title-block .no { font-size:17px; font-weight:800; color:#111; margin-top:3px; }
  .da-title-block .date { font-size:12px; color:#666; margin-top:2px; }
  .da-stamp {
    display:inline-block; margin-top:6px; padding:3px 12px; border-radius:3px;
    font-size:11px; font-weight:700; letter-spacing:.5px; border:1px solid ${stamp.border};
    background:${stamp.bg}; color:${stamp.fg};
  }

  .da-meta {
    display:grid; grid-template-columns:1fr 1fr; border:1px solid #ddd;
    border-radius:4px; overflow:hidden; margin-bottom:18px;
  }
  .da-meta-col { padding:12px 16px; font-size:12.5px; line-height:1.7; }
  .da-meta-col:first-child { border-right:1px solid #ddd; }
  .da-meta-col .row .k { display:inline-block; min-width:78px; color:#777; font-weight:600; }
  .da-meta-col .row .v { color:#1c1c1c; }

  table.items { width:100%; border-collapse:collapse; margin-bottom:4px; }
  table.items thead th {
    background:#B3231F; color:#fff; font-size:11px; text-transform:uppercase;
    letter-spacing:.4px; padding:8px 10px; text-align:left;
  }
  table.items thead th.num { text-align:right; }
  table.items tbody td { padding:7px 10px; font-size:12.5px; border-bottom:1px solid #eee; }
  table.items tbody td.num { text-align:right; }
  table.items tbody tr:last-child td { border-bottom:1px solid #ccc; }
  table.items tfoot td { padding:8px 10px; font-size:12.5px; font-weight:700; border-top:2px solid #333; }
  table.items tfoot td.num { text-align:right; }

  .da-remarks {
    margin-top:14px; padding:10px 12px; background:#fafafa;
    border:1px solid #eee; border-radius:4px; font-size:12px;
  }
  .da-remarks b { color:#333; }

  .da-sign { display:grid; grid-template-columns:repeat(3,1fr); gap:18px; margin-top:46px; break-inside:avoid; }
  .da-sign .box { border-top:1px solid #333; padding-top:6px; font-size:11.5px; color:#555; }

  .da-footnote {
    margin-top:30px; padding-top:10px; border-top:1px solid #eee;
    font-size:10.5px; color:#999; text-align:center;
  }
  .da-letterhead, .da-meta, .da-remarks { break-inside:avoid; }
</style>
</head>
<body>
  <div class="da-doc">
    <div class="da-letterhead">
      <div class="da-brand">
        <img src="${esc(logoSrc)}" alt="Micron" />
        <div class="da-brand-text">
          <div class="name">MICRON</div>
          <div class="sub">Technology Holdings (Pvt) Ltd</div>
        </div>
      </div>
      <div class="da-title-block">
        <div class="title">DELIVERY ADVICE</div>
        <div class="no">${esc(a.adviceNo)}</div>
        <div class="date">${esc(dateText(a.deliveryDate))}</div>
        <div class="da-stamp">${esc(a.status)}</div>
      </div>
    </div>

    <div class="da-meta">
      <div class="da-meta-col">
        <div class="row"><span class="k">Customer</span><span class="v">${esc(a.customerName ?? '—')}</span></div>
        <div class="row"><span class="k">Address</span><span class="v">${esc(a.address ?? '—')}</span></div>
        <div class="row"><span class="k">Contact No</span><span class="v">${esc(a.contactNo ?? '—')}</span></div>
      </div>
      <div class="da-meta-col">
        <div class="row"><span class="k">Reference</span><span class="v">${esc(a.reference ?? '—')}</span></div>
        <div class="row"><span class="k">Vehicle No</span><span class="v">${esc(a.vehicleNo ?? '—')}</span></div>
        <div class="row"><span class="k">Driver</span><span class="v">${esc(a.driverName ?? '—')}</span></div>
      </div>
    </div>

    <table class="items">
      <thead>
        <tr><th style="width:34px">#</th><th>Item Code</th><th>Description</th><th>Serial No</th><th class="num" style="width:50px">Qty</th><th>Warranty</th></tr>
      </thead>
      <tbody>${lineRows}</tbody>
      ${a.lines.length ? `<tfoot>
        <tr><td colspan="4" style="text-align:right">Total Quantity</td><td class="num">${totalQty}</td><td></td></tr>
      </tfoot>` : ''}
    </table>

    ${a.remarks ? `<div class="da-remarks"><b>Remarks: </b>${esc(a.remarks)}</div>` : ''}

    <div class="da-sign">
      <div class="box">Prepared by${a.preparedBy ? `: ${esc(a.preparedBy)}` : ''}</div>
      <div class="box">Driver / Carrier</div>
      <div class="box">Received by (Name, Signature &amp; Date)</div>
    </div>

    <div class="da-footnote">This is a computer-generated document issued by ${esc(COMPANY.legal)}.</div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  /* The only asset is the logo, and Vite inlines or serves it from cache, so a
     short tick is enough for layout to settle before print(). */
  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => iframe.remove(), 1500);
    }
  }, 300);
}
