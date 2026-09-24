import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post, put, del } from '../../api/client';
import {
  Client, CustomerInvoice, CustomerInvoiceRequest, CustomerOrder,
  INVOICE_STATUSES, clientLabel, fmtDate, invoiceBadge, today,
} from '../../api/customerTypes';
import { csvDate, exportCsv } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Customer Invoices — reference information only.
 *
 * The spec is explicit that invoices here carry no financial values: number,
 * date, customer, related order, status and the document link, nothing else.
 */

const blankForm = (): CustomerInvoiceRequest => ({
  clientId: null,
  orderId: null,
  invoiceDate: today(),
  status: 'DRAFT',
  documentUrl: '',
});

export default function CustomerInvoicesPage() {
  const [invoices, setInvoices] = useState<CustomerInvoice[] | null>(null);
  const [customers, setCustomers] = useState<Client[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [q, setQ] = useState('');

  const [form, setForm] = useState<CustomerInvoiceRequest>(blankForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [docFilter, setDocFilter] = useState<'ALL' | 'HAS' | 'NONE'>('ALL');
  const [details, setDetails] = useState<CustomerInvoice | null>(null);

  const load = () =>
    get<CustomerInvoice[]>('/api/admin/customers/invoices')
      .then(setInvoices)
      .catch(e => setError((e as Error).message));

  useEffect(() => {
    load();
    get<Client[]>('/api/admin/customers?type=ALL&status=ALL').then(setCustomers).catch(() => undefined);
    get<CustomerOrder[]>('/api/admin/customers/orders').then(setOrders).catch(() => undefined);
  }, []);

  const set = <K extends keyof CustomerInvoiceRequest>(k: K, v: CustomerInvoiceRequest[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  // Only offer orders that belong to the customer chosen on the form.
  const selectableOrders = useMemo(
    () => orders.filter(o => !form.clientId || o.customerId === form.clientId),
    [orders, form.clientId],
  );

  const startCreate = () => {
    setForm(blankForm()); setEditingId(null); setShowForm(true); setError(''); setOk('');
  };

  const startEdit = (inv: CustomerInvoice) => {
    setForm({
      clientId: inv.customerId,
      orderId: inv.orderId,
      invoiceDate: inv.invoiceDate ?? today(),
      status: inv.status,
      documentUrl: inv.documentUrl ?? '',
    });
    setEditingId(inv.id); setShowForm(true); setError(''); setOk('');
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setOk('');
    if (!form.clientId) { setError('Please pick a customer for this invoice.'); return; }
    setSaving(true);
    try {
      if (editingId) {
        await put<CustomerInvoice>(`/api/admin/customers/invoices/${editingId}`, form);
        setOk('Invoice updated.');
      } else {
        await post<CustomerInvoice>('/api/admin/customers/invoices', form);
        setOk('Invoice recorded.');
      }
      setShowForm(false); setEditingId(null); setForm(blankForm());
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (inv: CustomerInvoice) => {
    if (!window.confirm(`Delete invoice ${inv.invoiceNo}?`)) return;
    setError(''); setOk('');
    try {
      await del(`/api/admin/customers/invoices/${inv.id}`);
      setOk(`Invoice ${inv.invoiceNo} deleted.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (invoices ?? []).filter(i => {
      if (statusFilter && i.status !== statusFilter) return false;
      if (docFilter === 'HAS' && !i.documentUrl) return false;
      if (docFilter === 'NONE' && i.documentUrl) return false;
      if (!term) return true;
      return [i.invoiceNo, i.customerName, i.orderNo, i.status]
        .some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [invoices, q, statusFilter, docFilter]);

  const filtersOn = !!q.trim() || !!statusFilter || docFilter !== 'ALL';
  const clearFilters = () => { setQ(''); setStatusFilter(''); setDocFilter('ALL'); };

  const doExport = () => exportCsv<CustomerInvoice>('customer-invoices', [
    { header: 'Invoice No', value: i => i.invoiceNo },
    { header: 'Invoice Date', value: i => csvDate(i.invoiceDate) },
    { header: 'Customer', value: i => i.customerName },
    { header: 'Related Order', value: i => i.orderNo },
    { header: 'Status', value: i => i.status },
    { header: 'Document', value: i => (i.documentUrl ? 'Yes' : 'No') },
    { header: 'Document Link', value: i => i.documentUrl },
  ], rows);

  const detailRows = (i: CustomerInvoice): DetailRow[] => [
    { label: 'Invoice no', value: <span className="mono">{i.invoiceNo}</span> },
    { label: 'Status', value: <span className={invoiceBadge(i.status)}>{i.status}</span> },
    { label: 'Invoice date', value: fmtDate(i.invoiceDate) },
    { label: 'Customer', value: i.customerName },
    { label: 'Related order', value: i.orderNo },
    {
      label: 'Document',
      value: i.documentUrl
        ? <a href={i.documentUrl} target="_blank" rel="noopener noreferrer">Open the stored document</a>
        : 'Not uploaded yet',
      full: true,
    },
  ];

  if (!invoices) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="notice">
        <b>Reference information only</b>
        <span>Invoice values and totals are handled by Finance and are never shown here.</span>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Customer invoices</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>＋ Add invoice</button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="inv-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="inv-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search..."
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-status">Status</label>
            <select id="inv-status" className="tbar-select"
                    value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {INVOICE_STATUSES.map(st => (
                <option key={st} value={st}>{st.toLowerCase()}</option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-doc">Document</label>
            <select id="inv-doc" className="tbar-select"
                    value={docFilter} onChange={e => setDocFilter(e.target.value as 'ALL' | 'HAS' | 'NONE')}>
              <option value="ALL">All invoices</option>
              <option value="HAS">Document uploaded</option>
              <option value="NONE">No document</option>
            </select>
          </div>
        </div>

       
      </div>

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit invoice' : 'Add invoice'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="pad">
            <div className="grid-2">
              <div className="f-input">
                <label>Customer *</label>
                <select
                  value={form.clientId ?? ''}
                  onChange={e => setForm(f => ({
                    ...f,
                    clientId: e.target.value ? Number(e.target.value) : null,
                    orderId: null,
                  }))}
                >
                  <option value="">— Select a customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{clientLabel(c)}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Related order</label>
                <select
                  value={form.orderId ?? ''}
                  onChange={e => set('orderId', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">— None —</option>
                  {selectableOrders.map(o => (
                    <option key={o.id} value={o.id}>{o.orderNo} · {fmtDate(o.orderDate)}</option>
                  ))}
                </select>
              </div>
              <div className="f-input">
                <label>Invoice date</label>
                <input type="date" value={form.invoiceDate} onChange={e => set('invoiceDate', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Invoice status</label>
                <select value={form.status} onChange={e => set('status', e.target.value)}>
                  {INVOICE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="f-input full">
                <label>Document URL</label>
                <input
                  value={form.documentUrl}
                  onChange={e => set('documentUrl', e.target.value)}
                  placeholder="Link to the stored PDF — leave blank if not uploaded yet"
                />
              </div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add invoice'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Invoice no</th><th>Invoice date</th><th>Customer</th>
              <th>Related order</th><th>Status</th><th>Document</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No invoices match this search.</td></tr>
            )}
            {rows.map(inv => (
              <tr key={inv.id} className="dbl" onDoubleClick={() => setDetails(inv)}>
                <td className="mono">{inv.invoiceNo}</td>
                <td className="mono">{fmtDate(inv.invoiceDate)}</td>
                <td>
                  {inv.customerId
                    ? <Link to={`/admin/customers/${inv.customerId}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                        {inv.customerName ?? '—'}
                      </Link>
                    : <b>{inv.customerName ?? '—'}</b>}
                </td>
                <td className="mono">{inv.orderNo ?? '—'}</td>
                <td><span className={invoiceBadge(inv.status)}>{inv.status}</span></td>
                <td onDoubleClick={e => e.stopPropagation()}>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '5px 10px' }}
                    disabled={!inv.documentUrl}
                    title={inv.documentUrl ? 'Open the invoice document' : 'No document uploaded'}
                    onClick={() => {
                      if (inv.documentUrl) window.open(inv.documentUrl, '_blank', 'noopener,noreferrer');
                    }}
                  >
                    View / download
                  </button>
                </td>
                <td style={{ whiteSpace: 'nowrap' }} onDoubleClick={e => e.stopPropagation()}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(inv)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(inv)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={`Invoice ${details.invoiceNo}`}
          subtitle={[details.customerName, details.orderNo].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <button
              className="btn btn-ghost"
              onClick={() => { const inv = details; setDetails(null); startEdit(inv); }}
            >
              Edit invoice
            </button>
          }
        />
      )}
    </>
  );
}
