<<<<<<< HEAD
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { get } from "../../api/client";
import { ADMIN_JOBS_URL, ProcurementJob, jobTypeLabel } from "../../api/procurementJobTypes";
import { AdminDeliveryJob } from "../../api/itTypes";
import {
  AdminDashboard,
  DashboardPeriod,
  DeptJobSummary,
  EmployeeStat,
  JobCard,
} from "../../api/types";
import { csvDateTime } from "../../lib/csv";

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
  { key: "WEEK", label: "Week" },
  { key: "MONTH", label: "Month" },
  { key: "YEAR", label: "Year" },
  { key: "ALL", label: "All" },
];

const periodLabel = (p: DashboardPeriod) =>
  p === "WEEK"
    ? "This week"
    : p === "MONTH"
      ? "This month"
      : p === "YEAR"
        ? "This year"
        : "All time";

const statusTone = (s: string) =>
  s === "COMPLETED"
    ? "ok"
    : s === "IN_PROGRESS"
      ? "busy"
      : s === "REJECTED"
        ? "bad"
        : "wait";

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** Photo when the employee has one, initials disc when they do not. */
function Avatar({ name, image }: { name: string; image: string | null }) {
  return image ? (
    <img className="av" src={image} alt={name} />
  ) : (
    <span className="av av-fallback">{initials(name)}</span>
  );
}

/* ---------------------------------------------------------------------------
 * LINE CHART
 * Two series over the same months. Drawn as SVG so the lines stay crisp and
 * the whole thing scales with the card — viewBox coordinates, no fixed px.
 * ------------------------------------------------------------------------- */
