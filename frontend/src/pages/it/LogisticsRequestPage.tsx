import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import {
  DELIVERY_MODES, DeliveryJobRec, DeliveryJobReq, DeliveryMode,
} from '../../api/logisticsTypes';
import { dateTime } from '../../api/itTypes';
import { exportCsv, csvDateTime } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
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

const badgeClass = (s: DeliveryJobRec['status']) =>
  s === 'COMPLETED' ? 'badge b-COMPLETED'
    : s === 'REJECTED' ? 'badge b-red'
      : s === 'IN_PROGRESS' ? 'badge b-IN_PROGRESS'
        : 'badge b-PENDING';

export default function LogisticsRequestPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<DeliveryJobRec[] | null>(null);
  const [form, setForm] = useState<RequestForm>(blankForm);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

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
      if (!n) return true;
      return [r.jobNo, r.customerName, r.address, r.productDetails, r.invoice, r.deliveryOfficerName]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q, statusFilter]);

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
      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Requests sent</div>
          <div className="kpi-value">{counts.total}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Pending</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>{counts.pending}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">In progress</div>
          <div className="kpi-value" style={{ color: 'var(--blue)' }}>{counts.inProgress}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Completed</div>
          <div className="kpi-value" style={{ color: 'var(--green)' }}>{counts.completed}</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <form className="card" onSubmit={submit}>
        <div className="card-head">
          <h2>New request</h2>
          <span className="chip">IT → Logistics</span>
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
            <select className="stage-filter" value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
              {STATUS_OPTIONS.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
            </select>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search requests…" />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-export"
              onClick={doExport}
              disabled={visible.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <span className="chip">{visible.length}</span>
          </div>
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
                  {rows.length === 0 ? 'No requests sent yet.' : 'No requests match.'}
                </td>
              </tr>
            )}
            {visible.map(r => (
              <tr key={r.id}>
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
                  <span className={badgeClass(r.status)}>{statusLabel(r.status)}</span>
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
    </>
  );
}
