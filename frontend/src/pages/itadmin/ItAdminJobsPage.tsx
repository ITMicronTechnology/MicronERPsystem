import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { CustomerRec, Employee, JobCard } from '../../api/types';
import { CreateJobRequest, RepairItemDto, SupportTypeValue, dateTime } from '../../api/itTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import AdminFormModal from '../admin/AdminFormModal';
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusF, setStatusF] = useState('');
  const [officerF, setOfficerF] = useState('');
  const [supportF, setSupportF] = useState('');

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
    return (jobs ?? []).filter(j => {
      if (statusF && j.status !== statusF) return false;
      if (officerF === 'UNASSIGNED' ? !!j.assignedToName : officerF && (j.assignedToName ?? '') !== officerF) return false;
      if (supportF && (j.supportType ?? '') !== supportF) return false;
      return matches(needle, j.assignedToName, j.customerName, j.company, j.jobNo, j.reportedIssue, j.serial, j.productName);
    });
  }, [jobs, q, statusF, officerF, supportF]);

  const officers = useMemo(
    () => [...new Set((jobs ?? []).map(j => (j.assignedToName ?? '').trim()).filter(Boolean))].sort(),
    [jobs],
  );
  const activeFilters = [statusF, officerF, supportF].filter(Boolean).length;
  const clearFilters = () => { setStatusF(''); setOfficerF(''); setSupportF(''); };

  const doExport = () => {
    if (tab === 'JOBS') {
      exportCsv<JobCard>('it-jobs', [
        { header: 'Job No', value: j => j.jobNo },
        { header: 'Status', value: j => j.status },
        { header: 'Customer', value: j => j.customerName },
        { header: 'Company', value: j => j.company },
        { header: 'Contact Person', value: j => j.contactPerson },
        { header: 'Contact No', value: j => j.contactNo },
        { header: 'Reported Issue', value: j => j.reportedIssue },
        { header: 'Product Type', value: j => j.productType },
        { header: 'Product', value: j => j.productName },
        { header: 'Serial', value: j => j.serial },
        { header: 'Invoice', value: j => j.invoice },
        { header: 'Support Type', value: j => j.supportType },
        { header: 'Assigned To', value: j => j.assignedToName },
        { header: 'Hours Open', value: j => j.hoursOpen },
        { header: 'Created', value: j => csvDateTime(j.createdAt) },
      ], filteredJobs);
    } else {
      exportCsv<RepairItemDto>(tab === 'REPAIR' ? 'items-in-repair' : 'repair-history', [
        { header: 'Job No', value: r => r.jobNo },
        { header: 'Emergency', value: r => (r.emergency ? 'Yes' : 'No') },
        { header: 'Customer', value: r => r.customerName },
        { header: 'Company', value: r => r.company },
        { header: 'Product', value: r => r.productName },
        { header: 'Serial', value: r => r.serial },
        { header: 'Reported Issue', value: r => r.reportedIssue },
        { header: 'Problem Found', value: r => r.problemFound },
        { header: 'Given Solution', value: r => r.givenSolution },
        { header: 'Officer', value: r => r.assignedToName },
        { header: 'Status', value: r => r.status },
        { header: 'Opened', value: r => csvDateTime(r.createdAt) },
        { header: 'Completed', value: r => csvDateTime(r.completedAt) },
      ], repairItems);
    }
  };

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

  const listCount = tab === 'JOBS' ? filteredJobs.length : repairItems.length;

  return (
    <>
      <div className="adm-head">
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!listCount}>Download Excel</button>
        {tab === 'JOBS' && <button type="button" className="btn btn-primary" onClick={startCreate}>New job</button>}
      </div>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Jobs in the system</div>
          <div className="v">{counts.total}</div>
          <div className="s">All time</div>
        </div>
        <div className="fig amber">
          <div className="k">Pending</div>
          <div className="v">{counts.pending}</div>
          <div className="s">Not started</div>
        </div>
        <div className="fig">
          <div className="k">In progress</div>
          <div className="v">{counts.inProgress}</div>
          <div className="s">Officers are on these</div>
        </div>
        <div className={`fig ${counts.unassigned ? 'red' : 'green'}`}>
          <div className="k">Unassigned</div>
          <div className="v">{counts.unassigned}</div>
          <div className="s">Sitting in the Job Portal</div>
        </div>
      </div>

      {error && !showForm && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>{tab === 'JOBS' ? 'IT department jobs' : tab === 'REPAIR' ? 'Units on the bench' : 'Units already repaired'}</h2>
            <p className="q-sub">
              {tab === 'JOBS'
                ? `${filteredJobs.length === jobs.length ? `${jobs.length} jobs` : `Showing ${filteredJobs.length} of ${jobs.length}`} · Double-click a job to see full details`
                : `${repairItems.length} unit${repairItems.length === 1 ? '' : 's'}`}
            </p>
          </div>
          <div className="head-tools">
            <div className="seg-filter">
              {TABS.map(t => (
                <button key={t.key} type="button" className={tab === t.key ? 'on' : ''}
                  onClick={() => { setTab(t.key); setError(''); setOk(''); }}>
                  {t.label}
                </button>
              ))}
            </div>
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search job, customer, officer, issue…" aria-label="Search" />
            {tab === 'JOBS' && (
              <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
                onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
                Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
              </button>
            )}
          </div>
        </div>

        {tab === 'JOBS' && filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="ij-status">Status</label>
              <select id="ij-status" className="tbar-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
                <option value="">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="ij-officer">Officer</label>
              <select id="ij-officer" className="tbar-select" value={officerF} onChange={e => setOfficerF(e.target.value)}>
                <option value="">All officers</option>
                <option value="UNASSIGNED">Unassigned</option>
                {officers.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="ij-support">Support type</label>
              <select id="ij-support" className="tbar-select" value={supportF} onChange={e => setSupportF(e.target.value)}>
                <option value="">Any</option>
                <option value="PHYSICAL">Physical</option>
                <option value="REMOTE">Remote</option>
              </select>
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        {tab === 'JOBS' ? (
          <div className="q-table">
            <table className="dtable">
              <thead>
                <tr>
                  <th>Job</th><th>Customer</th><th>Issue</th><th>Assigned to</th>
                  <th>Status</th><th style={{ textAlign: 'right' }}>Waiting</th><th>Created</th><th />
                </tr>
              </thead>
              <tbody>
                {filteredJobs.length === 0 && (
                  <tr><td colSpan={8} className="empty">
                    {jobs.length === 0 ? 'No jobs yet — create the first one.' : 'No job matches this search or filter.'}
                  </td></tr>
                )}
                {filteredJobs.map(j => (
                  <tr key={j.id} className="row-click" onDoubleClick={() => setDetails(j)}>
                    <td className="q-nowrap">
                      <span className="doc">{j.jobNo}</span>
                      <div className="q-meta">{j.supportType === 'REMOTE' ? 'Remote' : 'Physical'}</div>
                    </td>
                    <td>
                      <b>{j.customerName}</b>
                      <div className="q-meta">{[j.company, j.contactPerson].filter(Boolean).join(' · ') || '—'}</div>
                    </td>
                    <td className="adm-issue">
                      {j.reportedIssue}
                      {(j.serial || j.productName) && <div className="q-meta">{[j.serial, j.productType, j.productName].filter(Boolean).join(' · ')}</div>}
                    </td>
                    <td onDoubleClick={e => e.stopPropagation()}>
                      <select className="adm-assign" value="" onChange={e => assign(j, e.target.value)}>
                        <option value="">{j.assignedToName ?? 'Unassigned — assign…'}</option>
                        {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
                      </select>
                    </td>
                    <td><span className={badgeClass(j.status)}>{j.status.replace('_', ' ').toLowerCase()}</span></td>
                    <td className="q-amt">
                      <span className={`hours h-${j.urgency === 'DONE' ? 'GREEN' : j.urgency}`}>
                        {j.status === 'COMPLETED' ? '—' : `${j.hoursOpen}h`}
                      </span>
                    </td>
                    <td className="q-nowrap">{dateTime(j.createdAt)}</td>
                    <td onDoubleClick={e => e.stopPropagation()}>
                      <div className="q-acts">
                        <button type="button" className="pd-textbtn" onClick={() => setDetails(j)}>View</button>
                        <button type="button" className="pd-textbtn" onClick={() => startEdit(j)}>Edit</button>
                        <button type="button" className="pd-textbtn danger" onClick={() => remove(j)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="q-table">
            <table className="dtable">
              <thead>
                <tr>
                  <th>Job</th><th>Customer</th><th>Product</th><th>Reported issue</th>
                  <th>{tab === 'REPAIR' ? 'Problem found' : 'Given solution'}</th>
                  <th>Officer</th><th>Status</th><th>{tab === 'REPAIR' ? 'Opened' : 'Completed'}</th>
                </tr>
              </thead>
              <tbody>
                {repairItems.length === 0 && (
                  <tr><td colSpan={8} className="empty">Nothing to show here.</td></tr>
                )}
                {repairItems.map(r => (
                  <tr key={r.jobId}>
                    <td className="q-nowrap">
                      <span className="doc">{r.jobNo}</span>
                      {r.emergency && <div><span className="badge b-red">Emergency</span></div>}
                    </td>
                    <td>
                      <b>{r.customerName ?? '—'}</b>
                      <div className="q-meta">{r.company ?? ''}</div>
                    </td>
                    <td>
                      {r.productName ?? '—'}
                      <div className="q-meta mono">{r.serial ?? ''}</div>
                    </td>
                    <td className="adm-issue">{r.reportedIssue ?? '—'}</td>
                    <td className="adm-issue">{(tab === 'REPAIR' ? r.problemFound : r.givenSolution) ?? '—'}</td>
                    <td>{r.assignedToName ?? <span className="q-meta">Unassigned</span>}</td>
                    <td><span className={badgeClass(r.status)}>{r.status.replace('_', ' ').toLowerCase()}</span></td>
                    <td className="q-nowrap">{dateTime(tab === 'REPAIR' ? r.createdAt : r.completedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && tab === 'JOBS' && (
        <AdminFormModal
          title={editingId ? 'Edit IT job' : 'New IT job'}
          subtitle="Assigning puts the job in that officer's My Jobs; unassigned jobs wait in the Job Portal"
          error={error}
          onClose={() => setShowForm(false)}
          onSubmit={save}
          footer={<>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create job'}
            </button>
          </>}
        >
          <div className="adm-section">
            <h4>Customer</h4>
            <div className="grid-2">
              <div className="f-input">
                <label>Customer</label>
                {!newCustomer ? (
                  <select value={form.customerId ?? ''} onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}>
                    <option value="">— select customer —</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.customerName} ({c.company ?? 'no company'})</option>
                    ))}
                  </select>
                ) : (
                  <input value={form.customerName} onChange={e => set('customerName', e.target.value)} placeholder="Customer name *" />
                )}
                <label style={{ marginTop: 6, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="checkbox" style={{ width: 'auto' }} checked={newCustomer} onChange={e => setNewCustomer(e.target.checked)} />
                  New customer
                </label>
              </div>
              <div className="f-input">
                <label>Contact person</label>
                <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} />
              </div>
              {newCustomer && (
                <>
                  <div className="f-input"><label>Company</label><input value={form.company} onChange={e => set('company', e.target.value)} /></div>
                  <div className="f-input"><label>Contact no *</label><input className="mono" value={form.contactNo} onChange={e => set('contactNo', e.target.value)} /></div>
                  <div className="f-input"><label>Email</label><input value={form.email} onChange={e => set('email', e.target.value)} /></div>
                </>
              )}
            </div>
          </div>

          <div className="adm-section">
            <h4>Product</h4>
            <div className="grid-2">
              <div className="f-input"><label>Product type</label><input value={form.productType} onChange={e => set('productType', e.target.value)} /></div>
              <div className="f-input"><label>Product name</label><input value={form.productName} onChange={e => set('productName', e.target.value)} /></div>
              <div className="f-input"><label>Serial</label><input className="mono" value={form.serial} onChange={e => set('serial', e.target.value)} /></div>
              <div className="f-input"><label>Invoice</label><input className="mono" value={form.invoice} onChange={e => set('invoice', e.target.value)} /></div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Job</h4>
            <div className="grid-2">
              <div className="f-input">
                <label>Support type</label>
                <select value={form.supportType} onChange={e => set('supportType', e.target.value as SupportTypeValue)}>
                  <option value="PHYSICAL">Physical</option>
                  <option value="REMOTE">Remote</option>
                </select>
              </div>
              <div className="f-input">
                <label>Assign to employee</label>
                <select value={form.assignEmployeeId ?? ''} onChange={e => set('assignEmployeeId', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">— leave in Job Portal —</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName} ({emp.designation ?? '—'})</option>)}
                </select>
              </div>
              <div className="f-input full">
                <label>Reported issue *</label>
                <textarea rows={3} value={form.reportedIssue} onChange={e => set('reportedIssue', e.target.value)} />
              </div>
            </div>
          </div>
        </AdminFormModal>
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
