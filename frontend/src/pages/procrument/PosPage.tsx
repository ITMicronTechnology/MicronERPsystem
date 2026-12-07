<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { PurchaseOrderSummary, money, day, num } from '../../api/commercialTypes';
import { ClientRec } from '../../api/types';
import { exportCsv, csvDate } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { SecHead, Tabs, SubCard, Field, MoneyInput, Pill, PO_PILL } from './ui';

const STATUS = ['PENDING', 'PARTIAL', 'DELIVERED', 'INVOICED', 'CANCELLED'];
const OPEN = ['PENDING', 'PARTIAL'];
const TABS = ['General', 'Delivery & Status'];
const title = (s: string) => s[0] + s.slice(1).toLowerCase();
const customerOf = (p: PurchaseOrderSummary) => p.customer?.customerName || p.customerName || '';
const today = () => new Date().toISOString().slice(0, 10);

export default function PosPage() {
  const [rows, setRows] = useState<PurchaseOrderSummary[] | null>(null);
=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { PurchaseOrderSummary, money, day, num } from '../../api/commercialTypes';
import { ClientRec } from '../../api/types';
import { IcClose } from '../../components/icons';
import { Crumbs, SecHead, Tabs, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill, PO_PILL } from './ui';

const STATUS = ['PENDING', 'PARTIAL', 'DELIVERED', 'INVOICED', 'CANCELLED'];
const TABS = ['General', 'Delivery & Status'];

export default function PosPage() {
  const [rows, setRows] = useState<PurchaseOrderSummary[]>([]);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [clients, setClients] = useState<ClientRec[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [tab, setTab] = useState('General');
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
<<<<<<< HEAD
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusF, setStatusF] = useState('');
  const [customerF, setCustomerF] = useState('');
  const [entityF, setEntityF] = useState('');
  const [dueF, setDueF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const load = () => { get<PurchaseOrderSummary[]>('/api/sales/pos').then(setRows).catch(e => setError(e.message)); get<ClientRec[]>('/api/sales/customers').then(setClients).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

<<<<<<< HEAD
  /* Esc closes the pop-up form. */
  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFormOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [formOpen]);

  const startCreate = () => { setF({ orderReceivedDate: today(), status: 'PENDING', partiallyDeliveredQty: 0 }); setEditingId(null); setTab('General'); setFormOpen(true); setError(''); setNotice(''); };
=======
  const startCreate = () => { setF({ orderReceivedDate: new Date().toISOString().slice(0, 10), status: 'PENDING', partiallyDeliveredQty: 0 }); setEditingId(null); setTab('General'); setFormOpen(true); setError(''); setNotice(''); };
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const startEdit = (p: PurchaseOrderSummary) => { setF({ ...p, customerId: p.customer?.id ?? null }); setEditingId(p.id); setTab('General'); setFormOpen(true); setError(''); setNotice(''); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/sales/pos/${editingId}`, f); setNotice('Saved.'); }
      else { await post('/api/sales/pos', f); setNotice('Order created.'); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const remove = async (p: PurchaseOrderSummary) => { if (!window.confirm(`Delete order ${p.orderNo ?? p.id}?`)) return; try { await del(`/api/sales/pos/${p.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

<<<<<<< HEAD
  const all = rows ?? [];
  const isOverdue = (p: PurchaseOrderSummary) => OPEN.includes(p.status) && !!p.due && p.due.slice(0, 10) < today();

  const uniq = (vals: (string | null | undefined)[]) =>
    [...new Set(vals.map(v => v?.trim()).filter((v): v is string => !!v))].sort();
  const customers = useMemo(() => uniq(all.map(customerOf)), [rows]);
  const entities = useMemo(() => uniq(all.map(p => p.entity)), [rows]);

  /* Search + filters run in the browser; the date range is on the order received date. */
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter(p => {
      if (statusF && p.status !== statusF) return false;
      if (customerF && customerOf(p).trim() !== customerF) return false;
      if (entityF && (p.entity ?? '').trim() !== entityF) return false;
      if (dueF === 'overdue' && !isOverdue(p)) return false;
      if (dueF === 'open' && !OPEN.includes(p.status)) return false;
      const d = (p.orderReceivedDate ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return !n || [p.orderNo, customerOf(p), p.itemCode, p.itemDescription, p.invoiceNo, p.deliveryAdviceNo, p.entity]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
    /* eslint-disable-next-line */
  }, [rows, q, statusF, customerF, entityF, dueF, fromDate, toDate]);

  const activeFilters = [statusF, customerF, entityF, dueF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setStatusF(''); setCustomerF(''); setEntityF(''); setDueF(''); setFromDate(''); setToDate(''); };

  const figures = useMemo(() => {
    const done = shown.filter(p => p.status === 'DELIVERED' || p.status === 'INVOICED').length;
    return {
      value: shown.reduce((s, p) => s + (p.totalPrice ?? 0), 0),
      open: shown.filter(p => OPEN.includes(p.status)).length,
      overdue: shown.filter(isOverdue).length,
      donePct: shown.length ? Math.round((done / shown.length) * 100) : 0,
      done,
    };
    /* eslint-disable-next-line */
  }, [shown]);

  const doExport = () => {
    const cols: CsvColumn<PurchaseOrderSummary>[] = [
      { header: 'Order No', value: p => p.orderNo },
      { header: 'Entity', value: p => p.entity },
      { header: 'Order Received Date', value: p => csvDate(p.orderReceivedDate) },
      { header: 'Customer', value: p => customerOf(p) },
      { header: 'Item Code', value: p => p.itemCode },
      { header: 'Item Description', value: p => p.itemDescription },
      { header: 'Qty', value: p => p.qty },
      { header: 'Unit Price', value: p => p.unitPrice },
      { header: 'VAT %', value: p => p.vatPercent },
      { header: 'Total Price', value: p => p.totalPrice },
      { header: 'Delivery Date (promised)', value: p => csvDate(p.deliveryDate) },
      { header: 'Warranty', value: p => p.warranty },
      { header: 'Payment Term', value: p => p.paymentTerm },
      { header: 'Payment Mode', value: p => p.paymentMode },
      { header: 'Due', value: p => csvDate(p.due) },
      { header: 'Status', value: p => p.status },
      { header: 'Stock Availability', value: p => p.stockAvailability },
      { header: 'Partially Delivered Qty', value: p => p.partiallyDeliveredQty },
      { header: 'Actual Delivery Date', value: p => csvDate(p.actualDeliveryDate) },
      { header: 'Delivery Advice No', value: p => p.deliveryAdviceNo },
      { header: 'Invoice No', value: p => p.invoiceNo },
      { header: 'Delivered By', value: p => p.deliveredBy },
      { header: 'Created By', value: p => p.createdBy },
    ];
    exportCsv('purchase-orders', cols, shown);
  };

  return (
    <>
      <SecHead>
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!shown.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>New Order</button>
      </SecHead>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Orders</div>
          <div className="v">{shown.length}</div>
          <div className="s">{shown.length === all.length ? 'All orders received' : `of ${all.length} total`}</div>
        </div>
        <div className="fig green">
          <div className="k">Order value</div>
          <div className="v q-fig-money">{money(figures.value)}</div>
          <div className="s">Total price</div>
        </div>
        <div className={`fig ${figures.overdue ? 'red' : 'amber'}`}>
          <div className="k">Open orders</div>
          <div className="v">{figures.open}</div>
          <div className="s">{figures.overdue ? `${figures.overdue} past due` : 'Pending or partial'}</div>
        </div>
        <div className="fig">
          <div className="k">Fulfilled</div>
          <div className="v">{figures.donePct}%</div>
          <div className="meter"><span style={{ width: `${figures.donePct}%` }} /></div>
          <div className="s" style={{ marginTop: 6 }}>{figures.done} delivered or invoiced</div>
        </div>
      </div>

      {error && !formOpen && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Orders list</h2>
            <p className="q-sub">{rows == null ? 'Loading…' : shown.length === all.length ? `${all.length} orders` : `Showing ${shown.length} of ${all.length}`}</p>
          </div>
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search order, customer, item or invoice" aria-label="Search orders" />
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="pf-status">Status</label>
              <select id="pf-status" className="tbar-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
                <option value="">All statuses</option>
                {STATUS.map(s => <option key={s} value={s}>{title(s)}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="pf-customer">Customer</label>
              <select id="pf-customer" className="tbar-select" value={customerF} onChange={e => setCustomerF(e.target.value)}>
                <option value="">All customers</option>
                {customers.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="pf-entity">Entity</label>
              <select id="pf-entity" className="tbar-select" value={entityF} onChange={e => setEntityF(e.target.value)}>
                <option value="">All</option>
                {entities.map(x => <option key={x} value={x}>{x}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="pf-due">Due</label>
              <select id="pf-due" className="tbar-select" value={dueF} onChange={e => setDueF(e.target.value)}>
                <option value="">Any</option>
                <option value="open">Open orders</option>
                <option value="overdue">Past due</option>
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="pf-from">Received from</label>
              <input id="pf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="pf-to">To</label>
              <input id="pf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Order</th><th>Customer</th><th>Item</th><th style={{ textAlign: 'right' }}>Qty</th>
              <th style={{ textAlign: 'right' }}>Total</th><th>Due</th><th>Status</th><th>Delivered</th><th />
            </tr></thead>
            <tbody>
              {shown.map(p => {
                const overdue = isOverdue(p);
                return (
                  <tr key={p.id} className={`row-click ${editingId === p.id && formOpen ? 'row-sel' : ''}`}>
                    <td onClick={() => startEdit(p)}>
                      <span className="doc">{p.orderNo ?? `PO-${p.id}`}</span>
                      <div className="q-meta">{[p.entity, day(p.orderReceivedDate)].filter(v => v && v !== '—').join(' · ') || '—'}</div>
                    </td>
                    <td onClick={() => startEdit(p)}><b>{customerOf(p) || '—'}</b></td>
                    <td className="q-clip" title={p.itemDescription ?? undefined}>
                      {p.itemCode || '—'}
                      {p.itemDescription && <div className="q-meta">{p.itemDescription}</div>}
                    </td>
                    <td className="q-amt">
                      {p.qty ?? '—'}
                      {p.partiallyDeliveredQty ? <div className="q-meta">{p.partiallyDeliveredQty} delivered</div> : null}
                    </td>
                    <td className="q-amt">{money(p.totalPrice)}</td>
                    <td className="q-nowrap">
                      <span className={overdue ? 'bd-soon' : undefined}>{day(p.due)}</span>
                      {overdue && <div className="q-meta bd-soon">Past due</div>}
                    </td>
                    <td><Pill cls={PO_PILL[p.status]}>{title(p.status)}</Pill></td>
                    <td>
                      {p.deliveredBy || p.actualDeliveryDate
                        ? <>{p.deliveredBy || '—'}<div className="q-meta">{day(p.actualDeliveryDate)}{p.invoiceNo ? ` · ${p.invoiceNo}` : ''}</div></>
                        : '—'}
                    </td>
                    <td><div className="q-acts">
                      <button type="button" className="pd-textbtn" onClick={() => startEdit(p)}>Edit</button>
                      <button type="button" className="pd-textbtn danger" onClick={() => remove(p)}>Delete</button>
                    </div></td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr><td colSpan={9} className="empty">
                  {rows == null ? 'Loading…' : all.length === 0 ? 'No orders yet.' : 'Nothing matches the current search or filters.'}
                </td></tr>
              )}
=======
  const shown = rows.filter(p => { const n = q.trim().toLowerCase(); return !n || [p.orderNo, p.customer?.customerName, p.customerName, p.itemCode].some(v => (v ?? '').toLowerCase().includes(n)); });

  return (
    <>
      <Crumbs trail={['Purchase Order Summary']} />
      <SecHead title="Purchase Order Summary"><AddButton label="New Order" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="panel">
        <div className="panel-head"><h2>Orders List</h2><SearchBox value={q} onChange={setQ} placeholder="Search order..." /></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Order No</th><th>Customer</th><th>Item</th><th>Qty</th><th className="icell" style={{ textAlign: 'right' }}>Total</th><th>Due</th><th>Status</th><th>Delivered</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(p => (
                <tr key={p.id} className={editingId === p.id ? 'row-sel' : ''}>
                  <td className="doc" onClick={() => startEdit(p)}>{p.orderNo ?? '—'}{p.entity && <div className="muted">{p.entity}</div>}</td>
                  <td><b>{p.customer?.customerName || p.customerName || '—'}</b></td>
                  <td>{p.itemCode ?? '—'}{p.itemDescription && <div className="muted">{p.itemDescription}</div>}</td>
                  <td>{p.qty ?? '—'}{p.partiallyDeliveredQty ? <div className="muted">{p.partiallyDeliveredQty} delivered</div> : null}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(p.totalPrice)}</td>
                  <td>{day(p.due)}</td>
                  <td><Pill cls={PO_PILL[p.status]}>{p.status}</Pill></td>
                  <td>{p.deliveredBy ? <>{p.deliveredBy}<div className="muted">{day(p.actualDeliveryDate)}</div></> : '—'}</td>
                  <td><div className="inline-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(p)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={9} className="empty">No orders yet.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
<<<<<<< HEAD
        <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <form className="modal-panel q-modal bd-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="po-modal-title">
            <div className="q-modal-top">
              <div className="modal-head">
                <h3 id="po-modal-title">{editingId ? `${f.orderNo || 'Order'} — Details` : 'New Order'}</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)}>Close</button>
              </div>
              <div className="q-modal-tabs"><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>
            </div>
            <div className="q-modal-body">
              {error && <div className="error">{error}</div>}
              {tab === 'General' && (
                <div className="subcards one"><SubCard title="Order Details">
                  <div className="fgrid">
                    <Field label="Entity"><input value={f.entity ?? ''} onChange={e => set('entity', e.target.value)} /></Field>
                    <Field label="Order Received Date"><input type="date" value={f.orderReceivedDate ?? ''} onChange={e => set('orderReceivedDate', e.target.value || null)} /></Field>
                    <Field label="Order No"><input value={f.orderNo ?? ''} onChange={e => set('orderNo', e.target.value)} /></Field>
                    <Field label="Customer"><select value={f.customerId ?? ''} onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}><option value="">— free text —</option>{clients.map(c => <option key={c.id} value={c.id}>{c.customerName}</option>)}</select></Field>
                    <Field label="Customer (free text)"><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} /></Field>
                    <Field label="Item Code"><input value={f.itemCode ?? ''} onChange={e => set('itemCode', e.target.value)} /></Field>
                    <Field label="Qty"><input type="number" value={f.qty ?? ''} onChange={e => set('qty', num(e.target.value))} /></Field>
                    <Field label="Unit Price"><MoneyInput value={f.unitPrice} onChange={v => set('unitPrice', num(v))} /></Field>
                    <Field label="VAT (%)"><input type="number" step="0.01" value={f.vatPercent ?? ''} onChange={e => set('vatPercent', num(e.target.value))} /></Field>
                    <Field label="Total Price"><MoneyInput value={f.totalPrice} onChange={v => set('totalPrice', num(v))} /></Field>
                    <Field label="Item Description" span={2}><textarea value={f.itemDescription ?? ''} onChange={e => set('itemDescription', e.target.value)} /></Field>
                  </div>
                </SubCard></div>
              )}
              {tab === 'Delivery & Status' && (
                <div className="subcards one"><SubCard title="Delivery & Status">
                  <div className="fgrid">
                    <Field label="Delivery Date (promised)"><input type="date" value={f.deliveryDate ?? ''} onChange={e => set('deliveryDate', e.target.value || null)} /></Field>
                    <Field label="Warranty"><input value={f.warranty ?? ''} onChange={e => set('warranty', e.target.value)} /></Field>
                    <Field label="Payment Term"><input value={f.paymentTerm ?? ''} onChange={e => set('paymentTerm', e.target.value)} /></Field>
                    <Field label="Payment Mode"><input value={f.paymentMode ?? ''} onChange={e => set('paymentMode', e.target.value)} /></Field>
                    <Field label="Due"><input type="date" value={f.due ?? ''} onChange={e => set('due', e.target.value || null)} /></Field>
                    <Field label="Status"><select value={f.status ?? 'PENDING'} onChange={e => set('status', e.target.value)}>{STATUS.map(s => <option key={s} value={s}>{title(s)}</option>)}</select></Field>
                    <Field label="Stock Availability"><input value={f.stockAvailability ?? ''} onChange={e => set('stockAvailability', e.target.value)} /></Field>
                    <Field label="Partially Delivered Qty"><input type="number" value={f.partiallyDeliveredQty ?? ''} onChange={e => set('partiallyDeliveredQty', num(e.target.value))} /></Field>
                    <Field label="Actual Delivery Date"><input type="date" value={f.actualDeliveryDate ?? ''} onChange={e => set('actualDeliveryDate', e.target.value || null)} /></Field>
                    <Field label="Delivery Advice No"><input value={f.deliveryAdviceNo ?? ''} onChange={e => set('deliveryAdviceNo', e.target.value)} /></Field>
                    <Field label="Invoice No"><input value={f.invoiceNo ?? ''} onChange={e => set('invoiceNo', e.target.value)} /></Field>
                    <Field label="Delivered By"><input value={f.deliveredBy ?? ''} onChange={e => set('deliveredBy', e.target.value)} /></Field>
                  </div>
                </SubCard></div>
              )}
            </div>
            <div className="q-modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
            </div>
          </form>
        </div>
=======
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? 'Order Details' : 'New Order'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div style={{ padding: '0 20px' }}><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>
          <div className="panel-body">
            {tab === 'General' && (
              <div className="subcards one"><SubCard title="Order Details">
                <div className="fgrid">
                  <Field label="Entity"><input value={f.entity ?? ''} onChange={e => set('entity', e.target.value)} /></Field>
                  <Field label="Order Received Date"><input type="date" value={f.orderReceivedDate ?? ''} onChange={e => set('orderReceivedDate', e.target.value || null)} /></Field>
                  <Field label="Order No"><input value={f.orderNo ?? ''} onChange={e => set('orderNo', e.target.value)} /></Field>
                  <Field label="Customer"><select value={f.customerId ?? ''} onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}><option value="">— free text —</option>{clients.map(c => <option key={c.id} value={c.id}>{c.customerName}</option>)}</select></Field>
                  <Field label="Customer (free text)"><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} /></Field>
                  <Field label="Item Code"><input value={f.itemCode ?? ''} onChange={e => set('itemCode', e.target.value)} /></Field>
                  <Field label="Qty"><input type="number" value={f.qty ?? ''} onChange={e => set('qty', num(e.target.value))} /></Field>
                  <Field label="Unit Price"><MoneyInput value={f.unitPrice} onChange={v => set('unitPrice', num(v))} /></Field>
                  <Field label="VAT (%)"><input type="number" step="0.01" value={f.vatPercent ?? ''} onChange={e => set('vatPercent', num(e.target.value))} /></Field>
                  <Field label="Total Price"><MoneyInput value={f.totalPrice} onChange={v => set('totalPrice', num(v))} /></Field>
                  <Field label="Item Description" span={2}><textarea value={f.itemDescription ?? ''} onChange={e => set('itemDescription', e.target.value)} /></Field>
                </div>
              </SubCard></div>
            )}
            {tab === 'Delivery & Status' && (
              <div className="subcards one"><SubCard title="Delivery & Status">
                <div className="fgrid">
                  <Field label="Delivery Date (promised)"><input type="date" value={f.deliveryDate ?? ''} onChange={e => set('deliveryDate', e.target.value || null)} /></Field>
                  <Field label="Warranty"><input value={f.warranty ?? ''} onChange={e => set('warranty', e.target.value)} /></Field>
                  <Field label="Payment Term"><input value={f.paymentTerm ?? ''} onChange={e => set('paymentTerm', e.target.value)} /></Field>
                  <Field label="Payment Mode"><input value={f.paymentMode ?? ''} onChange={e => set('paymentMode', e.target.value)} /></Field>
                  <Field label="Due"><input type="date" value={f.due ?? ''} onChange={e => set('due', e.target.value || null)} /></Field>
                  <Field label="Status"><select value={f.status ?? 'PENDING'} onChange={e => set('status', e.target.value)}>{STATUS.map(s => <option key={s}>{s}</option>)}</select></Field>
                  <Field label="Stock Availability"><input value={f.stockAvailability ?? ''} onChange={e => set('stockAvailability', e.target.value)} /></Field>
                  <Field label="Partially Delivered Qty"><input type="number" value={f.partiallyDeliveredQty ?? ''} onChange={e => set('partiallyDeliveredQty', num(e.target.value))} /></Field>
                  <Field label="Actual Delivery Date"><input type="date" value={f.actualDeliveryDate ?? ''} onChange={e => set('actualDeliveryDate', e.target.value || null)} /></Field>
                  <Field label="Delivery Advice No"><input value={f.deliveryAdviceNo ?? ''} onChange={e => set('deliveryAdviceNo', e.target.value)} /></Field>
                  <Field label="Invoice No"><input value={f.invoiceNo ?? ''} onChange={e => set('invoiceNo', e.target.value)} /></Field>
                  <Field label="Delivered By"><input value={f.deliveredBy ?? ''} onChange={e => set('deliveredBy', e.target.value)} /></Field>
                </div>
              </SubCard></div>
            )}
            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
            </div>
          </div>
        </form>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      )}
    </>
  );
}
