import { useEffect, useMemo, useState } from 'react';
import { del, get, post, put } from '../../api/client';
import { Employee } from '../../api/types';
import { CustomerLookup, JOB_PRIORITIES, JobPriority, priorityLabel } from '../../api/itTypes';
import {
  ADMIN_JOBS_URL, JOB_TYPES, ProcurementJob, ProcurementJobReq, STATUS_LABEL,
  isOpenJob, jobTypeLabel, statusBadge,
} from '../../api/procurementJobTypes';
import { useAuth } from '../../auth/AuthContext';
import { csvDate, csvDateTime, exportCsv } from '../../lib/csv';
import AdminFormModal from './AdminFormModal';

/**
 * Admin -> Jobs -> Procurement Department.
 *
 * Create a procurement job (prepare a quotation, work a tender, source an item,
 * follow up a purchase order…), filter and search all of them, edit or delete,
 * and assign one to a procurement officer — assigning is what puts the job in
 * that officer's "My Jobs" on the procurement portal. Same layout as the
 * Logistic Department jobs page.
 */

type Form = {
  title: string; jobType: string; customerId: number | null; customerName: string;
  customerReference: string; description: string; itemDetails: string; quantity: string;
  priority: JobPriority; dueDate: string; assignEmployeeId: string;
};
const blank = (): Form => ({
  title: '', jobType: 'QUOTATION', customerId: null, customerName: '', customerReference: '',
  description: '', itemDetails: '', quantity: '', priority: 'MEDIUM', dueDate: '', assignEmployeeId: '',
});

type StatusFilter = 'ALL' | 'OPEN' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

/** Employees in a procurement / purchasing department — the default picker list. */
const isProcurementStaff = (e: Employee) => /procure|purchas/i.test(e.department?.departmentName ?? '');

