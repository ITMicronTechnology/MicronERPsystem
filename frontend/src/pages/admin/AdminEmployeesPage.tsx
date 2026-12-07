<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Employee, EmployeeReq, Department, Role } from '../../api/types';
import { csvDate, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

const EMPLOYEE_CSV: CsvColumn<Employee>[] = [
  { header: 'Name', value: e => e.fullName },
  { header: 'NIC', value: e => e.nic },
  { header: 'Designation', value: e => e.designation },
  { header: 'Department', value: e => e.department?.departmentName ?? '' },
  { header: 'Email', value: e => e.email },
  { header: 'Phone', value: e => e.phone },
  { header: 'Mobile', value: e => e.mobile },
  { header: 'Joined', value: e => csvDate(e.joinedDate) },
  { header: 'Status', value: e => e.status },
  { header: 'Login Accounts', value: e => e.accountCount ?? '' },
];
=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Employee, EmployeeReq, Department, Role } from '../../api/types';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

const EMPTY: EmployeeReq = {
  firstName: '', lastName: '', nic: '', phone: '', mobile: '', email: '',
  designation: '', joinedDate: new Date().toISOString().slice(0, 10),
  status: 'Active', departmentId: null, username: '', password: '', role: '',
  image: ''
};

export default function AdminEmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [form, setForm] = useState<EmployeeReq>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

<<<<<<< HEAD
  /* list filters */
  const [q, setQ] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const load = () => {
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(e => setError(e.message));
    get<Department[]>('/api/sysadmin/departments').then(setDepartments).catch(() => {});
    get<Role[]>('/api/sysadmin/roles').then(setRoles).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const set = (k: keyof EmployeeReq, v: string | number | null) => setForm(f => ({ ...f, [k]: v }));

<<<<<<< HEAD
  /** Statuses actually in use, so the dropdown never offers an empty pick. */
  const statuses = useMemo(
    () => Array.from(new Set(employees.map(e => (e.status ?? '').trim()).filter(Boolean))).sort(),
    [employees]
  );

  const visible = useMemo(() => {
    const n = q.trim().toLowerCase();
    return employees.filter(e => {
      if (deptFilter && (e.department?.departmentName ?? '') !== deptFilter) return false;
      if (statusFilter && (e.status ?? '') !== statusFilter) return false;
      if (!n) return true;
      return [e.fullName, e.nic, e.designation, e.email, e.phone, e.mobile,
        e.department?.departmentName]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [employees, q, deptFilter, statusFilter]);

  const filtersOn = !!q.trim() || !!deptFilter || !!statusFilter;
  const clearFilters = () => { setQ(''); setDeptFilter(''); setStatusFilter(''); };

  const doExport = () => exportCsv('employees', EMPLOYEE_CSV, visible);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  // NEW: handle image file selection -> convert to base64 string stored on the form
  const onImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set('image', reader.result as string);
    reader.readAsDataURL(file);
  };

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (e: Employee) => {
    setForm({
      ...EMPTY,
      firstName: e.firstName, lastName: e.lastName, nic: e.nic ?? '',
      phone: e.phone ?? '', mobile: e.mobile ?? '', email: e.email ?? '',
      designation: e.designation ?? '', joinedDate: e.joinedDate ?? EMPTY.joinedDate,
      status: e.status, departmentId: e.department?.id ?? null, username: '', password: '', role: '',
      image: e.image ?? ''
    });
    setEditingId(e.id);
    setShowForm(true);
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/admin/employees/${editingId}`, form); setNotice('Employee updated.'); }
      else { await post('/api/admin/employees', form); setNotice('Employee created.'); }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (e: Employee) => {
    if (!window.confirm(`Delete ${e.fullName}? Their jobs will become unassigned.`)) return;
    try { await del(`/api/admin/employees/${e.id}`); setNotice(`${e.fullName} deleted.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
<<<<<<< HEAD
=======
        <span className="chip">{employees.length} employees</span>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        <button className="btn btn-primary" onClick={startCreate}>＋ Add employee</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit employee' : 'Add employee'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>

          {/* NEW: Photo section */}
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input">
              <label>Photo</label>
              <input type="file" accept="image/*" onChange={onImageChange} />
            </div>
            {form.image && (
              <div className="f-input">
                <label>Preview</label>
                <img
                  src={form.image}
                  alt="Employee"
                  style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border, #ddd)' }}
                />
              </div>
            )}
          </div>

          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>First name *</label>
              <input required value={form.firstName} onChange={e => set('firstName', e.target.value)} /></div>
            <div className="f-input"><label>Last name *</label>
              <input required value={form.lastName} onChange={e => set('lastName', e.target.value)} /></div>
            <div className="f-input"><label>NIC</label>
              <input className="mono" value={form.nic} onChange={e => set('nic', e.target.value)} /></div>
            <div className="f-input"><label>Designation</label>
              <input value={form.designation} onChange={e => set('designation', e.target.value)} /></div>
            <div className="f-input"><label>Department</label>
              <select value={form.departmentId ?? ''} onChange={e => set('departmentId', e.target.value ? Number(e.target.value) : null)}>
                <option value="">— select department —</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.departmentName}</option>)}
              </select></div>
            <div className="f-input"><label>Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            <div className="f-input"><label>Mobile</label>
              <input value={form.mobile} onChange={e => set('mobile', e.target.value)} /></div>
            <div className="f-input"><label>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></div>
            <div className="f-input"><label>Joined date</label>
              <input type="date" value={form.joinedDate} onChange={e => set('joinedDate', e.target.value)} /></div>
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option>Active</option><option>Inactive</option>
              </select></div>
          </div>

          <div className="card-head" style={{ paddingTop: 0 }}><h2 style={{ fontSize: 13 }}>Login account (optional)</h2></div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Login username {editingId ? '(fill to create/update login)' : '(optional)'}</label>
              <input value={form.username} onChange={e => set('username', e.target.value)} placeholder="e.g. ruwan" /></div>
            <div className="f-input"><label>Login password {editingId ? '(blank = keep)' : ''}</label>
              <input type="password" value={form.password} onChange={e => set('password', e.target.value)} /></div>
            <div className="f-input"><label>Role</label>
              <select value={form.role} onChange={e => set('role', e.target.value)}>
                <option value="">— no role —</option>
                {roles.map(r => <option key={r.id} value={r.roleName}>{r.roleName}</option>)}
              </select>
              {roles.length === 0 && <span style={{ fontSize: 11, color: 'var(--red)' }}>No roles exist yet — create them in System Admin → Roles.</span>}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create employee'}</button>
          </div>
        </form>
      )}

      <div className="card">
