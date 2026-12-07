import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import {
  DELIVERY_MODES, DeliveryJobRec, DeliveryJobReq, DeliveryMode,
} from '../../api/logisticsTypes';
import { dateTime } from '../../api/itTypes';
import { exportCsv, csvDateTime } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcDownload, IcSearch, IcClose } from '../../components/icons';

/**
 * Send a product to logistics — the IT desk asking a delivery officer to move
 * a unit, typically out to a supplier for warranty and back again.
 *
 * The request lands in the logistics portal flagged as an IT department job,
 * where an officer picks it up. The table below is filterable and exports
 * exactly the rows left on screen.
 */

interface RequestForm {
  customerName: string;
  address: string;
  productDetails: string;
  quantity: string;
  invoice: string;
  deliveryMode: DeliveryMode;
  issueDate: string;
}

const blankForm = (): RequestForm => ({
  customerName: '',
  address: '',
  productDetails: '',
  quantity: '1',
  invoice: '',
  deliveryMode: 'VEHICLE',
  issueDate: '',
});

const modeLabel = (m: DeliveryJobRec['deliveryMode']) =>
  m === 'PICK_ME' ? 'Pick me' : m === 'VEHICLE' ? 'Vehicle' : '—';

const statusLabel = (s: DeliveryJobRec['status']) => s.replace('_', ' ').toLowerCase();

const REQUEST_CSV_COLUMNS: CsvColumn<DeliveryJobRec>[] = [
  { header: 'Job No', value: r => r.jobNo },
  { header: 'Customer', value: r => r.customerName },
  { header: 'Address', value: r => r.address },
  { header: 'Product', value: r => r.productDetails },
  { header: 'Quantity', value: r => r.quantity },
  { header: 'Invoice', value: r => r.invoice },
  { header: 'Mode', value: r => modeLabel(r.deliveryMode) },
  { header: 'Delivery Officer', value: r => r.deliveryOfficerName },
  { header: 'Status', value: r => statusLabel(r.status) },
  { header: 'Reject Reason', value: r => r.rejectReason },
  { header: 'Requested By', value: r => r.requestedByName },
  { header: 'Issued', value: r => csvDateTime(r.issueDate) },
  { header: 'Completed', value: r => csvDateTime(r.completedAt) },
];

type StatusFilter = 'ALL' | DeliveryJobRec['status'];

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All statuses' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'REJECTED', label: 'Rejected' },
];

/** Completed is settled, rejected is a refusal, in progress is moving. */
const tone = (s: DeliveryJobRec['status']) =>
  s === 'COMPLETED' ? 'ok'
    : s === 'REJECTED' ? 'bad'
    : s === 'IN_PROGRESS' ? 'busy'
    : 'wait';

