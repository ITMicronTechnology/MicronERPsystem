import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Role } from '../../api/types';

const EMPTY = { roleName: '', description: '', status: 'Active' };

/** The seven role names this ERP expects — offered as quick-add chips. */
const SUGGESTED = [
  'SYSTEM_ADMIN', 'ADMIN', 'IT_OFFICER', 'SALES_OFFICER',
  'ACCOUNTS_OFFICER', 'PROCUREMENT_OFFICER', 'LOGISTICS_OFFICER'
];

export default function SysRolesPage() {
  const [rows, setRows] = useState<Role[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Role[]>('/api/sysadmin/roles').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const existing = new Set(rows.map(r => r.roleName.toUpperCase()));
  const missing = SUGGESTED.filter(r => !existing.has(r));

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/sysadmin/roles/${editingId}`, form); setNotice('Role updated.'); }
      else { await post('/api/sysadmin/roles', form); setNotice('Role created.'); }
      setShowForm(false); setForm({ ...EMPTY });
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const quickAdd = async (name: string) => {
    setError(''); setNotice('');
    try { await post('/api/sysadmin/roles', { roleName: name, description: name.replace(/_/g, ' '), status: 'Active' }); setNotice(`Role ${name} created.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

  const remove = async (r: Role) => {
    if (!window.confirm(`Delete role "${r.roleName}"?`)) return;
    try { await del(`/api/sysadmin/roles/${r.id}`); setNotice('Role deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{rows.length} roles</span>
        <button className="btn btn-primary" onClick={() => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); }}>＋ Add role</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {missing.length > 0 && (
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 10 }}>
            Quick-add the standard ERP roles you haven't created yet:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {missing.map(name => (
              <button key={name} className="btn btn-ghost" style={{ padding: '6px 12px' }} onClick={() => quickAdd(name)}>＋ {name}</button>
            ))}
          </div>
        </div>
      )}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit role' : 'Add role'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Role name *</label>
              <input required value={form.roleName} onChange={e => setForm(f => ({ ...f, roleName: e.target.value.toUpperCase().replace(/\s+/g, '_') }))} placeholder="e.g. SALES_OFFICER" />
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>Uppercase with underscores. Used in security checks.</span></div>
            <div className="f-input"><label>Description</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option>Active</option><option>Inactive</option>
              </select></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create role'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Role</th><th>Description</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td><b className="mono">{r.roleName}</b></td>
                <td>{r.description || '—'}</td>
                <td><span className={`badge ${r.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{r.status}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => { setForm({ roleName: r.roleName, description: r.description || '', status: r.status }); setEditingId(r.id); setShowForm(true); }}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No roles yet — use the quick-add buttons above.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
