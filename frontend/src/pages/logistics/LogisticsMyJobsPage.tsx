import { useEffect, useMemo, useState } from 'react';
import { get, post, put } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import {
  DELAY_REASONS, DELIVERY_MODES, DelayReasonKey,
  DeliveryJobRec, DeliveryJobReq, DeliveryMode,
} from '../../api/logisticsTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Logistics "My Jobs" — same left-list / right-detail shape as the IT portal's
 * My Jobs page.
 *
 * Tabs: My queue (everything still open), Emergency jobs the officer logged
 * themselves, jobs the IT department sent for warranty movement, drafts, and
 * completed. A job can be saved as a draft, submitted, completed, or rejected
 * — and rejecting without a written reason is refused by both sides.
 */

type TabKey = 'QUEUE' | 'EMERGENCY' | 'IT' | 'DRAFTS' | 'COMPLETED';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'QUEUE', label: 'My queue' },
  { key: 'EMERGENCY', label: 'Emergency jobs' },
  { key: 'IT', label: 'IT department jobs' },
  { key: 'DRAFTS', label: 'Drafts' },
  { key: 'COMPLETED', label: 'Completed jobs' },
];

const isOpen = (j: DeliveryJobRec) => j.status === 'PENDING' || j.status === 'IN_PROGRESS';

const bucket = (jobs: DeliveryJobRec[], tab: TabKey) => {
  switch (tab) {
    case 'QUEUE':     return jobs.filter(j => !j.draft && isOpen(j));
    case 'EMERGENCY': return jobs.filter(j => j.source === 'EMERGENCY');
    case 'IT':        return jobs.filter(j => j.source === 'IT_DEPARTMENT');
    case 'DRAFTS':    return jobs.filter(j => j.draft);
    case 'COMPLETED': return jobs.filter(j => j.status === 'COMPLETED');
  }
};

/** datetime-local wants exactly "yyyy-MM-ddTHH:mm". */
const toLocalInput = (iso: string | null | undefined) => (iso ? iso.slice(0, 16) : '');

/** true for the "customer picks up" delivery mode, whatever its enum value is called. */
const isPickup = (m: DeliveryMode) => String(m).toUpperCase().includes('PICK');

/** Completed is settled, rejected is a refusal, in progress is moving. */
const tone = (s: DeliveryJobRec['status']) =>
  s === 'COMPLETED' ? 'ok'
    : s === 'REJECTED' ? 'bad'
    : s === 'IN_PROGRESS' ? 'busy'
    : 'wait';

const statusLabel = (s: DeliveryJobRec['status']) => s.replace(/_/g, ' ').toLowerCase();

const sourceLabel = (src: DeliveryJobRec['source']) =>
  src === 'IT_DEPARTMENT' ? 'IT department'
    : src === 'EMERGENCY' ? 'Emergency'
    : src === 'SYSTEM_ADMIN' ? 'System admin'
    : src === 'ADMIN' ? 'Admin'
    : '—';

/** The delay ticks, collapsed into one readable cell for the export. */
const delaysOf = (j: DeliveryJobRec) => DELAY_REASONS
  .filter(r => j[r.key])
  .map(r => r.label)
  .join('; ');

const JOB_CSV: CsvColumn<DeliveryJobRec>[] = [
  { header: 'Job No', value: j => j.jobNo },
  { header: 'Customer', value: j => j.customerName },
  { header: 'Address', value: j => j.address },
  { header: 'Product', value: j => j.productDetails },
  { header: 'Quantity', value: j => j.quantity },
  { header: 'Serials', value: j => (j.serials ?? []).join(' | ') },
  { header: 'Invoice', value: j => j.invoice },
  { header: 'Delivery Mode', value: j => j.deliveryMode },
  { header: 'Pick-up Details', value: j => j.pickupDetails },
  { header: 'Status', value: j => j.status },
  { header: 'Source', value: j => sourceLabel(j.source) },
  { header: 'Sent By', value: j => j.requestedByName },
  { header: 'Delivery Officer', value: j => j.deliveryOfficerName },
  { header: 'Issued', value: j => csvDateTime(j.issueDate) },
  { header: 'Handover', value: j => csvDateTime(j.handoverDate) },
  { header: 'Completed At', value: j => csvDateTime(j.completedAt) },
  { header: 'Hours Open', value: j => j.hoursOpen },
  { header: 'Delay Reasons', value: j => delaysOf(j) },
  { header: 'Delay Note', value: j => j.delayReason },
  { header: 'Reject Reason', value: j => j.rejectReason },
  { header: 'Raised On', value: j => csvDateTime(j.createdAt) },
];

