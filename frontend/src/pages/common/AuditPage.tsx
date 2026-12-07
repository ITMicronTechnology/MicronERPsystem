import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import {
  AuditAction, AuditLog, AuditSummaryResponse, actionLabel, auditBadge, statusColor,
} from '../../api/auditTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';

/**
 * "User activity" — who logged in and when, and what each user changed.
 *
 * One page shared by three consoles. Admin and System Admin mount it without
 * props and see everyone; the IT Admin console passes department="IT" so that
 * role only ever sees its own department's users — the backend applies the
 * same filter, the prop just tells it which team to show.
 *
 * Rows arrive newest first from /api/admin/audit. The filter row splits them
 * by action (create / update / delete / login), the export writes exactly the
 * rows on screen, and double-clicking a row opens the whole entry in a pop-up.
 */

interface Props {
  /** Narrow the trail to one department, e.g. "IT". Omit to show everyone. */
  department?: string;
  /** Card heading. Defaults to "User activity". */
  title?: string;
}

/** LOGIN_FAILED folds under "Login" — the row itself says which it was. */
type ActionFilter = 'ALL' | 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN';

const FILTERS: { key: ActionFilter; label: string }[] = [
  { key: 'ALL',    label: 'All' },
  { key: 'CREATE', label: 'Create' },
  { key: 'UPDATE', label: 'Update' },
  { key: 'DELETE', label: 'Delete' },
  { key: 'LOGIN',  label: 'Login' },
];

const inFilter = (a: AuditAction, f: ActionFilter) =>
  f === 'ALL' ? true
    : f === 'LOGIN' ? (a === 'LOGIN' || a === 'LOGIN_FAILED')
    : a === f;

