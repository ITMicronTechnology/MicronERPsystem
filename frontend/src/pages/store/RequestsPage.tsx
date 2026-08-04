import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Item, Warehouse } from '../../api/invTypes';
import { StockRequest, day, today } from '../../api/storeTypes';
import { SecHead, SubCard, Field, SearchBox, AddButton, Pill } from '../commercial/ui';
import { IcClose } from '../../components/icons';

const PILL: Record<string, string> = { PENDING: 'pill-amber', APPROVED: 'pill-blue', ISSUED: 'pill-green', REJECTED: 'pill-red', CANCELLED: 'pill-blue' };

export default function RequestsPage() {
  const [rows, setRows] = useState<StockRequest[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    get<StockRequest[]>('/api/store/requests').then(setRows).catch(e => setError(e.message));
    get<Item[]>('/api/inv/items').then(setItems).catch(() => {});
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const startCreate = () => { setF({ neededDate: today(), quantity: 1 }); setEditingId(null); setFormOpen(true); setError(''); setNotice(''); };
  const startEdit = (r: StockRequest) => { setF({ requestedBy: r.requestedBy, department: r.department, itemId: r.item?.id, warehouseId: r.warehouse?.id, quantity: r.quantity, neededDate: r.neededDate, remarks: r.remarks }); setEditingId(r.id); setFormOpen(true); setError(''); setNotice(''); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.itemId) { setError('Choose an item.'); return; }
    const payload = { requestedBy: f.requestedBy, department: f.department, itemId: Number(f.itemId), warehouseId: f.warehouseId ? Number(f.warehouseId) : null, quantity: Number(f.quantity), neededDate: f.neededDate || null, remarks: f.remarks };
    try {
      if (editingId) { await put(`/api/store/requests/${editingId}`, payload); setNotice('Saved.'); }
      else { const r = await post<StockRequest>('/api/store/requests', payload); setNotice(`Created ${r.requestNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const decide = async (r: StockRequest, action: string) => {
    if (action === 'ISSUE' && !r.warehouse) { setError('This request has no warehouse — edit it and set one before issuing.'); return; }
    try { await put(`/api/store/requests/${r.id}/decide`, { action }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };
  const remove = async (r: StockRequest) => { if (!window.confirm(`Delete ${r.requestNo}?`)) return; try { await del(`/api/store/requests/${r.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(r => (filter === 'ALL' || r.status === 'PENDING') && (!n || [r.requestNo, r.item?.name, r.requestedBy, r.department].some(v => (v ?? '').toLowerCase().includes(n))));
  }, [rows, q, filter]);

  return (
    <>
      <SecHead title="Stock Requests"><AddButton label="New Request" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginBottom: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? 'Edit Request' : 'New Stock Request'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Request Details">
              <div className="fgrid">
                <Field label="Requested By"><input value={f.requestedBy ?? ''} onChange={e => set('requestedBy', e.target.value)} /></Field>
                <Field label="Department"><input value={f.department ?? ''} onChange={e => set('department', e.target.value)} placeholder="IT / Sales / Service" /></Field>
                <Field label="Item" required>
                  <select value={f.itemId ?? ''} onChange={e => set('itemId', e.target.value)}>
                    <option value="">— select item —</option>
                    {items.map(it => <option key={it.id} value={it.id}>{it.itemCode ? it.itemCode + ' · ' : ''}{it.name}</option>)}
                  </select>
                </Field>
                <Field label="Warehouse (to issue from)">
                  <select value={f.warehouseId ?? ''} onChange={e => set('warehouseId', e.target.value)}>
                    <option value="">— none —</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                  </select>
                </Field>
                <Field label="Quantity" required><input type="number" min="1" value={f.quantity ?? 1} onChange={e => set('quantity', e.target.value)} /></Field>
                <Field label="Needed Date"><input type="date" value={f.neededDate ?? ''} onChange={e => set('neededDate', e.target.value)} /></Field>
                <Field label="Remarks" span={3}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
              </div>
            </SubCard></div>
            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save' : 'Create Request'}</button>
            </div>
          </div>
        </form>
      )}

      <div className="panel">
        <div className="panel-head">
          <div className="seg-filter">
            <button type="button" className={filter === 'ALL' ? 'on' : ''} onClick={() => setFilter('ALL')}>All</button>
            <button type="button" className={filter === 'PENDING' ? 'on' : ''} onClick={() => setFilter('PENDING')}>Pending</button>
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Search request..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Request No</th><th>Item</th><th>By / Dept</th><th style={{ textAlign: 'right' }}>Qty</th><th>Needed</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.id}>
                  <td className="doc">{r.requestNo}<div className="muted">{day(r.createdAt)}</div></td>
                  <td><b>{r.item?.name ?? '—'}</b>{r.warehouse && <div className="muted">{r.warehouse.warehouseName}</div>}</td>
                  <td>{r.requestedBy ?? '—'}<div className="muted">{r.department ?? ''}</div></td>
                  <td style={{ textAlign: 'right' }}>{r.quantity}</td>
                  <td>{day(r.neededDate)}</td>
                  <td><Pill cls={PILL[r.status]}>{r.status}</Pill></td>
                  <td><div className="inline-actions">
                    {r.status === 'PENDING' && <>
                      <button className="btn btn-primary btn-sm" onClick={() => decide(r, 'APPROVE')}>Approve</button>
                      <button className="btn btn-danger btn-sm" onClick={() => decide(r, 'REJECT')}>Reject</button>
                    </>}
                    {r.status === 'APPROVED' && <button className="btn btn-primary btn-sm" onClick={() => decide(r, 'ISSUE')}>Issue</button>}
                    {(r.status === 'PENDING') && <button className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button>}
                    <button className="btn btn-danger btn-sm" onClick={() => remove(r)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={7} className="empty">No requests.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
