import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { QuotationPrintResponse, printMoney, imageSrc } from '../../api/quoteTypes';
import logo from '../../assests/logo_red.png';

/**
 * The printed quotation letter.
 *
 * Reproduces the paper document the business already sends: MICRON letterhead
 * top-right, customer block and "Our Ref" beneath it, the bordered items table
 * with product photos, the summary / VAT block, terms, and the signatory page.
 *
 *   <QuotationPrint id={42} apiBase="/api/sales/quotations" onClose={...} />
 *
 * `apiBase` is whichever controller serves the record — the payload is always
 * fetched from `${apiBase}/${id}/print`. Promise records list from
 * /api/proc/promises but print from /api/proc/quotations, so callers should pass
 * the base through `printApiBase()` in api/quoteTypes.
 *
 * All styling lives in the <style> element below, scoped to `.q-print`. The
 * project keeps exactly one stylesheet and this document is deliberately not
 * part of the app chrome — it is black on white, sized in millimetres, and the
 * @media print rules hide everything else on the page.
 */
export default function QuotationPrint({ id, apiBase, onClose }: {
  id: number;
  apiBase: string;
  onClose: () => void;
}) {
  const [doc, setDoc] = useState<QuotationPrintResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setDoc(null); setError('');
    get<QuotationPrintResponse>(`${apiBase}/${id}/print`)
      .then(d => { if (alive) setDoc(d); })
      .catch(e => { if (alive) setError(e instanceof Error ? e.message : 'Could not load the quotation'); });
    return () => { alive = false; };
  }, [id, apiBase]);

  /* Esc closes the preview — the overlay covers the whole screen. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const c = doc?.company ?? null;
  const terms = doc?.terms ?? null;
  const sig = doc?.signatory ?? null;
  const custLines = (doc?.customerAddressLines && doc.customerAddressLines.length
    ? doc.customerAddressLines
    : doc?.customerName ? [doc.customerName] : []);

  const brand = wordmark(c?.name);

  return (
    <div className="q-print-overlay">
      <style>{PRINT_CSS}</style>

      <div className="q-print">
        <div className="no-print qp-bar">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>

        {error && <div className="no-print qp-msg">{error}</div>}
        {!doc && !error && <div className="no-print qp-msg">Loading the quotation…</div>}

        {doc && (
          <>
            {/* ---------------- page 1 ---------------- */}
            <div className="qp-page">
              {/* letterhead */}
              <div className="qp-head">
                <div className="qp-brand">
                  <img src={logo} alt="" className="qp-logo" />
                  <div className="qp-wordmark">
                    <span className="qp-word">{brand.word}</span>
                    <span className="qp-word-sub">{brand.sub}</span>
                  </div>
                </div>
                <div className="qp-company">
                  {companyAddressLines(c?.address).map((l, i) => <div key={i}>{l}</div>)}
                  {c?.hotline && <div>Hot Line: {c.hotline}</div>}
                  {c?.email && <div className="qp-link">Email: {c.email}</div>}
                  {c?.web && <div className="qp-link">Web: {c.web}</div>}
                </div>
              </div>

              {/* customer block + our reference */}
              <div className="qp-to">
                <div className="qp-cust">
                  {custLines.map((l, i) => <div key={i}>{l}</div>)}
                </div>
                {doc.ourReference && (
                  <div className="qp-ourref">Our Ref : <b>{doc.ourReference}</b></div>
                )}
              </div>

              {doc.letterDateText && <div className="qp-date">{doc.letterDateText}</div>}
              <div className="qp-gap" />
              <div>Dear Sir/Madam,</div>

              {/* subject block */}
              <div className="qp-subject">
                {doc.subject && <div className="qp-bu">Quotation for {doc.subject}</div>}
                {doc.customerRefNo && <div className="qp-bu">Ref No:{doc.customerRefNo}</div>}
                {doc.closingText && <div className="qp-bu">Closing on {doc.closingText}</div>}
              </div>

              <p className="qp-para">
                With refers to yours valued requirement; we are pleased to submit our <b>offer</b> for
                your valued consideration.
              </p>

              {/* items */}
              <table className="qp-table">
                <thead>
                  <tr>
                    <th className="qp-c-no">No</th>
                    <th className="qp-c-desc">Descripion</th>
                    <th className="qp-c-qty">Qty</th>
                    <th className="qp-c-money">Unit Price (Rs.)</th>
                    <th className="qp-c-money">Total Price (Rs.)</th>
                  </tr>
                </thead>
                <tbody>
                  {doc.lines.map(l => {
                    const img = imageSrc(l.imageBase64);
                    return (
                      <tr key={l.no}>
                        <td className="qp-c-no">{l.no}</td>
                        <td className="qp-c-desc">
                          {l.description && <div className="qp-desc">{l.description}</div>}
                          {l.pageYield && <div className="qp-yield">{l.pageYield}</div>}
                          {img && <div className="qp-img"><img src={img} alt="" /></div>}
                        </td>
                        <td className="qp-c-qty">{l.qty ?? ''}</td>
                        <td className="qp-c-money">{printMoney(l.unitPrice)}</td>
                        <td className="qp-c-money">{printMoney(l.totalPrice)}</td>
                      </tr>
                    );
                  })}
                  {doc.lines.length === 0 && (
                    <tr><td className="qp-c-no" /><td className="qp-c-desc" /><td className="qp-c-qty" /><td className="qp-c-money" /><td className="qp-c-money" /></tr>
                  )}

                  {/* summary rows, right-aligned under the table */}
                  <tr>
                    <td className="qp-c-no" />
                    <td className="qp-sum" colSpan={3}>Sub Total (Rs.)</td>
                    <td className="qp-c-money">{printMoney(doc.subTotal)}</td>
                  </tr>
                  <tr>
                    <td className="qp-c-no" />
                    <td className="qp-sum" colSpan={3}>VAT ({printPercent(doc.vatPercent)}%)</td>
                    <td className="qp-c-money">{printMoney(doc.totalVat)}</td>
                  </tr>
                  <tr>
                    <td className="qp-c-no" />
                    <td className="qp-sum" colSpan={3}>Total Price (Rs.)</td>
                    <td className="qp-c-money">{printMoney(doc.grandTotal)}</td>
                  </tr>
                </tbody>
              </table>

              {doc.vatNo && <div className="qp-bu qp-vat">VAT No : {doc.vatNo}</div>}
              {doc.currencyNote && <div className="qp-note">{doc.currencyNote}</div>}

              <div className="qp-terms-title qp-bu">Terms &amp; Conditions</div>
              <table className="qp-terms">
                <tbody>
                  {termRow('Validity', terms?.validity)}
                  {termRow('Payment', terms?.payment)}
                  {termRow('Delivery', terms?.delivery)}
                  {termRow('Warranty', terms?.warranty)}
                </tbody>
              </table>

              <p className="qp-para">Please feel free to contact undersigned for further details.</p>
            </div>

            {/* ---------------- page 2 ---------------- */}
            <div className="qp-page qp-page2">
              <div>Thank You,</div>
              <div>Yours Faithfully,</div>
              <div><b>{c?.name ?? ''}</b></div>
              <div className="qp-sign-line">………………………………………</div>
              <div>{sig?.name ?? ''}</div>
              <div>{sig?.title ?? ''}</div>
              {sig?.contact && <div>Contact No: {sig.contact}</div>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- small helpers ---------- */

function termRow(label: string, value: string | null | undefined) {
  if (!value) return null;
  return (
    <tr key={label}>
      <td className="qp-t-label">. {label}</td>
      <td className="qp-t-value">: {value}</td>
    </tr>
  );
}

/** "18.00" prints as "18"; a genuine 18.5% still prints as "18.5". */
function printPercent(v: number | null | undefined): string {
  if (v == null) return '0';
  const n = Number(v);
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

/** "Micron Technology Holdings (Pvt) Ltd" -> big "MICRON" + small rest. */
function wordmark(name: string | null | undefined): { word: string; sub: string } {
  const n = (name ?? 'Micron').trim();
  const sp = n.indexOf(' ');
  if (sp < 0) return { word: n.toUpperCase(), sub: '' };
  return { word: n.slice(0, sp).toUpperCase(), sub: n.slice(sp + 1).toUpperCase() };
}

/**
 * The letterhead address arrives as one comma-joined string but prints on two
 * lines. Honour explicit newlines first, otherwise split the commas in half.
 */
function companyAddressLines(addr: string | null | undefined): string[] {
  if (!addr) return [];
  if (addr.includes('\n')) return addr.split('\n').map(s => s.trim()).filter(Boolean);
  const parts = addr.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length <= 2) return [parts.join(', ') + ','];
  const half = Math.ceil(parts.length / 2);
  return [parts.slice(0, half).join(', ') + ',', parts.slice(half).join(', ') + ','];
}

/* ---------- document styling (scoped to .q-print; deliberately not in app.css) ---------- */

const PRINT_CSS = `
.q-print-overlay {
  position: fixed; inset: 0; z-index: 900; overflow: auto;
  background: rgba(24,24,24,.55); padding: 22px 0;
}
.q-print {
  width: 210mm; max-width: 100%; margin: 0 auto; box-sizing: border-box;
  background: #fff; color: #000; padding: 15mm;
  font-family: Calibri, Carlito, "Segoe UI", Arial, sans-serif;
  font-size: 11pt; line-height: 1.45;
  box-shadow: 0 18px 44px rgba(0,0,0,.35);
}
.q-print .qp-bar { display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 14px; }
.q-print .qp-msg { padding: 24px 0; color: #555; }

.q-print .qp-head { display: flex; flex-direction: column; align-items: flex-end; text-align: right; }
.q-print .qp-brand { display: flex; align-items: center; gap: 10px; }
.q-print .qp-logo { width: 34px; height: 34px; object-fit: contain; }
.q-print .qp-wordmark { display: flex; align-items: center; gap: 6px; }
.q-print .qp-word { font-size: 23pt; font-weight: 700; letter-spacing: .5px; line-height: 1; }
.q-print .qp-word-sub { font-size: 5.2pt; font-weight: 700; line-height: 1.15; max-width: 60px; text-align: left; }
.q-print .qp-company { margin-top: 8px; font-size: 10.5pt; line-height: 1.35; }
.q-print .qp-company .qp-link { color: #1155CC; text-decoration: underline; }

.q-print .qp-to { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 16px; }
.q-print .qp-cust { line-height: 1.45; }
.q-print .qp-ourref { white-space: nowrap; }

.q-print .qp-date { margin-top: 22px; }
.q-print .qp-gap { height: 12px; }

.q-print .qp-subject { margin: 14px 0 10px; }
.q-print .qp-bu { font-weight: 700; text-decoration: underline; }
.q-print .qp-subject .qp-bu { line-height: 1.65; }

.q-print .qp-para { margin: 8px 0 12px; }

.q-print table.qp-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.q-print table.qp-table th,
.q-print table.qp-table td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; font-size: 10.5pt; }
.q-print table.qp-table th { text-align: center; font-weight: 400; }
.q-print .qp-c-no { width: 8%; text-align: center; }
.q-print .qp-c-desc { width: 50%; }
.q-print .qp-c-qty { width: 10%; text-align: center; }
.q-print .qp-c-money { width: 16%; text-align: right; }
.q-print .qp-table th.qp-c-money { text-align: center; }
.q-print .qp-desc { white-space: pre-line; }
.q-print .qp-yield { font-weight: 700; margin-top: 2px; padding-left: 14px; }
.q-print .qp-img { margin: 6px 0 4px; text-align: center; }
.q-print .qp-img img { max-width: 62%; max-height: 34mm; object-fit: contain; }
.q-print .qp-sum { text-align: right; }

.q-print .qp-vat { margin-top: 6px; }
.q-print .qp-note { font-weight: 700; font-style: italic; text-decoration: underline; margin-top: 2px; }
.q-print .qp-terms-title { margin-top: 14px; }
.q-print table.qp-terms { border-collapse: collapse; margin: 8px 0 0 12mm; }
.q-print table.qp-terms td { padding: 1px 0; vertical-align: top; font-size: 11pt; }
.q-print .qp-t-label { width: 26mm; white-space: nowrap; }
.q-print .qp-t-value { padding-left: 6px; }

.q-print .qp-page2 { page-break-before: always; break-before: page; margin-top: 26mm; padding-top: 14px; border-top: 1px dashed #BBB; }
.q-print .qp-sign-line { margin: 26px 0 2px; letter-spacing: 1px; }

@page { size: A4; margin: 15mm; }

@media print {
  body * { visibility: hidden; }
  .q-print, .q-print * { visibility: visible; }
  .q-print { position: absolute; left: 0; top: 0; width: 100%; }
  .q-print .no-print { display: none; }
  .q-print-overlay { position: static; inset: auto; background: #fff; padding: 0; overflow: visible; }
  .q-print { max-width: none; margin: 0; padding: 0; box-shadow: none; }
  .q-print .qp-page2 { page-break-before: always; break-before: page; margin-top: 0; padding-top: 0; border-top: 0; }
  .q-print .qp-table { page-break-inside: auto; }
  .q-print .qp-table tr { page-break-inside: avoid; }
}
`;
