import { useEffect, useMemo, useState } from 'react';
import { get, post, put } from '../../api/client';
import { money, day } from '../../api/commercialTypes';
import { QuotationFull, QuoteCustomerReq, emptyCustomerReq, printApiBase, statusPill } from '../../api/quoteTypes';
import { Client } from '../../api/customerTypes';
import QuotationPrint from './QuotationPrint';
import { Field, Pill, SecHead } from './ui';

const CUSTOMERS_URL = '/api/sales/customers';
const QUOTES_URL = '/api/sales/quotations';
const typeUrl = (id: number) => `${CUSTOMERS_URL}/${id}/customer-type`;

const isKey = (c: Client) => c.customerType === 'KEY';
const title = (s: string | null | undefined) => (s ? s[0] + s.slice(1).toLowerCase() : '—');

/**
 * Key customers — the customers marked KEY on the shared customer register
 * (the same records Admin → Customers edits), with their key customer
 * quotations. New key customers are either an existing customer promoted to
 * KEY or a brand-new customer registered as KEY.
 */
export default function KeyCustomerList() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [quotes, setQuotes] = useState<QuotationFull[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [viewId, setViewId] = useState<number | null>(null);
  const [printId, setPrintId] = useState<number | null>(null);

  const load = () => Promise.all([
    get<Client[]>(CUSTOMERS_URL).then(setClients),
    get<QuotationFull[]>(`${QUOTES_URL}?channel=KEY_CUSTOMER`).then(setQuotes),
  ]).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const all = clients ?? [];
  const keys = useMemo(() => all.filter(isKey).sort((a, b) => a.customerName.localeCompare(b.customerName)), [clients]);
  const others = useMemo(() => all.filter(c => !isKey(c)).sort((a, b) => a.customerName.localeCompare(b.customerName)), [clients]);

  /** Key customer quotations grouped by customer id. */
  const byCustomer = useMemo(() => {
    const m = new Map<number, QuotationFull[]>();
    for (const x of quotes) {
      const id = x.customer?.id;
      if (id != null) m.set(id, [...(m.get(id) ?? []), x]);
    }
    return m;
  }, [quotes]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return keys;
    return keys.filter(c => [c.customerName, c.customerCode, c.company, c.contactPerson, c.contactNo, c.email, c.city]
      .some(v => (v ?? '').toLowerCase().includes(needle)));
  }, [keys, q]);

  const makeKey = async (c: Client) => {
    setError('');
    try {
      await put(typeUrl(c.id), { customerType: 'KEY' });
      setNotice(`${c.customerName} is now a key customer.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update the customer'); }
  };
  const removeKey = async (c: Client) => {
    if (!window.confirm(`Remove ${c.customerName} from key customers? The customer and its quotations are kept.`)) return;
    setError('');
    try {
      await put(typeUrl(c.id), { customerType: 'REGULAR' });
      setNotice(`${c.customerName} is no longer a key customer.`);
      setViewId(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update the customer'); }
  };

  const viewing = viewId != null ? all.find(c => c.id === viewId) ?? null : null;

  return (
    <>
      <SecHead>
        <button type="button" className="btn btn-primary" onClick={() => { setAddOpen(true); setError(''); }}>Add key customer</button>
      </SecHead>

      {error && !addOpen && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Key customers</h2>
            <p className="q-sub">
              {clients == null ? 'Loading…' : visible.length === keys.length ? `${keys.length} key customers` : `Showing ${visible.length} of ${keys.length}`}
            </p>
          </div>
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search name, code, contact or city" aria-label="Search key customers" />
          </div>
        </div>
        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Customer</th><th>Contact</th><th>City</th>
              <th style={{ textAlign: 'right' }}>Quotations</th><th style={{ textAlign: 'right' }}>Quoted value</th>
              <th>Last quotation</th><th>Status</th><th />
            </tr></thead>
            <tbody>
              {visible.map(c => {
                const qs = byCustomer.get(c.id) ?? [];
                const won = qs.filter(x => (x.quotationStatus ?? '').toUpperCase() === 'WON').length;
                const value = qs.reduce((s, x) => s + (x.grandTotal ?? 0), 0);
                const last = qs.reduce<string | null>((m, x) => (!m || (x.createdAt ?? '') > m ? x.createdAt : m), null);
                return (
                  <tr key={c.id} className="row-click" onClick={() => setViewId(c.id)}>
                    <td>
                      <b>{c.customerName}</b>
                      <div className="q-meta">{[c.customerCode, c.company].filter(Boolean).join(' · ') || '—'}</div>
                    </td>
                    <td>
                      {c.contactPerson || c.contactNo}
                      <div className="q-meta">{c.contactPerson ? c.contactNo : ''}{c.email ? `${c.contactPerson ? ' · ' : ''}${c.email}` : ''}</div>
                    </td>
                    <td>{c.city || '—'}</td>
                    <td className="q-amt">{qs.length}<div className="q-meta">{won} won</div></td>
                    <td className="q-amt">{money(value)}</td>
                    <td className="q-nowrap">{day(last)}</td>
                    <td><Pill cls={c.status === 'Active' ? 'pill-green' : 'pill-soft'}>{c.status || '—'}</Pill></td>
                    <td><div className="q-acts">
                      <button type="button" className="pd-textbtn" onClick={e => { e.stopPropagation(); setViewId(c.id); }}>View details</button>
                    </div></td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr><td colSpan={8} className="empty">
                  {clients == null ? 'Loading…'
                    : keys.length === 0 ? 'No key customers yet. Use "Add key customer" to pick an existing customer or register a new one.'
                    : 'No key customer matches the search.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {addOpen && (
        <AddKeyCustomerModal
          others={others}
          onClose={() => setAddOpen(false)}
          onPick={async c => { await makeKey(c); setAddOpen(false); }}
          onCreated={async c => { setAddOpen(false); setNotice(`Added ${c.customerName} as a key customer.`); await load(); }}
        />
      )}

      {viewing && (
        <KeyCustomerDetails
          c={viewing}
          quotes={byCustomer.get(viewing.id) ?? []}
          onClose={() => setViewId(null)}
          onPrint={setPrintId}
          onRemove={() => removeKey(viewing)}
        />
      )}

      {printId != null && (
        <QuotationPrint id={printId} apiBase={printApiBase(QUOTES_URL)} onClose={() => setPrintId(null)} />
      )}
    </>
  );
}

/* ---------- add key customer: pick an existing customer or register a new one ---------- */
function AddKeyCustomerModal({ others, onClose, onPick, onCreated }: {
  others: Client[];
  onClose: () => void;
  onPick: (c: Client) => Promise<void>;
  onCreated: (c: Client) => Promise<void>;
}) {
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [cust, setCust] = useState<QuoteCustomerReq>(emptyCustomerReq());
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (needle
      ? others.filter(c => [c.customerName, c.customerCode, c.company, c.contactNo, c.city].some(v => (v ?? '').toLowerCase().includes(needle)))
      : others).slice(0, 200);
  }, [others, q]);

  const pick = async (c: Client) => { setBusyId(c.id); try { await onPick(c); } finally { setBusyId(null); } };

  const create = async () => {
    setErr('');
    if (!cust.customerName.trim() || !cust.contactNo.trim()) { setErr('Customer name and contact no are required.'); return; }
    setSaving(true);
    try { await onCreated(await post<Client>(CUSTOMERS_URL, { ...cust, customerType: 'KEY' })); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not add the customer'); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel form-modal" role="dialog" aria-modal="true" aria-labelledby="kc-add-title">
        <div className="modal-head">
          <h3 id="kc-add-title">Add key customer</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="modal-body">
          <div className="seg-filter" style={{ marginBottom: 16 }}>
            <button type="button" className={mode === 'existing' ? 'on' : ''} onClick={() => setMode('existing')}>Existing customer</button>
            <button type="button" className={mode === 'new' ? 'on' : ''} onClick={() => setMode('new')}>New customer</button>
          </div>

          {mode === 'existing' ? (
            <>
              <input type="search" className="q-search" style={{ width: '100%' }} value={q} onChange={e => setQ(e.target.value)}
                placeholder="Search existing customers by name, code, company, contact or city" aria-label="Search existing customers" autoFocus />
              <div className="kc-pick-list">
                <table className="dtable">
                  <tbody>
                    {list.map(c => (
                      <tr key={c.id}>
                        <td>
                          <b>{c.customerName}</b>
                          <div className="q-meta">{[c.customerCode, c.company, c.city].filter(Boolean).join(' · ') || '—'}</div>
                        </td>
                        <td className="q-nowrap">{c.contactNo}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="pd-textbtn" disabled={busyId != null} onClick={() => pick(c)}>
                            {busyId === c.id ? 'Adding…' : 'Make key customer'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {list.length === 0 && (
                      <tr><td colSpan={3} className="empty">
                        {others.length === 0 ? 'Every customer is already a key customer.' : 'No customer matches the search.'}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              {err && <div className="error" style={{ marginBottom: 14 }}>{err}</div>}
              <div className="fgrid">
                <Field label="Customer Name" required><input autoFocus value={cust.customerName} onChange={e => setCust({ ...cust, customerName: e.target.value })} /></Field>
                <Field label="Contact No" required><input value={cust.contactNo} onChange={e => setCust({ ...cust, contactNo: e.target.value })} /></Field>
                <Field label="Company"><input value={cust.company} onChange={e => setCust({ ...cust, company: e.target.value })} /></Field>
                <Field label="Email"><input value={cust.email} onChange={e => setCust({ ...cust, email: e.target.value })} /></Field>
                <Field label="City"><input value={cust.city} onChange={e => setCust({ ...cust, city: e.target.value })} /></Field>
                <Field label="Address" span={3}><textarea value={cust.address} onChange={e => setCust({ ...cust, address: e.target.value })} /></Field>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={create} disabled={saving}>{saving ? 'Saving…' : 'Save key customer'}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- key customer details + their quotations ---------- */
function KeyCustomerDetails({ c, quotes, onClose, onPrint, onRemove }: {
  c: Client;
  quotes: QuotationFull[];
  onClose: () => void;
  onPrint: (id: number) => void;
  onRemove: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const won = quotes.filter(x => (x.quotationStatus ?? '').toUpperCase() === 'WON').length;
  const value = quotes.reduce((s, x) => s + (x.grandTotal ?? 0), 0);

  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel q-view" role="dialog" aria-modal="true" aria-labelledby="kc-view-title">
        <div className="modal-head">
          <div>
            <h3 id="kc-view-title">{c.customerName}</h3>
            <div className="q-meta">{[c.customerCode, c.company].filter(Boolean).join(' · ') || 'Key customer'}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove}>Remove from key customers</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="modal-body">
          <div className="info-strip kc-info">
            <div><label>Contact person</label><div className="val">{c.contactPerson || '—'}</div></div>
            <div><label>Contact no</label><div className="val">{c.contactNo || '—'}{c.mobile ? ` · ${c.mobile}` : ''}</div></div>
            <div><label>Email</label><div className="val">{c.email || '—'}</div></div>
            <div><label>Status</label><div className="val"><Pill cls={c.status === 'Active' ? 'pill-green' : 'pill-soft'}>{c.status || '—'}</Pill></div></div>
            <div><label>Address</label><div className="val kc-pre">{[c.address, c.city].filter(Boolean).join(', ') || '—'}</div></div>
            <div><label>VAT / Tax no</label><div className="val">{c.taxVatNo || '—'}</div></div>
            <div><label>Assigned officer</label><div className="val">{c.assignedOfficer || '—'}</div></div>
            <div><label>Registered</label><div className="val">{day(c.registeredDate)}</div></div>
          </div>

          <div className="kc-quotes-head">
            <div className="section-title" style={{ margin: 0 }}>Quotations</div>
            <span className="q-sub">{quotes.length} quotations · {won} won · {money(value)}</span>
          </div>
          <div className="q-table">
            <table className="dtable">
              <thead><tr>
                <th>Quotation</th><th>Subject</th><th>Received</th><th>Closing</th><th>Status</th>
                <th style={{ textAlign: 'right' }}>Total</th><th>Confirmation</th><th />
              </tr></thead>
              <tbody>
                {quotes.map(x => (
                  <tr key={x.id}>
                    <td>
                      <span className="doc">{x.quotationNo}</span>
                      <div className="q-meta mono">{x.ourReference ?? '—'}</div>
                    </td>
                    <td className="q-clip" title={x.subject ?? undefined}>{x.subject || '—'}</td>
                    <td className="q-nowrap">{day(x.receivedDate)}</td>
                    <td className="q-nowrap">{day(x.closingDate)}</td>
                    <td><Pill cls={statusPill(x.quotationStatus)}>{title(x.quotationStatus)}</Pill></td>
                    <td className="q-amt">{money(x.grandTotal)}</td>
                    <td>{x.orderConfirmation ? <Pill cls="pill-green">Confirmed</Pill> : <Pill cls="pill-amber">Not confirmed</Pill>}</td>
                    <td><div className="q-acts"><button type="button" className="pd-textbtn" onClick={() => onPrint(x.id)}>Print</button></div></td>
                  </tr>
                ))}
                {quotes.length === 0 && <tr><td colSpan={8} className="empty">No key customer quotations for this customer yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
