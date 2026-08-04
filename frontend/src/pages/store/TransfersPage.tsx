import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Item, Warehouse } from '../../api/invTypes';
import { StockTransfer, day } from '../../api/storeTypes';
import { SecHead, SubCard, Field, SearchBox, AddButton, Pill } from '../commercial/ui';
import { IcClose } from '../../components/icons';

const PILL: Record<string, string> = { PENDING: 'pill-amber', COMPLETED: 'pill-green', CANCELLED: 'pill-red' };

export default function TransfersPage() {
  const [rows, setRows] = useState<StockTransfer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    get<StockTransfer[]>('/api/store/transfers').then(setRows).catch(e => setError(e.message));
    get<Item[]>('/api/inv/items').then(setItems).catch(() => {});
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const startCreate = () => { setF({ quantity: 1 }); setFormOpen(true); setError(''); setNotice(''); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.itemId || !f.fromWarehouseId || !f.toWarehouseId) { setError('Item, source and destination are required.'); return; }
    if (f.fromWarehouseId === f.toWarehouseId) { setError('Source and destination must differ.'); return; }
    try {
      const t = await post<StockTransfer>('/api/store/transfers', {
        itemId: Number(f.itemId), fromWarehouseId: Number(f.fromWarehouseId), toWarehouseId: Number(f.toWarehouseId),
        quantity: Number(f.quantity), requestedBy: f.requestedBy, remarks: f.remarks,
      });
      setNotice(`Created ${t.transferNo} (pending).`); setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const complete = async (t: StockTransfer) => { try { await put(`/api/store/transfers/${t.id}/complete`, {}); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const cancel = async (t: StockTransfer) => { try { await put(`/api/store/transfers/${t.id}/cancel`, {}); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const remove = async (t: StockTransfer) => { if (!window.confirm(`Delete ${t.transferNo}?`)) return; try { await del(`/api/store/transfers/${t.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(t => !n || [t.transferNo, t.item?.name, t.fromWarehouse?.warehouseName, t.toWarehouse?.warehouseName].some(v => (v ?? '').toLowerCase().includes(n)));
  }, [rows, q]);

  return (
    <>
      <SecHead title="Transfers"><AddButton label="New Transfer" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginBottom: 18 }}>
          <div className="panel-head">
            <h2>New Transfer Order</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Transfer Details">
              <div className="fgrid">
                <Field label="Item" required>
                  <select value={f.itemId ?? ''} onChange={e => set('itemId', e.target.value)}>
                    <option value="">— select item —</option>
                    {items.map(it => <option key={it.id} value={it.id}>{it.itemCode ? it.itemCode + ' · ' : ''}{it.name}</option>)}
                  </select>
                </Field>
                <Field label="From Warehouse" required>
                  <select value={f.fromWarehouseId ?? ''} onChange={e => set('fromWarehouseId', e.target.value)}>
                    <option value="">— source —</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                  </select>
                </Field>
                <Field label="To Warehouse" required>
                  <select value={f.toWarehouseId ?? ''} onChange={e => set('toWarehouseId', e.target.value)}>
                    <option value="">— destination —</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                  </select>
                </Field>
                <Field label="Quantity" required><input type="number" min="1" value={f.quantity ?? 1} onChange={e => set('quantity', e.target.value)} /></Field>
                <Field label="Requested By"><input value={f.requestedBy ?? ''} onChange={e => set('requestedBy', e.target.value)} /></Field>
                <Field label="Remarks"><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
              </div>
              <p className="muted" style={{ marginTop: 8 }}>The transfer stays pending until you complete it — only then does stock move between warehouses.</p>
            </SubCard></div>
            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">Create Transfer</button>
            </div>
          </div>
        </form>
      )}

      <div className="panel">
        <div className="panel-head"><h2>Transfer Orders</h2><SearchBox value={q} onChange={setQ} placeholder="Search transfer..." /></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Transfer No</th><th>Item</th><th>From &rarr; To</th><th style={{ textAlign: 'right' }}>Qty</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(t => (
                <tr key={t.id}>
                  <td className="doc">{t.transferNo}<div className="muted">{day(t.createdAt)}</div></td>
                  <td><b>{t.item?.name ?? '—'}</b></td>
                  <td>{t.fromWarehouse?.warehouseName ?? '—'} &rarr; {t.toWarehouse?.warehouseName ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>{t.quantity}</td>
                  <td><Pill cls={PILL[t.status]}>{t.status}</Pill>{t.status === 'COMPLETED' && t.completedBy && <div className="muted">{t.completedBy}</div>}</td>
                  <td><div className="inline-actions">
                    {t.status === 'PENDING' && <>
                      <button className="btn btn-primary btn-sm" onClick={() => complete(t)}>Complete</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => cancel(t)}>Cancel</button>
                    </>}
                    <button className="btn btn-danger btn-sm" onClick={() => remove(t)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={6} className="empty">No transfers.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