export function TrendLines({
  points,
}: {
  points: { month: string; raised: number; completed: number }[];
}) {
  const W = 600;
  const H = 200;
  const PAD = { top: 14, right: 12, bottom: 26, left: 34 };

  const peak = Math.max(
    1,
    ...points.map((p) => Math.max(p.raised, p.completed)),
  );
  /* A round top gridline reads better than one sitting exactly on the peak. */
  const ceiling = Math.max(4, Math.ceil(peak / 4) * 4);

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const x = (i: number) =>
    PAD.left +
    (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / ceiling) * innerH;

  const path = (key: "raised" | "completed") =>
    points
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`,
      )
      .join(" ");

  /* Same path closed back along the baseline, for the soft fill underneath. */
  const area = (key: "raised" | "completed") =>
    `${path(key)} L ${x(points.length - 1).toFixed(1)} ${(PAD.top + innerH).toFixed(1)} ` +
    `L ${x(0).toFixed(1)} ${(PAD.top + innerH).toFixed(1)} Z`;

  const gridlines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg
      className="lines"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Jobs raised versus completed"
    >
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

      {gridlines.map((g) => {
        const gy = PAD.top + innerH * g;
        const value = Math.round(ceiling * (1 - g));
        return (
          <g key={g}>
            <line
              className="grid"
              x1={PAD.left}
              y1={gy}
              x2={W - PAD.right}
              y2={gy}
            />
            <text
              className="axis"
              x={PAD.left - 8}
              y={gy + 3.5}
              textAnchor="end"
            >
              {value}
            </text>
          </g>
        );
      })}

      <path d={area("raised")} fill="url(#fillRaised)" />
      <path d={area("completed")} fill="url(#fillDone)" />
      <path className="ln raised" d={path("raised")} />
      <path className="ln done" d={path("completed")} />

      {points.map((p, i) => (
        <g key={p.month}>
          <circle className="pt raised" cx={x(i)} cy={y(p.raised)} r="3.5">
            <title>{`${p.month}: ${p.raised} raised`}</title>
          </circle>
          <circle className="pt done" cx={x(i)} cy={y(p.completed)} r="3.5">
            <title>{`${p.month}: ${p.completed} completed`}</title>
          </circle>
          <text className="axis" x={x(i)} y={H - 8} textAnchor="middle">
            {p.month}
          </text>
        </g>
      ))}
    </svg>
  );
}

type Dept = 'IT' | 'LOGISTICS' | 'PROCUREMENT';
const DEPT_LABEL: Record<Dept, string> = { IT: 'IT', LOGISTICS: 'Logistics', PROCUREMENT: 'Procurement' };

/** One row of the combined recent-jobs feed, whatever department it came from. */
type FeedItem = {
  key: string; dept: Dept; jobNo: string; title: string; status: string; createdAt: string;
  meta: { label: string; value: string; mono?: boolean }[];
  note: string | null;
};

const shortDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('en-GB') : '—');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Same windows as the server's ReportPeriod: week from Monday, month from the 1st, year from 1 Jan. */
const periodStart = (p: DashboardPeriod): Date | null => {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (p === 'WEEK') { const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return d; }
  if (p === 'MONTH') { d.setDate(1); return d; }
  if (p === 'YEAR') { d.setMonth(0, 1); return d; }
  return null;
};

/** Live counts for a department's queue, straight from its job list. */
function summarise<T>(rows: T[], f: {
  status: (r: T) => string; assigned: (r: T) => boolean; late: (r: T) => boolean; draft: (r: T) => boolean;
}): DeptJobSummary {
  const s: DeptJobSummary = { total: rows.length, pending: 0, inProgress: 0, completed: 0, rejected: 0, overdue: 0, unassigned: 0, drafts: 0 };
  for (const r of rows) {
    const st = f.status(r);
    const open = st === 'PENDING' || st === 'IN_PROGRESS';
    if (st === 'PENDING') s.pending++;
    else if (st === 'IN_PROGRESS') s.inProgress++;
    else if (st === 'COMPLETED') s.completed++;
    else if (st === 'REJECTED') s.rejected++;
    if (open && f.late(r)) s.overdue++;
    if (open && !f.assigned(r)) s.unassigned++;
    if (open && f.draft(r)) s.drafts++;
  }
  return s;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [prJobs, setPrJobs] = useState<ProcurementJob[]>([]);
  const [dlJobs, setDlJobs] = useState<AdminDeliveryJob[]>([]);
  const [period, setPeriod] = useState<DashboardPeriod>('MONTH');
  const [feedDept, setFeedDept] = useState<'ALL' | Dept>('ALL');
  const [error, setError] = useState('');
  const nav = useNavigate();

  useEffect(() => {
    get<AdminDashboard>(`/api/admin/dashboard?period=${period}`)
      .then(setData)
      .catch(e => setError(e.message));
  }, [period]);

  /* Procurement and delivery jobs are read from their own lists, so a job an
     officer just completed shows here straight away. */
  useEffect(() => {
    get<ProcurementJob[]>(ADMIN_JOBS_URL).then(setPrJobs).catch(() => setPrJobs([]));
    get<AdminDeliveryJob[]>('/api/admin/delivery-jobs').then(setDlJobs).catch(() => setDlJobs([]));
  }, []);

  const pr = useMemo(() => summarise(prJobs, {
    status: j => j.status, assigned: j => j.assignedToId != null, late: j => j.overdue, draft: j => j.draft,
  }), [prJobs]);
  const dl = useMemo(() => {
    const today = todayIso();
    return summarise(dlJobs, {
      status: j => j.status, assigned: j => j.deliveryOfficerId != null,
      late: j => !!j.expectedDeliveryDate && j.expectedDeliveryDate < today, draft: j => j.draft,
    });
  }, [dlJobs]);

  /* IT, logistics and procurement jobs on one bar per person, over the selected
     period (completed by when they closed, open by when they were raised). */
  const stats = useMemo<EmployeeStat[]>(() => {
    const from = periodStart(period);
    const inWindow = (iso: string | null | undefined) => !from || (!!iso && new Date(iso) >= from);
    const extra = new Map<number, { done: number; open: number }>();
    const bump = (id: number | null, status: string, completedAt: string | null, createdAt: string) => {
      if (id == null) return;
      const e = extra.get(id) ?? { done: 0, open: 0 };
      if (status === 'COMPLETED') { if (inWindow(completedAt)) e.done++; }
      else if (status !== 'REJECTED') { if (inWindow(createdAt)) e.open++; }
      extra.set(id, e);
    };
    prJobs.forEach(j => bump(j.assignedToId, j.status, j.completedAt, j.createdAt));
    dlJobs.forEach(j => bump(j.deliveryOfficerId, j.status, j.completedAt, j.createdAt));

    const rows = (data?.employeeStats ?? []).map(s => {
      const e = extra.get(s.id) ?? { done: 0, open: 0 };
      return { ...s, completed: s.completed + e.done, pending: s.pending + e.open };
    });
    return rows.sort((a, b) => (b.completed + b.pending) - (a.completed + a.pending));
  }, [data, prJobs, dlJobs, period]);

  /* One scale for every bar, or the rows would compare nothing. */
  const maxLoad = useMemo(
    () => Math.max(1, ...stats.map(s => s.completed + s.pending)),
    [stats]
  );

  /* Recent jobs from all three departments, newest raised first. The IT side
     also merges recently CLOSED jobs that already scrolled off its feed. */
  const feed = useMemo<FeedItem[]>(() => {
    if (!data) return [];
    const out: FeedItem[] = [];
    const seen = new Set<number>();
    for (const j of [...(data.recentJobs ?? []), ...(data.recentCompleted ?? [])] as JobCard[]) {
      if (seen.has(j.id)) continue;
      seen.add(j.id);
      out.push({
        key: `it-${j.id}`, dept: 'IT', jobNo: j.jobNo, title: j.customerName, status: j.status, createdAt: j.createdAt,
        meta: [
          { label: 'Officer', value: j.assignedToName ?? 'Unassigned' },
          { label: 'Product', value: [j.productType, j.productName].filter(Boolean).join(' ') || '—' },
          { label: 'Serial', value: j.serial || '—', mono: true },
          { label: 'Raised', value: csvDateTime(j.createdAt) || '—' },
        ],
        note: j.reportedIssue || null,
      });
    }
    for (const j of dlJobs.slice(0, 10)) {
      out.push({
        key: `dl-${j.id}`, dept: 'LOGISTICS', jobNo: j.jobNo, title: j.customerName, status: j.status, createdAt: j.createdAt,
        meta: [
          { label: 'Officer', value: j.deliveryOfficerName ?? 'Unassigned' },
          { label: 'Mode', value: j.deliveryMode === 'PICK_ME' ? 'Pick me' : 'Vehicle' },
          { label: 'Expected', value: shortDate(j.expectedDeliveryDate) },
          { label: 'Raised', value: csvDateTime(j.createdAt) || '—' },
        ],
        note: j.productDetails || j.address || null,
      });
    }
    for (const j of prJobs.slice(0, 10)) {
      out.push({
        key: `pr-${j.id}`, dept: 'PROCUREMENT', jobNo: j.jobNo, title: j.title, status: j.status, createdAt: j.createdAt,
        meta: [
          { label: 'Officer', value: j.assignedToName ?? 'Unassigned' },
          { label: 'Type', value: jobTypeLabel(j.jobType) },
          { label: 'Due', value: `${shortDate(j.dueDate)}${j.overdue ? ' · late' : ''}` },
          { label: 'Raised', value: csvDateTime(j.createdAt) || '—' },
        ],
        note: j.linkedReference ? `Result: ${j.linkedReference}` : j.customerName || j.itemDetails || null,
      });
    }
    return out.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  }, [data, prJobs, dlJobs]);

  const trend = data?.monthlyGraph ?? [];

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  const shownPeriod = periodLabel(data.period ?? period);
  const it: DeptJobSummary = {
    total: data.totalJobs, pending: data.pendingJobs, inProgress: data.inProgressJobs, completed: data.completedJobs,
    rejected: 0, overdue: 0, unassigned: 0, drafts: 0,
  };
  const openOf = (d: DeptJobSummary) => d.pending + d.inProgress;
  const pct = (d: DeptJobSummary) => (d.total ? Math.round((d.completed / d.total) * 100) : 0);

  const allJobs = it.total + dl.total + pr.total;
  const allOpen = openOf(it) + openOf(dl) + openOf(pr);
  const allDone = it.completed + dl.completed + pr.completed;

  const rows: { dept: Dept; name: string; sum: DeptJobSummary; to: string; openNote: string; doneNote: string }[] = [
    {
      dept: 'IT', name: 'IT Department', sum: it, to: '/admin/jobs',
      openNote: `${it.pending} pending · ${it.inProgress} in progress`,
      doneNote: 'All time',
    },
    {
      dept: 'PROCUREMENT', name: 'Procurement Department', sum: pr, to: '/admin/procurement-jobs',
      openNote: `${pr.pending} pending · ${pr.inProgress} in progress${pr.overdue ? ` · ${pr.overdue} past due` : ''}`,
      doneNote: pr.rejected ? `${pr.rejected} sent back` : 'All time',
    },
    {
      dept: 'LOGISTICS', name: 'Logistic Department', sum: dl, to: '/admin/delivery-jobs',
      openNote: `${dl.pending} pending · ${dl.inProgress} in progress${dl.overdue ? ` · ${dl.overdue} late` : ''}`,
      doneNote: dl.rejected ? `${dl.rejected} rejected` : 'Delivered',
    },
  ];

  const shownFeed = feed.filter(f => feedDept === 'ALL' || f.dept === feedDept).slice(0, 12);

  return (
    <>
      {/* ---- jobs per department: IT, Procurement, Logistics ---- */}
      <div className="dept-rows">
        {rows.map(r => {
          const late = r.sum.overdue > 0;
          return (
            <div className={`dept-row dept-${r.dept.toLowerCase()}`} key={r.dept}>
              <div className="dr-label">
                <span className="dr-tag">{DEPT_LABEL[r.dept]}</span>
                <b>{r.name}</b>
                <div className="dr-bar" title={`${pct(r.sum)}% completed`}>
                  <span style={{ width: `${pct(r.sum)}%` }} />
                </div>
                <span className="dr-note">{pct(r.sum)}% completed{r.sum.unassigned ? ` · ${r.sum.unassigned} unassigned` : ''}</span>
                <button type="button" className="pd-textbtn" onClick={() => nav(r.to)}>Open jobs</button>
              </div>
              <div className="fig">
                <div className="k">Total jobs</div>
                <div className="v">{r.sum.total}</div>
                <div className="s">{r.sum.drafts ? `${r.sum.drafts} with a saved draft` : 'All time'}</div>
              </div>
              <div className={`fig ${late ? 'red' : 'amber'}`}>
                <div className="k">Open right now</div>
                <div className="v">{openOf(r.sum)}</div>
                <div className="s">{r.openNote}</div>
              </div>
              <div className="fig green">
                <div className="k">Completed</div>
                <div className="v">{r.sum.completed}</div>
                <div className="s">{r.doneNote}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ---- company at a glance ---- */}
      <div className="figs">
        <div className="fig">
          <div className="k">All jobs</div>
          <div className="v">{allJobs}</div>
          <div className="s">Every department</div>
        </div>
        <div className="fig amber">
          <div className="k">All open</div>
          <div className="v">{allOpen}</div>
          <div className="s">Across IT, procurement, logistics</div>
        </div>
        <div className="fig green">
          <div className="k">All completed</div>
          <div className="v">{allDone}</div>
          <div className="s">{allJobs ? Math.round((allDone / allJobs) * 100) : 0}% of all jobs</div>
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

      {/* ---- six-month line chart (IT jobs) ---- */}
      <div className="card">
        <div className="card-head">
          <h2>IT jobs raised vs completed</h2>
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
              <span style={{ marginLeft: 'auto', color: 'var(--muted)' }}>IT + procurement + logistics jobs · {shownPeriod}</span>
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

      {/* ---- recent jobs, all three departments ---- */}
      <div className="card">
          <div className="card-head">
            <h2>Recent jobs</h2>
            <div className="seg-filter">
              {(['ALL', 'IT', 'PROCUREMENT', 'LOGISTICS'] as const).map(d => (
                <button key={d} type="button" className={feedDept === d ? 'on' : ''} onClick={() => setFeedDept(d)}>
                  {d === 'ALL' ? 'All' : DEPT_LABEL[d]}
                </button>
              ))}
            </div>
          </div>
          <div className="pad">
            <div className="chart-key" style={{ marginBottom: 12 }}>
              <span><i style={{ background: 'var(--green)' }} />Completed</span>
              <span><i style={{ background: 'var(--blue)' }} />In progress</span>
              <span><i style={{ background: 'var(--amber)' }} />Pending</span>
              <span><i style={{ background: 'var(--red)' }} />Rejected</span>
            </div>
            {shownFeed.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No jobs raised yet.</div>
            ) : (
              <div className="jobs">
                {shownFeed.map(j => (
                  <div className={`jrow ${statusTone(j.status)}`} key={j.key}>
                    <div className="jtop">
                      <span className={`jdept dept-${j.dept.toLowerCase()}`}>{DEPT_LABEL[j.dept]}</span>
                      <span className="jno mono">{j.jobNo}</span>
                      <b className="jcust">{j.title}</b>
                      <span className={`state ${statusTone(j.status)}`}>
                        {j.status.replace('_', ' ').toLowerCase()}
                      </span>
                    </div>
                    <div className="jmeta">
                      {j.meta.map(m => (
                        <span key={m.label}><i>{m.label}</i>{m.mono ? <em className="mono">{m.value}</em> : m.value}</span>
                      ))}
                    </div>
                    {j.note && <div className="jissue">{j.note}</div>}
                  </div>
                ))}
              </div>
            )}
=======
import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { AdminDashboard } from '../../api/types';

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<AdminDashboard>('/api/admin/dashboard').then(setData).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  return (
    <>
      <div className="kpis">
        <div className="kpi"><div className="kpi-label">Total jobs</div><div className="kpi-value">{data.totalJobs}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{data.completedJobs} completed</div></div>
        <div className="kpi"><div className="kpi-label">Pending jobs</div><div className="kpi-value">{data.pendingJobs}</div>
          <div className="kpi-delta" style={{ color: 'var(--amber)' }}>{data.inProgressJobs} in progress</div></div>
        <div className="kpi"><div className="kpi-label">Employees</div><div className="kpi-value">{data.employees}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{data.customers} customers</div></div>
        <div className="kpi"><div className="kpi-label">Items in inventory</div><div className="kpi-value">{data.items}</div></div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-head"><h2>Employee performance · this month</h2></div>
          <table>
            <thead><tr><th>Employee</th><th>Designation</th><th>Completed</th><th>Pending</th></tr></thead>
            <tbody>
              {data.employeeStats.map(s => (
                <tr key={s.id}>
                  <td><b>{s.name}</b></td>
                  <td>{s.designation ?? '—'}</td>
                  <td style={{ color: 'var(--green)', fontWeight: 700 }}>{s.completedThisMonth}</td>
                  <td style={{ color: s.pending > 0 ? 'var(--red)' : 'var(--muted)', fontWeight: 700 }}>{s.pending}</td>
                </tr>
              ))}
              {data.employeeStats.length === 0 && <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No employees yet.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-head"><h2>Recent jobs</h2></div>
          <table>
            <thead><tr><th>Job No</th><th>Customer</th><th>Assigned to</th><th>Status</th></tr></thead>
            <tbody>
              {data.recentJobs.map(j => (
                <tr key={j.id}>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</td>
                  <td>{j.customerName}</td>
                  <td>{j.assignedToName ?? <span style={{ color: 'var(--muted)' }}>Unassigned</span>}</td>
                  <td><span className={`badge b-${j.status}`}>{j.status.replace('_', ' ').toLowerCase()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        </div>
      </div>
    </>
  );
}
