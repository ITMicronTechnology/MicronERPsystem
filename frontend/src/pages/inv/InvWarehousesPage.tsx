import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Warehouse } from '../../api/invTypes';

const EMPTY = { warehouseName: '', location: '', description: '', status: 'Active' };

export default function InvWarehousesPage() {
  const [rows, setRows] = useState<Warehouse[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Warehouse[]>('/api/inv/warehouses').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/inv/warehouses/${editingId}`, form); setNotice('Warehouse updated.'); }
      else { await post('/api/inv/warehouses', form); setNotice('Warehouse created.'); }
      setShowForm(false); setForm({ ...EMPTY }); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (w: Warehouse) => {
    if (!window.confirm(`Delete "${w.warehouseName}"?`)) return;
    try { await del(`/api/inv/warehouses/${w.id}`); setNotice('Warehouse deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{rows.length} warehouses</span>
        <button className="btn btn-primary" onClick={() => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); }}>＋ Add warehouse</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit warehouse' : 'Add warehouse'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Warehouse name *</label>
              <input required value={form.warehouseName} onChange={e => setForm(f => ({ ...f, warehouseName: e.target.value }))} /></div>
            <div className="f-input"><label>Location</label>
              <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option>Active</option><option>Inactive</option>
              </select></div>
            <div className="f-input full"><label>Description</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create warehouse'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Warehouse</th><th>Location</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map(w => (
              <tr key={w.id}>
                <td><b>{w.warehouseName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{w.description || ''}</span></td>
                <td>{w.location || '—'}</td>
                <td><span className={`badge ${w.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{w.status}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => { setForm({ warehouseName: w.warehouseName, location: w.location ?? '', description: w.description ?? '', status: w.status }); setEditingId(w.id); setShowForm(true); }}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(w)}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No warehouses yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
