import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import {
  CommercialSummary, Quotation, Tender, BidBond, PurchaseOrderSummary, Commission, money, day,
} from '../../api/commercialTypes';
import {
  PROC_DASHBOARD_URL, ProcurementDashboardResponse, printApiBase, statusPill,
} from '../../api/quoteTypes';
import {
  IcPromise, IcTender, IcCart, IcBond, IcTrendUp, IcPlus, IcCustomers, IcPrinter, IcBox,
} from '../../components/icons';
import QuotationPrint from './QuotationPrint';
import { Crumbs, Pill } from './ui';

type Activity = { no: string; type: string; party: string; date: string | null; status: string; pill: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PO_COLORS: Record<string, string> = { DELIVERED: '#2F7A45', INVOICED: '#3D8A57', PARTIAL: '#C0142C', PENDING: '#D98A8A', CANCELLED: '#8A8A8A' };

export default function CommercialDashboard() {
  const nav = useNavigate();
  const [summary, setSummary] = useState<CommercialSummary | null>(null);
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [pos, setPos] = useState<PurchaseOrderSummary[]>([]);
  const [bonds, setBonds] = useState<BidBond[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [promises, setPromises] = useState<Quotation[]>([]);
  const [keyq, setKeyq] = useState<Quotation[]>([]);
  const [proc, setProc] = useState<ProcurementDashboardResponse | null>(null);
  const [printId, setPrintId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<ProcurementDashboardResponse>(PROC_DASHBOARD_URL).then(setProc).catch(() => {});
    get<CommercialSummary>('/api/sales/summary').then(setSummary).catch(e => setError(e.message));
    get<Tender[]>('/api/sales/tenders').then(setTenders).catch(() => {});
    get<PurchaseOrderSummary[]>('/api/sales/pos').then(setPos).catch(() => {});
    get<BidBond[]>('/api/sales/bonds').then(setBonds).catch(() => {});
    get<Commission[]>('/api/sales/commissions').then(setCommissions).catch(() => {});
    get<Quotation[]>('/api/proc/promises').then(setPromises).catch(() => {});
    get<Quotation[]>('/api/sales/quotations?channel=KEY_CUSTOMER').then(setKeyq).catch(() => {});
  }, []);

  const totalQuotations = summary ? summary.promiseCount + summary.keyCustomerCount + summary.emailPostCount : 0;

  /* recent activity — merge everything by createdAt */
  const recent = useMemo<Activity[]>(() => {
    const a: (Activity & { _t: number })[] = [];
    const t = (d: string | null) => (d ? new Date(d).getTime() : 0);
    for (const p of promises) a.push({ no: p.quotationNo, type: 'Promise', party: p.customer?.customerName || p.customerName || '—', date: p.createdAt, status: p.quotationStatus || 'Draft', pill: 'pill-amber', _t: t(p.createdAt) });
    for (const k of keyq) a.push({ no: k.quotationNo, type: 'Quotation', party: k.customer?.customerName || k.customerName || '—', date: k.createdAt, status: k.quotationStatus || 'Open', pill: 'pill-blue', _t: t(k.createdAt) });
    for (const td of tenders) a.push({ no: td.tenderNo, type: 'Tender', party: td.customer || '—', date: td.createdAt, status: td.outcome, pill: 'pill-blue', _t: t(td.createdAt) });
    for (const b of bonds) a.push({ no: b.bondNo, type: 'Bid Bond', party: b.beneficiary || '—', date: b.createdAt, status: b.status, pill: 'pill-green', _t: t(b.createdAt) });
    for (const p of pos) a.push({ no: p.orderNo || `PO-${p.id}`, type: 'Purchase Order', party: p.customer?.customerName || p.customerName || '—', date: p.createdAt, status: p.status, pill: 'pill-blue', _t: t(p.createdAt) });
    for (const c of commissions) a.push({ no: c.commissionNo, type: 'Commission', party: c.salesPerson || '—', date: c.createdAt, status: c.paymentDate ? 'Paid' : 'Pending', pill: c.paymentDate ? 'pill-green' : 'pill-amber', _t: t(c.createdAt) });
    return a.sort((x, y) => y._t - x._t).slice(0, 6);
  }, [promises, keyq, tenders, bonds, pos, commissions]);

  /* upcoming tender deadlines */
  const deadlines = useMemo(() => {
    const now = Date.now();
    return tenders
      .filter(t => t.closingDate && new Date(t.closingDate).getTime() >= now)
      .sort((a, b) => new Date(a.closingDate!).getTime() - new Date(b.closingDate!).getTime())
      .slice(0, 4)
      .map(t => {
        const d = new Date(t.closingDate!);
        const daysLeft = Math.ceil((d.getTime() - now) / 86400000);
        return { t, d, daysLeft };
      });
  }, [tenders]);

  /* PO status donut */
  const donut = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of pos) counts[p.status] = (counts[p.status] ?? 0) + 1;
    const total = pos.length;
    const segs: { label: string; n: number; color: string; frac: number }[] = [];
    for (const s of Object.keys(counts)) segs.push({ label: s[0] + s.slice(1).toLowerCase(), n: counts[s], color: PO_COLORS[s] ?? '#8A8A8A', frac: total ? counts[s] / total : 0 });
    return { segs, total };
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

      {/* ---------- quotation pipeline ---------- */}
      <div className="kpi-row">
        {kpi('Pending Quotations', proc?.pendingQuotations ?? 0, 'Awaiting a decision', <IcPromise />)}
        {kpi('Quotations This Month', proc?.quotationsThisMonth ?? 0, 'Raised since the 1st', <IcPlus />)}
        {kpi('Won This Month', proc?.wonThisMonth ?? 0, 'Orders confirmed', <IcTrendUp />)}
        {kpi('Lost This Month', proc?.lostThisMonth ?? 0, 'Not awarded', <IcTender />)}
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <h2>Pending Quotations</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => nav('/procurement/stock')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <IcBox width={15} height={15} />Stock
          </button>
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr>
              <th>Our Reference</th><th>Customer</th><th>Subject</th><th>Closing Date</th><th>Status</th>
              <th className="icell" style={{ textAlign: 'right' }}>Total</th><th>Action</th>
            </tr></thead>
            <tbody>
              {(proc?.pendingList ?? []).map(p => (
                <tr key={p.id}>
                  <td className="doc mono">{p.ourReference ?? p.quotationNo ?? '—'}</td>
                  <td><b>{p.customerName ?? '—'}</b></td>
                  <td style={{ maxWidth: 260 }}>{p.subject ?? '—'}</td>
                  <td>{day(p.closingDate)}</td>
                  <td><Pill cls={statusPill(p.quotationStatus)}>{(p.quotationStatus ?? '—').toUpperCase()}</Pill></td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(p.grandTotal)}</td>
                  <td>
                    <button className="btn btn-ghost btn-sm" onClick={() => setPrintId(p.id)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <IcPrinter width={14} height={14} />Print
                    </button>
                  </td>
                </tr>
              ))}
              {(proc?.pendingList?.length ?? 0) === 0 && (
                <tr><td colSpan={7} className="empty">{proc ? 'No pending quotations.' : 'Loading…'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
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
          </div>
        </div>
      </div>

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
              <button className="qaction" onClick={() => nav('/procurement/stock')}><span className="ico"><IcBox /></span>Stock Details</button>
            </div>
          </div>
        </div>
      </div>

      {printId != null && (
        <QuotationPrint id={printId} apiBase={printApiBase('/api/proc/promises')} onClose={() => setPrintId(null)} />
      )}
    </>
  );
}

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
  );
}
