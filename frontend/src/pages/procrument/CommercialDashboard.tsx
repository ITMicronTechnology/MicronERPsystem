import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import {
  CommercialSummary, Quotation, Tender, BidBond, PurchaseOrderSummary, Commission, money, day,
} from '../../api/commercialTypes';
import {
<<<<<<< HEAD
  PROC_DASHBOARD_URL, ProcurementDashboardResponse, printApiBase,
} from '../../api/quoteTypes';
import QuotationPrint from './QuotationPrint';
import { MY_JOBS_URL, ProcurementJob, STATUS_LABEL, isOpenJob, jobTypeLabel, statusBadge } from '../../api/procurementJobTypes';

type Activity = { no: string; type: string; party: string; date: string | null; status: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* PO statuses in the order they read along the bar, left to right. */
const PO_ORDER = ['DELIVERED', 'INVOICED', 'PARTIAL', 'PENDING', 'CANCELLED'];
const PO_COLORS: Record<string, string> = {
  DELIVERED: 'var(--green)', INVOICED: '#7FB08D', PARTIAL: 'var(--accent)', PENDING: '#E3A1A9', CANCELLED: '#C3CBD4',
};

/** Maps any commercial status onto the shared .state tones. */
const tone = (s: string | null | undefined) => {
  switch ((s ?? '').toUpperCase()) {
    case 'WON': case 'DELIVERED': case 'INVOICED': case 'PAID': case 'RELEASED': case 'RETURNED': case 'ACTIVE':
      return 'ok';
    case 'LOST': case 'CANCELLED': case 'EXPIRED': case 'CLAIMED':
      return 'bad';
    case 'SENT': case 'SUBMITTED': case 'PARTIAL': case 'OPEN':
      return 'busy';
    default:
      return 'wait';
  }
};
const title = (s: string | null | undefined) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : '—');
=======
  IcPromise, IcTender, IcCart, IcBond, IcTrendUp, IcPlus, IcCustomers,
} from '../../components/icons';
import { Crumbs, Pill } from './ui';