export default function AuditPage({ department, title }: Props) {
  const [data, setData] = useState<AuditSummaryResponse | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<ActionFilter>('ALL');
  const [details, setDetails] = useState<AuditLog | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [moduleF, setModuleF] = useState('');
  const [userF, setUserF] = useState('');
  const [roleF, setRoleF] = useState('');
  const [resultF, setResultF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const load = (search = q) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (department) params.set('department', department);
    const qs = params.toString();
    setLoading(true);
    return get<AuditSummaryResponse>(`/api/admin/audit${qs ? `?${qs}` : ''}`)
      .then(setData)
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(''); /* eslint-disable-next-line */ }, [department]);

  const entries = data?.entries ?? [];

  const counts = useMemo(() => {
    const c: Record<ActionFilter, number> = { ALL: entries.length, CREATE: 0, UPDATE: 0, DELETE: 0, LOGIN: 0 };
    for (const e of entries) {
      if (e.action === 'CREATE') c.CREATE++;
      else if (e.action === 'UPDATE') c.UPDATE++;
      else if (e.action === 'DELETE') c.DELETE++;
      else c.LOGIN++;
    }
    return c;
  }, [entries]);

  const uniq = (vals: (string | null | undefined)[]) =>
    [...new Set(vals.map(v => (v ?? '').trim()).filter(Boolean))].sort();
  const modules = useMemo(() => uniq(entries.map(e => e.module)), [entries]);
  const users = useMemo(() => uniq(entries.map(e => e.username)), [entries]);
  const roles = useMemo(() => uniq(entries.map(e => e.roleName)), [entries]);

  const visibleRows = useMemo(
    () => entries.filter(e => {
      if (!inFilter(e.action, filter)) return false;
      if (moduleF && (e.module ?? '') !== moduleF) return false;
      if (userF && e.username !== userF) return false;
      if (roleF && (e.roleName ?? '') !== roleF) return false;
      const code = e.statusCode ?? 0;
      if (resultF === 'ok' && !(code >= 200 && code < 400) && e.action !== 'LOGIN') return false;
      if (resultF === 'fail' && !(code >= 400 || e.action === 'LOGIN_FAILED')) return false;
      const d = (e.at ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return true;
    }),
    [entries, filter, moduleF, userF, roleF, resultF, fromDate, toDate]
  );
  const activeFilters = [moduleF, userF, roleF, resultF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setModuleF(''); setUserF(''); setRoleF(''); setResultF(''); setFromDate(''); setToDate(''); };

  const doExport = () => exportCsv<AuditLog>('user-activity', [
    { header: 'When',      value: e => csvDateTime(e.at) },
    { header: 'User',      value: e => e.username },
    { header: 'Full Name', value: e => e.fullName ?? '' },
    { header: 'Role',      value: e => e.roleName ?? '' },
    { header: 'Department', value: e => e.department ?? '' },
    { header: 'Action',    value: e => actionLabel(e.action) },
    { header: 'Module',    value: e => e.module ?? '' },
    { header: 'Method',    value: e => e.httpMethod ?? '' },
    { header: 'Path',      value: e => e.path ?? '' },
    { header: 'Status',    value: e => e.statusCode ?? '' },
    { header: 'Details',   value: e => e.details ?? '' },
    { header: 'IP',        value: e => e.ipAddress ?? '' },
  ], visibleRows);

  const detailRows = (e: AuditLog): DetailRow[] => [
    { label: 'When', value: csvDateTime(e.at) },
    { label: 'Action', value: <span className={auditBadge(e.action)}>{actionLabel(e.action)}</span> },
    { label: 'User', value: e.username },
    { label: 'Full name', value: e.fullName },
    { label: 'Role', value: e.roleName },
    { label: 'Department', value: e.department },
    { label: 'Module', value: e.module },
    { label: 'Method', value: e.httpMethod },
    {
      label: 'Status',
      value: (
        <span className="mono" style={{ color: statusColor(e.statusCode), fontWeight: 700 }}>
          {e.statusCode ?? '—'}
        </span>
      ),
    },
    { label: 'IP address', value: e.ipAddress },
    { label: 'Path', value: e.path, full: true },
    { label: 'Details', value: e.details, full: true },
  ];

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Total logins</div>
          <div className="v">{data.totalLogins}</div>
          <div className="s">{department ? `${department} department` : 'Everyone'}</div>
        </div>
        <div className="fig green">
          <div className="k">Logins today</div>
          <div className="v">{data.loginsToday}</div>
          <div className="s">Since midnight</div>
        </div>
        <div className={`fig ${data.failedLoginsThisMonth > 0 ? 'red' : 'green'}`}>
          <div className="k">Failed logins this month</div>
          <div className="v">{data.failedLoginsThisMonth}</div>
          <div className="s">Wrong password or unknown user</div>
        </div>
        <div className="fig amber">
          <div className="k">Changes this month</div>
          <div className="v">{data.changesThisMonth}</div>
          <div className="s">Created, updated or deleted</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>{title ?? 'User activity'}</h2>
            <p className="q-sub">
              {visibleRows.length === entries.length ? `${entries.length} entries` : `Showing ${visibleRows.length} of ${entries.length}`}
              {department ? ` · ${department} department only` : ''} · Double-click a row to see full details
            </p>
          </div>
          <div className="head-tools">
            <input type="search" className="q-search" value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') load(q); }}
              placeholder="Search user, module or change — press Enter" aria-label="Search activity" />
            <button type="button" className="btn btn-ghost" onClick={() => load(q)} disabled={loading}>
              {loading ? 'Searching…' : 'Search'}
            </button>
            {q && <button type="button" className="btn btn-ghost" onClick={() => { setQ(''); load(''); }}>Clear</button>}
            <button type="button" className="btn btn-export" onClick={doExport} disabled={visibleRows.length === 0}>Download Excel</button>
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        <div className="au-actions">
          <div className="seg-filter">
            {FILTERS.map(f => (
              <button key={f.key} type="button" className={filter === f.key ? 'on' : ''}
                      onClick={() => setFilter(f.key)}>
                {f.label} ({counts[f.key]})
              </button>
            ))}
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="au-module">Module</label>
              <select id="au-module" className="tbar-select" value={moduleF} onChange={e => setModuleF(e.target.value)}>
                <option value="">All modules</option>
                {modules.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="au-user">User</label>
              <select id="au-user" className="tbar-select" value={userF} onChange={e => setUserF(e.target.value)}>
                <option value="">Everyone</option>
                {users.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="au-role">Role</label>
              <select id="au-role" className="tbar-select" value={roleF} onChange={e => setRoleF(e.target.value)}>
                <option value="">All roles</option>
                {roles.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="au-result">Result</label>
              <select id="au-result" className="tbar-select" value={resultF} onChange={e => setResultF(e.target.value)}>
                <option value="">Any</option>
                <option value="ok">Succeeded</option>
                <option value="fail">Failed</option>
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="au-from">From</label>
              <input id="au-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="au-to">To</label>
              <input id="au-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
          <table className="dtable">
            <thead>
              <tr>
                <th>When</th><th>User</th><th>Action</th><th>Module</th><th>What changed</th>
                <th style={{ textAlign: 'right' }}>Status</th><th>IP</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    {entries.length === 0 ? 'Nothing recorded yet.' : 'No entries match this action, search or filter.'}
                  </td>
                </tr>
              )}
              {visibleRows.map(e => (
                <tr key={e.id} className="row-click" onDoubleClick={() => setDetails(e)}>
                  <td className="q-nowrap">
                    {csvDateTime(e.at)}
                  </td>
                  <td>
                    <b>{e.fullName ?? e.username}</b>
                    <div className="q-meta">{[e.username, e.roleName, e.department].filter(Boolean).join(' · ')}</div>
                  </td>
                  <td><span className={auditBadge(e.action)}>{actionLabel(e.action)}</span></td>
                  <td>{e.module ?? '—'}</td>
                  <td className="au-what">
                    {e.details ?? '—'}
                    {e.httpMethod && <div className="q-meta mono">{e.httpMethod} {e.path ?? ''}</div>}
                  </td>
                  <td className="q-amt mono" style={{ color: statusColor(e.statusCode) }}>{e.statusCode ?? '—'}</td>
                  <td className="mono q-nowrap">{e.ipAddress ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {details && (
        <DetailsModal
          title={`${actionLabel(details.action)} — ${details.fullName ?? details.username}`}
          subtitle={csvDateTime(details.at)}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        />
      )}
    </>
  );
}
