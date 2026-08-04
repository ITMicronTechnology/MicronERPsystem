import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { SupplierRec } from '../../api/types';

const EMPTY = { supplierName: '', contactPerson: '', phone: '', mobile: '', email: '', address: '', warrantyMonths: 0 };

export default function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState<SupplierRec[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<SupplierRec[]>('/api/admin/suppliers').then(setSuppliers).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }));

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/admin/suppliers/${editingId}`, form); setNotice('Supplier updated.'); }
      else { await post('/api/admin/suppliers', form); setNotice('Supplier created.'); }
      setShowForm(false); setForm({ ...EMPTY });
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (s: SupplierRec) => {
    if (!window.confirm(`Delete ${s.supplierName}?`)) return;
    try { await del(`/api/admin/suppliers/${s.id}`); setNotice('Supplier deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{suppliers.length} suppliers</span>
        <button className="btn btn-primary" onClick={() => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); }}>＋ Add supplier</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit supplier' : 'Add supplier'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Supplier name *</label>
              <input required value={form.supplierName} onChange={e => set('supplierName', e.target.value)} /></div>
            <div className="f-input"><label>Contact person</label>
              <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} /></div>
            <div className="f-input"><label>Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            <div className="f-input"><label>Mobile</label>
              <input value={form.mobile} onChange={e => set('mobile', e.target.value)} /></div>
            <div className="f-input"><label>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></div>
            <div className="f-input"><label>Warranty (months)</label>
              <input type="number" min={0} value={form.warrantyMonths} onChange={e => set('warrantyMonths', Number(e.target.value))} /></div>
            <div className="f-input full"><label>Address</label>
              <input value={form.address} onChange={e => set('address', e.target.value)} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create supplier'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Supplier</th><th>Contact person</th><th>Phone / Mobile</th><th>Email</th><th>Warranty</th><th></th></tr></thead>
          <tbody>
            {suppliers.map(s => (
              <tr key={s.id}>
                <td><b>{s.supplierName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{s.address ?? ''}</span></td>
                <td>{s.contactPerson ?? '—'}</td>
                <td>{s.phone ?? '—'}<br /><span style={{ color: 'var(--muted)' }}>{s.mobile ?? ''}</span></td>
                <td>{s.email ?? '—'}</td>
                <td>{s.warrantyMonths ?? 0} months</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => { setForm({ supplierName: s.supplierName, contactPerson: s.contactPerson ?? '', phone: s.phone ?? '', mobile: s.mobile ?? '', email: s.email ?? '', address: s.address ?? '', warrantyMonths: s.warrantyMonths ?? 0 }); setEditingId(s.id); setShowForm(true); }}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(s)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