/* ---------- the editable form behind the detail panel ---------- */

interface JobForm {
  customerName: string;
  address: string;
  productDetails: string;
  quantity: string;
  invoice: string;
  deliveryMode: DeliveryMode;
  pickupDetails: string;
  issueDate: string;
  handoverDate: string;
  delayReason: string;
  ticks: Record<DelayReasonKey, boolean>;
}

const emptyTicks = (): Record<DelayReasonKey, boolean> => ({
  delayTraffic: false, delayVehicleIssue: false, delayStoresBusy: false,
  delayCustomerStaffOff: false, delaySecurityCheck: false,
  delaySupplierUnavailable: false, delayOther: false,
});

const blankForm = (): JobForm => ({
  customerName: '', address: '', productDetails: '', quantity: '1', invoice: '',
  deliveryMode: 'VEHICLE', pickupDetails: '', issueDate: '', handoverDate: '', delayReason: '',
  ticks: emptyTicks(),
});

const formFrom = (j: DeliveryJobRec): JobForm => ({
  customerName: j.customerName ?? '',
  address: j.address ?? '',
  productDetails: j.productDetails ?? '',
  quantity: j.quantity != null ? String(j.quantity) : '',
  invoice: j.invoice ?? '',
  deliveryMode: j.deliveryMode ?? 'VEHICLE',
  pickupDetails: j.pickupDetails ?? '',
  issueDate: toLocalInput(j.issueDate),
  handoverDate: toLocalInput(j.handoverDate),
  delayReason: j.delayReason ?? '',
  ticks: {
    delayTraffic: j.delayTraffic,
    delayVehicleIssue: j.delayVehicleIssue,
    delayStoresBusy: j.delayStoresBusy,
    delayCustomerStaffOff: j.delayCustomerStaffOff,
    delaySecurityCheck: j.delaySecurityCheck,
    delaySupplierUnavailable: j.delaySupplierUnavailable,
    delayOther: j.delayOther,
  },
});

const toRequest = (f: JobForm): DeliveryJobReq => {
  const req: DeliveryJobReq = {
    customerName: f.customerName.trim(),
    address: f.address,
    productDetails: f.productDetails,
    quantity: f.quantity ? Number(f.quantity) : undefined,
    invoice: f.invoice,
    deliveryMode: f.deliveryMode,
    issueDate: f.issueDate || undefined,
    handoverDate: f.handoverDate || undefined,
    delayReason: f.delayReason,
    ...f.ticks,
  };

  if (isPickup(f.deliveryMode)) {
    (req as DeliveryJobReq & { pickupDetails?: string }).pickupDetails = f.pickupDetails;
  }

  return req;
};

