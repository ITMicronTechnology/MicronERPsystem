import { Intake } from '../../../api/cmTypes';

/**
 * Printing the Product Acceptance Form.
 *
 * The form is rendered into a hidden iframe as a standalone document rather
 * than printed from the page. Printing the live form meant fighting the app
 * shell: the modal overlay is fixed-position, the panel scrolls with its own
 * max-height, and a shared `body * { visibility:hidden !important }` rule from
 * the delivery-advice print styles sits over everything. An iframe carries
 * none of that — what is written below is exactly what comes out.
 *
 * Same technique the stock stickers use, for the same reason.
 */

const COMPANY = {
  name: 'Micron Tech Holdings',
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

const timeText = (v: string | null | undefined) => (v ? v.slice(0, 5) : '');

/** A labelled line: caption underneath a written-on rule. */
const field = (label: string, value: unknown) =>
  `<div class="f"><div class="v">${val(value)}</div><div class="k">${esc(label)}</div></div>`;

const signature = (label: string, value: unknown) =>
  `<div class="sig"><div class="sv">${val(value)}</div><div class="k">${esc(label)}</div></div>`;

export function printIntake(form: Intake, logoSrc: string): void {
  const items = (form.items ?? []).filter(
    i => i.itemName?.trim() || i.details?.trim() || i.serials?.trim(),
  );

  const itemRows = items.length
    ? items
      .map(i => {
        const serials = (i.serials ?? '')
          .split(/\r?\n/)
          .map(x => x.trim())
          .filter(Boolean);
        /* Numbered so the count is checkable against the quantity beside it. */
        const serialCell = serials.length
          ? `<div class="ser">${serials
            .map((sn, n) => `<em><b>${n + 1}.</b> ${esc(sn)}</em>`)
            .join('')}</div>`
          : '&nbsp;';
        return `
          <tr>
            <td>${val(i.itemName)}</td>
            <td>${val(i.details)}</td>
            <td class="c">${val(i.quantity)}</td>
            <td>${serialCell}</td>
            <td>${val(i.warranty)}</td>
          </tr>`;
      })
      .join('')
    /* An empty form still prints as a usable blank sheet. */
    : ('<tr><td>&nbsp;</td><td>&nbsp;</td><td class="c">&nbsp;</td>'
       + '<td>&nbsp;</td><td>&nbsp;</td></tr>').repeat(2);

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Product Acceptance Form ${esc(form.jobNo ?? '')}</title>
<style>
  /* Built to fill exactly one A4 sheet: 15mm margins, and every block sized
     so the delivery signatures land above the fold rather than tipping onto a
     second page. Sizes here are deliberately tight — this is a counter form,
     not a report. */
  @page { size:A4; margin:15mm; }

  * { box-sizing:border-box; }
  body {
    margin:0; color:#000; background:#fff;
    font-family:'Segoe UI', Arial, sans-serif; font-size:10.5px; line-height:1.35;
    -webkit-print-color-adjust:exact; print-color-adjust:exact;
  }

  /* ---- letterhead: title sits beside the logo, not under it ---- */
  .head {
    display:flex; align-items:center; gap:12px;
    border-bottom:2px solid #C0142C; padding-bottom:8px; margin-bottom:10px;
  }
  .head img { width:46px; height:46px; object-fit:contain; }
  .org { flex:1; min-width:0; }
  .org b { display:block; font-size:15px; color:#8E0F20; }
  .org span { display:block; font-size:9px; color:#444; line-height:1.45; }
  .head h1 {
    margin:0; text-align:right; white-space:nowrap;
    font-size:11px; font-weight:700; letter-spacing:.12em; text-transform:uppercase;
  }

  .row { display:flex; gap:14px; margin-bottom:9px; }
  .row > * { flex:1; min-width:0; }

  .f .v { border-bottom:1px solid #000; min-height:16px; padding:1px 2px 2px; font-size:11px; }
  .f .k, .sig .k {
    font-size:7.5px; letter-spacing:.08em; text-transform:uppercase; color:#555; padding-top:2px;
  }

  .box { border:1px solid #000; border-radius:3px; padding:8px 10px; margin-bottom:9px; }
  .box > h2 {
    margin:0 0 6px; font-size:8px; font-weight:700;
    letter-spacing:.1em; text-transform:uppercase; color:#8E0F20;
  }
  .note { min-height:34px; white-space:pre-wrap; font-size:11px; line-height:1.45; }
  .note.tall { min-height:42px; }

  table { width:100%; border-collapse:collapse; }
  th {
    text-align:left; font-size:7.5px; letter-spacing:.08em; text-transform:uppercase; color:#555;
    border-bottom:1px solid #000; padding:0 6px 4px;
  }
  td { border-bottom:1px solid #CCC; padding:5px 6px; vertical-align:top; font-size:10.5px; }
  td.c { text-align:center; }
  tr:last-child td { border-bottom:none; }

  /* Serials have their own column, one per line, numbered — buried in the
     item cell they were small, grey and easy to miss on paper. */
  .ser { font-size:10px; color:#000; }
  .ser em { font-style:normal; display:block; line-height:1.5; }
  .ser em b { font-weight:600; color:#777; margin-right:3px; }

  .signs { display:flex; gap:20px; margin:16px 0 10px; break-inside:avoid; }
  .signs > * { flex:1; }
  .sig .sv { border-bottom:1px solid #000; min-height:30px; padding:2px; font-size:11px; }

  .rule { display:flex; align-items:center; gap:10px; margin:14px 0 10px; }
  .rule::before, .rule::after { content:""; flex:1; height:1px; background:#000; }
  .rule span {
    font-size:8px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:#444;
  }

  .box, .signs, .head { break-inside:avoid; }
</style>
</head>
<body>
  <div class="head">
    <img src="${esc(logoSrc)}" alt="" />
    <div class="org">
      <b>${esc(COMPANY.name)}</b>
      <span>${esc(COMPANY.address)}</span>
      <span>${esc(COMPANY.email)} &middot; ${esc(COMPANY.phone)}</span>
    </div>
    <h1>Product Acceptance Form</h1>
  </div>

  <div class="row">
    ${field('Job no', form.jobNo)}
    ${field('Date', dateText(form.dateIn))}
    ${field('Time', timeText(form.timeIn))}
  </div>

  <div class="box">
    <h2>Customer</h2>
    <div class="row" style="margin-bottom:0">
      ${field('Name', form.customerName)}
      ${field('Company', form.company)}
      ${field('Contact no', form.contactNo)}
      ${field('Email', form.email)}
    </div>
  </div>

  <div class="box">
    <h2>Products received</h2>
    <table>
      <thead>
        <tr>
          <th style="width:22%">Item</th>
          <th>Details</th>
          <th style="width:40px" class="c">Qty</th>
          <th style="width:30%">Serial numbers</th>
          <th style="width:15%">Warranty</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
  </div>

  <div class="box">
    <h2>Reported issue</h2>
    <div class="note tall">${val(form.reportedIssue)}</div>
  </div>

  <div class="signs">
    ${signature('Customer sign', form.customerSign)}
    ${signature('Collected by', form.collectedBy)}
    ${signature('Authorised sign', form.authorizedBy)}
  </div>

  <div class="rule"><span>On delivery</span></div>

  <div class="box">
    <h2>Delivery &amp; customer feedback</h2>
    <div class="row">
      ${field('Delivery date', dateText(form.deliveryDate))}
      ${field('Time', timeText(form.deliveryTime))}
    </div>
    <div class="note">${val(form.deliveryDetails)}</div>
    <div class="f" style="margin-top:8px">
      <div class="note">${val(form.customerFeedback)}</div>
      <div class="k">Customer feedback</div>
    </div>
  </div>

  <div class="signs" style="margin-bottom:0">
    ${signature('Customer sign', form.deliveryCustomerSign)}
    ${signature('Collected by', form.deliveryCollectedBy)}
    ${signature('Authorised by', form.deliveryAuthorizedBy)}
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
