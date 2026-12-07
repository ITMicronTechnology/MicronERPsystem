import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { CreateJobRequest, JobCardWithEmergency, SupportTypeValue, dateTime } from '../../api/itTypes';
import { exportCsv, csvDateTime } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcDownload, IcSearch, IcClose } from '../../components/icons';

/**
 * Emergency job — an IT officer logs a job they took directly (a walk-in, a
 * phone call, something picked up on site) instead of waiting for it to be
 * raised in the Job Portal.
 *
 * It carries the same details an admin-created job does. The backend flags it
 * as an emergency and assigns it to whoever logged it, so the officer's own
 * queue below fills up straight away — no assign step, no accept step.
 */

const blankForm = (): CreateJobRequest => ({
  customerId: null,
  customerName: '',
  company: '',
  contactNo: '',
  email: '',
  contactPerson: '',
  reportedIssue: '',
  productType: '',
  productName: '',
  serial: '',
  invoice: '',
  supportType: 'PHYSICAL',
});

/** Completed is settled, in progress is moving, pending is waiting. */
const tone = (s: JobCardWithEmergency['status']) =>
  s === 'COMPLETED' ? 'ok' : s === 'IN_PROGRESS' ? 'busy' : 'wait';

const statusLabel = (s: JobCardWithEmergency['status']) => s.replace('_', ' ').toLowerCase();

/* Contact no and email live on the customer, not on the job card, so the
 * export carries exactly what the queue holds. */
const JOB_CSV_COLUMNS: CsvColumn<JobCardWithEmergency>[] = [
  { header: 'Job No', value: j => j.jobNo },
  { header: 'Emergency', value: j => (j.emergency ? 'Yes' : 'No') },
  { header: 'Customer', value: j => j.customerName },
  { header: 'Company', value: j => j.company },
  { header: 'Contact Person', value: j => j.contactPerson },
  { header: 'Reported Issue', value: j => j.reportedIssue },
  { header: 'Product Type', value: j => j.productType },
  { header: 'Product Name', value: j => j.productName },
  { header: 'Serial', value: j => j.serial },
  { header: 'Invoice', value: j => j.invoice },
  { header: 'Support Type', value: j => j.supportType },
  { header: 'Status', value: j => statusLabel(j.status) },
  { header: 'Assigned To', value: j => j.assignedToName },
  { header: 'Hours Open', value: j => (j.status === 'COMPLETED' ? '' : j.hoursOpen) },
  { header: 'Urgency', value: j => j.urgency },
  { header: 'Logged At', value: j => csvDateTime(j.createdAt) },
];

type StatusFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All statuses' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

/** Where the job came from — logged here, or accepted from the Job Portal. */
type SourceFilter = 'ALL' | 'EMERGENCY' | 'PORTAL';

