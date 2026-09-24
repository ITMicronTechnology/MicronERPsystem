import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { AdminDashboard, DashboardPeriod, EmployeeStat, JobCard } from '../../api/types';
import { csvDateTime } from '../../lib/csv';

/**
 * Admin dashboard — the whole company at a glance.
 *
 * The figure tiles and the trend are the LIVE register: "12 pending" means 12
 * jobs are open right now, whatever period is selected. Only the per-employee
 * figures follow the period filter, because a person's clear rate only means
 * something over a stated stretch of time.
 *
 * Every chart is drawn from the same payload with plain SVG/CSS — no chart
 * library, nothing to keep in sync with the theme.
 */

const PERIODS: { key: DashboardPeriod; label: string }[] = [
  { key: 'WEEK', label: 'Week' },
  { key: 'MONTH', label: 'Month' },
  { key: 'YEAR', label: 'Year' },
  { key: 'ALL', label: 'All' },
];

const periodLabel = (p: DashboardPeriod) =>
  p === 'WEEK' ? 'This week' : p === 'MONTH' ? 'This month' : p === 'YEAR' ? 'This year' : 'All time';

const statusTone = (s: string) =>
  s === 'COMPLETED' ? 'ok' : s === 'IN_PROGRESS' ? 'busy' : 'wait';

const initials = (name: string) =>
  name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

/** Photo when the employee has one, initials disc when they do not. */
function Avatar({ name, image }: { name: string; image: string | null }) {
  return image
    ? <img className="av" src={image} alt={name} />
    : <span className="av av-fallback">{initials(name)}</span>;
}

/* ---------------------------------------------------------------------------
 * LINE CHART
 * Two series over the same months. Drawn as SVG so the lines stay crisp and
 * the whole thing scales with the card — viewBox coordinates, no fixed px.
 * ------------------------------------------------------------------------- */
