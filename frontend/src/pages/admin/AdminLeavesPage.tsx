import { useEffect, useMemo, useState } from 'react';
import { get, put } from '../../api/client';
import {
  AdminLeaves, LeaveBalanceRow, LeaveRec, LeaveStatus, LeaveType,
  LEAVE_TYPES, TRACKED_LEAVE_TYPES, balanceFor, leaveDays, leaveTypeLabel,
} from '../../api/leaveTypes';
import { csvDate, csvDateTime, exportCsv } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Admin / System Admin leave console.
 *
 * Two views behind one switch:
 *
 *  - Requests — the approval console. Only Admin and System Admin can decide
 *    a request; the endpoint sits under /api/admin so the backend enforces it
 *    too, and every decision records who made it. The leave-type filter also
 *    isolates short leaves and half days, and the export writes exactly the
 *    rows the filters show.
 *  - Remaining Leaves — this year's entitlement against what has been taken:
 *    casual 7, medical 7, maternity 84, parents 3. Short leaves and half days
 *    are deducted in fractions of a day, so they are reported in their own
 *    columns rather than capped.
 */

const TABS: { key: 'ALL' | LeaveStatus; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'ALL', label: 'All' },
];

/** "Half day" filters on the row's flag; everything else on the leave type. */
type TypeFilter = 'ALL' | 'HALF' | LeaveType;

const TYPE_FILTERS: { key: TypeFilter; label: string }[] = [
  { key: 'ALL', label: 'All leave types' },
  { key: 'SHORT', label: 'Short leave' },
  { key: 'HALF', label: 'Half day' },
  ...LEAVE_TYPES.filter(t => t.value !== 'SHORT').map(t => ({ key: t.value as TypeFilter, label: t.label })),
];

const badgeClass = (s: LeaveStatus) =>
  s === 'APPROVED' ? 'badge b-COMPLETED'
    : s === 'REJECTED' ? 'badge b-red'
    : s === 'CANCELLED' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

/** Every field of one request, for the double-click pop-up. */
const requestDetailRows = (l: LeaveRec): DetailRow[] => [
  { label: 'Employee', value: l.employeeName },
  { label: 'Designation', value: l.designation },
  { label: 'Department', value: l.department },
  { label: 'Status', value: <span className={badgeClass(l.status)}>{l.status.toLowerCase()}</span> },
  { label: 'Leave type', value: leaveTypeLabel(l.leaveType) },
  { label: 'Half day', value: l.halfDay ? 'Yes — 0.5 deducted' : 'No' },
  { label: 'From', value: csvDate(l.fromDate) },
  { label: 'To', value: l.halfDay ? 'Half day' : csvDate(l.toDate) },
  { label: 'Days', value: leaveDays(l.days) },
  { label: 'Contact during leave', value: l.contactDuringLeave },
  { label: 'Applied on', value: csvDateTime(l.createdAt) },
  { label: 'Actioned by', value: l.decidedByName },
  { label: 'Actioned on', value: csvDateTime(l.decidedAt) },
  { label: 'Reason', value: l.reason, full: true },
  { label: 'Decision remarks', value: l.decisionRemarks, full: true },
];

const YEAR_NOW = new Date().getFullYear();
const YEARS = [YEAR_NOW, YEAR_NOW - 1, YEAR_NOW - 2];

/** 0 left is a problem, anything left is fine. */
const remainingColor = (remaining: number) => (remaining <= 0 ? 'var(--red)' : 'var(--green)');

