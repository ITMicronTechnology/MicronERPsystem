import { useEffect, useMemo, useState } from 'react';
import { get, post, put } from '../../api/client';
import {
  LeaveApplyReq, LeaveRec, LeaveStatus, LeaveType,
  LEAVE_TYPES, MyLeaves, leaveTypeLabel,
} from '../../api/leaveTypes';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcDownload, IcSearch, IcClose } from '../../components/icons';

/**
 * "My Leaves" — one page shared by the IT, Procurement, Logistics, Store,
 * Admin and System Admin portals.
 *
 * Layout follows the Logistics spec: the monthly balance and pending count on
 * top, the apply form next, then All / Pending / Approved / Rejected below.
 * Approving is admin-only and lives on the Admin > Leaves page.
 */

const TABS: { key: 'ALL' | LeaveStatus; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const today = () => new Date().toISOString().slice(0, 10);

const LEAVE_CSV_COLUMNS: CsvColumn<LeaveRec>[] = [
  { header: 'Type', value: l => leaveTypeLabel(l.leaveType) },
  { header: 'From', value: l => csvDate(l.fromDate) },
  { header: 'To', value: l => csvDate(l.toDate) },
  { header: 'Half Day', value: l => (l.halfDay ? 'Yes' : 'No') },
  { header: 'Days', value: l => l.days },
  { header: 'Reason', value: l => l.reason },
  { header: 'Contact During Leave', value: l => l.contactDuringLeave },
  { header: 'Status', value: l => l.status },
  { header: 'Actioned By', value: l => l.decidedByName },
  { header: 'Decision Remarks', value: l => l.decisionRemarks },
  { header: 'Decided At', value: l => csvDateTime(l.decidedAt) },
  { header: 'Applied On', value: l => csvDateTime(l.createdAt) },
];

const badgeClass = (s: LeaveStatus) =>
  s === 'APPROVED' ? 'badge b-COMPLETED'
    : s === 'REJECTED' ? 'badge b-red'
    : s === 'CANCELLED' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

const blankForm = (): LeaveApplyReq => ({
  leaveType: 'CASUAL',
  fromDate: today(),
  toDate: today(),
  halfDay: false,
  reason: '',
  contactDuringLeave: '',
});

export default function LeavesPage() {
  const [data, setData] = useState<MyLeaves | null>(null);
  const [form, setForm] = useState<LeaveApplyReq>(blankForm);
  const [tab, setTab] = useState<'ALL' | LeaveStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | LeaveType>('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    get<MyLeaves>('/api/leaves').then(setData).catch(e => setError(e.message));

  useEffect(() => { load(); }, []);

  const set = <K extends keyof LeaveApplyReq>(key: K, value: LeaveApplyReq[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  // A half day is a single date, so the "to" picker follows the "from" date.
  const onHalfDay = (checked: boolean) =>
    setForm(f => ({ ...f, halfDay: checked, toDate: checked ? f.fromDate : f.toDate }));

  const onFromDate = (v: string) =>
    setForm(f => ({ ...f, fromDate: v, toDate: f.halfDay || f.toDate < v ? v : f.toDate }));

  const submit = async () => {
    setError(''); setOk('');
    if (!form.reason.trim()) { setError('Please write a reason for the leave.'); return; }
    setSaving(true);
    try {
      await post<LeaveRec>('/api/leaves', form);
      setForm(blankForm());
      setOk('Leave request submitted. It is now pending admin approval.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const cancel = async (id: number) => {
    if (!window.confirm('Withdraw this leave request?')) return;
    setError(''); setOk('');
    try {
      await put<LeaveRec>(`/api/leaves/${id}/cancel`);
      setOk('Leave request withdrawn.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  /* A date range matches any leave that OVERLAPS it, not only those starting
   * inside it — a leave running across the month boundary still belongs to
   * both months. The dates are yyyy-MM-dd, so a string compare is a date
   * compare. */
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (data?.leaves ?? []).filter(l => {
      if (tab !== 'ALL' && l.status !== tab) return false;
      if (typeFilter !== 'ALL' && l.leaveType !== typeFilter) return false;
      if (from && l.toDate < from) return false;
      if (to && l.fromDate > to) return false;
      if (!n) return true;
      return [l.reason, l.contactDuringLeave, l.decidedByName, l.decisionRemarks,
        leaveTypeLabel(l.leaveType), l.status]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [data, tab, typeFilter, from, to, q]);

  const filtersOn = tab !== 'ALL' || typeFilter !== 'ALL' || !!from || !!to || !!q.trim();

  const clearFilters = () => {
    setTab('ALL'); setTypeFilter('ALL'); setFrom(''); setTo(''); setQ('');
  };

  const doExport = () =>
    exportCsv(tab === 'ALL' ? 'my-leaves' : `my-leaves-${tab.toLowerCase()}`, LEAVE_CSV_COLUMNS, rows);

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      {/* ---- monthly balance ---- */}
      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Total leaves this month</div>
          <div className="kpi-value">{data.monthlyEntitlement}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Monthly entitlement</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Taken this month</div>
          <div className="kpi-value">{data.takenThisMonth}</div>
          <div className="kpi-delta" style={{ color: 'var(--green)' }}>{data.remainingThisMonth} remaining</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Pending leaves</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>{data.pendingCount}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Awaiting approval</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Approved / rejected</div>
          <div className="kpi-value">{data.approvedCount} / {data.rejectedCount}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>All time</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      {/* ---- apply for leave ---- */}
      <div className="card">
        <div className="card-head"><h2>Apply for leave</h2></div>
        <div className="pad">
          <div className="grid-2">
            <div className="f-input">
              <label>Leave type</label>
              <select value={form.leaveType} onChange={e => set('leaveType', e.target.value as LeaveType)}>
                {LEAVE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="f-input">
              <label>Contact during leave</label>
              <input
                value={form.contactDuringLeave}
                onChange={e => set('contactDuringLeave', e.target.value)}
                placeholder="Phone number or email"
              />
            </div>
            <div className="f-input">
              <label>From date</label>
              <input type="date" value={form.fromDate} onChange={e => onFromDate(e.target.value)} />
            </div>
            <div className="f-input">
              <label>To date</label>
              <input
                type="date"
                value={form.toDate}
                min={form.fromDate}
                disabled={form.halfDay}
                onChange={e => set('toDate', e.target.value)}
              />
            </div>
            <div className="f-input full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.halfDay}
                  onChange={e => onHalfDay(e.target.checked)}
                  style={{ width: 16, height: 16 }}
                />
                <span>Half day (counts as 0.5 and applies to the from date only)</span>
              </label>
            </div>
            <div className="f-input full">
              <label>Reason</label>
              <textarea
                rows={3}
                value={form.reason}
                onChange={e => set('reason', e.target.value)}
                placeholder="Why do you need this leave?"
              />
            </div>
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={submit} disabled={saving}>
              {saving ? 'Submitting…' : 'Submit request'}
            </button>
            <button className="btn btn-ghost" onClick={() => { setForm(blankForm()); setError(''); setOk(''); }}>
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* ---- my leave history ---- */}
      <div className="tabs">
        {TABS.map(t => (
          <button
            key={t.key}
            className={`tab${tab === t.key ? ' active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>My leave requests</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={doExport}
              disabled={rows.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <span className="chip">{rows.length}</span>
          </div>
        </div>

        <div className="pad" style={{ paddingBottom: 14 }}>
          <div className="tbar">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Leave type</span>
              <select value={typeFilter}
                onChange={e => setTypeFilter(e.target.value as 'ALL' | LeaveType)}>
                <option value="ALL">All types</option>
                {LEAVE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">From</span>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">To</span>
              <input type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} className="grow">
              <span className="tbar-label">Search</span>
              <div className="searchbox grow clearable">
                <span className="ico"><IcSearch /></span>
                <input value={q} onChange={e => setQ(e.target.value)}
                  placeholder="Search…" />
                {q && (
                  <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                    <IcClose width={14} height={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Type</th><th>From</th><th>To</th><th>Days</th>
              <th>Reason</th><th>Status</th><th>Actioned by</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} style={{ color: 'var(--muted)' }}>
                  {filtersOn ? 'No leave requests match the current filters.' : 'No leave requests yet.'}
                </td>
              </tr>
            )}
            {rows.map(l => (
              <tr key={l.id}>
                <td>{leaveTypeLabel(l.leaveType)}</td>
                <td className="mono">{l.fromDate}</td>
                <td className="mono">{l.halfDay ? 'Half day' : l.toDate}</td>
                <td>{l.days}</td>
                <td style={{ maxWidth: 260 }}>{l.reason}</td>
                <td><span className={badgeClass(l.status)}>{l.status}</span></td>
                <td>
                  {l.decidedByName
                    ? <>{l.decidedByName}{l.decisionRemarks ? <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l.decisionRemarks}</div> : null}</>
                    : <span style={{ color: 'var(--faint)' }}>—</span>}
                </td>
                <td>
                  {l.status === 'PENDING' && (
                    <button className="btn btn-danger" onClick={() => cancel(l.id)}>Withdraw</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
