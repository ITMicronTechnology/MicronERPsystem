import { useEffect, useMemo, useState } from 'react';
import { get, post, put } from '../../api/client';
import {
  LeaveApplyReq, LeaveRec, LeaveStatus, LeaveType,
  LEAVE_TYPES, MyLeaves, leaveTypeLabel,
} from '../../api/leaveTypes';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcDownload, IcSearch, IcClose } from '../../components/icons';

/**
 * "My Leaves" — one page shared by the IT, Procurement, Logistics, Store,
 * Admin and System Admin portals.
 *
 * The balance sits on top, then the request history. Applying is a pop-up
 * rather than a permanent form: you apply for leave occasionally and check on
 * a request often, so the history is the page and the form is the interruption.
 * Approving is admin-only and lives on the Admin > Leaves page.
 */

const STATUSES: LeaveStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];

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

/** Approved is settled, rejected is a refusal, cancelled is neither. */
const tone = (s: LeaveStatus) =>
  s === 'APPROVED' ? 'ok'
    : s === 'REJECTED' ? 'bad'
    : s === 'CANCELLED' ? 'off'
    : 'wait';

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
  const [showForm, setShowForm] = useState(false);

  const [status, setStatus] = useState<'ALL' | LeaveStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | LeaveType>('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [q, setQ] = useState('');
  const [details, setDetails] = useState<LeaveRec | null>(null);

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

  const openForm = () => { setForm(blankForm()); setError(''); setOk(''); setShowForm(true); };

  const submit = async () => {
    setError(''); setOk('');
    if (!form.reason.trim()) { setError('Please write a reason for the leave.'); return; }
    setSaving(true);
    try {
      await post<LeaveRec>('/api/leaves', form);
      setForm(blankForm());
      setShowForm(false);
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
      setDetails(null);
      setOk('Leave request withdrawn.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const all = useMemo(() => data?.leaves ?? [], [data]);

  /* A date range matches any leave that OVERLAPS it, not only those starting
   * inside it — a leave running across the month boundary still belongs to
   * both months. The dates are yyyy-MM-dd, so a string compare is a date
   * compare. */
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter(l => {
      if (status !== 'ALL' && l.status !== status) return false;
      if (typeFilter !== 'ALL' && l.leaveType !== typeFilter) return false;
      if (from && l.toDate < from) return false;
      if (to && l.fromDate > to) return false;
      if (!n) return true;
      return [l.reason, l.contactDuringLeave, l.decidedByName, l.decisionRemarks,
        leaveTypeLabel(l.leaveType), l.status]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [all, status, typeFilter, from, to, q]);

  const filtersOn = status !== 'ALL' || typeFilter !== 'ALL' || !!from || !!to || !!q.trim();

  const clearFilters = () => {
    setStatus('ALL'); setTypeFilter('ALL'); setFrom(''); setTo(''); setQ('');
  };

  const doExport = () =>
    exportCsv(status === 'ALL' ? 'my-leaves' : `my-leaves-${status.toLowerCase()}`, LEAVE_CSV_COLUMNS, rows);

  /** Days across whatever the filters left — the history's own total. */
  const daysShown = rows.reduce((n, l) => n + (Number(l.days) || 0), 0);

  const detailRows = (l: LeaveRec): DetailRow[] => [
    { label: 'Leave type', value: leaveTypeLabel(l.leaveType) },
    { label: 'Status', value: <span className={`state ${tone(l.status)}`}>{l.status.toLowerCase()}</span> },
    { label: 'From', value: <span className="mono">{l.fromDate}</span> },
    { label: 'To', value: <span className="mono">{l.halfDay ? `${l.fromDate} (half day)` : l.toDate}</span> },
    { label: 'Days', value: <b>{l.days}</b> },
    { label: 'Applied on', value: csvDateTime(l.createdAt) || '—' },
    { label: 'Contact during leave', value: l.contactDuringLeave },
    { label: 'Actioned by', value: l.decidedByName },
    { label: 'Decided at', value: csvDateTime(l.decidedAt) || '—' },
    { label: 'Reason', value: l.reason, full: true },
    { label: 'Decision remarks', value: l.decisionRemarks, full: true },
  ];

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      {/* ---- monthly balance ---- */}
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Entitlement this month</div>
          <div className="v">{data.monthlyEntitlement}</div>
          <div className="s">days you may take</div>
        </div>
        <div className="fig green">
          <div className="k">Remaining this month</div>
          <div className="v">{data.remainingThisMonth}</div>
          <div className="s">{data.takenThisMonth} already taken</div>
        </div>
        <div className={`fig${data.pendingCount ? ' amber' : ''}`}>
          <div className="k">Pending</div>
          <div className="v">{data.pendingCount}</div>
          <div className="s">awaiting approval</div>
        </div>
        <div className="fig">
          <div className="k">Approved / rejected</div>
          <div className="v">{data.approvedCount} / {data.rejectedCount}</div>
          <div className="s">all time</div>
        </div>
      </div>

      {/* ---- apply for leave ---- */}
      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <div className="modal-panel form-modal" role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>Apply for leave</h3>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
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
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={submit} disabled={saving}>
                  {saving ? 'Submitting…' : 'Submit request'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---- my leave history ---- */}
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
            <button type="button" className="btn btn-primary" onClick={openForm}>
              ＋ Apply for leave
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="lv-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input id="lv-q" value={q} onChange={e => setQ(e.target.value)} placeholder="Search…" />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="lv-status">Status</label>
            <select id="lv-status" className="tbar-select"
                    value={status} onChange={e => setStatus(e.target.value as 'ALL' | LeaveStatus)}>
              <option value="ALL">All requests ({all.length})</option>
              {STATUSES.map(s => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase()} ({all.filter(l => l.status === s).length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="lv-type">Leave type</label>
            <select id="lv-type" className="tbar-select"
                    value={typeFilter} onChange={e => setTypeFilter(e.target.value as 'ALL' | LeaveType)}>
              <option value="ALL">All types</option>
              {LEAVE_TYPES.map(t => (
                <option key={t.value} value={t.value}>
                  {t.label} ({all.filter(l => l.leaveType === t.value).length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field fb-narrow">
            <label htmlFor="lv-from">From</label>
            <input id="lv-from" type="date" value={from} onChange={e => setFrom(e.target.value)} />
          </div>

          <div className="fb-field fb-narrow">
            <label htmlFor="lv-to">To</label>
            <input id="lv-to" type="date" value={to} min={from || undefined}
                   onChange={e => setTo(e.target.value)} />
          </div>
        </div>

  

        <table>
          <thead>
            <tr>
              <th>Type</th><th>From</th><th>To</th><th>Days</th>
              <th>Reason</th><th>Status</th><th>Actioned by</th><th />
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
              <tr key={l.id} className="dbl" onDoubleClick={() => setDetails(l)}>
                <td><b>{leaveTypeLabel(l.leaveType)}</b></td>
                <td className="mono">{l.fromDate}</td>
                <td className="mono">{l.halfDay ? 'Half day' : l.toDate}</td>
                <td style={{ fontWeight: 700 }}>{l.days}</td>
                <td style={{ maxWidth: 260 }}>{l.reason}</td>
                <td><span className={`state ${tone(l.status)}`}>{l.status.toLowerCase()}</span></td>
                <td>
                  {l.decidedByName
                    ? <>
                        {l.decidedByName}
                        {l.decisionRemarks && (
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l.decisionRemarks}</div>
                        )}
                      </>
                    : <span className="muted">—</span>}
                </td>
                <td>
                  {l.status === 'PENDING' && (
                    <button className="btn btn-danger" style={{ padding: '5px 10px' }}
                            onClick={() => cancel(l.id)}>Withdraw</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={leaveTypeLabel(details.leaveType)}
          subtitle={`${details.fromDate}${details.halfDay ? ' · half day' : ` → ${details.toDate}`} · ${details.days} day${details.days === 1 ? '' : 's'}`}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            details.status === 'PENDING'
              ? <button type="button" className="btn btn-danger" onClick={() => cancel(details.id)}>
                  Withdraw request
                </button>
              : undefined
          }
        />
      )}
    </>
  );
}
