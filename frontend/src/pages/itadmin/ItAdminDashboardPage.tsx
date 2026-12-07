import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { AdminDashboard, DashboardPeriod, EmployeeStat, JobCard } from '../../api/types';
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
  const open = data.pendingJobs + data.inProgressJobs;
  const pct = (n: number) => (data.totalJobs ? (n / data.totalJobs) * 100 : 0);
  const trend = data.monthlyGraph ?? [];
  const peak = Math.max(1, ...trend.map(p => Math.max(p.raised, p.completed)));

  /* Recent feed plus recently closed jobs that already scrolled off it. */
  const recent: JobCard[] = (() => {
    const seen = new Set<number>();
    const out: JobCard[] = [];
    for (const j of [...(data.recentJobs ?? []), ...(data.recentCompleted ?? [])]) {
      if (seen.has(j.id)) continue;
      seen.add(j.id); out.push(j);
    }
    return out.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')).slice(0, 10);
  })();
  const tone = (st: string) => (st === 'COMPLETED' ? 'ok' : st === 'IN_PROGRESS' ? 'busy' : 'wait');
  const initials = (n: string) => n.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

  return (
    <>
      <div className="figs">
        <div className="fig">
          <div className="k">Total jobs</div>
          <div className="v">{data.totalJobs}</div>
          <div className="s">{completionRate}% completed</div>
        </div>
        <div className="fig amber">
          <div className="k">Pending</div>
          <div className="v">{data.pendingJobs}</div>
          <div className="s">Waiting to be picked up</div>
        </div>
        <div className="fig">
          <div className="k">In progress</div>
          <div className="v">{data.inProgressJobs}</div>
          <div className="s">Being worked on now</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{data.completedJobs}</div>
          <div className="s">All time</div>
        </div>
        <div className="fig">
          <div className="k">IT officers</div>
          <div className="v">{itStats.length}</div>
          <div className="s">{teamRate}% cleared · {shownPeriod.toLowerCase()}</div>
        </div>
      </div>

      {/* ---- queue health + six-month trend ---- */}
      <div className="ia-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Job queue</h2>
              <p className="q-sub">{open} open right now · live, not affected by the period</p>
            </div>
          </div>
          <div className="pad">
            <div className="sd-health" title={`${data.completedJobs} completed · ${data.inProgressJobs} in progress · ${data.pendingJobs} pending`}>
              <span className="ok" style={{ width: `${pct(data.completedJobs)}%` }} />
              <span className="ia-busy" style={{ width: `${pct(data.inProgressJobs)}%` }} />
              <span className="low" style={{ width: `${pct(data.pendingJobs)}%` }} />
            </div>
            <div className="sd-legend">
              <div><i className="ok" />Completed<b>{data.completedJobs}</b><em>{Math.round(pct(data.completedJobs))}%</em></div>
              <div><i className="ia-busy" />In progress<b>{data.inProgressJobs}</b><em>{Math.round(pct(data.inProgressJobs))}%</em></div>
              <div><i className="low" />Pending<b>{data.pendingJobs}</b><em>{Math.round(pct(data.pendingJobs))}%</em></div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Jobs raised vs completed</h2>
              <p className="q-sub">Last 6 months</p>
            </div>
            <div className="chart-key">
              <span><i style={{ background: 'var(--accent)' }} />Raised</span>
              <span><i style={{ background: 'var(--green)' }} />Completed</span>
            </div>
          </div>
          <div className="pad">
            {trend.length === 0 ? <div className="muted" style={{ fontSize: 12.5 }}>Nothing recorded yet.</div> : (
              <div className="ia-bars">
                {trend.map(p => (
                  <div className="ia-col" key={p.month} title={`${p.month}: ${p.raised} raised · ${p.completed} completed`}>
                    <div className="ia-pair">
                      <span className="r" style={{ height: `${(p.raised / peak) * 100}%` }} />
                      <span className="c" style={{ height: `${(p.completed / peak) * 100}%` }} />
                    </div>
                    <b>{p.raised}<em>/{p.completed}</em></b>
                    <span>{p.month}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* ---- IT officers ---- */}
        <div className="card">
          <div className="card-head">
            <div>
              <h2>IT officers</h2>
              <p className="q-sub">{team.completed} completed · {team.pending} pending · {shownPeriod.toLowerCase()}</p>
            </div>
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
            <div className="chart-key" style={{ marginBottom: 12 }}>
              <span><i style={{ background: 'var(--green)' }} />Completed</span>
              <span><i style={{ background: 'var(--amber)' }} />Pending</span>
            </div>
            {itStats.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No IT activity in this period.</div>
            ) : (
              <div className="people">
                {itStats.map(s => {
                  const load = s.completed + s.pending;
                  return (
                    <div className="person" key={s.id}>
                      {s.image
                        ? <img className="av" src={s.image} alt={s.name} />
                        : <span className="av av-fallback">{initials(s.name)}</span>}
                      <div className="who">
                        <b>{s.name}</b>
                        <span>{s.designation ?? '—'} · {s.completed} done · {s.pending} open</span>
                      </div>
                      <div className="track" title={`${s.completed} completed · ${s.pending} pending`}>
                        <span className="fill done" style={{ width: `${(s.completed / maxLoad) * 100}%` }} />
                        <span className="fill open" style={{ width: `${(s.pending / maxLoad) * 100}%` }} />
                      </div>
                      <span className="score">
                        {load === 0 ? <em className="idle">no jobs</em> : `${Math.round((s.completed / load) * 100)}%`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ---- recent jobs ---- */}
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Recent jobs</h2>
              <p className="q-sub">Newest first, recently closed included</p>
            </div>
            <div className="chart-key">
              <span><i style={{ background: 'var(--green)' }} />Done</span>
              <span><i style={{ background: 'var(--blue)' }} />In progress</span>
              <span><i style={{ background: 'var(--amber)' }} />Pending</span>
            </div>
          </div>
          <div className="pad">
            {recent.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No jobs raised yet.</div>
            ) : (
              <div className="jobs ia-jobs">
                {recent.map(j => (
                  <div className={`jrow ${tone(j.status)}`} key={j.id}>
                    <div className="jtop">
                      <span className="jno mono">{j.jobNo}</span>
                      <b className="jcust">{j.customerName}</b>
                      <span className={`state ${tone(j.status)}`}>{j.status.replace('_', ' ').toLowerCase()}</span>
                    </div>
                    <div className="jmeta">
                      <span><i>Officer</i>{j.assignedToName ?? 'Unassigned'}</span>
                      <span><i>Product</i>{[j.productType, j.productName].filter(Boolean).join(' ') || '—'}</span>
                      <span><i>Raised</i>{dateTime(j.createdAt)}</span>
                      <span><i>Waiting</i>{j.status === 'COMPLETED' ? '—' : `${j.hoursOpen}h`}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
