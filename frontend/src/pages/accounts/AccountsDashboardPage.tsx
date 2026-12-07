import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import { AccountsJob, MY_ACC_JOBS_URL, accJobTypeLabel, isOpenAccJob } from '../../api/accountsJobTypes';
import { AdminDeliveryJob } from '../../api/itTypes';
import { TrendLines } from '../admin/AdminDashboardPage';

/**
 * Accounts dashboard — the accounts officer's home page (/accounts).
 *
 * Kept deliberately simple: four numbers, three charts and what is due next.
 * Everything is the officer's own work — jobs Admin assigned to them and the
 * delivery jobs they sent to logistics. Charts are plain SVG/CSS.
 */

const STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'];
const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', REJECTED: 'Rejected',
};
const STATUS_COLOR: Record<string, string> = {
  PENDING: 'var(--amber)', IN_PROGRESS: '#4A4F5C', COMPLETED: 'var(--green)', REJECTED: 'var(--red)',
};

const shortDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('en-GB') : '—');
const lastSixMonths = () => {
  const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0);
  return Array.from({ length: 6 }, (_, i) => new Date(d.getFullYear(), d.getMonth() - 5 + i, 1));
};
const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthName = (d: Date) => d.toLocaleString('en-US', { month: 'short' });

/* ---------- donut ---------- */
function Donut({ parts, caption }: { parts: { key: string; label: string; value: number; color: string }[]; caption: string }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const total = parts.reduce((a, p) => a + p.value, 0);
  let offset = 0;
  return (
    <div className="ac-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={caption}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--line)" strokeWidth="16" />
        {total > 0 && parts.filter(p => p.value > 0).map(p => {
          const len = (p.value / total) * C;
          const el = (
            <circle key={p.key} cx="70" cy="70" r={R} fill="none" stroke={p.color} strokeWidth="16"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)">
              <title>{`${p.label}: ${p.value}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
        <text x="70" y="68" textAnchor="middle" className="ac-donut-v">{total}</text>
        <text x="70" y="86" textAnchor="middle" className="ac-donut-k">{caption}</text>
      </svg>
      <ul className="ac-legend">
        {parts.map(p => (
          <li key={p.key}><i style={{ background: p.color }} /><span>{p.label}</span><b>{p.value}</b></li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- column chart: delivery jobs sent vs delivered per month ---------- */
function Columns({ points }: { points: { month: string; sent: number; delivered: number }[] }) {
  const max = Math.max(1, ...points.map(p => Math.max(p.sent, p.delivered)));
  return (
    <div className="ac-cols">
      {points.map(p => (
        <div className="ac-col" key={p.month}>
          <div className="ac-col-bars">
            <span className="sent" style={{ height: `${(p.sent / max) * 100}%` }} title={`${p.month}: ${p.sent} sent`}>
              {p.sent > 0 && <em>{p.sent}</em>}
            </span>
            <span className="done" style={{ height: `${(p.delivered / max) * 100}%` }} title={`${p.month}: ${p.delivered} delivered`}>
              {p.delivered > 0 && <em>{p.delivered}</em>}
            </span>
          </div>
          <div className="ac-col-label">{p.month}</div>
        </div>
      ))}
    </div>
  );
}

export default function AccountsDashboardPage() {
  const nav = useNavigate();
  const [jobs, setJobs] = useState<AccountsJob[] | null>(null);
  const [deliveries, setDeliveries] = useState<AdminDeliveryJob[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    get<AccountsJob[]>(MY_ACC_JOBS_URL).then(setJobs).catch(e => { setJobs([]); setError(e.message); });
    get<AdminDeliveryJob[]>('/api/accounts/delivery-requests').then(setDeliveries).catch(() => {});
  }, []);

  const myJobs = useMemo(() => jobs ?? [], [jobs]);
  const open = myJobs.filter(isOpenAccJob);
  const overdue = open.filter(j => j.overdue).length;
  const completed = myJobs.filter(j => j.status === 'COMPLETED').length;
  const openDeliveries = deliveries.filter(d => d.status === 'PENDING' || d.status === 'IN_PROGRESS').length;

  const months = useMemo(lastSixMonths, []);
  const jobTrend = useMemo(() => months.map(m => ({
    month: monthName(m),
    raised: myJobs.filter(j => j.createdAt?.slice(0, 7) === ym(m)).length,
    completed: myJobs.filter(j => j.status === 'COMPLETED' && j.completedAt?.slice(0, 7) === ym(m)).length,
  })), [months, myJobs]);
  const deliveryTrend = useMemo(() => months.map(m => ({
    month: monthName(m),
    sent: deliveries.filter(d => d.createdAt?.slice(0, 7) === ym(m)).length,
    delivered: deliveries.filter(d => d.status === 'COMPLETED' && d.completedAt?.slice(0, 7) === ym(m)).length,
  })), [months, deliveries]);

  const dueNext = useMemo(() => [...open]
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
    .slice(0, 5), [open]);

  if (jobs == null) return <div>Loading…</div>;

  return (
    <div className="ac-dash">
      {error && <div className="error">{error}</div>}

      <div className="figs ac-figs-4">
        <div className="fig amber">
          <div className="k">Open jobs</div>
          <div className="v">{open.length}</div>
          <div className="s">Assigned to me</div>
        </div>
        <div className={`fig ${overdue ? 'red' : ''}`}>
          <div className="k">Past due</div>
          <div className="v">{overdue}</div>
          <div className="s">{overdue ? 'Need attention' : 'Nothing late'}</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{completed}</div>
          <div className="s">All time</div>
        </div>
        <div className="fig">
          <div className="k">Delivery jobs</div>
          <div className="v">{openDeliveries}</div>
          <div className="s">Open with logistics</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div><h2>My jobs</h2><p className="pd-sub">Assigned vs completed · last 6 months</p></div>
          <div className="chart-key">
            <span><i style={{ background: 'var(--accent)' }} />Assigned</span>
            <span><i style={{ background: 'var(--green)' }} />Completed</span>
          </div>
        </div>
        <div className="pad"><TrendLines points={jobTrend} /></div>
      </div>

      <div className="ac-grid">
        <div className="card">
          <div className="card-head">
            <div><h2>Job status</h2><p className="pd-sub">Every job assigned to me</p></div>
            <button type="button" className="pd-textbtn" onClick={() => nav('/accounts/my-jobs')}>Open my jobs</button>
          </div>
          <div className="pad">
            <Donut caption="jobs" parts={STATUSES.map(k => ({
              key: k, label: STATUS_LABEL[k], color: STATUS_COLOR[k], value: myJobs.filter(j => j.status === k).length,
            }))} />
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <div><h2>Delivery jobs</h2><p className="pd-sub">Sent vs delivered · last 6 months</p></div>
            <div className="chart-key">
              <span><i style={{ background: 'var(--accent)' }} />Sent</span>
              <span><i style={{ background: 'var(--green)' }} />Delivered</span>
            </div>
          </div>
          <div className="pad"><Columns points={deliveryTrend} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Due next</h2>
          <button type="button" className="pd-textbtn" onClick={() => nav('/accounts/my-jobs')}>View all</button>
        </div>
        <div className="ac-list">
          {dueNext.length === 0 && <div className="ac-empty">No open jobs. All caught up.</div>}
          {dueNext.map(j => (
            <button type="button" key={j.id} className={`ac-li${j.overdue ? ' late' : ''}`} onClick={() => nav(`/accounts/my-jobs?id=${j.id}`)}>
              <span className="ac-li-top">
                <span className="mono">{j.jobNo}</span>
                <em>{j.overdue ? 'Past due' : j.dueDate ? `Due ${shortDate(j.dueDate)}` : 'No due date'}</em>
              </span>
              <b>{j.title}</b>
              <span className="ac-li-meta">{[accJobTypeLabel(j.jobType), j.customerName].filter(v => v && v !== '—').join(' · ') || STATUS_LABEL[j.status]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