export default function EmergencyJobPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobCardWithEmergency[] | null>(null);
  const [form, setForm] = useState<CreateJobRequest>(blankForm);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('ALL');
  const [supportFilter, setSupportFilter] = useState('');
  const [details, setDetails] = useState<JobCardWithEmergency | null>(null);

  const load = () =>
    get<JobCardWithEmergency[]>('/api/jobs/my')
      .then(setJobs)
      .catch(e => setError((e as Error).message));

  useEffect(() => { load(); }, []);

  const set = <K extends keyof CreateJobRequest>(key: K, value: CreateJobRequest[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  /* customers this officer has already worked for, offered as suggestions */
  const knownCustomers = useMemo(() => {
    const names = new Set<string>();
    (jobs ?? []).forEach(j => { if (j.customerName) names.add(j.customerName); });
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [jobs]);

  const counts = useMemo(() => {
    const list = jobs ?? [];
    return {
      emergency: list.filter(j => j.emergency).length,
      open: list.filter(j => j.status !== 'COMPLETED').length,
      completed: list.filter(j => j.status === 'COMPLETED').length,
    };
  }, [jobs]);

  const visible = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (jobs ?? []).filter(j => {
      if (statusFilter !== 'ALL' && j.status !== statusFilter) return false;
      if (sourceFilter === 'EMERGENCY' && !j.emergency) return false;
      if (sourceFilter === 'PORTAL' && j.emergency) return false;
      if (supportFilter && (j.supportType ?? '') !== supportFilter) return false;
      if (!n) return true;
      return [j.jobNo, j.customerName, j.company, j.contactPerson, j.reportedIssue,
        j.productType, j.productName, j.serial, j.invoice]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [jobs, q, statusFilter, sourceFilter, supportFilter]);

  /** Only the support types actually on your jobs. */
  const supportTypes = useMemo(
    () => Array.from(new Set((jobs ?? []).map(j => j.supportType ?? '').filter(Boolean))).sort(),
    [jobs],
  );

  const filtersOn = !!q.trim() || statusFilter !== 'ALL' || sourceFilter !== 'ALL' || !!supportFilter;
  const clearFilters = () => {
    setQ(''); setStatusFilter('ALL'); setSourceFilter('ALL'); setSupportFilter('');
  };

  const detailRows = (j: JobCardWithEmergency): DetailRow[] => [
    { label: 'Job no', value: <b className="mono">{j.jobNo}</b> },
    { label: 'Status', value: <span className={`state ${tone(j.status)}`}>{statusLabel(j.status)}</span> },
    { label: 'Source', value: j.emergency ? 'Emergency — logged by you' : 'Accepted from the Job Portal' },
    { label: 'Customer', value: j.customerName },
    { label: 'Company', value: j.company },
    { label: 'Contact person', value: j.contactPerson },
    { label: 'Product type', value: j.productType },
    { label: 'Product', value: j.productName },
    { label: 'Serial', value: <span className="mono">{j.serial || '—'}</span> },
    { label: 'Invoice', value: <span className="mono">{j.invoice || '—'}</span> },
    { label: 'Support type', value: j.supportType },
    { label: 'Assigned to', value: j.assignedToName },
    { label: 'Waiting', value: j.status === 'COMPLETED' ? '—' : `${j.hoursOpen}h` },
    { label: 'Logged at', value: dateTime(j.createdAt) },
    { label: 'Reported issue', value: j.reportedIssue, full: true },
  ];

  const doExport = () => {
    const tag = statusFilter === 'ALL' ? 'my-jobs' : `my-jobs-${statusFilter.toLowerCase().replace('_', '-')}`;
    exportCsv(tag, JOB_CSV_COLUMNS, visible);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setOk('');

    if (!form.customerName.trim() && form.customerId == null) {
      setError('Give the customer name — or pick one you have worked for before.');
      return;
    }
    if (!form.contactNo.trim() && form.customerId == null) {
      setError('A contact number is required for a new customer.');
      return;
    }
    if (!form.reportedIssue.trim()) { setError('Write down the reported issue.'); return; }

    setSaving(true);
    try {
      const created = await post<JobCardWithEmergency>('/api/jobs/emergency', {
        ...form,
        customerName: form.customerName.trim(),
        contactNo: form.contactNo.trim(),
        reportedIssue: form.reportedIssue.trim(),
      });
      setForm(blankForm());
      setOk(`Emergency job ${created.jobNo} logged and assigned to you — it is now in My Jobs.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!jobs) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Emergency jobs</div>
          <div className="v">{counts.emergency}</div>
          <div className="s">taken directly by you</div>
        </div>
        <div className={`fig${counts.open ? ' amber' : ''}`}>
          <div className="k">Open in my queue</div>
          <div className="v">{counts.open}</div>
          <div className="s">pending or in progress</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{counts.completed}</div>
          <div className="s">across all of your jobs</div>
        </div>
        <div className="fig">
          <div className="k">Logged by</div>
          <div className="v lead">{user?.fullName ?? '—'}</div>
          <div className="s">{user?.designation ?? user?.department ?? 'IT department'}</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <form className="card" onSubmit={submit}>
        <div className="card-head">
          <h2>Log an emergency job</h2>
          <span className="state bad">emergency</span>
        </div>

        <div className="section-title">Customer</div>
        <div className="pad">
          <div className="grid-2">
            <div className="f-input">
              <label>Customer name *</label>
              <input
                list="emergency-customers"
                value={form.customerName}
                onChange={e => set('customerName', e.target.value)}
                placeholder="Pick one you have worked for, or type a new name"
              />
              <datalist id="emergency-customers">
                {knownCustomers.map(n => <option key={n} value={n} />)}
              </datalist>
            </div>
            <div className="f-input">
              <label>Contact no *</label>
              <input className="mono" type="tel" value={form.contactNo} onChange={e => set('contactNo', e.target.value)} />
            </div>
            <div className="f-input">
              <label>Company</label>
              <input value={form.company} onChange={e => set('company', e.target.value)} />
            </div>
            <div className="f-input">
              <label>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
            <div className="f-input full">
              <label>Contact person</label>
              <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="section-title">Job details</div>
        <div className="pad">
          <div className="grid-2">
            <div className="f-input full">
              <label>Reported issue *</label>
              <textarea
                rows={2}
                value={form.reportedIssue}
                onChange={e => set('reportedIssue', e.target.value)}
                placeholder="What did the customer report?"
              />
            </div>
            <div className="f-input">
              <label>Product type</label>
              <input value={form.productType} onChange={e => set('productType', e.target.value)} />
            </div>
            <div className="f-input">
              <label>Product name</label>
              <input value={form.productName} onChange={e => set('productName', e.target.value)} />
            </div>
            <div className="f-input">
              <label>Serial</label>
              <input className="mono" value={form.serial} onChange={e => set('serial', e.target.value)} />
            </div>
            <div className="f-input">
              <label>Invoice</label>
              <input className="mono" value={form.invoice} onChange={e => set('invoice', e.target.value)} />
            </div>
            <div className="f-input">
              <label>Support type</label>
              <select
                value={form.supportType}
                onChange={e => set('supportType', e.target.value as SupportTypeValue)}
              >
                <option value="PHYSICAL">Physical</option>
                <option value="REMOTE">Remote</option>
              </select>
            </div>
            <div className="f-input">
              <label>Assigned to</label>
              <input value={user?.fullName ?? ''} disabled />
            </div>
          </div>
        </div>

        <div className="pad" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Submit emergency job'}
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
          <h2>My jobs</h2>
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
            <label htmlFor="ej-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="ej-q"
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
            <label htmlFor="ej-status">Status</label>
            <select id="ej-status" className="tbar-select" value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
              {STATUS_OPTIONS.map(o => (
                <option key={o.key} value={o.key}>
                  {o.label} ({o.key === 'ALL' ? jobs.length : jobs.filter(j => j.status === o.key).length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="ej-source">Source</label>
            <select id="ej-source" className="tbar-select" value={sourceFilter}
                    onChange={e => setSourceFilter(e.target.value as SourceFilter)}>
              <option value="ALL">All jobs ({jobs.length})</option>
              <option value="EMERGENCY">Emergency ({counts.emergency})</option>
              <option value="PORTAL">From the portal ({jobs.length - counts.emergency})</option>
            </select>
          </div>

          {supportTypes.length > 1 && (
            <div className="fb-field">
              <label htmlFor="ej-support">Support</label>
              <select id="ej-support" className="tbar-select" value={supportFilter}
                      onChange={e => setSupportFilter(e.target.value)}>
                <option value="">All support types</option>
                {supportTypes.map(t => (
                  <option key={t} value={t}>
                    {t.toLowerCase()} ({jobs.filter(j => j.supportType === t).length})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a job to see full details.
        </div>
        <table>
          <thead>
            <tr>
              <th>Job No</th><th>Customer</th><th>Reported issue</th><th>Product</th>
              <th>Support</th><th>Status</th><th>Waiting</th><th>Logged</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} style={{ color: 'var(--muted)' }}>
                  {jobs.length === 0 ? 'Nothing in your queue yet.' : 'No job matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(j => (
              <tr key={j.id} className="dbl" onDoubleClick={() => setDetails(j)}>
                <td className="mono" style={{ color: 'var(--accent-dark)', whiteSpace: 'nowrap' }}>
                  {j.jobNo}
                  {j.emergency && (
                    <span className="state bad" style={{ marginLeft: 6 }}>emergency</span>
                  )}
                </td>
                <td>
                  <b>{j.customerName}</b>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{j.company ?? ''}</div>
                </td>
                <td style={{ maxWidth: 240 }}>{j.reportedIssue}</td>
                <td>
                  {j.productName || '—'}
                  <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{j.serial ?? ''}</div>
                </td>
                <td>{j.supportType ?? '—'}</td>
                <td><span className={`state ${tone(j.status)}`}>{statusLabel(j.status)}</span></td>
                <td>
                  <span className={`hours h-${j.urgency === 'DONE' ? 'GREEN' : j.urgency}`}>
                    {j.status === 'COMPLETED' ? '—' : `${j.hoursOpen}h`}
                  </span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{dateTime(j.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={`Job ${details.jobNo}`}
          subtitle={[details.customerName, details.company].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        />
      )}
    </>
  );
}