function TrendLines({ points }: { points: { month: string; raised: number; completed: number }[] }) {
  const W = 600;
  const H = 200;
  const PAD = { top: 14, right: 12, bottom: 26, left: 34 };

  const peak = Math.max(1, ...points.map(p => Math.max(p.raised, p.completed)));
  /* A round top gridline reads better than one sitting exactly on the peak. */
  const ceiling = Math.max(4, Math.ceil(peak / 4) * 4);

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const x = (i: number) =>
    PAD.left + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / ceiling) * innerH;

  const path = (key: 'raised' | 'completed') =>
    points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join(' ');

  /* Same path closed back along the baseline, for the soft fill underneath. */
  const area = (key: 'raised' | 'completed') =>
    `${path(key)} L ${x(points.length - 1).toFixed(1)} ${(PAD.top + innerH).toFixed(1)} `
    + `L ${x(0).toFixed(1)} ${(PAD.top + innerH).toFixed(1)} Z`;

  const gridlines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg className="lines" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Jobs raised versus completed">
      <defs>
        <linearGradient id="fillRaised" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity=".18" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="fillDone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--green)" stopOpacity=".18" />
          <stop offset="100%" stopColor="var(--green)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {gridlines.map(g => {
        const gy = PAD.top + innerH * g;
        const value = Math.round(ceiling * (1 - g));
        return (
          <g key={g}>
            <line className="grid" x1={PAD.left} y1={gy} x2={W - PAD.right} y2={gy} />
            <text className="axis" x={PAD.left - 8} y={gy + 3.5} textAnchor="end">{value}</text>
          </g>
        );
      })}

      <path d={area('raised')} fill="url(#fillRaised)" />
      <path d={area('completed')} fill="url(#fillDone)" />
      <path className="ln raised" d={path('raised')} />
      <path className="ln done" d={path('completed')} />

      {points.map((p, i) => (
        <g key={p.month}>
          <circle className="pt raised" cx={x(i)} cy={y(p.raised)} r="3.5">
            <title>{`${p.month}: ${p.raised} raised`}</title>
          </circle>
          <circle className="pt done" cx={x(i)} cy={y(p.completed)} r="3.5">
            <title>{`${p.month}: ${p.completed} completed`}</title>
          </circle>
          <text className="axis" x={x(i)} y={H - 8} textAnchor="middle">{p.month}</text>
        </g>
      ))}
    </svg>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [period, setPeriod] = useState<DashboardPeriod>('MONTH');
  const [error, setError] = useState('');

  useEffect(() => {
    get<AdminDashboard>(`/api/admin/dashboard?period=${period}`)
      .then(setData)
      .catch(e => setError(e.message));
  }, [period]);

  /* Busiest first, so the list reads top-down without hunting. */
  const stats = useMemo<EmployeeStat[]>(() => {
    const rows = data?.employeeStats ?? [];
    return [...rows].sort((a, b) => (b.completed + b.pending) - (a.completed + a.pending));
  }, [data]);

  /* One scale for every bar, or the rows would compare nothing. */
  const maxLoad = useMemo(
    () => Math.max(1, ...stats.map(s => s.completed + s.pending)),
    [stats]
  );

  const trend = data?.monthlyGraph ?? [];

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  const shownPeriod = periodLabel(data.period ?? period);
  const completionRate = data.totalJobs === 0
    ? 0
    : Math.round((data.completedJobs / data.totalJobs) * 100);
  const open = data.pendingJobs + data.inProgressJobs;
  /* One list, not two: the recent feed plus any recently CLOSED job that had
   * already scrolled off it, newest raised first. Without the merge a busy
   * week of new jobs would push every completed one out of sight. */
  const recent: JobCard[] = (() => {
    const seen = new Set<number>();
    const merged: JobCard[] = [];
    for (const j of [...(data.recentJobs ?? []), ...(data.recentCompleted ?? [])]) {
      if (seen.has(j.id)) continue;
      seen.add(j.id);
      merged.push(j);
    }
    return merged
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      .slice(0, 12);
  })();

  return (
    <>
      {/* ---- headline figures ---- */}
      <div className="figs">
        <div className="fig">
          <div className="k">Total jobs</div>
          <div className="v">{data.totalJobs}</div>
          <div className="s">{completionRate}% completed</div>
        </div>
        <div className="fig amber">
          <div className="k">Open right now</div>
          <div className="v">{open}</div>
          <div className="s">{data.pendingJobs} pending · {data.inProgressJobs} in progress</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{data.completedJobs}</div>
          <div className="s">All time</div>
        </div>
        <div className="fig">
          <div className="k">Employees</div>
          <div className="v">{data.employees}</div>
          <div className="s">{data.customers} customers</div>
        </div>
        <div className="fig">
          <div className="k">Inventory</div>
          <div className="v">{data.items}</div>
          <div className="s">Items across every store</div>
        </div>
      </div>

      {/* ---- six-month line chart ---- */}
      <div className="card">
        <div className="card-head">
          <h2>Jobs raised vs completed</h2>
          <div className="chart-key">
            <span><i style={{ background: 'var(--accent)' }} />Raised</span>
            <span><i style={{ background: 'var(--green)' }} />Completed</span>
            <span style={{ color: 'var(--muted)' }}>Last 6 months</span>
          </div>
        </div>
        <div className="pad">
          {trend.length === 0
            ? <div className="muted" style={{ fontSize: 12.5 }}>Nothing recorded yet.</div>
            : <TrendLines points={trend} />}
        </div>
      </div>

      {/* ---- employees ---- */}
      <div className="card">
          <div className="card-head">
            <h2>Employees</h2>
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
              <span style={{ marginLeft: 'auto', color: 'var(--muted)' }}>{shownPeriod}</span>
            </div>

            {stats.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No employees on file.</div>
            ) : (
              <div className="people">
                {stats.map(s => {
                  const load = s.completed + s.pending;
                  return (
                    <div className="person" key={s.id}>
                      <Avatar name={s.name} image={s.image} />
                      <div className="who">
                        <b>{s.name}</b>
                        <span>{s.designation ?? s.department ?? '—'}</span>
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

      {/* ---- recent jobs, completed ones included ---- */}
      <div className="card">
          <div className="card-head">
            <h2>Recent jobs</h2>
            <div className="chart-key">
              <span><i style={{ background: 'var(--green)' }} />Completed</span>
              <span><i style={{ background: 'var(--blue)' }} />In progress</span>
              <span><i style={{ background: 'var(--amber)' }} />Pending</span>
            </div>
          </div>
          <div className="pad">
            {recent.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No jobs raised yet.</div>
            ) : (
              <div className="jobs">
                {recent.map(j => (
                  <div className={`jrow ${statusTone(j.status)}`} key={j.id}>
                    <div className="jtop">
                      <span className="jno mono">{j.jobNo}</span>
                      <b className="jcust">{j.customerName}</b>
                      <span className={`state ${statusTone(j.status)}`}>
                        {j.status.replace('_', ' ').toLowerCase()}
                      </span>
                    </div>
                    <div className="jmeta">
                      <span><i>Officer</i>{j.assignedToName ?? 'Unassigned'}</span>
                      <span><i>Product</i>{[j.productType, j.productName].filter(Boolean).join(' ') || '—'}</span>
                      <span><i>Serial</i><em className="mono">{j.serial || '—'}</em></span>
                      <span><i>Raised</i>{csvDateTime(j.createdAt) || '—'}</span>
                    </div>
                    {j.reportedIssue && <div className="jissue">{j.reportedIssue}</div>}
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    </>
  );
}
