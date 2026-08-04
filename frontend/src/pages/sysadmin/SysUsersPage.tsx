import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { UserView, Role, Employee } from '../../api/types';

const EMPTY = { username: '', password: '', roleName: '', employeeId: '' as string };

export default function SysUsersPage() {
  const [rows, setRows] = useState<UserView[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => {
    get<UserView[]>('/api/sysadmin/users').then(setRows).catch(e => setError(e.message));
    get<Role[]>('/api/sysadmin/roles').then(setRoles).catch(() => {});
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (u: UserView) => {
    setForm({ username: u.username, password: '', roleName: u.roleName ?? '', employeeId: u.employeeId ? String(u.employeeId) : '' });
    setEditingId(u.id);
    setShowForm(true);
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
    const body = { ...form, employeeId: form.employeeId ? Number(form.employeeId) : null };
    try {
      if (editingId) { await put(`/api/sysadmin/users/${editingId}`, body); setNotice('User updated.'); }
      else { await post('/api/sysadmin/users', body); setNotice('User created.'); }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (u: UserView) => {
    if (!window.confirm(`Delete login "${u.username}"?`)) return;
    try { await del(`/api/sysadmin/users/${u.id}`); setNotice('User deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{rows.length} login accounts</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ Add user</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}
      {roles.length === 0 && <div className="error">No roles exist yet. Create roles first (Roles screen) before assigning them to users.</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit user' : 'Add user'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Username *</label>
              <input required value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} /></div>
            <div className="f-input"><label>Password {editingId ? '(blank = keep current)' : '*'}</label>
              <input type="password" required={!editingId} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
            <div className="f-input"><label>Role</label>
              <select value={form.roleName} onChange={e => setForm(f => ({ ...f, roleName: e.target.value }))}>
                <option value="">— no role —</option>
                {roles.map(r => <option key={r.id} value={r.roleName}>{r.roleName}</option>)}
              </select></div>
            <div className="f-input"><label>Linked employee</label>
              <select value={form.employeeId} onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}>
                <option value="">— none —</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
              </select></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create user'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Username</th><th>Role</th><th>Linked employee</th><th></th></tr></thead>
          <tbody>
            {rows.map(u => (
              <tr key={u.id}>
                <td><b>{u.username}</b></td>
                <td>{u.roleName ? <span className="badge b-IN_PROGRESS mono">{u.roleName}</span> : <span style={{ color: 'var(--muted)' }}>No role</span>}</td>
                <td>{u.employeeName ?? '—'}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(u)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(u)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