export default function LogisticsRequestPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<DeliveryJobRec[] | null>(null);
  const [form, setForm] = useState<RequestForm>(blankForm);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [modeFilter, setModeFilter] = useState('');
  const [officerFilter, setOfficerFilter] = useState('');
  const [details, setDetails] = useState<DeliveryJobRec | null>(null);

  const load = () =>
    get<DeliveryJobRec[]>('/api/logistics/it-requests')
      .then(setRows)
      .catch(e => setError((e as Error).message));

  useEffect(() => { load(); }, []);

  const set = <K extends keyof RequestForm>(key: K, value: RequestForm[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  const counts = useMemo(() => {
    const list = rows ?? [];
    return {
      total: list.length,
      pending: list.filter(r => r.status === 'PENDING').length,
      inProgress: list.filter(r => r.status === 'IN_PROGRESS').length,
      completed: list.filter(r => r.status === 'COMPLETED').length,
    };
  }, [rows]);

  const visible = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (rows ?? []).filter(r => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (modeFilter && (r.deliveryMode ?? '') !== modeFilter) return false;
      if (officerFilter === '—none—' ? !!r.deliveryOfficerName
        : officerFilter && r.deliveryOfficerName !== officerFilter) return false;
      if (!n) return true;
      return [r.jobNo, r.customerName, r.address, r.productDetails, r.invoice, r.deliveryOfficerName]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q, statusFilter, modeFilter, officerFilter]);

  /** Only the modes and officers actually on your requests. */
  const modes = useMemo(
    () => Array.from(new Set(
      (rows ?? []).map(r => r.deliveryMode).filter((m): m is DeliveryMode => !!m),
    )).sort(),
    [rows],
  );
  const officers = useMemo(
    () => Array.from(new Set((rows ?? []).map(r => r.deliveryOfficerName ?? '').filter(Boolean))).sort(),
    [rows],
  );
  const unassigned = (rows ?? []).filter(r => !r.deliveryOfficerName).length;

  const filtersOn = !!q.trim() || statusFilter !== 'ALL' || !!modeFilter || !!officerFilter;
  const clearFilters = () => {
    setQ(''); setStatusFilter('ALL'); setModeFilter(''); setOfficerFilter('');
  };

  const detailRows = (r: DeliveryJobRec): DetailRow[] => [
    { label: 'Job no', value: <b className="mono">{r.jobNo}</b> },
    { label: 'Status', value: <span className={`state ${tone(r.status)}`}>{statusLabel(r.status)}</span> },
    { label: 'Customer / supplier', value: r.customerName },
    { label: 'Address', value: r.address },
    { label: 'Quantity', value: r.quantity == null ? '—' : String(r.quantity) },
    { label: 'Invoice', value: <span className="mono">{r.invoice || '—'}</span> },
    { label: 'Delivery mode', value: modeLabel(r.deliveryMode) },
    { label: 'Delivery officer', value: r.deliveryOfficerName },
    { label: 'Requested by', value: r.requestedByName },
    { label: 'Issued', value: dateTime(r.issueDate) },
    { label: 'Handover', value: dateTime(r.handoverDate) },
    { label: 'Completed', value: dateTime(r.completedAt) },
    { label: 'Product details', value: r.productDetails, full: true },
    { label: 'Reject reason', value: r.rejectReason, full: true },
  ];

  const doExport = () => {
    const tag = statusFilter === 'ALL' ? 'logistics-requests'
      : `logistics-requests-${statusFilter.toLowerCase().replace('_', '-')}`;
    exportCsv(tag, REQUEST_CSV_COLUMNS, visible);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setOk('');
    if (!form.customerName.trim()) { setError('Customer is required.'); return; }
    if (!form.productDetails.trim()) { setError('Product details are required.'); return; }

    setSaving(true);
    const body: DeliveryJobReq = {
      customerName: form.customerName.trim(),
      address: form.address.trim(),
      productDetails: form.productDetails.trim(),
      quantity: form.quantity ? Number(form.quantity) : undefined,
      invoice: form.invoice.trim(),
      deliveryMode: form.deliveryMode,
      issueDate: form.issueDate || undefined,
    };

    try {
      const created = await post<DeliveryJobRec>('/api/logistics/it-requests', body);
      setForm(blankForm());
      setOk(`Request ${created.jobNo} sent to logistics.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!rows) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Requests sent</div>
          <div className="v">{counts.total}</div>
          <div className="s">{visible.length} shown by the filters</div>
        </div>
        <div className={`fig${counts.pending ? ' amber' : ''}`}>
          <div className="k">Pending</div>
          <div className="v">{counts.pending}</div>
          <div className="s">nobody has picked them up</div>
        </div>
        <div className="fig">
          <div className="k">In progress</div>
          <div className="v">{counts.inProgress}</div>
          <div className="s">on the road now</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{counts.completed}</div>
          <div className="s">delivered and closed</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <form className="card" onSubmit={submit}>
        <div className="card-head">
          <h2>New request</h2>
          <span className="muted" style={{ fontSize: 11.5, fontWeight: 600 }}>IT → Logistics</span>
        </div>

        <div className="section-title">Destination</div>
        <div className="pad">
          <div className="grid-2">
            <div className="f-input">
              <label>Customer / supplier *</label>
              <input
                value={form.customerName}
                onChange={e => set('customerName', e.target.value)}
              />
            </div>
            <div className="f-input">
              <label>Invoice</label>
              <input className="mono" value={form.invoice} onChange={e => set('invoice', e.target.value)} />
            </div>
            <div className="f-input full">
              <label>Address</label>
              <input value={form.address} onChange={e => set('address', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="section-title">Shipment</div>
        <div className="pad">
          <div className="grid-2">
            <div className="f-input full">
              <label>Product details *</label>
              <textarea
                rows={2}
                value={form.productDetails}
                onChange={e => set('productDetails', e.target.value)}
                placeholder="Product, model and serial"
              />
            </div>
            <div className="f-input">
              <label>Quantity</label>
              <input
                type="number"
                min={1}
                value={form.quantity}
                onChange={e => set('quantity', e.target.value)}
              />
            </div>
            <div className="f-input">
              <label>Delivery mode</label>
              <select
                value={form.deliveryMode}
                onChange={e => set('deliveryMode', e.target.value as DeliveryMode)}
              >
                {DELIVERY_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div className="f-input">
              <label>Issue date &amp; time</label>
              <input
                type="datetime-local"
                value={form.issueDate}
                onChange={e => set('issueDate', e.target.value)}
              />
            </div>
            <div className="f-input">
              <label>Requested by</label>
              <input value={user?.fullName ?? ''} disabled />
            </div>
          </div>
        </div>

        <div className="pad" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Sending…' : 'Send request'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => { setForm(blankForm()); setError(''); setOk(''); }}
          >
            Clear form
          </button>
        </div>
      </form>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-head">
          <h2>My requests</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={doExport}
              disabled={visible.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="lr-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="lr-q"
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
            <label htmlFor="lr-status">Status</label>
            <select id="lr-status" className="tbar-select" value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
              {STATUS_OPTIONS.map(o => (
                <option key={o.key} value={o.key}>
                  {o.label} ({o.key === 'ALL' ? rows.length : rows.filter(r => r.status === o.key).length})
                </option>
              ))}
            </select>
          </div>

          {modes.length > 1 && (
            <div className="fb-field">
              <label htmlFor="lr-mode">Mode</label>
              <select id="lr-mode" className="tbar-select" value={modeFilter}
                      onChange={e => setModeFilter(e.target.value)}>
                <option value="">All modes</option>
                {modes.map(m => (
                  <option key={m} value={m}>
                    {modeLabel(m)} ({rows.filter(r => r.deliveryMode === m).length})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="fb-field">
            <label htmlFor="lr-officer">Officer</label>
            <select id="lr-officer" className="tbar-select" value={officerFilter}
                    onChange={e => setOfficerFilter(e.target.value)}>
              <option value="">Any officer</option>
              {unassigned > 0 && <option value="—none—">Not picked up yet ({unassigned})</option>}
              {officers.map(o => (
                <option key={o} value={o}>
                  {o} ({rows.filter(r => r.deliveryOfficerName === o).length})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a request to see full details.
        </div>
        <table>
          <thead>
            <tr>
              <th>Job No</th><th>Customer</th><th>Product</th><th>Qty</th>
              <th>Mode</th><th>Delivery officer</th><th>Status</th>
              <th>Issued</th><th>Completed</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={9} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0 ? 'No requests sent yet.' : 'No request matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(r => (
              <tr key={r.id} className="dbl" onDoubleClick={() => setDetails(r)}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.jobNo}</td>
                <td>
                  <b>{r.customerName}</b>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.address ?? ''}</div>
                </td>
                <td style={{ maxWidth: 240 }}>{r.productDetails ?? '—'}</td>
                <td>{r.quantity ?? '—'}</td>
                <td>{modeLabel(r.deliveryMode)}</td>
                <td>
                  {r.deliveryOfficerName ?? <span style={{ color: 'var(--muted)' }}>—</span>}
                </td>
                <td>
                  <span className={`state ${tone(r.status)}`}>{statusLabel(r.status)}</span>
                  {r.status === 'REJECTED' && r.rejectReason && (
                    <div style={{ fontSize: 11, color: 'var(--red)' }}>{r.rejectReason}</div>
                  )}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{dateTime(r.issueDate)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{dateTime(r.completedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={`Request ${details.jobNo}`}
          subtitle={[details.customerName, modeLabel(details.deliveryMode)].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        />
      )}
    </>
  );
}
