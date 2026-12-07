<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Department, Employee } from '../../api/types';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Departments — the org units employees are filed under.
 *
 * A department row is just a name and a note, which tells you nothing about
 * whether it is in use. Each one is joined to the employee list for a
 * headcount, so an empty department — usually a typo or a leftover — is
 * visible at a glance rather than something you find out by deleting it.
 */

const EMPTY = { departmentName: '', description: '' };

/** Headcount for one department. */
type Heads = { total: number; active: number };

export default function SysDepartmentsPage() {
  const [rows, setRows] = useState<Department[]>([]);
  const [staff, setStaff] = useState<Employee[]>([]);

  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [q, setQ] = useState('');
  const [staffing, setStaffing] = useState<'' | 'STAFFED' | 'EMPTY'>('');
  const [details, setDetails] = useState<Department | null>(null);

=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Department } from '../../api/types';

const EMPTY = { departmentName: '', description: '' };

export default function SysDepartmentsPage() {
  const [rows, setRows] = useState<Department[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Department[]>('/api/sysadmin/departments').then(setRows).catch(e => setError(e.message));
<<<<<<< HEAD

  useEffect(() => {
    load();
    /* Headcount is a bonus column — never block the page on it. */
    get<Employee[]>('/api/admin/employees').then(setStaff).catch(() => {});
  }, []);

  const heads = useMemo(() => {
    const map: Record<number, Heads> = {};
    for (const e of staff) {
      const id = e.department?.id;
      if (id == null) continue;
      const cur = map[id] ?? { total: 0, active: 0 };
      cur.total += 1;
      if (e.status === 'Active') cur.active += 1;
      map[id] = cur;
    }
    return map;
  }, [staff]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(d => {
      const n = heads[d.id]?.total ?? 0;
      if (staffing === 'STAFFED' && n === 0) return false;
      if (staffing === 'EMPTY' && n > 0) return false;
      if (!term) return true;
      return [d.departmentName, d.description].some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [rows, q, staffing, heads]);

  const filtersOn = !!q.trim() || !!staffing;
  const clearFilters = () => { setQ(''); setStaffing(''); };

  const staffedCount = rows.filter(d => (heads[d.id]?.total ?? 0) > 0).length;
  const placedStaff = useMemo(
    () => visible.reduce((n, d) => n + (heads[d.id]?.total ?? 0), 0),
    [visible, heads],
  );

  const CSV: CsvColumn<Department>[] = [
    { header: 'Department', value: d => d.departmentName },
    { header: 'Description', value: d => d.description },
    { header: 'Employees', value: d => heads[d.id]?.total ?? 0 },
    { header: 'Active Employees', value: d => heads[d.id]?.active ?? 0 },
  ];

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };

  const startEdit = (d: Department) => {
    setForm({ departmentName: d.departmentName, description: d.description || '' });
    setEditingId(d.id);
    setShowForm(true);
  };
=======
  useEffect(() => { load(); }, []);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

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
<<<<<<< HEAD
    const n = heads[d.id]?.total ?? 0;
    const warn = n > 0
      ? `"${d.departmentName}" still has ${n} employee${n === 1 ? '' : 's'} filed under it. Delete anyway?`
      : `Delete department "${d.departmentName}"?`;
    if (!window.confirm(warn)) return;
    setError(''); setNotice('');
=======
    if (!window.confirm(`Delete department "${d.departmentName}"?`)) return;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    try { await del(`/api/sysadmin/departments/${d.id}`); setNotice('Department deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  /** Who is in this department — shown inside the details pop-up. */
  const members = (d: Department) => staff.filter(e => e.department?.id === d.id);

  const detailRows = (d: Department): DetailRow[] => [
    { label: 'Department', value: <b>{d.departmentName}</b> },
    { label: 'Employees', value: (heads[d.id]?.total ?? 0).toLocaleString() },
    { label: 'Active', value: (heads[d.id]?.active ?? 0).toLocaleString() },
    { label: 'Description', value: d.description, full: true },
  ];

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Departments</div>
          <div className="v">{visible.length}</div>
          <div className="s">of {rows.length} on file</div>
        </div>
        <div className="fig green">
          <div className="k">Staffed</div>
          <div className="v">{staffedCount}</div>
          <div className="s">have at least one employee</div>
        </div>
        <div className="fig">
          <div className="k">Employees placed</div>
          <div className="v">{placedStaff.toLocaleString()}</div>
          <div className="s">across the filtered departments</div>
        </div>
        <div className={`fig${rows.length - staffedCount ? ' amber' : ''}`}>
          <div className="k">Empty</div>
          <div className="v">{rows.length - staffedCount}</div>
          <div className="s">nobody filed under them</div>
        </div>
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <form className="modal-panel form-modal" onSubmit={save} role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>{editingId ? 'Edit department' : 'Add department'}</h3>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="f-input">
                  <label>Department name *</label>
                  <input required value={form.departmentName}
                         onChange={e => setForm(f => ({ ...f, departmentName: e.target.value }))} />
                </div>
                <div className="f-input full">
                  <label>Description</label>
                  <input value={form.description}
                         onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create department'}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>Departments</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv('departments', CSV, visible)}
              disabled={!visible.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>
              ＋ Add department
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="sys-dept-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="sys-dept-q"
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
            <label htmlFor="sys-dept-staff">Staffing</label>
            <select id="sys-dept-staff" className="tbar-select"
                    value={staffing}
                    onChange={e => setStaffing(e.target.value as '' | 'STAFFED' | 'EMPTY')}>
              <option value="">All departments ({rows.length})</option>
              <option value="STAFFED">Staffed ({staffedCount})</option>
              <option value="EMPTY">Empty ({rows.length - staffedCount})</option>
            </select>
          </div>
        </div>

     

        <table>
          <thead>
            <tr><th>Department</th><th>Description</th><th>Employees</th><th>Active</th><th /></tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0 ? 'No departments yet.' : 'No department matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(d => (
              <tr key={d.id} className="dbl" onDoubleClick={() => setDetails(d)}>
                <td><b>{d.departmentName}</b></td>
                <td>{d.description || <span className="muted">—</span>}</td>
                <td style={{ fontWeight: 700 }}>{heads[d.id]?.total ?? 0}</td>
                <td>
                  <span className={`state ${(heads[d.id]?.active ?? 0) > 0 ? 'ok' : 'wait'}`}>
                    {heads[d.id]?.active ?? 0} active
                  </span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => startEdit(d)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }}
                          onClick={() => remove(d)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={details.departmentName}
          subtitle={`${heads[details.id]?.total ?? 0} employee${(heads[details.id]?.total ?? 0) === 1 ? '' : 's'}`}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <button type="button" className="btn btn-primary"
                    onClick={() => { const d = details; setDetails(null); startEdit(d); }}>
              Edit department
            </button>
          }
        >
          {members(details).length > 0 && (
            <>
              <h4 style={{ margin: '16px 0 8px', fontSize: 13 }}>Employees</h4>
              <table>
                <thead><tr><th>Name</th><th>Designation</th><th>Status</th></tr></thead>
                <tbody>
                  {members(details).map(e => (
                    <tr key={e.id}>
                      <td><b>{e.fullName}</b></td>
                      <td>{e.designation || '—'}</td>
                      <td>
                        <span className={`state ${e.status === 'Active' ? 'ok' : 'wait'}`}>
                          {e.status.toLowerCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </DetailsModal>
      )}
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