type Activity = { no: string; type: string; party: string; date: string | null; status: string; pill: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PO_COLORS: Record<string, string> = { DELIVERED: '#2F7A45', INVOICED: '#3D8A57', PARTIAL: '#C0142C', PENDING: '#D98A8A', CANCELLED: '#8A8A8A' };
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

export default function CommercialDashboard() {
  const nav = useNavigate();
  const [summary, setSummary] = useState<CommercialSummary | null>(null);
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [pos, setPos] = useState<PurchaseOrderSummary[]>([]);
  const [bonds, setBonds] = useState<BidBond[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [promises, setPromises] = useState<Quotation[]>([]);
  const [keyq, setKeyq] = useState<Quotation[]>([]);
<<<<<<< HEAD
  const [proc, setProc] = useState<ProcurementDashboardResponse | null>(null);
  const [printId, setPrintId] = useState<number | null>(null);
  const [myJobs, setMyJobs] = useState<ProcurementJob[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<ProcurementDashboardResponse>(PROC_DASHBOARD_URL).then(setProc).catch(() => {});
    get<ProcurementJob[]>(MY_JOBS_URL).then(setMyJobs).catch(() => setMyJobs([]));
=======
  const [error, setError] = useState('');

  useEffect(() => {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    get<CommercialSummary>('/api/sales/summary').then(setSummary).catch(e => setError(e.message));
    get<Tender[]>('/api/sales/tenders').then(setTenders).catch(() => {});
    get<PurchaseOrderSummary[]>('/api/sales/pos').then(setPos).catch(() => {});
    get<BidBond[]>('/api/sales/bonds').then(setBonds).catch(() => {});
    get<Commission[]>('/api/sales/commissions').then(setCommissions).catch(() => {});
    get<Quotation[]>('/api/proc/promises').then(setPromises).catch(() => {});
    get<Quotation[]>('/api/sales/quotations?channel=KEY_CUSTOMER').then(setKeyq).catch(() => {});
  }, []);

  const totalQuotations = summary ? summary.promiseCount + summary.keyCustomerCount + summary.emailPostCount : 0;

<<<<<<< HEAD
  /* won vs lost this month — the share that was decided in our favour */
  const won = proc?.wonThisMonth ?? 0;
  const lost = proc?.lostThisMonth ?? 0;
  const decided = won + lost;
  const winRate = decided ? Math.round((won / decided) * 100) : 0;

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  /* recent activity — merge everything by createdAt */
  const recent = useMemo<Activity[]>(() => {
    const a: (Activity & { _t: number })[] = [];
    const t = (d: string | null) => (d ? new Date(d).getTime() : 0);
<<<<<<< HEAD
    for (const p of promises) a.push({ no: p.quotationNo, type: 'Promise', party: p.customer?.customerName || p.customerName || '—', date: p.createdAt, status: p.quotationStatus || 'Draft', _t: t(p.createdAt) });
    for (const k of keyq) a.push({ no: k.quotationNo, type: 'Quotation', party: k.customer?.customerName || k.customerName || '—', date: k.createdAt, status: k.quotationStatus || 'Open', _t: t(k.createdAt) });
    for (const td of tenders) a.push({ no: td.tenderNo, type: 'Tender', party: td.customer || '—', date: td.createdAt, status: td.outcome, _t: t(td.createdAt) });
    for (const b of bonds) a.push({ no: b.bondNo, type: 'Bid Bond', party: b.beneficiary || '—', date: b.createdAt, status: b.status, _t: t(b.createdAt) });
    for (const p of pos) a.push({ no: p.orderNo || `PO-${p.id}`, type: 'Purchase Order', party: p.customer?.customerName || p.customerName || '—', date: p.createdAt, status: p.status, _t: t(p.createdAt) });
    for (const c of commissions) a.push({ no: c.commissionNo, type: 'Commission', party: c.salesPerson || '—', date: c.createdAt, status: c.paymentDate ? 'Paid' : 'Pending', _t: t(c.createdAt) });
    return a.sort((x, y) => y._t - x._t).slice(0, 7);
=======
    for (const p of promises) a.push({ no: p.quotationNo, type: 'Promise', party: p.customer?.customerName || p.customerName || '—', date: p.createdAt, status: p.quotationStatus || 'Draft', pill: 'pill-amber', _t: t(p.createdAt) });
    for (const k of keyq) a.push({ no: k.quotationNo, type: 'Quotation', party: k.customer?.customerName || k.customerName || '—', date: k.createdAt, status: k.quotationStatus || 'Open', pill: 'pill-blue', _t: t(k.createdAt) });
    for (const td of tenders) a.push({ no: td.tenderNo, type: 'Tender', party: td.customer || '—', date: td.createdAt, status: td.outcome, pill: 'pill-blue', _t: t(td.createdAt) });
    for (const b of bonds) a.push({ no: b.bondNo, type: 'Bid Bond', party: b.beneficiary || '—', date: b.createdAt, status: b.status, pill: 'pill-green', _t: t(b.createdAt) });
    for (const p of pos) a.push({ no: p.orderNo || `PO-${p.id}`, type: 'Purchase Order', party: p.customer?.customerName || p.customerName || '—', date: p.createdAt, status: p.status, pill: 'pill-blue', _t: t(p.createdAt) });
    for (const c of commissions) a.push({ no: c.commissionNo, type: 'Commission', party: c.salesPerson || '—', date: c.createdAt, status: c.paymentDate ? 'Paid' : 'Pending', pill: c.paymentDate ? 'pill-green' : 'pill-amber', _t: t(c.createdAt) });
    return a.sort((x, y) => y._t - x._t).slice(0, 6);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  }, [promises, keyq, tenders, bonds, pos, commissions]);

  /* upcoming tender deadlines */
  const deadlines = useMemo(() => {
    const now = Date.now();
    return tenders
      .filter(t => t.closingDate && new Date(t.closingDate).getTime() >= now)
      .sort((a, b) => new Date(a.closingDate!).getTime() - new Date(b.closingDate!).getTime())
<<<<<<< HEAD
      .slice(0, 5)
=======
      .slice(0, 4)
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      .map(t => {
        const d = new Date(t.closingDate!);
        const daysLeft = Math.ceil((d.getTime() - now) / 86400000);
        return { t, d, daysLeft };
      });
  }, [tenders]);

<<<<<<< HEAD
  /* PO status split */
  const poMix = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of pos) counts[p.status] = (counts[p.status] ?? 0) + 1;
    const total = pos.length;
    const keys = [...PO_ORDER.filter(k => counts[k]), ...Object.keys(counts).filter(k => !PO_ORDER.includes(k))];
    const segs = keys.map(k => ({
      key: k, label: title(k), n: counts[k], color: PO_COLORS[k] ?? '#9AA7B4', pct: total ? (counts[k] / total) * 100 : 0,
    }));
    const done = (counts.DELIVERED ?? 0) + (counts.INVOICED ?? 0);
    return { segs, total, donePct: total ? Math.round((done / total) * 100) : 0 };
=======
  /* PO status donut */
  const donut = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of pos) counts[p.status] = (counts[p.status] ?? 0) + 1;
    const total = pos.length;
    const segs: { label: string; n: number; color: string; frac: number }[] = [];
    for (const s of Object.keys(counts)) segs.push({ label: s[0] + s.slice(1).toLowerCase(), n: counts[s], color: PO_COLORS[s] ?? '#8A8A8A', frac: total ? counts[s] / total : 0 });
    return { segs, total };
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  }, [pos]);

  /* monthly trend (all commercial docs, current year) */
  const trend = useMemo(() => {
    const counts = new Array(12).fill(0);
    const yr = new Date().getFullYear();
    const bump = (d: string | null) => { if (!d) return; const dt = new Date(d); if (dt.getFullYear() === yr) counts[dt.getMonth()]++; };
    [...promises, ...keyq].forEach(x => bump(x.createdAt));
    tenders.forEach(x => bump(x.createdAt));
    bonds.forEach(x => bump(x.createdAt));
    pos.forEach(x => bump(x.createdAt));
    commissions.forEach(x => bump(x.createdAt));
    return counts;
  }, [promises, keyq, tenders, bonds, pos, commissions]);
