import { Fragment, FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../../api/client';
import { Intake, IntakeItem, nn } from '../../../api/cmTypes';
import { StageBadge } from '../cmWidgets';
import SerialListInput from '../../../components/SerialListInput';
import { printIntake } from './intakePrint';
import DetailsModal, { DetailRow } from '../../../components/DetailsModal';
import logo from '../../../assests/logo_red.png';

/**
 * Product Acceptance Form — the paper form the desk fills in when a unit is
 * handed over, laid out the way it is printed rather than as a database form:
 *
 *   letterhead → job no & date/time → customer → products → reported issue
 *   → signatures  ·  then, when the unit goes back out: delivery details,
 *   customer feedback and a second set of signatures.
 *
 * The two halves are deliberately separate. Everything above "Delivery" is
 * filled at the counter on day one; everything below is filled weeks later on
 * handover, so it stays blank until then rather than being demanded up front.
 */

const COMPANY = {
  name: 'Micron Tech Holdings',
  address: '1003A, Pahalawela Road, Palawatte, Battaramulla',
  email: 'service@microntechholdings.com',
  phone: '077 24 26 241',
};

const blankItem = (): IntakeItem =>
  ({ itemName: '', details: '', quantity: 1, warranty: 'In-Warranty', serials: '' });

/* Stored one per line; the picker works in arrays. */
const toList = (v: string) => (v ? v.split(/\r?\n/).map(x => x.trim()).filter(Boolean) : []);
const toText = (list: string[]) => list.join('\n');

const EMPTY: Intake = {
  dateIn: '', timeIn: '',
  customerName: '', company: '', contactNo: '', email: '',
  productType: '', brandModel: '', serial: '', invoice: '', warranty: 'In-Warranty',
  reportedIssue: '',
  adapterReceived: true, sealsIntact: true, visibleDamage: false, powersOn: true,
  accPower: false, accUsb: false, accNetwork: false, accDriver: false, accTray: false, accOther: false,
  damageNotes: '',
  items: [blankItem()],
  collectedBy: '', customerSign: '', authorizedBy: '',
  deliveryDate: '', deliveryTime: '',
  deliveryDetails: '', customerFeedback: '',
  deliveryCustomerSign: '', deliveryCollectedBy: '', deliveryAuthorizedBy: '',
};

/** Today and now, so the counter does not have to type them. */
const today = () => new Date().toISOString().slice(0, 10);
const now = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function CmIntakesPage() {
  const [records, setRecords] = useState<Intake[]>([]);
  const [form, setForm] = useState<Intake>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [details, setDetails] = useState<Intake | null>(null);

  const load = () => get<Intake[]>('/api/cm/intakes').then(setRecords).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!showForm) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowForm(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showForm]);

  /* Nothing useful comes out of printing an empty sheet, so the button waits
     until the form identifies a customer and at least one product. */
  const printable =
    !!form.customerName.trim()
    && !!form.contactNo.trim()
    && form.items.some(i => i.itemName.trim() || i.details.trim());

  const set = <K extends keyof Intake>(k: K, v: Intake[K]) => setForm(f => ({ ...f, [k]: v }));

  /* ---- product lines ---- */
  const setItem = <K extends keyof IntakeItem>(i: number, k: K, v: IntakeItem[K]) =>
    setForm(f => ({ ...f, items: f.items.map((it, n) => (n === i ? { ...it, [k]: v } : it)) }));
  const addItem = () => setForm(f => ({ ...f, items: [...f.items, blankItem()] }));
  const removeItem = (i: number) =>
    setForm(f => ({ ...f, items: f.items.length > 1 ? f.items.filter((_, n) => n !== i) : f.items }));

  const startCreate = () => {
    setForm({ ...EMPTY, dateIn: today(), timeIn: now(), items: [blankItem()] });
    setEditingId(null);
    setShowForm(true);
    setError(''); setNotice('');
  };

  const startEdit = (r: Intake) => {
    setForm({
      ...EMPTY,
      ...r,
      timeIn: r.timeIn ? r.timeIn.slice(0, 5) : '',
      deliveryTime: r.deliveryTime ? r.deliveryTime.slice(0, 5) : '',
      items: r.items?.length ? r.items : [blankItem()],
    });
    setEditingId(r.id!);
    setShowForm(true);
    setError(''); setNotice('');
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body = {
      ...form,
      dateIn: nn(form.dateIn),
      timeIn: nn(form.timeIn),
      deliveryDate: nn(form.deliveryDate),
      deliveryTime: nn(form.deliveryTime),
      /* A half-typed blank line should not become a product. */
      items: form.items
        .filter(i => i.itemName.trim() || i.details.trim() || (i.serials ?? '').trim())
        /* Older rows arrive without the field; the column is NOT NULL-friendly
           but an undefined would be dropped from the JSON entirely. */
        .map(i => ({ ...i, serials: i.serials ?? '' })),
    };
    try {
      if (editingId) { await put(`/api/cm/intakes/${editingId}`, body); setNotice(`${form.jobNo} updated.`); }
      else { const r = await post<Intake>('/api/cm/intakes', body); setNotice(`Intake ${r.jobNo} saved.`); }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  /* Everything on the sheet, in the order it is printed. The delivery half is
     left out until it has been filled, so a fresh intake does not show five
     empty rows. */
  const detailRows = (r: Intake): DetailRow[] => {
    const rows: DetailRow[] = [
      { label: 'Job no', value: <span className="mono">{r.jobNo ?? '—'}</span> },
      { label: 'Stage', value: <StageBadge stage={r.stage} /> },
      { label: 'Date in', value: r.dateIn ?? '—' },
      { label: 'Time in', value: r.timeIn ? r.timeIn.slice(0, 5) : '—' },
      { label: 'Customer', value: r.customerName },
      { label: 'Company', value: r.company },
      { label: 'Contact no', value: r.contactNo ? <a href={`tel:${r.contactNo}`}>{r.contactNo}</a> : null },
      { label: 'Email', value: r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : null },
      { label: 'Reported issue', value: r.reportedIssue, full: true },
      { label: 'Customer sign', value: r.customerSign },
      { label: 'Collected by', value: r.collectedBy },
      { label: 'Authorised sign', value: r.authorizedBy },
    ];

    const delivered = r.deliveryDate || r.deliveryDetails || r.customerFeedback
      || r.deliveryCustomerSign || r.deliveryCollectedBy || r.deliveryAuthorizedBy;
    if (delivered) {
      rows.push(
        { label: 'Delivery date', value: r.deliveryDate ?? '—' },
        { label: 'Delivery time', value: r.deliveryTime ? r.deliveryTime.slice(0, 5) : '—' },
        { label: 'Delivery details', value: r.deliveryDetails, full: true },
        { label: 'Customer feedback', value: r.customerFeedback, full: true },
        { label: 'Customer sign (delivery)', value: r.deliveryCustomerSign },
        { label: 'Collected by (delivery)', value: r.deliveryCollectedBy },
        { label: 'Authorised by (delivery)', value: r.deliveryAuthorizedBy },
      );
    }
    return rows;
  };

  const remove = async (r: Intake) => {
    if (!window.confirm(`Delete ${r.jobNo}?`)) return;
    try { await del(`/api/cm/intakes/${r.id}`); setNotice(`${r.jobNo} deleted.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <button className="btn btn-primary" onClick={startCreate}>＋ New intake</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <div
          className="modal-overlay paper-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
        <form
          className="modal-panel paper paper-modal"
          onSubmit={save}
          role="dialog"
          aria-modal="true"
          aria-label="Product acceptance form"
        >
          <button
            type="button"
            className="modal-close paper-x"
            onClick={() => setShowForm(false)}
            aria-label="Close"
          >
            &times;
          </button>
          {/* ---------------- letterhead ---------------- */}
          <div className="ph-head">
            <img src={logo} alt="" className="ph-logo" />
            <div className="ph-org">
              <b>{COMPANY.name}</b>
              <span>{COMPANY.address}</span>
              <span>{COMPANY.email} · {COMPANY.phone}</span>
            </div>
          </div>

          <h2 className="ph-title">Product Acceptance Form</h2>

          {/* ---------------- job no & date ---------------- */}
          <div className="ph-meta">
            <label>
              <i>Job no</i>
              <input
                className="mono"
                value={form.jobNo ?? ''}
                onChange={e => set('jobNo', e.target.value)}
                placeholder={editingId ? '' : 'auto'}
                readOnly={!!editingId}
              />
            </label>
            <label>
              <i>Date</i>
              <input type="date" value={form.dateIn ?? ''} onChange={e => set('dateIn', e.target.value)} />
            </label>
            <label>
              <i>Time</i>
              <input type="time" value={form.timeIn ?? ''} onChange={e => set('timeIn', e.target.value)} />
            </label>
          </div>

          {/* ---------------- customer ---------------- */}
          <div className="ph-box">
            <h3>Customer details</h3>
            <div className="ph-grid">
              <label><i>Customer name</i>
                <input required value={form.customerName} onChange={e => set('customerName', e.target.value)} /></label>
              <label><i>Company</i>
                <input value={form.company} onChange={e => set('company', e.target.value)} /></label>
              <label><i>Contact no</i>
                <input required type="tel" value={form.contactNo} onChange={e => set('contactNo', e.target.value)} /></label>
              <label><i>Email</i>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></label>
            </div>
          </div>

          {/* ---------------- products ---------------- */}
          <div className="ph-box">
            <h3>
              Product details
              <button type="button" className="btn btn-ghost btn-sm" onClick={addItem}>＋ Add line</button>
            </h3>
            <table className="ph-table">
              <thead>
                <tr>
                  <th style={{ width: '26%' }}>Item</th>
                  <th>Details</th>
                  <th style={{ width: 90 }}>Qty</th>
                  <th style={{ width: '20%' }}>Warranty</th>
                  <th style={{ width: 44 }} />
                </tr>
              </thead>
              <tbody>
                {form.items.map((it, i) => {
                  const qty = Math.max(1, Number(it.quantity) || 1);
                  const serials = toList(it.serials);
                  return (
                    <Fragment key={i}>
                      <tr>
                        <td>
                          <input value={it.itemName} onChange={e => setItem(i, 'itemName', e.target.value)}
                                 placeholder="Laptop, printer…" />
                        </td>
                        <td>
                          <input value={it.details} onChange={e => setItem(i, 'details', e.target.value)}
                                 placeholder="Brand, model, condition" />
                        </td>
                        <td>
                          <input type="number" min={1} value={it.quantity}
                                 onChange={e => setItem(i, 'quantity', Number(e.target.value) || 1)} />
                        </td>
                        <td>
                          <select value={it.warranty} onChange={e => setItem(i, 'warranty', e.target.value)}>
                            <option>In-Warranty</option>
                            <option>Out-of-Warranty</option>
                            <option>Other</option>
                          </select>
                        </td>
                        <td>
                          <button type="button" className="ph-del" onClick={() => removeItem(i)}
                                  disabled={form.items.length === 1} aria-label="Remove line">✕</button>
                        </td>
                      </tr>
                      {/* One serial per unit on this line — six units, six serials. */}
                      <tr className="ph-serials">
                        <td colSpan={5}>
                          <SerialListInput
                            serials={serials}
                            onChange={next => setItem(i, 'serials', toText(next))}
                            max={qty}
                            label={`Serial numbers (${serials.length} of ${qty})`}
                            placeholder="Type a serial and press Enter, or paste the whole list"
                          />
                        </td>
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ---------------- reported issue ---------------- */}
          <div className="ph-box">
            <h3>Reported issue</h3>
            <textarea
              rows={4}
              value={form.reportedIssue}
              onChange={e => set('reportedIssue', e.target.value)}
              placeholder="What the customer reported, in their words."
            />
          </div>

          {/* ---------------- signatures on intake ---------------- */}
          <div className="ph-signs">
            <label><input value={form.customerSign} onChange={e => set('customerSign', e.target.value)} /><i>Customer sign</i></label>
            <label><input value={form.collectedBy} onChange={e => set('collectedBy', e.target.value)} /><i>Collected by (employee)</i></label>
            <label><input value={form.authorizedBy} onChange={e => set('authorizedBy', e.target.value)} /><i>Authorised sign</i></label>
          </div>

          {/* ================= handed back out ================= */}
          <div className="ph-rule"><span>On delivery</span></div>

          <div className="ph-box">
            <h3>
              Product delivery details
              <span className="ph-note">Filled when the unit goes back to the customer.</span>
            </h3>
            <div className="ph-meta" style={{ marginBottom: 12 }}>
              <label><i>Delivery date</i>
                <input type="date" value={form.deliveryDate ?? ''} onChange={e => set('deliveryDate', e.target.value)} /></label>
              <label><i>Time</i>
                <input type="time" value={form.deliveryTime ?? ''} onChange={e => set('deliveryTime', e.target.value)} /></label>
            </div>
            <textarea
              rows={3}
              value={form.deliveryDetails}
              onChange={e => set('deliveryDetails', e.target.value)}
              placeholder="What was handed back, and in what condition."
            />
          </div>

          <div className="ph-box">
            <h3>Customer feedback</h3>
            <textarea
              rows={3}
              value={form.customerFeedback}
              onChange={e => set('customerFeedback', e.target.value)}
              placeholder="Anything the customer said on collection."
            />
          </div>

          <div className="ph-signs">
            <label><input value={form.deliveryCustomerSign} onChange={e => set('deliveryCustomerSign', e.target.value)} /><i>Customer sign</i></label>
            <label><input value={form.deliveryCollectedBy} onChange={e => set('deliveryCollectedBy', e.target.value)} /><i>Collected by (employee)</i></label>
            <label><input value={form.deliveryAuthorizedBy} onChange={e => set('deliveryAuthorizedBy', e.target.value)} /><i>Authorised by</i></label>
          </div>

          <div className="ph-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => printIntake(form, logo)}
              disabled={!printable}
              title={printable ? 'Print this form' : 'Fill the customer and at least one product first'}
            >
              Print
            </button>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Save intake'}</button>
          </div>
        </form>
        </div>
      )}

      <div className="card">
        <div className="card-head"><h2>Product intake records</h2></div>
        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a row to see the full form, or print it.
        </div>
        <table>
          <thead>
            <tr>
              <th>Job no</th><th>Date</th><th>Customer</th><th>Products</th>
              <th>Reported issue</th><th>Stage</th><th />
            </tr>
          </thead>
          <tbody>
            {records.length === 0 && (
              <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No intake records yet.</td></tr>
            )}
            {records.map(r => (
              <tr key={r.id} className="dbl" onDoubleClick={() => setDetails(r)}>
                <td className="mono">{r.jobNo}</td>
                <td className="mono">{r.dateIn ?? '—'}{r.timeIn ? ` ${r.timeIn.slice(0, 5)}` : ''}</td>
                <td>
                  <b>{r.customerName}</b>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.company || r.contactNo}</div>
                </td>
                <td style={{ maxWidth: 260 }}>
                  {r.items?.length ? r.items.map((i, n) => {
                    const serials = toList(i.serials);
                    return (
                      <div key={n} style={{ marginBottom: n < r.items.length - 1 ? 5 : 0 }}>
                        <b>{i.itemName || '—'}</b>
                        {i.quantity > 1 && <span className="muted"> ×{i.quantity}</span>}
                        {i.details && (
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{i.details}</div>
                        )}
                        {serials.length > 0 && (
                          <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                            {serials.join(', ')}
                          </div>
                        )}
                      </div>
                    );
                  }) : (r.brandModel || '—')}
                </td>
                <td style={{ maxWidth: 240 }}>{r.reportedIssue || '—'}</td>
                <td><StageBadge stage={r.stage} /></td>
                <td style={{ whiteSpace: 'nowrap' }} onDoubleClick={e => e.stopPropagation()}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }}
                          onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {details && (
        <DetailsModal
          title={`Product acceptance form ${details.jobNo ?? ''}`.trim()}
          subtitle={[details.customerName, details.company].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => { const r = details; setDetails(null); startEdit(r); }}
              >
                Edit form
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => printIntake(details, logo)}
              >
                Print
              </button>
            </>
          }
        >
          {/* The product lines need a table, which a label/value row cannot do. */}
          <div style={{ marginTop: 14 }}>
            <div className="tbar-label" style={{ marginBottom: 8 }}>Products received</div>
            {details.items?.length ? (
              <table className="dtable">
                <thead>
                  <tr>
                    <th>Item</th><th>Details</th>
                    <th style={{ textAlign: 'right' }}>Qty</th>
                    <th>Warranty</th>
                  </tr>
                </thead>
                <tbody>
                  {details.items.map((it, i) => {
                    const serials = toList(it.serials);
                    return (
                      <tr key={i}>
                        <td>
                          <b>{it.itemName || '—'}</b>
                          {serials.length > 0 && (
                            <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
                              {serials.map((sn, n) => <div key={n}>{n + 1}. {sn}</div>)}
                            </div>
                          )}
                        </td>
                        <td>{it.details || '—'}</td>
                        <td style={{ textAlign: 'right' }}>{it.quantity}</td>
                        <td>{it.warranty || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="muted" style={{ fontSize: 12.5 }}>
                No product lines on this form.
              </div>
            )}
          </div>
        </DetailsModal>
      )}
    </>
  );
}
