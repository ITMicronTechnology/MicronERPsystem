import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Role, UserView } from '../../api/types';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Roles — the names security checks are written against.
 *
 * Each role is joined to the login list for a holder count. A role nobody
 * holds is usually a typo or a leftover, and a role several people hold is
 * one you cannot rename casually — neither is visible from the name alone.
 */

const EMPTY = { roleName: '', description: '', status: 'Active' };

/** The seven role names this ERP expects — offered as quick-add chips. */
const SUGGESTED = [
  'SYSTEM_ADMIN', 'ADMIN', 'IT_OFFICER', 'SALES_OFFICER',
  'ACCOUNTS_OFFICER', 'PROCUREMENT_OFFICER', 'LOGISTICS_OFFICER'
];

export default function SysRolesPage() {
  const [rows, setRows] = useState<Role[]>([]);
  const [users, setUsers] = useState<UserView[]>([]);

  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [usage, setUsage] = useState<'' | 'USED' | 'UNUSED'>('');
  const [details, setDetails] = useState<Role | null>(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Role[]>('/api/sysadmin/roles').then(setRows).catch(e => setError(e.message));

  useEffect(() => {
    load();
    /* Holder counts are a bonus column — never block the page on them. */
    get<UserView[]>('/api/sysadmin/users').then(setUsers).catch(() => {});
  }, []);

  const existing = new Set(rows.map(r => r.roleName.toUpperCase()));
  const missing = SUGGESTED.filter(r => !existing.has(r));

  /** How many logins hold each role, keyed by role name. */
  const holders = useMemo(() => {
    const map: Record<string, number> = {};
    for (const u of users) {
      if (!u.roleName) continue;
      map[u.roleName] = (map[u.roleName] ?? 0) + 1;
    }
    return map;
  }, [users]);

  const held = (r: Role) => holders[r.roleName] ?? 0;

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(r => {
      if (status && r.status !== status) return false;
      if (usage === 'USED' && held(r) === 0) return false;
      if (usage === 'UNUSED' && held(r) > 0) return false;
      if (!term) return true;
      return [r.roleName, r.description].some(v => (v ?? '').toLowerCase().includes(term));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, status, usage, holders]);

  const filtersOn = !!q.trim() || !!status || !!usage;
  const clearFilters = () => { setQ(''); setStatus(''); setUsage(''); };

  const activeCount = rows.filter(r => r.status === 'Active').length;
  const usedCount = rows.filter(r => held(r) > 0).length;

  const CSV: CsvColumn<Role>[] = [
    { header: 'Role', value: r => r.roleName },
    { header: 'Description', value: r => r.description },
    { header: 'Status', value: r => r.status },
    { header: 'Logins Holding', value: r => held(r) },
  ];

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };

  const startEdit = (r: Role) => {
    setForm({ roleName: r.roleName, description: r.description || '', status: r.status });
    setEditingId(r.id);
    setShowForm(true);
  };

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
    try {
      await post('/api/sysadmin/roles', { roleName: name, description: name.replace(/_/g, ' '), status: 'Active' });
      setNotice(`Role ${name} created.`);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

  const remove = async (r: Role) => {
    const n = held(r);
    const warn = n > 0
      ? `"${r.roleName}" is held by ${n} login${n === 1 ? '' : 's'}, which will lose their access. Delete anyway?`
      : `Delete role "${r.roleName}"?`;
    if (!window.confirm(warn)) return;
    setError(''); setNotice('');
    try { await del(`/api/sysadmin/roles/${r.id}`); setNotice('Role deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  /** Who holds this role — shown inside the details pop-up. */
  const holderList = (r: Role) => users.filter(u => u.roleName === r.roleName);

  const detailRows = (r: Role): DetailRow[] => [
    { label: 'Role', value: <b className="mono">{r.roleName}</b> },
    {
      label: 'Status',
      value: <span className={`state ${r.status === 'Active' ? 'ok' : 'wait'}`}>{r.status.toLowerCase()}</span>,
    },
    { label: 'Logins holding it', value: String(held(r)) },
    { label: 'Description', value: r.description, full: true },
  ];

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Roles</div>
          <div className="v">{visible.length}</div>
          <div className="s">of {rows.length} on file</div>
        </div>
        <div className="fig green">
          <div className="k">Active</div>
          <div className="v">{activeCount}</div>
          <div className="s">usable in security checks</div>
        </div>
        <div className="fig">
          <div className="k">In use</div>
          <div className="v">{usedCount}</div>
          <div className="s">held by at least one login</div>
        </div>
        <div className={`fig${missing.length ? ' amber' : ''}`}>
          <div className="k">Standard missing</div>
          <div className="v">{missing.length}</div>
          <div className="s">of the {SUGGESTED.length} the ERP expects</div>
        </div>
      </div>

      {missing.length > 0 && (
        <div className="notice">
          <div style={{ marginBottom: 10 }}>
            <b>{missing.length} standard role{missing.length === 1 ? '' : 's'} not created yet.</b>{' '}
            Security checks reference these names, so anything they guard stays closed until the role exists.
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {missing.map(name => (
              <button key={name} type="button" className="btn btn-ghost"
                      style={{ padding: '6px 12px' }} onClick={() => quickAdd(name)}>
                ＋ {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <form className="modal-panel form-modal" onSubmit={save} role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>{editingId ? 'Edit role' : 'Add role'}</h3>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="f-input">
                  <label>Role name *</label>
                  <input
                    required
                    value={form.roleName}
                    onChange={e => setForm(f => ({ ...f, roleName: e.target.value.toUpperCase().replace(/\s+/g, '_') }))}
                    placeholder="e.g. SALES_OFFICER"
                  />
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                    Uppercase with underscores. Used in security checks.
                  </span>
                </div>
                <div className="f-input">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>
                <div className="f-input full">
                  <label>Description</label>
                  <input value={form.description}
                         onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create role'}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>Roles</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv('roles', CSV, visible)}
              disabled={!visible.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>
              ＋ Add role
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="sys-role-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="sys-role-q"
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
            <label htmlFor="sys-role-status">Status</label>
            <select id="sys-role-status" className="tbar-select"
                    value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All statuses ({rows.length})</option>
              <option value="Active">Active ({activeCount})</option>
              <option value="Inactive">Inactive ({rows.length - activeCount})</option>
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="sys-role-usage">Usage</label>
            <select id="sys-role-usage" className="tbar-select"
                    value={usage} onChange={e => setUsage(e.target.value as '' | 'USED' | 'UNUSED')}>
              <option value="">Used or not ({rows.length})</option>
              <option value="USED">In use ({usedCount})</option>
              <option value="UNUSED">Nobody holds it ({rows.length - usedCount})</option>
            </select>
          </div>
        </div>


        <table>
          <thead>
            <tr><th>Role</th><th>Description</th><th>Logins</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0
                    ? 'No roles yet — use the quick-add buttons above.'
                    : 'No role matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(r => (
              <tr key={r.id} className="dbl" onDoubleClick={() => setDetails(r)}>
                <td><b className="mono">{r.roleName}</b></td>
                <td>{r.description || <span className="muted">—</span>}</td>
                <td style={{ fontWeight: 700 }}>{held(r)}</td>
                <td>
                  <span className={`state ${r.status === 'Active' ? 'ok' : 'wait'}`}>
                    {r.status.toLowerCase()}
                  </span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }}
                          onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={details.roleName}
          subtitle={`${held(details)} login${held(details) === 1 ? '' : 's'} hold this role`}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <button type="button" className="btn btn-primary"
                    onClick={() => { const r = details; setDetails(null); startEdit(r); }}>
              Edit role
            </button>
          }
        >
          {holderList(details).length > 0 && (
            <>
              <h4 style={{ margin: '16px 0 8px', fontSize: 13 }}>Logins with this role</h4>
              <table>
                <thead><tr><th>Username</th><th>Employee</th></tr></thead>
                <tbody>
                  {holderList(details).map(u => (
                    <tr key={u.id}>
                      <td><b className="mono">{u.username}</b></td>
                      <td>{u.employeeName ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </DetailsModal>
      )}
    </>
  );
}
