import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { CustomerRec, Employee, JobCard } from '../../api/types';
import { CreateJobRequest, RepairItemDto, SupportTypeValue, dateTime } from '../../api/itTypes';
import JobDetailsModal from '../../components/JobDetailsModal';

/**
 * IT Admin > Jobs — the department's job register.
 *
 * Create a job, edit it, delete it, and assign it to an officer: assigning
 * drops the job straight into that officer's My Jobs queue instead of leaving
 * it in the open Job Portal. The search box filters on the officer's name or
 * the customer's, which is how the desk usually looks a job up.
 *
 * Two extra tabs read the repair-item lists: units currently on the bench and
 * the units that have already gone back out.
 *
 * Double-clicking a job row opens the whole job as a pop-up — a completed or
 * pending job can be read in full without opening the edit form.
 */

type TabKey = 'JOBS' | 'REPAIR' | 'HISTORY';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'JOBS', label: 'Jobs' },
  { key: 'REPAIR', label: 'Items in repair' },
  { key: 'HISTORY', label: 'Repair history' },
];

const EMPTY: CreateJobRequest & { assignEmployeeId: number | null } = {
  customerId: null, customerName: '', company: '', contactNo: '', email: '',
  contactPerson: '', reportedIssue: '', productType: '', productName: '',
  serial: '', invoice: '', supportType: 'PHYSICAL', assignEmployeeId: null,
};

type JobForm = typeof EMPTY;

const badgeClass = (s: string) =>
  s === 'COMPLETED' ? 'badge b-COMPLETED'
    : s === 'IN_PROGRESS' ? 'badge b-IN_PROGRESS'
      : 'badge b-PENDING';

const matches = (needle: string, ...fields: (string | null | undefined)[]) =>
  !needle || fields.some(f => (f ?? '').toLowerCase().includes(needle));

