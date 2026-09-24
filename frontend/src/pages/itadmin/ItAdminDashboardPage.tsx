import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { AdminDashboard, DashboardPeriod, EmployeeStat } from '../../api/types';
import { dateTime } from '../../api/itTypes';

/**
 * IT Admin dashboard — the slice of the admin console that runs the IT
 * department: how the job queue is doing, how each IT officer is performing
 * this month, and the jobs that came in most recently.
 *
 * Reads /api/admin/dashboard, which SecurityConfig opens to IT_ADMIN alongside
 * ADMIN and SYSTEM_ADMIN. That endpoint serves the whole company, so the
 * employee list is narrowed to IT here — the full admin console still sees
 * everyone from the same payload. Navigation lives in the sidebar, so the page
 * itself is only the numbers, the chart and the two tables.
 */

const IT_DEPARTMENT = 'IT';

/* The window the per-officer figures cover. Completions count by when they
 * were closed, open jobs by when they were raised, so both sides of an
 * officer's clear rate describe the same stretch of time. */
const PERIODS: { key: DashboardPeriod; label: string }[] = [
  { key: 'WEEK', label: 'Week' },
  { key: 'MONTH', label: 'Month' },
  { key: 'YEAR', label: 'Year' },
  { key: 'ALL', label: 'All' },
];

const periodLabel = (p: DashboardPeriod) =>
  p === 'WEEK' ? 'This week' : p === 'MONTH' ? 'This month' : p === 'YEAR' ? 'This year' : 'All time';

/** Same rule the audit trail uses: an exact, case-insensitive department name. */
const isItEmployee = (s: EmployeeStat) =>
  (s.department ?? '').trim().toLowerCase() === IT_DEPARTMENT.toLowerCase();

export default function ItAdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [period, setPeriod] = useState<DashboardPeriod>('MONTH');
  const [error, setError] = useState('');

  useEffect(() => {
    get<AdminDashboard>(`/api/admin/dashboard?period=${period}`)
      .then(setData)
      .catch(e => setError((e as Error).message));
  }, [period]);

  /* Busiest officers first, so the chart reads top-down without hunting. */
  const itStats = useMemo(() => {
    const rows = (data?.employeeStats ?? []).filter(isItEmployee);
    return [...rows].sort(
      (a, b) => (b.completed + b.pending) - (a.completed + a.pending),
    );
  }, [data]);

  /* One scale for every bar — otherwise each officer's row would be drawn
   * against its own maximum and the chart would compare nothing. */
  const maxLoad = useMemo(
    () => Math.max(1, ...itStats.map(s => s.completed + s.pending)),
    [itStats],
  );

  const team = useMemo(() => ({
    completed: itStats.reduce((n, s) => n + s.completed, 0),
    pending: itStats.reduce((n, s) => n + s.pending, 0),
  }), [itStats]);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  const shownPeriod = periodLabel(data.period ?? period);

  const completionRate = data.totalJobs > 0
    ? Math.round((data.completedJobs / data.totalJobs) * 100)
    : 0;

  const teamTotal = team.completed + team.pending;
  const teamRate = teamTotal === 0 ? 0 : Math.round((team.completed / teamTotal) * 100);

  return (
    <>
      <div className="kpis kpis-5">
        <div className="kpi">
          <div className="kpi-label">Total jobs</div>
          <div className="kpi-value">{data.totalJobs}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{completionRate}% completed</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Pending</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>{data.pendingJobs}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">In progress</div>
          <div className="kpi-value" style={{ color: 'var(--blue)' }}>{data.inProgressJobs}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Completed</div>
          <div className="kpi-value" style={{ color: 'var(--green)' }}>{data.completedJobs}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">IT officers</div>
          <div className="kpi-value">{itStats.length}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{teamRate}% cleared · {shownPeriod.toLowerCase()}</div>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-head">
            <h2>IT employee performance</h2>
            <div className="seg-filter">
              {PERIODS.map(p => (
                <button key={p.key} type="button" className={period === p.key ? 'on' : ''}
                  onClick={() => setPeriod(p.key)}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pad">
            <div className="perf-legend">
              <span><i className="sw" style={{ background: 'var(--green)' }} />Completed {team.completed}</span>
              <span><i className="sw" style={{ background: 'var(--amber)' }} />Pending {team.pending}</span>
              <span style={{ marginLeft: 'auto' }}>{shownPeriod}</span>
            </div>

            {itStats.length === 0 && (
              <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>No IT activity in this period.</div>
            )}

            <div className="perf-chart">
              {itStats.map(s => {
                const load = s.completed + s.pending;
                return (
                  <div key={s.id} className="perf-row">
                    <div className="perf-name">
                      <b>{s.name}</b>
                      <span>{s.designation ?? '—'}</span>
                    </div>
                    <div className="perf-bar" title={`${s.completed} completed · ${s.pending} pending`}>
                      <span className="seg done"
                        style={{ width: `${(s.completed / maxLoad) * 100}%` }} />
                      <span className="seg open"
                        style={{ width: `${(s.pending / maxLoad) * 100}%` }} />
                    </div>
                    <div className="perf-num">
                      <b style={{ color: 'var(--green)' }}>{s.completed}</b>
                      <span style={{ color: s.pending > 0 ? 'var(--amber)' : 'var(--muted)' }}>{s.pending}</span>
                      <em>{load === 0 ? '—' : `${Math.round((s.completed / load) * 100)}%`}</em>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Recent jobs</h2>
            <span className="chip">Latest {data.recentJobs.length}</span>
          </div>
          <table>
            <thead>
              <tr><th>Job No</th><th>Customer</th><th>Assigned to</th><th>Status</th><th>Created</th></tr>
            </thead>
            <tbody>
              {data.recentJobs.length === 0 && (
                <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No jobs raised yet.</td></tr>
              )}
              {data.recentJobs.map(j => (
                <tr key={j.id}>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</td>
                  <td>
                    <b>{j.customerName}</b>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{j.company ?? ''}</div>
                  </td>
                  <td>{j.assignedToName ?? <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                  <td><span className={`badge b-${j.status}`}>{j.status.replace('_', ' ').toLowerCase()}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{dateTime(j.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
