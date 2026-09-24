import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { RepairItemDto } from '../../api/itTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Admin > Repair Items (Returns).
 *
 * Both lists come from the support jobs: anything not completed is still in
 * for repair, anything completed is history. One filter row drives which of
 * the two endpoints is shown, searches it and exports exactly what is on
 * screen; double-clicking a row opens the whole record in a pop-up.
 *
 * The client's "spair parts request ( not comes )" means no spare-parts
 * request feature here — there never was one and none has been added.
 */

type Tab = 'OPEN' | 'HISTORY';

const badgeClass = (s: string) =>
  s === 'COMPLETED' ? 'badge b-COMPLETED'
    : s === 'IN_PROGRESS' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

const statusLabel = (s: string) => s.replace(/_/g, ' ').toLowerCase();

export default function AdminRepairItemsPage() {
  const [tab, setTab] = useState<Tab>('OPEN');
  const [open, setOpen] = useState<RepairItemDto[]>([]);
  const [history, setHistory] = useState<RepairItemDto[]>([]);
  const [q, setQ] = useState('');
  const [officer, setOfficer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<RepairItemDto | null>(null);

  /* Both lists are fetched once so the dropdown can show how many are in each
     without a round trip every time it changes. */
  useEffect(() => {
    setLoading(true);
    setError('');
    Promise.all([
      get<RepairItemDto[]>('/api/admin/repair-items'),
      get<RepairItemDto[]>('/api/admin/repair-items/history'),
    ])
      .then(([o, h]) => { setOpen(o ?? []); setHistory(h ?? []); })
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const rows = tab === 'OPEN' ? open : history;

  /* The search runs over the loaded list so the tab counts, the table and the
     export all agree on "what is on screen". */
  const visibleRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(r => {
      if (officer === 'UNASSIGNED' ? !!r.assignedToName
        : officer && (r.assignedToName ?? '') !== officer) return false;
      if (!term) return true;
      return [
        r.jobNo, r.customerName, r.company, r.contactNo, r.productType, r.productName,
        r.serial, r.invoice, r.reportedIssue, r.problemFound, r.givenSolution,
        r.status, r.assignedToName,
      ].some(v => (v ?? '').toString().toLowerCase().includes(term));
    });
  }, [rows, q, officer]);

  /** Officers holding something in this list, so no option returns nothing. */
  const officers = useMemo(
    () => Array.from(new Set(rows.map(r => (r.assignedToName ?? '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  const emergencies = visibleRows.filter(r => r.emergency).length;
  const unassigned = visibleRows.filter(r => !r.assignedToName).length;
  const filtersOn = !!q.trim() || !!officer;

  const doExport = () => exportCsv<RepairItemDto>(
    tab === 'OPEN' ? 'repair-items' : 'repair-items-completed',
    [
      { header: 'Job No',         value: r => r.jobNo },
      { header: 'Customer',       value: r => r.customerName ?? '' },
      { header: 'Company',        value: r => r.company ?? '' },
      { header: 'Contact No',     value: r => r.contactNo ?? '' },
      { header: 'Product Type',   value: r => r.productType ?? '' },
      { header: 'Product',        value: r => r.productName ?? '' },
      { header: 'Serial',         value: r => r.serial ?? '' },
      { header: 'Invoice',        value: r => r.invoice ?? '' },
      { header: 'Reported Issue', value: r => r.reportedIssue ?? '' },
      { header: 'Problem Found',  value: r => r.problemFound ?? '' },
      { header: 'Given Solution', value: r => r.givenSolution ?? '' },
      { header: 'Status',         value: r => r.status },
      { header: 'Emergency',      value: r => (r.emergency ? 'Yes' : 'No') },
      { header: 'Officer',        value: r => r.assignedToName ?? '' },
      { header: 'Received',       value: r => csvDateTime(r.createdAt) },
      { header: 'Completed',      value: r => csvDateTime(r.completedAt) },
    ],
    visibleRows
  );

  const detailRows = (r: RepairItemDto): DetailRow[] => [
    { label: 'Job no', value: r.jobNo },
    { label: 'Status', value: <span className={badgeClass(r.status)}>{statusLabel(r.status)}</span> },
    { label: 'Emergency', value: r.emergency ? 'Yes — emergency job' : 'No' },
    { label: 'Customer', value: r.customerName },
    { label: 'Company', value: r.company },
    { label: 'Contact no', value: r.contactNo },
    { label: 'Product', value: r.productName },
    { label: 'Product type', value: r.productType },
    { label: 'Serial', value: r.serial },
    { label: 'Invoice', value: r.invoice },
    { label: 'Officer', value: r.assignedToName ?? 'Unassigned' },
    { label: 'Received', value: csvDateTime(r.createdAt) },
    { label: 'Completed', value: csvDateTime(r.completedAt) },
    { label: 'Reported issue', value: r.reportedIssue, full: true },
    { label: 'Problem found', value: r.problemFound, full: true },
    { label: 'Given solution', value: r.givenSolution, full: true },
  ];

  return (
    <>
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">{tab === 'OPEN' ? 'In repair' : 'Completed'}</div>
          <div className="v">{visibleRows.length}</div>
          <div className="s">{tab === 'OPEN' ? 'on the bench right now' : 'repairs closed, all time'}</div>
        </div>
        <div className={`fig${emergencies ? '' : ' green'}`}>
          <div className="k">Emergency</div>
          <div className="v">{emergencies}</div>
          <div className="s">{emergencies ? 'needs attention first' : 'nothing urgent'}</div>
        </div>
        <div className="fig amber">
          <div className="k">Unassigned</div>
          <div className="v">{unassigned}</div>
          <div className="s">no officer picked it up</div>
        </div>
        <div className="fig">
          <div className="k">With serial</div>
          <div className="v">{visibleRows.filter(r => r.serial).length}</div>
          <div className="s">traceable units</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Repair items</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost"
                    onClick={() => { setQ(''); setOfficer(''); }} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export"
                    onClick={doExport} disabled={visibleRows.length === 0}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="rep-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="rep-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search…"
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="rep-stage">Stage</label>
            <select id="rep-stage" className="tbar-select"
                    value={tab} onChange={e => setTab(e.target.value as Tab)}>
              <option value="OPEN">In repair ({open.length})</option>
              <option value="HISTORY">Completed ({history.length})</option>
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="rep-officer">Officer</label>
            <select id="rep-officer" className="tbar-select"
                    value={officer} onChange={e => setOfficer(e.target.value)}>
              <option value="">All officers</option>
              <option value="UNASSIGNED">Unassigned</option>
              {officers.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a row to see full details.
        </div>

        <table className="dtable">
          <thead>
            <tr>
              <th>Job no</th><th>Customer</th><th>Product</th><th>Serial</th>
              <th>Invoice</th><th>Issue</th>
              {tab === 'HISTORY' && <><th>Problem found</th><th>Solution</th></>}
              <th>Status</th><th>Officer</th>
              <th>{tab === 'OPEN' ? 'Received' : 'Completed'}</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={12} style={{ color: 'var(--muted)' }}>Loading…</td></tr>}
            {!loading && visibleRows.length === 0 && (
              <tr><td colSpan={12} className="empty">
                {rows.length === 0 ? 'Nothing here.' : 'Nothing matches this search.'}
              </td></tr>
            )}
            {!loading && visibleRows.map(r => (
              <tr key={r.jobId} className="dbl" onDoubleClick={() => setDetails(r)}>
                <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                  {r.jobNo}
                  {r.emergency && <span className="tag-urgent">URGENT</span>}
                </td>
                <td>
                  <b>{r.customerName ?? '—'}</b>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.company ?? r.contactNo ?? ''}</div>
                </td>
                <td>
                  {r.productName ?? '—'}
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.productType ?? ''}</div>
                </td>
                <td className="mono">{r.serial ?? '—'}</td>
                <td className="mono">{r.invoice ?? '—'}</td>
                <td style={{ maxWidth: 220 }}>{r.reportedIssue ?? '—'}</td>
                {tab === 'HISTORY' && (
                  <>
                    <td style={{ maxWidth: 200 }}>{r.problemFound ?? '—'}</td>
                    <td style={{ maxWidth: 200 }}>{r.givenSolution ?? '—'}</td>
                  </>
                )}
                <td><span className={badgeClass(r.status)}>{statusLabel(r.status)}</span></td>
                <td>{r.assignedToName ?? <span style={{ color: 'var(--faint)' }}>Unassigned</span>}</td>
                <td>{csvDateTime(tab === 'OPEN' ? r.createdAt : r.completedAt) || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={`Repair item ${details.jobNo}`}
          subtitle={[details.productName, details.serial, details.customerName].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        />
      )}
    </>
  );
}
