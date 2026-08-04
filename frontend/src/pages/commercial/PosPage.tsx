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
  const [clients, setClients] = useState<ClientRec[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [tab, setTab] = useState('General');
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => { get<PurchaseOrderSummary[]>('/api/sales/pos').then(setRows).catch(e => setError(e.message)); get<ClientRec[]>('/api/sales/customers').then(setClients).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const startCreate = () => { setF({ orderReceivedDate: new Date().toISOString().slice(0, 10), status: 'PENDING', partiallyDeliveredQty: 0 }); setEditingId(null); setTab('General'); setFormOpen(true); setError(''); setNotice(''); };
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
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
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
      )}
    </>
  );
}