export default function AdminLeavesPage() {
  const [view, setView] = useState<'REQUESTS' | 'BALANCES'>('REQUESTS');
  const [rDetails, setRDetails] = useState<LeaveRec | null>(null);

  /* ---- requests console ---- */
  const [data, setData] = useState<AdminLeaves | null>(null);
  const [tab, setTab] = useState<'ALL' | LeaveStatus>('PENDING');
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  /* ---- remaining leaves ---- */
  const [balances, setBalances] = useState<LeaveBalanceRow[]>([]);
  const [year, setYear] = useState(YEAR_NOW);
  const [bq, setBq] = useState('');
  const [bLoading, setBLoading] = useState(false);
  const [bDetails, setBDetails] = useState<LeaveBalanceRow | null>(null);

  const load = (status = tab, search = q) => {
    const params = new URLSearchParams();
    if (status !== 'ALL') params.set('status', status);
    if (search.trim()) params.set('q', search.trim());
    const qs = params.toString();
    return get<AdminLeaves>(`/api/admin/leaves${qs ? `?${qs}` : ''}`)
      .then(setData)
      .catch(e => setError(e.message));
  };

  const loadBalances = (y = year, search = bq) => {
    const params = new URLSearchParams();
    params.set('year', String(y));
    if (search.trim()) params.set('q', search.trim());
    setBLoading(true);
    return get<LeaveBalanceRow[]>(`/api/admin/leaves/balances?${params.toString()}`)
      .then(setBalances)
      .catch(e => setError((e as Error).message))
      .finally(() => setBLoading(false));
  };

  /* Both searches run as you type — the Search buttons are gone, so the list
     has to follow the box. Debounced so a keystroke is not a request. */
  useEffect(() => {
    const t = window.setTimeout(() => load(tab, q), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, q]);

  useEffect(() => {
    if (view !== 'BALANCES') return;
    setError('');
    const t = window.setTimeout(() => loadBalances(year, bq), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, year, bq]);

  const decide = async (l: LeaveRec, action: 'APPROVE' | 'REJECT') => {
    const verb = action === 'APPROVE' ? 'Approve' : 'Reject';
    const remarks = window.prompt(`${verb} ${l.employeeName}'s ${leaveTypeLabel(l.leaveType)} leave.\nRemarks (optional):`, '');
    if (remarks === null) return;           // cancelled the dialog

    setError(''); setOk(''); setBusyId(l.id);
    try {
      await put<LeaveRec>(`/api/admin/leaves/${l.id}/decide`, { action, remarks });
      setOk(`${l.employeeName}'s leave was ${action === 'APPROVE' ? 'approved' : 'rejected'}.`);
      await load(tab, q);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const allRequests = data?.leaves ?? [];

  const visibleRequests = useMemo(() => allRequests.filter(l => {
    if (typeFilter === 'ALL') return true;
    if (typeFilter === 'HALF') return l.halfDay;
    return l.leaveType === typeFilter;
  }), [allRequests, typeFilter]);

  const requestFiltersOn = tab !== 'PENDING' || typeFilter !== 'ALL' || !!q.trim();
  const clearRequestFilters = () => { setTab('PENDING'); setTypeFilter('ALL'); setQ(''); };

  const exportRequests = () => exportCsv<LeaveRec>('leave-requests', [
    { header: 'Employee',    value: l => l.employeeName },
    { header: 'Department',  value: l => l.department ?? '' },
    { header: 'Leave Type',  value: l => leaveTypeLabel(l.leaveType) },
    { header: 'From',        value: l => csvDate(l.fromDate) },
    { header: 'To',          value: l => csvDate(l.toDate) },
    { header: 'Days',        value: l => leaveDays(l.days) },
    { header: 'Half Day',    value: l => (l.halfDay ? 'Yes' : 'No') },
    { header: 'Reason',      value: l => l.reason },
    { header: 'Status',      value: l => l.status },
    { header: 'Actioned By', value: l => l.decidedByName ?? '' },
    { header: 'Actioned At', value: l => csvDateTime(l.decidedAt) },
    { header: 'Remarks',     value: l => l.decisionRemarks ?? '' },
  ], visibleRequests);

  const exportBalances = () => exportCsv<LeaveBalanceRow>(`leave-balances-${year}`, [
    { header: 'Employee',    value: r => r.employeeName },
    { header: 'Department',  value: r => r.department ?? '' },
    { header: 'Designation', value: r => r.designation ?? '' },
    { header: 'Year',        value: r => r.year },
    ...TRACKED_LEAVE_TYPES.flatMap(t => ([
      { header: `${t.label} Entitled`,  value: (r: LeaveBalanceRow) => leaveDays(balanceFor(r, t.type).entitled) },
      { header: `${t.label} Taken`,     value: (r: LeaveBalanceRow) => leaveDays(balanceFor(r, t.type).taken) },
      { header: `${t.label} Remaining`, value: (r: LeaveBalanceRow) => leaveDays(balanceFor(r, t.type).remaining) },
    ])),
    { header: 'Short Leave Days', value: r => leaveDays(r.shortLeaveDays) },
    { header: 'Half Days',        value: r => leaveDays(r.halfDayCount) },
    { header: 'Pending',          value: r => leaveDays(r.pendingDays) },
    { header: 'Total Remaining',  value: r => leaveDays(r.totalRemaining) },
  ], balances);

  const balanceDetailRows = (r: LeaveBalanceRow): DetailRow[] => [
    { label: 'Employee', value: r.employeeName },
    { label: 'Department', value: r.department },
    { label: 'Designation', value: r.designation },
    { label: 'Year', value: r.year },
    ...r.balances.map(b => ({
      label: leaveTypeLabel(b.leaveType),
      value: b.entitlementTracked
        ? `${leaveDays(b.remaining)} of ${leaveDays(b.entitled)} left — taken ${leaveDays(b.taken)}, pending ${leaveDays(b.pending)}`
        : `Taken ${leaveDays(b.taken)}, pending ${leaveDays(b.pending)} — no fixed entitlement`,
    })),
    { label: 'Short leave (days)', value: leaveDays(r.shortLeaveDays) },
    { label: 'Half days', value: leaveDays(r.halfDayCount) },
    { label: 'Pending days', value: leaveDays(r.pendingDays) },
    { label: 'Total entitled', value: leaveDays(r.totalEntitled) },
    { label: 'Total taken', value: leaveDays(r.totalTaken) },
    { label: 'Total remaining', value: leaveDays(r.totalRemaining) },
  ];

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="view-switch">
        <select
          id="lv-view"
          aria-label="View"
          className="tbar-select"
          value={view}
          onChange={e => setView(e.target.value as 'REQUESTS' | 'BALANCES')}
        >
          <option value="REQUESTS">Requests ({allRequests.length})</option>
          <option value="BALANCES">
            Remaining leaves{balances.length ? ` (${balances.length})` : ''}
          </option>
        </select>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && view === 'REQUESTS' && <div className="ok">{ok}</div>}

      {/* ================================================================= */}
      {/* Requests — the approval console                                    */}
      {/* ================================================================= */}
      {view === 'REQUESTS' && (
        <>
          <div className="figs figs-4">
            <div className="fig amber">
              <div className="k">Pending</div>
              <div className="v">{data.pending}</div>
              <div className="s">waiting on a decision</div>
            </div>
            <div className="fig green">
              <div className="k">Approved</div>
              <div className="v">{data.approvedThisMonth}</div>
              <div className="s">this month, since the 1st</div>
            </div>
            <div className="fig">
              <div className="k">Rejected</div>
              <div className="v">{data.rejectedThisMonth}</div>
              <div className="s">this month, since the 1st</div>
            </div>
            <div className="fig">
              <div className="k">On leave today</div>
              <div className="v">{data.onLeaveToday}</div>
              <div className="s">
                {data.onLeaveTodayList.map(l => l.employeeName).join(', ') || 'everyone is in'}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Leave requests</h2>
              <div className="head-tools">
                <button type="button" className="btn btn-ghost" onClick={clearRequestFilters}
                        disabled={!requestFiltersOn}>
                  Clear filters
                </button>
                <button type="button" className="btn btn-export"
                        onClick={exportRequests} disabled={visibleRequests.length === 0}>
                  <IcDownload width={16} height={16} /> Download Excel
                </button>
              </div>
            </div>

            <div className="filter-bar">
              <div className="fb-field fb-grow">
                <label htmlFor="lv-q">Search</label>
                <div className="searchbox clearable">
                  <span className="ico"><IcSearch /></span>
                  <input
                    id="lv-q"
                    value={q}
                    onChange={e => setQ(e.target.value)}
                    placeholder="Search..."
                  />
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
                        value={tab} onChange={e => setTab(e.target.value as 'ALL' | LeaveStatus)}>
                  {TABS.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>

              <div className="fb-field">
                <label htmlFor="lv-type">Leave type</label>
                <select id="lv-type" className="tbar-select"
                        value={typeFilter} onChange={e => setTypeFilter(e.target.value as TypeFilter)}>
                  {TYPE_FILTERS.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>
            </div>

            <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
              Double-click a row to see full details.
            </div>

            <table>
              <thead>
                <tr>
                  <th>Employee</th><th>Department</th><th>Type</th>
                  <th>From</th><th>To</th><th>Days</th>
                  <th>Reason</th><th>Contact</th><th>Status</th><th>Actioned by</th><th></th>
                </tr>
              </thead>
              <tbody>
                {visibleRequests.length === 0 && (
                  <tr><td colSpan={11} style={{ color: 'var(--muted)' }}>No leave requests match this filter.</td></tr>
                )}
                {visibleRequests.map(l => (
                  <tr key={l.id} className="dbl" onDoubleClick={() => setRDetails(l)}>
                    <td>
                      <b>{l.employeeName}</b>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l.designation ?? '—'}</div>
                    </td>
                    <td>{l.department ?? '—'}</td>
                    <td>
                      {leaveTypeLabel(l.leaveType)}
                      {l.halfDay && <div style={{ fontSize: 11, color: 'var(--muted)' }}>Half day — 0.5 deducted</div>}
                    </td>
                    <td className="mono">{l.fromDate}</td>
                    <td className="mono">{l.halfDay ? 'Half day' : l.toDate}</td>
                    <td>{leaveDays(l.days)}</td>
                    <td style={{ maxWidth: 220 }}>{l.reason}</td>
                    <td>{l.contactDuringLeave ?? '—'}</td>
                    <td><span className={badgeClass(l.status)}>{l.status}</span></td>
                    <td>
                      {l.decidedByName
                        ? <>
                            <b>{l.decidedByName}</b>
                            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                              {l.decidedAt ? new Date(l.decidedAt).toLocaleString('en-GB') : ''}
                              {l.decisionRemarks ? ` — ${l.decisionRemarks}` : ''}
                            </div>
                          </>
                        : <span style={{ color: 'var(--faint)' }}>—</span>}
                    </td>
                    <td onDoubleClick={e => e.stopPropagation()}>
                      {l.status === 'PENDING' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-primary"
                            disabled={busyId === l.id}
                            onClick={() => decide(l, 'APPROVE')}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-danger"
                            disabled={busyId === l.id}
                            onClick={() => decide(l, 'REJECT')}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* Remaining leaves — entitlement against what has been taken         */}
      {/* ================================================================= */}
      {view === 'BALANCES' && (
        <div className="card">
          <div className="card-head">
            <h2>Remaining leaves — {year}</h2>
            <div className="head-tools">
              <button type="button" className="btn btn-ghost"
                      onClick={() => { setBq(''); setYear(YEAR_NOW); }}
                      disabled={!bq && year === YEAR_NOW}>
                Clear filters
              </button>
              <button type="button" className="btn btn-export"
                      onClick={exportBalances} disabled={balances.length === 0}>
                <IcDownload width={16} height={16} /> Download Excel
              </button>
            </div>
          </div>

          <div className="filter-bar">
            <div className="fb-field fb-grow">
              <label htmlFor="bal-q">Search</label>
              <div className="searchbox clearable">
                <span className="ico"><IcSearch /></span>
                <input
                  id="bal-q"
                  value={bq}
                  onChange={e => setBq(e.target.value)}
                  placeholder="Search..."
                />
                {bq && (
                  <button type="button" className="clear-search" onClick={() => setBq('')} aria-label="Clear search">
                    <IcClose width={14} height={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="fb-field">
              <label htmlFor="bal-year">Year</label>
              <select id="bal-year" className="tbar-select"
                      value={year} onChange={e => setYear(Number(e.target.value))}>
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
            Double-click a row to see full details. Short leaves and half days are deducted in fractions of a day.
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="dtable">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  {TRACKED_LEAVE_TYPES.map(t => (
                    <th key={t.type}>{t.label} ({t.entitled})</th>
                  ))}
                  <th>Short Leave (days)</th>
                  <th>Half Days</th>
                  <th>Pending</th>
                  <th>Total Remaining</th>
                </tr>
              </thead>
              <tbody>
                {bLoading && (
                  <tr><td colSpan={TRACKED_LEAVE_TYPES.length + 6} style={{ color: 'var(--muted)' }}>Loading…</td></tr>
                )}
                {!bLoading && balances.length === 0 && (
                  <tr><td colSpan={TRACKED_LEAVE_TYPES.length + 6} className="empty">
                    No employees match this year and search.
                  </td></tr>
                )}
                {!bLoading && balances.map(r => (
                  <tr key={`${r.employeeId ?? r.employeeName}-${r.year}`} className="dbl"
                      onDoubleClick={() => setBDetails(r)}>
                    <td>
                      <b>{r.employeeName}</b>
                      <div className="muted" style={{ fontSize: 11 }}>{r.designation ?? '—'}</div>
                    </td>
                    <td>{r.department ?? '—'}</td>
                    {TRACKED_LEAVE_TYPES.map(t => {
                      const b = balanceFor(r, t.type);
                      return (
                        <td key={t.type}>
                          <b style={{ color: remainingColor(b.remaining) }}>{leaveDays(b.remaining)}</b>
                          <span className="muted"> / {leaveDays(b.entitled)}</span>
                        </td>
                      );
                    })}
                    <td>{leaveDays(r.shortLeaveDays)}</td>
                    <td>{leaveDays(r.halfDayCount)}</td>
                    <td>{leaveDays(r.pendingDays)}</td>
                    <td>
                      <b style={{ color: remainingColor(r.totalRemaining) }}>{leaveDays(r.totalRemaining)}</b>
                      <span className="muted"> / {leaveDays(r.totalEntitled)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rDetails && (
        <DetailsModal
          title={`${rDetails.employeeName} — ${leaveTypeLabel(rDetails.leaveType)} leave`}
          subtitle={[rDetails.department, rDetails.designation].filter(Boolean).join(' · ')}
          rows={requestDetailRows(rDetails)}
          onClose={() => setRDetails(null)}
        />
      )}

      {bDetails && (
        <DetailsModal
          title={`${bDetails.employeeName} — leave balance ${bDetails.year}`}
          subtitle={[bDetails.department, bDetails.designation].filter(Boolean).join(' · ')}
          rows={balanceDetailRows(bDetails)}
          onClose={() => setBDetails(null)}
        >
          <div className="dbl-hint">
            Casual 7, medical 7, maternity 84 and parents 3 days are the yearly entitlements.
            Short leave and half days are deducted in fractions of a day — a half day costs 0.5 —
            and annual and no-pay leave carry no fixed entitlement, so they are reported rather than capped.
          </div>
        </DetailsModal>
      )}
    </>
  );
}