export default function AdminProcurementJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<ProcurementJob[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [customers, setCustomers] = useState<CustomerLookup[]>([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(blank());
  const [saving, setSaving] = useState(false);
  const [allStaff, setAllStaff] = useState(false);

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState('');
  const [officerFilter, setOfficerFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const load = () => {
    get<ProcurementJob[]>(ADMIN_JOBS_URL).then(setJobs).catch(e => setError(e.message));
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => {});
    get<CustomerLookup[]>('/api/admin/customers').then(setCustomers).catch(() => {});
  };
  useEffect(load, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }));

  /* Procurement staff first; fall back to everyone when no department matches. */
  const procStaff = useMemo(() => employees.filter(isProcurementStaff), [employees]);
  const pickable = allStaff || procStaff.length === 0 ? employees : procStaff;

  const counts = useMemo(() => ({
    open: jobs.filter(isOpenJob).length,
    completed: jobs.filter(j => j.status === 'COMPLETED').length,
    unassigned: jobs.filter(j => j.assignedToId == null && j.status !== 'COMPLETED').length,
    overdue: jobs.filter(j => j.overdue).length,
  }), [jobs]);

  const tabCounts = useMemo(() => {
    const c: Record<StatusFilter, number> = { ALL: jobs.length, OPEN: 0, PENDING: 0, IN_PROGRESS: 0, COMPLETED: 0, REJECTED: 0 };
    for (const j of jobs) { c[j.status]++; if (isOpenJob(j)) c.OPEN++; }
    return c;
  }, [jobs]);

  const officers = useMemo(
    () => [...new Set(jobs.map(j => j.assignedToName).filter((v): v is string => !!v))].sort(),
    [jobs],
  );

  const visibleRows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return jobs.filter(j => {
      if (statusFilter === 'OPEN' ? !isOpenJob(j) : statusFilter !== 'ALL' && j.status !== statusFilter) return false;
      if (typeFilter && j.jobType !== typeFilter) return false;
      if (priorityFilter && j.priority !== priorityFilter) return false;
      if (officerFilter === 'UNASSIGNED' ? j.assignedToId != null : officerFilter && j.assignedToName !== officerFilter) return false;
      return !n || [j.jobNo, j.title, j.customerName, j.customerReference, j.assignedToName, j.linkedReference, j.itemDetails]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [jobs, q, statusFilter, typeFilter, priorityFilter, officerFilter]);

  const filtersOn = !!q || statusFilter !== 'ALL' || !!typeFilter || !!officerFilter || !!priorityFilter;
  const clearFilters = () => { setQ(''); setStatusFilter('ALL'); setTypeFilter(''); setOfficerFilter(''); setPriorityFilter(''); };

  const startCreate = () => { setForm(blank()); setEditingId(null); setShowForm(true); setError(''); setOk(''); };
  const startEdit = (j: ProcurementJob) => {
    setForm({
      title: j.title, jobType: j.jobType ?? 'OTHER', customerId: j.customerId, customerName: j.customerName ?? '',
      customerReference: j.customerReference ?? '', description: j.description ?? '', itemDetails: j.itemDetails ?? '',
      quantity: j.quantity != null ? String(j.quantity) : '', priority: (j.priority ?? 'MEDIUM') as JobPriority,
      dueDate: j.dueDate ?? '', assignEmployeeId: j.assignedToId != null ? String(j.assignedToId) : '',
    });
    setEditingId(j.id); setShowForm(true); setError(''); setOk('');
  };

  const pickCustomer = (id: string) => {
    const c = customers.find(x => String(x.id) === id);
    setForm(f => ({ ...f, customerId: c ? c.id : null, customerName: c ? c.customerName : f.customerName }));
  };

  const save = async () => {
    setError(''); setOk('');
    if (!form.title.trim()) { setError('Job title is required.'); return; }
    const body: ProcurementJobReq = {
      title: form.title.trim(), jobType: form.jobType, customerId: form.customerId,
      customerName: form.customerName.trim(), customerReference: form.customerReference.trim(),
      description: form.description, itemDetails: form.itemDetails,
      quantity: form.quantity ? Number(form.quantity) : null, priority: form.priority,
      dueDate: form.dueDate || null,
      assignEmployeeId: form.assignEmployeeId ? Number(form.assignEmployeeId) : null,
      source: user?.role === 'SYSTEM_ADMIN' ? 'SYSTEM_ADMIN' : 'ADMIN',
    };
    setSaving(true);
    try {
      if (editingId) { await put(`${ADMIN_JOBS_URL}/${editingId}`, body); setOk('Job updated.'); }
      else {
        const j = await post<ProcurementJob>(ADMIN_JOBS_URL, body);
        setOk(`Created ${j.jobNo}${j.assignedToName ? ` and assigned it to ${j.assignedToName}` : ''}.`);
      }
      setShowForm(false); setEditingId(null); load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Save failed'); }
    finally { setSaving(false); }
  };

  const assign = async (j: ProcurementJob, empId: string) => {
    if (!empId) return;
    setError(''); setOk('');
    try {
      const r = await put<ProcurementJob>(`${ADMIN_JOBS_URL}/${j.id}/assign/${empId}`, {});
      setOk(`${j.jobNo} assigned to ${r.assignedToName}.`); load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not assign'); }
  };

  const reopen = async (j: ProcurementJob) => {
    setError(''); setOk('');
    try { await put(`${ADMIN_JOBS_URL}/${j.id}`, { status: 'PENDING' }); setOk(`${j.jobNo} reopened.`); load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not reopen'); }
  };

  const remove = async (j: ProcurementJob) => {
    if (!window.confirm(`Delete ${j.jobNo}?`)) return;
    try { await del(`${ADMIN_JOBS_URL}/${j.id}`); load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Delete failed'); }
  };

  const doExport = () => exportCsv('procurement-jobs', [
    { header: 'Job No', value: j => j.jobNo },
    { header: 'Title', value: j => j.title },
    { header: 'Job Type', value: j => jobTypeLabel(j.jobType) },
    { header: 'Status', value: j => STATUS_LABEL[j.status] },
    { header: 'Draft', value: j => (j.draft ? 'Yes' : 'No') },
    { header: 'Priority', value: j => priorityLabel(j.priority) },
    { header: 'Customer', value: j => j.customerName },
    { header: 'Customer Reference', value: j => j.customerReference },
    { header: 'Item Details', value: j => j.itemDetails },
    { header: 'Qty', value: j => j.quantity },
    { header: 'Due Date', value: j => csvDate(j.dueDate) },
    { header: 'Assigned To', value: j => j.assignedToName },
    { header: 'Source', value: j => j.source },
    { header: 'Requested By', value: j => j.requestedByName },
    { header: 'Supplier', value: j => j.supplierName },
    { header: 'Quoted Amount', value: j => j.quotedAmount },
    { header: 'Linked Reference', value: j => j.linkedReference },
    { header: 'Work Notes', value: j => j.workNotes },
    { header: 'Completion Notes', value: j => j.completionNotes },
    { header: 'Reject Reason', value: j => j.rejectReason },
    { header: 'Started', value: j => csvDateTime(j.startedAt) },
    { header: 'Completed', value: j => csvDateTime(j.completedAt) },
    { header: 'Created', value: j => csvDateTime(j.createdAt) },
  ], visibleRows);

  const closeForm = () => { setShowForm(false); setEditingId(null); };

  return (
    <>
      <div className="adm-head">
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!visibleRows.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>New job</button>
      </div>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Procurement jobs</div>
          <div className="v">{jobs.length}</div>
          <div className="s">All time</div>
        </div>
        <div className={`fig ${counts.overdue ? 'red' : 'amber'}`}>
          <div className="k">Open</div>
          <div className="v">{counts.open}</div>
          <div className="s">{counts.overdue ? `${counts.overdue} past due date` : 'Pending or in progress'}</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{counts.completed}</div>
          <div className="s">Done by the officer</div>
        </div>
        <div className="fig">
          <div className="k">Unassigned</div>
          <div className="v">{counts.unassigned}</div>
          <div className="s">No officer yet</div>
        </div>
      </div>

      {error && !showForm && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>All procurement jobs</h2>
            <p className="q-sub">{visibleRows.length === jobs.length ? `${jobs.length} jobs` : `Showing ${visibleRows.length} of ${jobs.length}`}</p>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="pj-search">Search</label>
            <input id="pj-search" type="search" className="q-search" style={{ width: '100%' }} value={q}
              onChange={e => setQ(e.target.value)} placeholder="Job no, title, customer, officer, reference…" />
          </div>
          <div className="fb-field">
            <label htmlFor="pj-status">Status</label>
            <select id="pj-status" className="tbar-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
              <option value="ALL">All ({tabCounts.ALL})</option>
              <option value="OPEN">Open ({tabCounts.OPEN})</option>
              <option value="PENDING">Pending ({tabCounts.PENDING})</option>
              <option value="IN_PROGRESS">In Progress ({tabCounts.IN_PROGRESS})</option>
              <option value="COMPLETED">Completed ({tabCounts.COMPLETED})</option>
              <option value="REJECTED">Rejected ({tabCounts.REJECTED})</option>
            </select>
          </div>
          <div className="fb-field">
            <label htmlFor="pj-type">Job type</label>
            <select id="pj-type" className="tbar-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              <option value="">All types</option>
              {JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="fb-field">
            <label htmlFor="pj-priority">Priority</label>
            <select id="pj-priority" className="tbar-select" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
              <option value="">All</option>
              {JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div className="fb-field">
            <label htmlFor="pj-officer">Officer</label>
            <select id="pj-officer" className="tbar-select" value={officerFilter} onChange={e => setOfficerFilter(e.target.value)}>
              <option value="">All officers</option>
              <option value="UNASSIGNED">Unassigned</option>
              {officers.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="fb-actions">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>Clear filters</button>
          </div>
        </div>

        <div className="q-table" style={{ borderTop: 'none' }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Job</th><th>Type</th><th>Customer</th><th>Priority</th><th>Due</th>
                <th>Status</th><th>Officer</th><th>Result</th><th />
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 && (
                <tr><td colSpan={9} className="empty">
                  {jobs.length === 0 ? 'No procurement jobs yet.' : 'No procurement jobs match this filter or search.'}
                </td></tr>
              )}
              {visibleRows.map(j => (
                <tr key={j.id}>
                  <td className="adm-issue">
                    <span className="doc">{j.jobNo}</span>
                    <div><b>{j.title}</b></div>
                    {j.itemDetails && <div className="q-meta">{j.itemDetails}{j.quantity ? ` × ${j.quantity}` : ''}</div>}
                  </td>
                  <td>{jobTypeLabel(j.jobType)}</td>
                  <td>
                    {j.customerName ?? '—'}
                    {j.customerReference && <div className="q-meta mono">{j.customerReference}</div>}
                  </td>
                  <td><span className={`pill pill-${j.priority ?? 'MEDIUM'}`}>{priorityLabel(j.priority)}</span></td>
                  <td className="q-nowrap">
                    <span className={j.overdue ? 'bd-soon' : undefined}>{j.dueDate ? new Date(j.dueDate).toLocaleDateString('en-GB') : '—'}</span>
                    {j.overdue && <div className="q-meta bd-soon">Past due</div>}
                  </td>
                  <td>
                    <span className={statusBadge(j.status)}>{STATUS_LABEL[j.status]}</span>
                    {j.draft && isOpenJob(j) && <div className="q-meta">Draft saved</div>}
                    {j.status === 'REJECTED' && j.rejectReason && <div className="q-meta adm-clip" title={j.rejectReason}>{j.rejectReason}</div>}
                  </td>
                  <td>
                    <select className="adm-assign" value={j.assignedToId ?? ''} onChange={e => assign(j, e.target.value)}>
                      <option value="">— assign —</option>
                      {(pickable.some(e => e.id === j.assignedToId) ? pickable : employees).map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.fullName}</option>
                      ))}
                    </select>
                  </td>
                  <td className="adm-clip">
                    {j.linkedReference || j.supplierName || j.quotedAmount != null ? (
                      <>
                        {j.linkedReference && <div className="mono">{j.linkedReference}</div>}
                        <div className="q-meta">
                          {[j.supplierName, j.quotedAmount != null ? `LKR ${j.quotedAmount.toLocaleString()}` : null].filter(Boolean).join(' · ')}
                        </div>
                      </>
                    ) : '—'}
                  </td>
                  <td>
                    <div className="q-acts">
                      {(j.status === 'COMPLETED' || j.status === 'REJECTED') && (
                        <button type="button" className="pd-textbtn" onClick={() => reopen(j)}>Reopen</button>
                      )}
                      <button type="button" className="pd-textbtn" onClick={() => startEdit(j)}>Edit</button>
                      <button type="button" className="pd-textbtn danger" onClick={() => remove(j)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <AdminFormModal
          title={editingId ? 'Edit procurement job' : 'New procurement job'}
          subtitle="Procurement Department — assigning puts the job in that officer's My Jobs"
          error={error}
          onClose={closeForm}
          onSubmit={e => { e.preventDefault(); save(); }}
          footer={<>
            <button type="button" className="btn btn-ghost" onClick={closeForm}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Update job' : 'Create job'}
            </button>
          </>}
        >
          <div className="adm-section">
            <h4>Job</h4>
            <div className="grid-2">
              <div className="f-input full">
                <label>Job title *</label>
                <input autoFocus value={form.title} onChange={e => set('title', e.target.value)}
                  placeholder="e.g. Prepare quotation for 20 Canon 325 toners" />
              </div>
              <div className="f-input">
                <label>Job type</label>
                <select value={form.jobType} onChange={e => set('jobType', e.target.value)}>
                  {JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Priority</label>
                <select value={form.priority} onChange={e => set('priority', e.target.value as JobPriority)}>
                  {JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Due date</label>
                <input type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} />
              </div>
              <div />
              <div className="f-input full">
                <label>Instructions</label>
                <textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)}
                  placeholder="What the officer should do, who to contact, anything to watch for" />
              </div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Customer</h4>
            <div className="grid-2">
              <div className="f-input">
                <label>Customer</label>
                <select value={form.customerId ?? ''} onChange={e => pickCustomer(e.target.value)}>
                  <option value="">— none / type below —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.customerName}{c.company ? ` — ${c.company}` : ''}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Customer name (if not in the list)</label>
                <input value={form.customerName} onChange={e => set('customerName', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Customer reference</label>
                <input value={form.customerReference} onChange={e => set('customerReference', e.target.value)}
                  placeholder="Letter / tender / PO number" />
              </div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Items</h4>
            <div className="grid-2">
              <div className="f-input full">
                <label>Items / specification</label>
                <textarea rows={2} value={form.itemDetails} onChange={e => set('itemDetails', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Quantity</label>
                <input type="number" min={1} value={form.quantity} onChange={e => set('quantity', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Assign</h4>
            <div className="grid-2">
              <div className="f-input full">
                <label>Assign to procurement officer</label>
                <select value={form.assignEmployeeId} onChange={e => set('assignEmployeeId', e.target.value)}>
                  <option value="">— not assigned —</option>
                  {pickable.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.fullName}{emp.designation ? ` — ${emp.designation}` : ''}</option>
                  ))}
                </select>
                {procStaff.length > 0 && (
                  <label style={{ marginTop: 6, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="checkbox" style={{ width: 'auto' }} checked={allStaff} onChange={e => setAllStaff(e.target.checked)} />
                    Show all employees
                  </label>
                )}
                <span className="dbl-hint">
                  {procStaff.length > 0
                    ? `${procStaff.length} in the procurement department. The job appears in their My Jobs.`
                    : 'No procurement department found — listing every employee.'}
                </span>
              </div>
            </div>
          </div>
        </AdminFormModal>
      )}
    </>
  );
}