export default function ItAdminJobsPage() {
  const [tab, setTab] = useState<TabKey>('JOBS');
  const [details, setDetails] = useState<JobCard | null>(null);
  const [jobs, setJobs] = useState<JobCard[] | null>(null);
  const [repairItems, setRepairItems] = useState<RepairItemDto[]>([]);
  const [customers, setCustomers] = useState<CustomerRec[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState<JobForm>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newCustomer, setNewCustomer] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    get<JobCard[]>('/api/admin/jobs').then(setJobs).catch(e => setError((e as Error).message));
    get<CustomerRec[]>('/api/admin/customers').then(setCustomers).catch(() => undefined);
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => undefined);
  };

  useEffect(load, []);

  /* the repair-item tabs filter server-side, so reload them when q or tab changes */
  useEffect(() => {
    if (tab === 'JOBS') return;
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    const path = tab === 'REPAIR' ? '/api/admin/repair-items' : '/api/admin/repair-items/history';
    let live = true;
    get<RepairItemDto[]>(`${path}${qs}`)
      .then(rows => { if (live) setRepairItems(rows); })
      .catch(e => { if (live) setError((e as Error).message); });
    return () => { live = false; };
  }, [tab, q]);

  const set = <K extends keyof JobForm>(key: K, value: JobForm[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  const filteredJobs = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (jobs ?? []).filter(j =>
      matches(needle, j.assignedToName, j.customerName, j.company, j.jobNo, j.reportedIssue));
  }, [jobs, q]);

  const counts = useMemo(() => {
    const list = jobs ?? [];
    return {
      total: list.length,
      pending: list.filter(j => j.status === 'PENDING').length,
      inProgress: list.filter(j => j.status === 'IN_PROGRESS').length,
      unassigned: list.filter(j => !j.assignedToName).length,
    };
  }, [jobs]);

  const startCreate = () => {
    setForm({ ...EMPTY });
    setEditingId(null);
    setNewCustomer(false);
    setShowForm(true);
    setError(''); setOk('');
  };

  const startEdit = (j: JobCard) => {
    const cust = customers.find(c => c.customerName === j.customerName);
    setForm({
      ...EMPTY,
      customerId: cust?.id ?? null,
      contactPerson: j.contactPerson ?? '',
      reportedIssue: j.reportedIssue ?? '',
      productType: j.productType ?? '',
      productName: j.productName ?? '',
      serial: j.serial ?? '',
      invoice: j.invoice ?? '',
      supportType: (j.supportType === 'REMOTE' ? 'REMOTE' : 'PHYSICAL') as SupportTypeValue,
      assignEmployeeId: employees.find(e => e.fullName === j.assignedToName)?.id ?? null,
    });
    setNewCustomer(false);
    setEditingId(j.id);
    setShowForm(true);
    setError(''); setOk('');
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setOk('');
    if (!newCustomer && form.customerId == null && !editingId) {
      setError('Pick a customer, or tick "New customer" and type the details.');
      return;
    }
    if (!form.reportedIssue.trim()) { setError('Write down the reported issue.'); return; }

    setSaving(true);
    const body = { ...form, customerId: newCustomer ? null : form.customerId };
    try {
      if (editingId) {
        await put<JobCard>(`/api/admin/jobs/${editingId}`, body);
        setOk('Job updated.');
      } else {
        const created = await post<JobCard>('/api/admin/jobs', body);
        setOk(`Job ${created.jobNo} created${form.assignEmployeeId ? ' and assigned.' : ' — it is in the Job Portal.'}`);
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const assign = async (job: JobCard, employeeId: string) => {
    if (!employeeId) return;
    setError(''); setOk('');
    try {
      await put<JobCard>(`/api/admin/jobs/${job.id}/assign/${employeeId}`);
      const emp = employees.find(e => String(e.id) === employeeId);
      setOk(`${job.jobNo} assigned to ${emp?.fullName ?? 'the officer'} — it is now in their My Jobs.`);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const remove = async (j: JobCard) => {
    if (!window.confirm(`Delete ${j.jobNo}? This also removes its technical response.`)) return;
    setError(''); setOk('');
    try {
      await del(`/api/admin/jobs/${j.id}`);
      setOk(`${j.jobNo} deleted.`);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (!jobs) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Jobs in the system</div>
          <div className="kpi-value">{counts.total}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>All time</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Pending</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>{counts.pending}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Not started</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">In progress</div>
          <div className="kpi-value" style={{ color: 'var(--blue)' }}>{counts.inProgress}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Officers are on these</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Unassigned</div>
          <div className="kpi-value" style={{ color: counts.unassigned > 0 ? 'var(--red)' : 'var(--green)' }}>
            {counts.unassigned}
          </div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Sitting in the Job Portal</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <div className="tabs">
          {TABS.map(t => (
            <button
              key={t.key}
              className={`tab${tab === t.key ? ' active' : ''}`}
              onClick={() => { setTab(t.key); setError(''); setOk(''); }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="f-input" style={{ marginBottom: 0 }}>
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search…"
            style={{ minWidth: 260 }}
          />
        </div>
        {q && <button className="btn btn-ghost" onClick={() => setQ('')}>Clear</button>}
        {tab === 'JOBS' && <button className="btn btn-primary" onClick={startCreate}>＋ New job</button>}
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      {showForm && tab === 'JOBS' && (
        <form className="card" onSubmit={save} style={{ marginBottom: 20 }}>
          <div className="card-head">
            <h2>{editingId ? 'Edit job' : 'Create job'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="pad">
            <div className="grid-2">
              <div className="f-input">
                <label>Customer</label>
                {!newCustomer ? (
                  <select
                    value={form.customerId ?? ''}
                    onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}
                  >
                    <option value="">— select customer —</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.customerName} ({c.company ?? 'no company'})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={form.customerName}
                    onChange={e => set('customerName', e.target.value)}
                    placeholder="Customer name *"
                  />
                )}
                <label style={{ marginTop: 6, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    style={{ width: 'auto' }}
                    checked={newCustomer}
                    onChange={e => setNewCustomer(e.target.checked)}
                  />
                  New customer
                </label>
              </div>
              {newCustomer && (
                <>
                  <div className="f-input">
                    <label>Company</label>
                    <input value={form.company} onChange={e => set('company', e.target.value)} />
                  </div>
                  <div className="f-input">
                    <label>Contact no *</label>
                    <input className="mono" value={form.contactNo} onChange={e => set('contactNo', e.target.value)} />
                  </div>
                  <div className="f-input">
                    <label>Email</label>
                    <input value={form.email} onChange={e => set('email', e.target.value)} />
                  </div>
                </>
              )}
              <div className="f-input">
                <label>Contact person</label>
                <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} />
              </div>
              <div className="f-input full">
                <label>Reported issue *</label>
                <textarea rows={2} value={form.reportedIssue} onChange={e => set('reportedIssue', e.target.value)} />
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
                <label>Assign to employee</label>
                <select
                  value={form.assignEmployeeId ?? ''}
                  onChange={e => set('assignEmployeeId', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">— leave in Job Portal —</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.fullName} ({emp.designation ?? '—'})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="pad" style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create job'}
            </button>
          </div>
        </form>
      )}

      {tab === 'JOBS' ? (
        <div className="card">
          <div className="card-head">
            <h2>IT department jobs</h2>
            <span className="chip">{filteredJobs.length} shown</span>
          </div>
          <div className="dbl-hint" style={{ padding: '0 20px 10px' }}>
            Double-click a job to see full details.
          </div>
          <table>
            <thead>
              <tr>
                <th>Job No</th><th>Customer</th><th>Issue</th><th>Assigned to</th>
                <th>Status</th><th>Waiting</th><th>Created</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--muted)' }}>
                    {jobs.length === 0 ? 'No jobs yet — create the first one.' : 'No job matches this search.'}
                  </td>
                </tr>
              )}
              {filteredJobs.map(j => (
                <tr key={j.id} className="dbl" onDoubleClick={() => setDetails(j)}>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</td>
                  <td>
                    <b>{j.customerName}</b>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{j.company ?? ''}</div>
                  </td>
                  <td style={{ maxWidth: 220 }}>{j.reportedIssue}</td>
                  <td onDoubleClick={e => e.stopPropagation()}>
                    <select
                      value=""
                      onChange={e => assign(j, e.target.value)}
                      style={{ padding: '5px 8px', border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}
                    >
                      <option value="">{j.assignedToName ?? 'Unassigned — assign…'}</option>
                      {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
                    </select>
                  </td>
                  <td><span className={badgeClass(j.status)}>{j.status.replace('_', ' ').toLowerCase()}</span></td>
                  <td>
                    <span className={`hours h-${j.urgency === 'DONE' ? 'GREEN' : j.urgency}`}>
                      {j.status === 'COMPLETED' ? '—' : `${j.hoursOpen}h`}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{dateTime(j.createdAt)}</td>
                  <td style={{ whiteSpace: 'nowrap' }} onDoubleClick={e => e.stopPropagation()}>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '5px 10px', marginRight: 6 }}
                      onClick={() => startEdit(j)}
                    >
                      Edit
                    </button>
                    <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(j)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <div className="card-head">
            <h2>{tab === 'REPAIR' ? 'Units on the bench' : 'Units already repaired'}</h2>
            <span className="chip">{repairItems.length}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Job No</th><th>Customer</th><th>Product</th><th>Reported issue</th>
                <th>{tab === 'REPAIR' ? 'Problem found' : 'Given solution'}</th>
                <th>Officer</th><th>Status</th><th>{tab === 'REPAIR' ? 'Opened' : 'Completed'}</th>
              </tr>
            </thead>
            <tbody>
              {repairItems.length === 0 && (
                <tr><td colSpan={8} style={{ color: 'var(--muted)' }}>Nothing to show here.</td></tr>
              )}
              {repairItems.map(r => (
                <tr key={r.jobId}>
                  <td className="mono" style={{ color: 'var(--accent-dark)', whiteSpace: 'nowrap' }}>
                    {r.jobNo}
                    {r.emergency && <span className="badge b-red" style={{ marginLeft: 6 }}>EMERGENCY</span>}
                  </td>
                  <td>
                    <b>{r.customerName ?? '—'}</b>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.company ?? ''}</div>
                  </td>
                  <td>
                    {r.productName ?? '—'}
                    <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{r.serial ?? ''}</div>
                  </td>
                  <td style={{ maxWidth: 200 }}>{r.reportedIssue ?? '—'}</td>
                  <td style={{ maxWidth: 200 }}>
                    {(tab === 'REPAIR' ? r.problemFound : r.givenSolution) ?? '—'}
                  </td>
                  <td>{r.assignedToName ?? <span style={{ color: 'var(--muted)' }}>Unassigned</span>}</td>
                  <td><span className={badgeClass(r.status)}>{r.status.replace('_', ' ').toLowerCase()}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {dateTime(tab === 'REPAIR' ? r.createdAt : r.completedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {details && (
        <JobDetailsModal
          job={details}
          onClose={() => setDetails(null)}
          footer={
            <button
              className="btn btn-ghost"
              onClick={() => { const j = details; setDetails(null); startEdit(j); }}
            >
              Edit this job
            </button>
          }
        />
      )}
    </>
  );
}
