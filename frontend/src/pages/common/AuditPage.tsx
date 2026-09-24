import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import {
  AuditAction, AuditLog, AuditSummaryResponse, actionLabel, auditBadge, statusColor,
} from '../../api/auditTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcDownload, IcSearch } from '../../components/icons';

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

  const visibleRows = useMemo(
    () => entries.filter(e => inFilter(e.action, filter)),
    [entries, filter]
  );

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
      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Total logins</div>
          <div className="kpi-value">{data.totalLogins}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>
            {department ? `${department} department` : 'Everyone'}
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Logins today</div>
          <div className="kpi-value" style={{ color: 'var(--green)' }}>{data.loginsToday}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Since midnight</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Failed logins this month</div>
          <div className="kpi-value" style={{ color: data.failedLoginsThisMonth > 0 ? 'var(--red)' : 'var(--green)' }}>
            {data.failedLoginsThisMonth}
          </div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Wrong password or unknown user</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Changes this month</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>{data.changesThisMonth}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Created, updated or deleted</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-head">
          <h2>{title ?? 'User activity'}</h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {department && <span className="chip">{department} department only</span>}
            <span className="chip">{visibleRows.length} of {entries.length} entries</span>
          </div>
        </div>

        <div className="tbar" style={{ padding: '12px 20px 0' }}>
          <div className="seg-filter">
            {FILTERS.map(f => (
              <button key={f.key} type="button" className={filter === f.key ? 'on' : ''}
                      onClick={() => setFilter(f.key)}>
                {f.label} ({counts[f.key]})
              </button>
            ))}
          </div>
          <div className="searchbox grow">
            <span className="ico"><IcSearch /></span>
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') load(q); }}
              placeholder="Search..."
            />
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => load(q)} disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
          {q && <button type="button" className="btn btn-ghost" onClick={() => { setQ(''); load(''); }}>Clear</button>}
          <button type="button" className="btn btn-export"
                  onClick={doExport} disabled={visibleRows.length === 0}>
            <IcDownload width={16} height={16} /> Download Excel
          </button>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a row to see full details.
        </div>

        <table className="dtable">
          <thead>
            <tr>
              <th>Date &amp; time</th><th>User</th><th>Role</th><th>Department</th>
              <th>Action</th><th>Module</th><th>What changed</th><th>Status</th><th>IP</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={9} className="empty">
                  {entries.length === 0
                    ? 'Nothing recorded for this filter yet.'
                    : 'No entries for this action.'}
                </td>
              </tr>
            )}
            {visibleRows.map(e => (
              <tr key={e.id} className="dbl" onDoubleClick={() => setDetails(e)}>
                <td className="mono" style={{ whiteSpace: 'nowrap' }}>{csvDateTime(e.at)}</td>
                <td>
                  <b>{e.fullName ?? e.username}</b>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{e.username}</div>
                </td>
                <td>{e.roleName ?? '—'}</td>
                <td>{e.department ?? '—'}</td>
                <td><span className={auditBadge(e.action)}>{actionLabel(e.action)}</span></td>
                <td>{e.module ?? '—'}</td>
                <td style={{ maxWidth: 280 }}>
                  {e.details ?? '—'}
                  <div className="mono" style={{ fontSize: 11, color: 'var(--faint)' }}>
                    {e.httpMethod ? `${e.httpMethod} ${e.path ?? ''}` : ''}
                  </div>
                </td>
                <td className="mono" style={{ color: statusColor(e.statusCode), fontWeight: 700 }}>
                  {e.statusCode ?? '—'}
                </td>
                <td className="mono">{e.ipAddress ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