<<<<<<< HEAD
  const trendTotal = trend.reduce((s, n) => s + n, 0);

  const pending = proc?.pendingList ?? [];

  /* my jobs from Admin — open ones first: overdue, then soonest due */
  const jobs = myJobs ?? [];
  const openJobs = jobs.filter(isOpenJob)
    .sort((a, b) => Number(b.overdue) - Number(a.overdue) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
  const jobDrafts = openJobs.filter(j => j.draft).length;
  const jobsDone = jobs.filter(j => j.status === 'COMPLETED').length;

  return (
    <>
      {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}

      {/* ---- headline figures ---- */}
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Total quotations</div>
          <div className="v">{totalQuotations}</div>
          <div className="s">
            {summary ? `${summary.promiseCount} promise · ${summary.keyCustomerCount} key · ${summary.emailPostCount} email/post` : 'Loading…'}
          </div>
        </div>
        <div className="fig green">
          <div className="k">Active tenders</div>
          <div className="v">{summary?.openTenders ?? 0}</div>
          <div className="s">{summary?.wonTenders ?? 0} won to date</div>
        </div>
        <div className="fig amber">
          <div className="k">Purchase orders</div>
          <div className="v">{pos.length}</div>
          <div className="meter"><span style={{ width: `${poMix.donePct}%` }} /></div>
          <div className="s" style={{ marginTop: 6 }}>{poMix.donePct}% fulfilled · {summary?.poPending ?? 0} pending</div>
        </div>
        <div className="fig">
          <div className="k">Bid bonds held</div>
          <div className="v">{summary?.activeBonds ?? 0}</div>
          <div className="s">{money(summary?.activeBondValue)} in guarantees</div>
        </div>
      </div>

      {/* ---- my jobs from Admin ---- */}
      <div className="card pd-card">
        <div className="card-head">
          <div>
            <h2>My jobs</h2>
            <p className="pd-sub">
              {myJobs == null ? 'Loading…'
                : `${openJobs.length - jobDrafts} pending · ${jobDrafts} draft${jobDrafts === 1 ? '' : 's'} · ${jobsDone} completed`}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => nav('/procurement/my-jobs')}>View all jobs</button>
        </div>
        <div className="dj-list">
          {openJobs.slice(0, 5).map(j => (
            <button type="button" key={j.id} className="dj-row" onClick={() => nav(`/procurement/my-jobs?job=${j.id}`)}>
              <span className="doc">{j.jobNo}</span>
              <span className="what">
                <b>{j.title}</b>
                <span>{jobTypeLabel(j.jobType)}{j.customerName ? ` · ${j.customerName}` : ''}{j.draft ? ' · draft saved' : ''}</span>
              </span>
              <span className={`dj-due${j.overdue ? ' late' : ''}`}>{j.dueDate ? `Due ${day(j.dueDate)}` : 'No due date'}</span>
              <span className={statusBadge(j.status)}>{STATUS_LABEL[j.status]}</span>
            </button>
          ))}
          {myJobs != null && openJobs.length === 0 && (
            <div className="empty" style={{ borderTop: '1px solid var(--line)' }}>No open jobs. Jobs an admin assigns to you appear here.</div>
          )}
        </div>
      </div>

      {/* ---- quotation pipeline, this month ---- */}
      <div className="card pd-card">
        <div className="card-head">
          <h2>Quotation pipeline</h2>
          <span className="chart-key"><span style={{ color: 'var(--muted)' }}>This month</span></span>
        </div>
        <div className="pd-pipe">
          <div className="pd-cell">
            <span className="k">Awaiting decision</span>
            <b>{proc?.pendingQuotations ?? 0}</b>
            <span className="s">pending quotations</span>
          </div>
          <div className="pd-cell">
            <span className="k">Raised</span>
            <b>{proc?.quotationsThisMonth ?? 0}</b>
            <span className="s">since the 1st</span>
          </div>
          <div className="pd-cell good">
            <span className="k">Won</span>
            <b>{won}</b>
            <span className="s">orders confirmed</span>
          </div>
          <div className="pd-cell bad">
            <span className="k">Lost</span>
            <b>{lost}</b>
            <span className="s">not awarded</span>
          </div>
          <div className="pd-cell pd-rate">
            <span className="k">Win rate</span>
            <b>{decided ? `${winRate}%` : '—'}</b>
            <div className="pd-split" title={`${won} won · ${lost} lost`}>
              <span className="w" style={{ width: `${decided ? winRate : 0}%` }} />
              <span className="l" style={{ width: `${decided ? 100 - winRate : 0}%` }} />
            </div>
            <span className="s">{decided ? `of ${decided} decided` : 'nothing decided yet'}</span>
          </div>
        </div>
      </div>

      {/* ---- pending quotations ---- */}
      <div className="card pd-card">
        <div className="card-head">
          <div>
            <h2>Pending quotations</h2>
            <p className="pd-sub">{pending.length} waiting on the customer</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => nav('/procurement/stock')}>View stock</button>
        </div>
        <div className="pd-table">
          <table className="dtable">
            <thead><tr>
              <th>Our reference</th><th>Customer</th><th>Subject</th><th>Closing</th><th>Status</th>
              <th style={{ textAlign: 'right' }}>Total</th><th />
            </tr></thead>
            <tbody>
              {pending.map(p => (
                <tr key={p.id}>
                  <td className="doc">{p.ourReference ?? p.quotationNo ?? '—'}</td>
                  <td><b>{p.customerName ?? '—'}</b></td>
                  <td className="pd-clip">{p.subject ?? '—'}</td>
                  <td className="pd-nowrap">{day(p.closingDate)}</td>
                  <td><span className={`state ${tone(p.quotationStatus)}`}>{title(p.quotationStatus)}</span></td>
                  <td className="pd-amt">{money(p.grandTotal)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="pd-textbtn" onClick={() => setPrintId(p.id)}>Print</button>
                  </td>
                </tr>
              ))}
              {pending.length === 0 && (
                <tr><td colSpan={7} className="empty">{proc ? 'No pending quotations.' : 'Loading…'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="pd-grid-2">
        {/* ---- recent activity ---- */}
        <div className="card">
          <div className="card-head"><h2>Recent activity</h2></div>
          <div className="pad">
            {recent.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No activity yet.</div>
            ) : (
              <div className="acts">
                {recent.map((r, i) => (
                  <div className="act" key={`${r.no}-${i}`}>
                    <span className="kind">{r.type}</span>
                    <div className="what">
                      <b>{r.party}</b>
                      <span>{r.no} · {day(r.date)}</span>
                    </div>
                    <span className={`state ${tone(r.status)}`}>{title(r.status)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ---- upcoming deadlines ---- */}
        <div className="card">
          <div className="card-head">
            <h2>Tender deadlines</h2>
            <span className="chart-key"><span style={{ color: 'var(--muted)' }}>Next {deadlines.length || ''} closing</span></span>
          </div>
          <div className="pad">
            {deadlines.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No upcoming deadlines.</div>
            ) : (
              <div className="pd-dls">
                {deadlines.map(({ t, d, daysLeft }) => (
                  <div className="pd-dl" key={t.id}>
                    <div className="pd-date">
                      <b>{String(d.getDate()).padStart(2, '0')}</b>
                      <span>{MONTHS[d.getMonth()]}</span>
                    </div>
                    <div className="pd-what">
                      <b>{t.itemDescription ? t.itemDescription.slice(0, 60) : t.tenderNo}</b>
                      <span>
                        {t.customer ?? '—'}
                        {' · '}{d.toLocaleDateString('en-GB', { weekday: 'short' })}
                        {t.closingTime ? ` ${t.closingTime}` : ''}
                      </span>
                    </div>
                    <span className={`pd-left${daysLeft <= 3 ? ' hot' : daysLeft <= 7 ? ' warm' : ''}`}>
                      {daysLeft <= 1 ? '1 day' : `${daysLeft} days`}
                    </span>
                  </div>
                ))}
              </div>
            )}
=======

  const kpi = (label: string, value: number | string, delta: string, icon: React.ReactNode) => (
    <div className="kpi-tile">
      <div className="top">
        <div><div className="lbl">{label}</div><div className="val">{value}</div></div>
        <div className="ico">{icon}</div>
      </div>
      <div className="delta"><IcTrendUp />{delta}</div>
    </div>
  );

  return (
    <>
      <Crumbs trail={['Dashboard']} />
      {error && <div className="error">{error}</div>}

      <div className="kpi-row">
        {kpi('Total Quotations', totalQuotations, `${totalQuotations} in total`, <IcPromise />)}
        {kpi('Active Tenders', summary?.openTenders ?? 0, `${summary?.wonTenders ?? 0} won`, <IcTender />)}
        {kpi('Purchase Orders', pos.length, `${summary?.poPending ?? 0} pending`, <IcCart />)}
        {kpi('Bid Bonds', summary?.activeBonds ?? 0, `${money(summary?.activeBondValue)} held`, <IcBond />)}
      </div>

      <div className="dash-2">
        {/* recent activity */}
        <div className="panel">
          <div className="panel-head"><h2>Recent Procurement Activity</h2></div>
          <div className="panel-body" style={{ overflowX: 'auto' }}>
            <table className="dtable">
              <thead><tr><th>Document No.</th><th>Type</th><th>Customer / Vendor</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {recent.map((r, i) => (
                  <tr key={i}>
                    <td className="doc">{r.no}</td><td>{r.type}</td><td>{r.party}</td><td>{day(r.date)}</td>
                    <td><Pill cls={r.pill}>{r.status}</Pill></td>
                  </tr>
                ))}
                {recent.length === 0 && <tr><td colSpan={5} className="empty">No activity yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* upcoming deadlines */}
        <div className="panel">
          <div className="panel-head"><h2>Upcoming Tender Deadlines</h2></div>
          <div className="panel-body">
            <div className="deadlines">
              {deadlines.map(({ t, d, daysLeft }) => (
                <div className="deadline" key={t.id}>
                  <div className="datebox">
                    <div className="m">{MONTHS[d.getMonth()].toUpperCase()}</div>
                    <div className="d">{String(d.getDate()).padStart(2, '0')}</div>
                    <div className="w">{d.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase()}</div>
                  </div>
                  <div className="meta">
                    <div className="t">{t.itemDescription ? t.itemDescription.slice(0, 40) : t.tenderNo}</div>
                    <div className="o">{t.customer ?? '—'}</div>
                    {t.closingTime && <div className="c">Closing Time: {t.closingTime}</div>}
                  </div>
                  <Pill cls={daysLeft <= 3 ? 'pill-red' : 'pill-soft'}>{daysLeft} Days Left</Pill>
                </div>
              ))}
              {deadlines.length === 0 && <div className="empty">No upcoming deadlines.</div>}
            </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </div>
        </div>
      </div>

<<<<<<< HEAD
      <div className="pd-grid-3">
        {/* ---- PO status ---- */}
        <div className="card">
          <div className="card-head">
            <h2>Purchase order status</h2>
            <span className="chart-key"><span style={{ color: 'var(--muted)' }}>{poMix.total} orders</span></span>
          </div>
          <div className="pad">
            {poMix.total === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No orders yet.</div>
            ) : (
              <>
                <div className="mix-bar">
                  {poMix.segs.map(s => (
                    <span key={s.key} className="seg" title={`${s.label}: ${s.n}`}
                          style={{ width: `${s.pct}%`, background: s.color }} />
                  ))}
                </div>
                <div className="mix-key">
                  {poMix.segs.map(s => (
                    <span key={s.key}>
                      <i style={{ background: s.color }} />{s.label}
                      <em className="pd-pct">{s.pct.toFixed(0)}%</em>
                      <b>{s.n}</b>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ---- monthly trend ---- */}
        <div className="card">
          <div className="card-head">
            <h2>Monthly activity</h2>
            <span className="chart-key"><span style={{ color: 'var(--muted)' }}>{trendTotal} documents in {new Date().getFullYear()}</span></span>
          </div>
          <div className="pad"><TrendChart data={trend} /></div>
        </div>
      </div>

      {printId != null && (
        <QuotationPrint id={printId} apiBase={printApiBase('/api/proc/promises')} onClose={() => setPrintId(null)} />
      )}
=======
      <div className="dash-3">
        {/* PO status donut */}
        <div className="panel">
          <div className="panel-head"><h2>Purchase Order Status</h2></div>
          <div className="panel-body">
            <div className="donut-wrap">
              <Donut segs={donut.segs} total={donut.total} />
              <div className="dlegend">
                {donut.segs.map(s => (
                  <div className="li" key={s.label}><span className="sw" style={{ background: s.color }} />{s.label}<span className="n">{s.n} ({(s.frac * 100).toFixed(1)}%)</span></div>
                ))}
                {donut.segs.length === 0 && <span className="muted">No orders yet.</span>}
              </div>
            </div>
          </div>
        </div>

        {/* monthly trend */}
        <div className="panel">
          <div className="panel-head"><h2>Monthly Procurement Trend</h2></div>
          <div className="panel-body"><TrendChart data={trend} /></div>
        </div>

        {/* quick actions */}
        <div className="panel">
          <div className="panel-head"><h2>Quick Actions</h2></div>
          <div className="panel-body">
            <div className="qactions">
              <button className="qaction" onClick={() => nav('/procurement/key-customers')}><span className="ico"><IcPromise /></span>New Quotation</button>
              <button className="qaction" onClick={() => nav('/procurement/tenders')}><span className="ico"><IcTender /></span>New Tender</button>
              <button className="qaction" onClick={() => nav('/procurement/pos')}><span className="ico"><IcCart /></span>New Purchase Order</button>
              <button className="qaction" onClick={() => nav('/procurement/promise')}><span className="ico"><IcCustomers /></span>New Promise</button>
            </div>
          </div>
        </div>
      </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}

<<<<<<< HEAD
/* ---------- monthly area chart (SVG) ---------- */
function TrendChart({ data }: { data: number[] }) {
  const W = 360, H = 190, padL = 26, padR = 10, padT = 12, padB = 24;
  const max = Math.max(4, ...data);
  const top = Math.ceil(max / 4) * 4;
  const stepX = (W - padL - padR) / 11;
  const nowM = new Date().getMonth();
  const y = (v: number) => H - padB - (v / top) * (H - padT - padB);
  const pts = data.map((v, i) => [padL + i * stepX, y(v)] as const);
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L ${pts[11][0].toFixed(1)} ${H - padB} L ${padL} ${H - padB} Z`;
  return (
    <svg className="pd-trend" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Documents raised per month">
      <defs>
        <linearGradient id="pdTrendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity=".18" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map(g => {
        const gy = y(g * top);
        return (
          <g key={g}>
            <line className="grid" x1={padL} y1={gy} x2={W - padR} y2={gy} />
            <text className="axis" x={padL - 7} y={gy + 3} textAnchor="end">{g * top}</text>
          </g>
        );
      })}
      <path d={area} fill="url(#pdTrendFill)" />
      <path className="ln" d={line} />
      {pts.map((p, i) => (
        <circle key={i} className={`pt${i === nowM ? ' now' : ''}`} cx={p[0]} cy={p[1]} r={i === nowM ? 4.5 : 3}>
          <title>{`${MONTHS[i]}: ${data[i]}`}</title>
        </circle>
      ))}
      {MONTHS.map((m, i) => (
        <text key={m} className={`axis${i === nowM ? ' now' : ''}`} x={padL + i * stepX} y={H - 6} textAnchor="middle">{m}</text>
      ))}
    </svg>
=======
/* ---------- donut (SVG) ---------- */
function Donut({ segs, total }: { segs: { label: string; n: number; color: string; frac: number }[]; total: number }) {
  const r = 60, cx = 75, cy = 75, C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 150 150">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#EEE" strokeWidth="18" />
        {segs.map(s => {
          const len = s.frac * C;
          const el = (
            <circle key={s.label} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth="18"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform={`rotate(-90 ${cx} ${cy})`} />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="center"><b>{total}</b><span>Total</span></div>
    </div>
  );
}

/* ---------- trend line chart (SVG) ---------- */
function TrendChart({ data }: { data: number[] }) {
  const W = 340, H = 180, pad = 28;
  const max = Math.max(1, ...data);
  const stepX = (W - pad * 2) / 11;
  const pts = data.map((v, i) => {
    const x = pad + i * stepX;
    const y = H - pad - (v / max) * (H - pad * 2);
    return [x, y] as const;
  });
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  return (
    <div className="linechart">
      <svg viewBox={`0 0 ${W} ${H}`}>
        {[0, 0.25, 0.5, 0.75, 1].map(g => {
          const y = H - pad - g * (H - pad * 2);
          return <line key={g} x1={pad} y1={y} x2={W - pad} y2={y} stroke="#EEE" strokeWidth="1" />;
        })}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#fff" stroke="var(--accent)" strokeWidth="2" />)}
        {MONTHS.map((m, i) => <text key={m} x={pad + i * stepX} y={H - 8} fontSize="8" fill="#9B9B9B" textAnchor="middle">{m}</text>)}
      </svg>
    </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  );
}
