import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Department } from '../../api/types';

const EMPTY = { departmentName: '', description: '' };

export default function SysDepartmentsPage() {
  const [rows, setRows] = useState<Department[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Department[]>('/api/sysadmin/departments').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/sysadmin/departments/${editingId}`, form); setNotice('Department updated.'); }
      else { await post('/api/sysadmin/departments', form); setNotice('Department created.'); }
      setShowForm(false); setForm({ ...EMPTY });
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (d: Department) => {
    if (!window.confirm(`Delete department "${d.departmentName}"?`)) return;
    try { await del(`/api/sysadmin/departments/${d.id}`); setNotice('Department deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{rows.length} departments</span>
        <button className="btn btn-primary" onClick={() => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); }}>＋ Add department</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit department' : 'Add department'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Department name *</label>
              <input required value={form.departmentName} onChange={e => setForm(f => ({ ...f, departmentName: e.target.value }))} /></div>
            <div className="f-input"><label>Description</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create department'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Department</th><th>Description</th><th></th></tr></thead>
          <tbody>
            {rows.map(d => (
              <tr key={d.id}>
                <td><b>{d.departmentName}</b></td>
                <td>{d.description || '—'}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => { setForm({ departmentName: d.departmentName, description: d.description || '' }); setEditingId(d.id); setShowForm(true); }}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(d)}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={3} style={{ color: 'var(--muted)' }}>No departments yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
