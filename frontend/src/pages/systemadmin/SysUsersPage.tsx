<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { UserView, Role, Employee } from '../../api/types';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Users — the login accounts, and who they belong to.
 *
 * A login with no role can sign in and see nothing, and one with no employee
 * behind it belongs to nobody; both are the accounts worth finding on this
 * screen, so each has its own figure and its own filter. The employee list is
 * joined in for the department, which is how you answer "who in IT has a
 * login" without opening every row.
 */

const EMPTY = { username: '', password: '', roleName: '', employeeId: '' as string };

/** Sentinel for the role dropdown — "" already means "no filter". */
const NO_ROLE = '—none—';

=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { UserView, Role, Employee } from '../../api/types';

const EMPTY = { username: '', password: '', roleName: '', employeeId: '' as string };

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export default function SysUsersPage() {
  const [rows, setRows] = useState<UserView[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
<<<<<<< HEAD

  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [link, setLink] = useState<'' | 'LINKED' | 'UNLINKED'>('');
  const [details, setDetails] = useState<UserView | null>(null);

=======
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => {
    get<UserView[]>('/api/sysadmin/users').then(setRows).catch(e => setError(e.message));
    get<Role[]>('/api/sysadmin/roles').then(setRoles).catch(() => {});
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => {});
  };
  useEffect(() => { load(); }, []);

<<<<<<< HEAD
  /** The employee behind a login, for the department column and the pop-up. */
  const staffById = useMemo(() => {
    const map: Record<number, Employee> = {};
    for (const e of employees) map[e.id] = e;
    return map;
  }, [employees]);

  const deptOf = (u: UserView) =>
    (u.employeeId != null ? staffById[u.employeeId]?.department?.departmentName : null) ?? '';

  /** Only the roles and departments actually in use, so no option returns nothing. */
  const usedRoles = useMemo(
    () => Array.from(new Set(rows.map(u => u.roleName ?? '').filter(Boolean))).sort(),
    [rows],
  );
  const usedDepts = useMemo(
    () => Array.from(new Set(rows.map(deptOf).filter(Boolean))).sort(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, staffById],
  );

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(u => {
      if (roleFilter === NO_ROLE && u.roleName) return false;
      if (roleFilter && roleFilter !== NO_ROLE && u.roleName !== roleFilter) return false;
      if (deptFilter && deptOf(u) !== deptFilter) return false;
      if (link === 'LINKED' && u.employeeId == null) return false;
      if (link === 'UNLINKED' && u.employeeId != null) return false;
      if (!term) return true;
      return [u.username, u.roleName, u.employeeName, deptOf(u)]
        .some(v => (v ?? '').toLowerCase().includes(term));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, roleFilter, deptFilter, link, staffById]);

  const filtersOn = !!q.trim() || !!roleFilter || !!deptFilter || !!link;
  const clearFilters = () => { setQ(''); setRoleFilter(''); setDeptFilter(''); setLink(''); };

  const withRole = rows.filter(u => !!u.roleName).length;
  const linked = rows.filter(u => u.employeeId != null).length;

  const CSV: CsvColumn<UserView>[] = [
    { header: 'Username', value: u => u.username },
    { header: 'Role', value: u => u.roleName },
    { header: 'Linked Employee', value: u => u.employeeName },
    { header: 'Department', value: u => deptOf(u) },
  ];

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };

  const startEdit = (u: UserView) => {
    setForm({
      username: u.username,
      password: '',
      roleName: u.roleName ?? '',
      employeeId: u.employeeId ? String(u.employeeId) : '',
    });
=======
  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (u: UserView) => {
    setForm({ username: u.username, password: '', roleName: u.roleName ?? '', employeeId: u.employeeId ? String(u.employeeId) : '' });
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
    setError(''); setNotice('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    try { await del(`/api/sysadmin/users/${u.id}`); setNotice('User deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  const detailRows = (u: UserView): DetailRow[] => {
    const emp = u.employeeId != null ? staffById[u.employeeId] : undefined;
    return [
      { label: 'Username', value: <b className="mono">{u.username}</b> },
      {
        label: 'Role',
        value: u.roleName
          ? <span className="state busy">{u.roleName}</span>
          : <span className="state wait">no role</span>,
      },
      { label: 'Linked employee', value: u.employeeName },
      { label: 'Department', value: emp?.department?.departmentName },
      { label: 'Designation', value: emp?.designation },
      {
        label: 'Employee status',
        value: emp
          ? <span className={`state ${emp.status === 'Active' ? 'ok' : 'wait'}`}>{emp.status.toLowerCase()}</span>
          : null,
      },
      { label: 'Email', value: emp?.email },
      { label: 'Mobile', value: emp?.mobile || emp?.phone },
    ];
  };

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}
      {roles.length === 0 && (
        <div className="notice">
          No roles exist yet. Create roles on the Roles screen before assigning them to users.
        </div>
      )}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Logins</div>
          <div className="v">{visible.length}</div>
          <div className="s">of {rows.length} on file</div>
        </div>
        <div className="fig green">
          <div className="k">With a role</div>
          <div className="v">{withRole}</div>
          <div className="s">can actually use the system</div>
        </div>
        <div className="fig">
          <div className="k">Linked to staff</div>
          <div className="v">{linked}</div>
          <div className="s">tied to an employee record</div>
        </div>
        <div className={`fig${rows.length - withRole ? ' amber' : ''}`}>
          <div className="k">No role</div>
          <div className="v">{rows.length - withRole}</div>
          <div className="s">sign in but see nothing</div>
        </div>
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <form className="modal-panel form-modal" onSubmit={save} role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>{editingId ? 'Edit user' : 'Add user'}</h3>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="f-input">
                  <label>Username *</label>
                  <input required value={form.username}
                         onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
                </div>
                <div className="f-input">
                  <label>Password {editingId ? '(blank = keep current)' : '*'}</label>
                  <input type="password" required={!editingId} value={form.password}
                         onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
                </div>
                <div className="f-input">
                  <label>Role</label>
                  <select value={form.roleName} onChange={e => setForm(f => ({ ...f, roleName: e.target.value }))}>
                    <option value="">— no role —</option>
                    {roles.map(r => <option key={r.id} value={r.roleName}>{r.roleName}</option>)}
                  </select>
                </div>
                <div className="f-input">
                  <label>Linked employee</label>
                  <select value={form.employeeId}
                          onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}>
                    <option value="">— none —</option>
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create user'}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>Users</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv('users', CSV, visible)}
              disabled={!visible.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>
              ＋ Add user
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="sys-user-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="sys-user-q"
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
            <label htmlFor="sys-user-role">Role</label>
            <select id="sys-user-role" className="tbar-select"
                    value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
              <option value="">All roles ({rows.length})</option>
              {usedRoles.map(r => (
                <option key={r} value={r}>
                  {r} ({rows.filter(u => u.roleName === r).length})
                </option>
              ))}
              {rows.length - withRole > 0 && (
                <option value={NO_ROLE}>No role ({rows.length - withRole})</option>
              )}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="sys-user-dept">Department</label>
            <select id="sys-user-dept" className="tbar-select"
                    value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
              <option value="">All departments</option>
              {usedDepts.map(d => (
                <option key={d} value={d}>
                  {d} ({rows.filter(u => deptOf(u) === d).length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="sys-user-link">Employee link</label>
            <select id="sys-user-link" className="tbar-select"
                    value={link} onChange={e => setLink(e.target.value as '' | 'LINKED' | 'UNLINKED')}>
              <option value="">Linked or not ({rows.length})</option>
              <option value="LINKED">Linked ({linked})</option>
              <option value="UNLINKED">Not linked ({rows.length - linked})</option>
            </select>
          </div>
        </div>

    

        <table>
          <thead>
            <tr><th>Username</th><th>Role</th><th>Linked employee</th><th>Department</th><th /></tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0 ? 'No logins yet.' : 'No login matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(u => (
              <tr key={u.id} className="dbl" onDoubleClick={() => setDetails(u)}>
                <td><b className="mono">{u.username}</b></td>
                <td>
                  {u.roleName
                    ? <span className="state busy">{u.roleName}</span>
                    : <span className="state wait">no role</span>}
                </td>
                <td>{u.employeeName ?? <span className="muted">—</span>}</td>
                <td>{deptOf(u) || <span className="muted">—</span>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => startEdit(u)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }}
                          onClick={() => remove(u)}>Delete</button>
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
<<<<<<< HEAD

      {details && (
        <DetailsModal
          title={details.username}
          subtitle={[details.roleName, details.employeeName].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <button type="button" className="btn btn-primary"
                    onClick={() => { const u = details; setDetails(null); startEdit(u); }}>
              Edit user
            </button>
          }
        />
      )}
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