export default function LogisticsMyJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<DeliveryJobRec[]>([]);
  const [tab, setTab] = useState<TabKey>('QUEUE');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<JobForm>(blankForm);
  const [newJob, setNewJob] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    get<DeliveryJobRec[]>('/api/logistics/jobs').then(setJobs).catch(e => setError(e.message));

  useEffect(() => { load(); }, []);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const inTab = bucket(jobs, tab);
    if (!term) return inTab;
    return inTab.filter(j =>
      [j.jobNo, j.customerName, j.address, j.productDetails, j.invoice,
        j.requestedByName, sourceLabel(j.source), j.delayReason]
        .some(v => (v ?? '').toLowerCase().includes(term)));
  }, [jobs, tab, q]);
  const selected = useMemo(() => jobs.find(j => j.id === selectedId) ?? null, [jobs, selectedId]);

  /* keep the detail panel in sync with the list */
  useEffect(() => {
    if (newJob) return;
    if (rows.length === 0) { setSelectedId(null); return; }
    if (!rows.some(j => j.id === selectedId)) setSelectedId(rows[0].id);
  }, [rows, selectedId, newJob]);

  useEffect(() => {
    if (selected && !newJob) setForm(formFrom(selected));
  }, [selected, newJob]);

  const queueCount = useMemo(() => bucket(jobs, 'QUEUE').length, [jobs]);
  const flaggedCount = useMemo(
    () => jobs.filter(j => !j.draft && isOpen(j)
      && (j.source === 'ADMIN' || j.source === 'SYSTEM_ADMIN' || j.source === 'IT_DEPARTMENT')).length,
    [jobs]
  );

  const set = <K extends keyof JobForm>(key: K, value: JobForm[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  const setTick = (key: DelayReasonKey, value: boolean) =>
    setForm(f => ({ ...f, ticks: { ...f.ticks, [key]: value } }));

  const startEmergency = () => {
    setNewJob(true);
    setSelectedId(null);
    setForm(blankForm());
    setTab('EMERGENCY');
    setError(''); setOk('');
  };

  /* ---------- actions ---------- */

  const guard = (): string | null => {
    if (!form.customerName.trim()) return 'Customer is required.';
    if (isPickup(form.deliveryMode) && !form.pickupDetails.trim())
      return 'Write down the pick-up details when the customer is picking up.';
    if (form.ticks.delayOther && !form.delayReason.trim())
      return 'Write down the reason when "Other" is ticked.';
    return null;
  };

  const save = async (mode: 'DRAFT' | 'SUBMIT' | 'COMPLETE') => {
    const problem = guard();
    if (problem) { setError(problem); return; }

    setError(''); setOk(''); setSaving(true);
    const body: DeliveryJobReq = {
      ...toRequest(form),
      draft: mode === 'DRAFT',
      ...(mode === 'COMPLETE' ? { status: 'COMPLETED' as const }
        : mode === 'SUBMIT' ? { status: 'IN_PROGRESS' as const } : {}),
    };

    try {
      if (newJob) {
        const created = await post<DeliveryJobRec>('/api/logistics/jobs/emergency', body);
        setNewJob(false);
        setSelectedId(created.id);
        setOk(`Emergency job ${created.jobNo} saved.`);
      } else if (selected) {
        await put<DeliveryJobRec>(`/api/logistics/jobs/${selected.id}`, body);
        setOk(mode === 'DRAFT' ? 'Saved as draft.' : mode === 'COMPLETE' ? 'Job completed.' : 'Job updated.');
      }
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const reject = async () => {
    if (!selected) return;
    const reason = window.prompt('Why are you rejecting this job?\nA reason is required — the job stays in your queue without one.', '');
    if (reason === null) return;
    if (!reason.trim()) { setError('The job was not rejected: a reason is required.'); return; }

    setError(''); setOk(''); setSaving(true);
    try {
      await put<DeliveryJobRec>(`/api/logistics/jobs/${selected.id}/reject`, { reason });
      setOk('Job rejected.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const readOnly = !newJob && (!selected || selected.status === 'COMPLETED' || selected.status === 'REJECTED');

  return (
    <>
      <div className="card">
        <div className="filter-bar solo">
          <div className="fb-field fb-grow">
            <label htmlFor="lj-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="lj-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Job no, customer, address, product, invoice…"
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field fb-report">
            <label htmlFor="lj-view">View</label>
            <select
              id="lj-view"
              className="tbar-select"
              value={tab}
              onChange={e => { setTab(e.target.value as TabKey); setNewJob(false); }}
            >
              {TABS.map(t => (
                <option key={t.key} value={t.key}>
                  {t.label} ({bucket(jobs, t.key).length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setQ('')} disabled={!q.trim()}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv(`logistics-${tab.toLowerCase()}-jobs`, JOB_CSV, rows)}
              disabled={rows.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startEmergency}>
              ＋ Emergency job
            </button>
          </div>
        </div>
      </div>

      {flaggedCount > 0 && (
        <div className="notice">
          {flaggedCount} job{flaggedCount === 1 ? '' : 's'} sent by Admin or the IT department are waiting in your queue
          {queueCount !== flaggedCount ? ` (${queueCount} open in total).` : '.'}
        </div>
      )}

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="two-col">
        {/* ---------- list ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>{TABS.find(t => t.key === tab)?.label}</h2>
          </div>
          {rows.length === 0 && !newJob && (
            <div className="pad" style={{ color: 'var(--muted)', fontSize: 12.5, paddingTop: 8 }}>
              {q.trim() ? 'No job here matches your search.' : 'Nothing in this view.'}
            </div>
          )}
          {newJob && (
            <button className="req-item sel">
              <div className="r1"><b>New emergency job</b><span className="state wait">draft</span></div>
              <div className="r2">Fill in the details and submit</div>
            </button>
          )}
          {rows.map(j => (
            <button
              key={j.id}
              className={`req-item${!newJob && selectedId === j.id ? ' sel' : ''}`}
              onClick={() => { setNewJob(false); setSelectedId(j.id); setError(''); setOk(''); }}
            >
              <div className="r1">
                <b>{j.customerName}</b>
                <span className={`state ${tone(j.status)}`}>{statusLabel(j.status)}</span>
              </div>
              <div className="r2">
                <span className="mono">{j.jobNo}</span>
                {' · '}{sourceLabel(j.source)}
                {j.latePercent > 0 && isOpen(j) && <span style={{ color: 'var(--red)', fontWeight: 700 }}> · late</span>}
                {j.draft && <span style={{ color: 'var(--muted)' }}> · draft</span>}
              </div>
            </button>
          ))}
        </div>

        {/* ---------- detail ---------- */}
        <div className="card">
          {!newJob && !selected ? (
            <div className="pad" style={{ paddingTop: 20, color: 'var(--muted)' }}>
              Pick a job on the left, or log an emergency job.
            </div>
          ) : (
            <>
              <div className="card-head">
                <h2>{newJob ? 'New emergency job' : `Job ${selected!.jobNo}`}</h2>
                {!newJob && (
                  <span className={`state ${tone(selected!.status)}`}>{statusLabel(selected!.status)}</span>
                )}
              </div>

              {!newJob && (
                <div className="info-strip">
                  <div>
                    <label>Sent by</label>
                    <div className="val">{selected!.requestedByName ?? '—'}</div>
                  </div>
                  <div>
                    <label>Source</label>
                    <div className="val">{sourceLabel(selected!.source)}</div>
                  </div>
                  <div>
                    <label>Open for</label>
                    <div className="val" style={{ color: selected!.latePercent > 0 ? 'var(--red)' : undefined }}>
                      {selected!.hoursOpen}h{selected!.latePercent > 0 ? ' — late' : ''}
                    </div>
                  </div>
                </div>
              )}

              <div className="section-title">Job details</div>
              <div className="pad">
                <div className="grid-2">
                  <div className="f-input">
                    <label>Customer</label>
                    <input
                      value={form.customerName}
                      disabled={readOnly}
                      onChange={e => set('customerName', e.target.value)}
                    />
                  </div>
                  <div className="f-input">
                    <label>Invoice</label>
                    <input value={form.invoice} disabled={readOnly} onChange={e => set('invoice', e.target.value)} />
                  </div>
                  <div className="f-input full">
                    <label>Address</label>
                    <input value={form.address} disabled={readOnly} onChange={e => set('address', e.target.value)} />
                  </div>
                  <div className="f-input full">
                    <label>Product details</label>
                    <textarea
                      rows={2}
                      value={form.productDetails}
                      disabled={readOnly}
                      onChange={e => set('productDetails', e.target.value)}
                    />
                  </div>
                  <div className="f-input">
                    <label>Quantity</label>
                    <input
                      type="number"
                      min={0}
                      value={form.quantity}
                      disabled={readOnly}
                      onChange={e => set('quantity', e.target.value)}
                    />
                  </div>
                  <div className="f-input">
                    <label>Delivery officer</label>
                    <input value={selected?.deliveryOfficerName ?? user?.fullName ?? ''} disabled />
                  </div>
                  <div className="f-input">
                    <label>Delivery mode</label>
                    <select
                      value={form.deliveryMode}
                      disabled={readOnly}
                      onChange={e => set('deliveryMode', e.target.value as DeliveryMode)}
                    >
                      {DELIVERY_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  {isPickup(form.deliveryMode) && (
                    <div className="f-input full">
                      <label>
                        Pick-up details
                        <span style={{ color: 'var(--red)' }}> (required)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={form.pickupDetails}
                        disabled={readOnly}
                        onChange={e => set('pickupDetails', e.target.value)}
                        placeholder="Who is picking up, NIC / vehicle number, contact number…"
                      />
                    </div>
                  )}
                  <div className="f-input">
                    <label>Delivery issue date &amp; time</label>
                    <input
                      type="datetime-local"
                      value={form.issueDate}
                      disabled={readOnly}
                      onChange={e => set('issueDate', e.target.value)}
                    />
                  </div>
                  <div className="f-input full">
                    <label>Customer handover date &amp; time</label>
                    <input
                      type="datetime-local"
                      value={form.handoverDate}
                      disabled={readOnly}
                      onChange={e => set('handoverDate', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="section-title">Job delay reasons</div>
              <div className="pad">
                <div className="checks" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px 16px' }}>
                  {DELAY_REASONS.map(r => (
                    <label
                      key={r.key}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: readOnly ? 'default' : 'pointer' }}
                    >
                      <input
                        type="checkbox"
                        checked={form.ticks[r.key]}
                        disabled={readOnly}
                        onChange={e => setTick(r.key, e.target.checked)}
                        style={{ width: 16, height: 16 }}
                      />
                      <span>{r.label}</span>
                    </label>
                  ))}
                </div>
                <div className="f-input" style={{ marginTop: 14 }}>
                  <label>
                    If delayed, write down the reason
                    {form.ticks.delayOther && <span style={{ color: 'var(--red)' }}> (required for "Other")</span>}
                  </label>
                  <textarea
                    rows={2}
                    value={form.delayReason}
                    disabled={readOnly}
                    onChange={e => set('delayReason', e.target.value)}
                    placeholder="Explain the delay…"
                  />
                </div>
              </div>

              {!newJob && selected!.status === 'REJECTED' && (
                <div className="collection-box">
                  <h3>Job rejected</h3>
                  <div style={{ fontSize: 12.5 }}>{selected!.rejectReason}</div>
                </div>
              )}

              {!readOnly && (
                <div className="pad" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={() => save('SUBMIT')} disabled={saving}>
                    {saving ? 'Saving…' : newJob ? 'Submit job' : 'Update job'}
                  </button>
                  <button className="btn btn-ghost" onClick={() => save('DRAFT')} disabled={saving}>
                    Save as draft
                  </button>
                  {!newJob && (
                    <>
                      <button className="btn btn-ghost" onClick={() => save('COMPLETE')} disabled={saving}>
                        Mark completed
                      </button>
                      <button className="btn btn-danger" onClick={reject} disabled={saving}>
                        Reject job
                      </button>
                    </>
                  )}
                  {newJob && (
                    <button className="btn btn-ghost" onClick={() => { setNewJob(false); setError(''); setOk(''); }}>
                      Cancel
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