<<<<<<< HEAD
        <div className="card-head">
          <h2>Employees</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!visible.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="emp-search">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="emp-search"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search…"
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="emp-dept">Department</label>
            <select
              id="emp-dept"
              className="tbar-select"
              value={deptFilter}
              onChange={e => setDeptFilter(e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.departmentName}>{d.departmentName}</option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="emp-status">Status</label>
            <select
              id="emp-status"
              className="tbar-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {statuses.map(st => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
        </div>

        <table>
          <thead><tr><th>Photo</th><th>Employee</th><th>NIC</th><th>Designation</th><th>Department</th><th>Contact</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} style={{ color: 'var(--muted)' }}>
                  {employees.length === 0 ? 'No employees yet.' : 'No employee matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(e => (
=======
        <table>
          <thead><tr><th>Photo</th><th>Employee</th><th>NIC</th><th>Designation</th><th>Department</th><th>Contact</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {employees.map(e => (
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              <tr key={e.id}>
                {/* NEW: thumbnail column */}
                <td>
                  {e.image
                    ? <img src={e.image} alt={e.fullName} style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }} />
                    : <span style={{ color: 'var(--muted)' }}>—</span>}
                </td>
                <td><b>{e.fullName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{e.email ?? ''}</span></td>
                <td className="mono">{e.nic ?? '—'}</td>
                <td>{e.designation ?? '—'}</td>
                <td>{e.department?.departmentName ?? <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                <td>{e.phone ?? '—'}<br /><span style={{ color: 'var(--muted)' }}>{e.mobile ?? ''}</span></td>
                <td><span className={`badge ${e.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{e.status}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(e)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(e)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}