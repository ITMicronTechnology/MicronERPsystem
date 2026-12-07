import { useEffect, useMemo, useState } from 'react';
import { del, get, post, put } from '../../api/client';
import { Employee } from '../../api/types';
import { JOB_PRIORITIES, JobPriority, priorityLabel } from '../../api/itTypes';
import {
  ACC_JOB_TYPES, ACC_STATUS_LABEL, ADMIN_ACC_JOBS_URL, AccountsJob, accJobTypeLabel, accStatusBadge, isOpenAccJob,
} from '../../api/accountsJobTypes';
import { useAuth } from '../../auth/AuthContext';
import { csvDate, csvDateTime, exportCsv } from '../../lib/csv';
import AdminFormModal from './AdminFormModal';

/**
 * Admin -> Jobs -> Accounts Department.
 *
 * Give an accounts officer a job (raise an invoice, chase a payment, reconcile
 * an account…). Assigning it puts it in the officer's My Jobs on the Accounts
 * portal and sends them a message with the full brief. Same layout as the
 * other department job pages.
 */

type Form = {
  title: string; jobType: string; customerName: string; reference: string; amount: string;
  description: string; priority: JobPriority; dueDate: string; assignEmployeeId: string;
};
const blank = (): Form => ({
  title: '', jobType: 'INVOICE', customerName: '', reference: '', amount: '',
  description: '', priority: 'MEDIUM', dueDate: '', assignEmployeeId: '',
});

type StatusFilter = 'ALL' | 'OPEN' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';
const isAccountsStaff = (e: Employee) => /account|financ/i.test(e.department?.departmentName ?? '');

export default function AdminAccountsJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<AccountsJob[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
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
    get<AccountsJob[]>(ADMIN_ACC_JOBS_URL).then(setJobs).catch(e => setError(e.message));
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => {});
  };
  useEffect(load, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }));
  const accStaff = useMemo(() => employees.filter(isAccountsStaff), [employees]);
  const pickable = allStaff || accStaff.length === 0 ? employees : accStaff;

  const counts = useMemo(() => ({
    open: jobs.filter(isOpenAccJob).length,
    completed: jobs.filter(j => j.status === 'COMPLETED').length,
    unassigned: jobs.filter(j => j.assignedToId == null && j.status !== 'COMPLETED').length,
    overdue: jobs.filter(j => j.overdue).length,
  }), [jobs]);
  const tabCounts = useMemo(() => {
    const c: Record<StatusFilter, number> = { ALL: jobs.length, OPEN: 0, PENDING: 0, IN_PROGRESS: 0, COMPLETED: 0, REJECTED: 0 };
    for (const j of jobs) { c[j.status]++; if (isOpenAccJob(j)) c.OPEN++; }
    return c;
  }, [jobs]);
  const officers = useMemo(() => [...new Set(jobs.map(j => j.assignedToName).filter((v): v is string => !!v))].sort(), [jobs]);

  const visibleRows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return jobs.filter(j => {
      if (statusFilter === 'OPEN' ? !isOpenAccJob(j) : statusFilter !== 'ALL' && j.status !== statusFilter) return false;
      if (typeFilter && j.jobType !== typeFilter) return false;
      if (priorityFilter && j.priority !== priorityFilter) return false;
      if (officerFilter === 'UNASSIGNED' ? j.assignedToId != null : officerFilter && j.assignedToName !== officerFilter) return false;
      return !n || [j.jobNo, j.title, j.customerName, j.reference, j.assignedToName].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [jobs, q, statusFilter, typeFilter, priorityFilter, officerFilter]);
  const filtersOn = !!q || statusFilter !== 'ALL' || !!typeFilter || !!officerFilter || !!priorityFilter;
  const clearFilters = () => { setQ(''); setStatusFilter('ALL'); setTypeFilter(''); setOfficerFilter(''); setPriorityFilter(''); };

  const startCreate = () => { setForm(blank()); setEditingId(null); setShowForm(true); setError(''); setOk(''); };
  const startEdit = (j: AccountsJob) => {
    setForm({
      title: j.title, jobType: j.jobType ?? 'OTHER', customerName: j.customerName ?? '', reference: j.reference ?? '',
      amount: j.amount != null ? String(j.amount) : '', description: j.description ?? '',
      priority: (j.priority ?? 'MEDIUM') as JobPriority, dueDate: j.dueDate ?? '',
      assignEmployeeId: j.assignedToId != null ? String(j.assignedToId) : '',
    });
    setEditingId(j.id); setShowForm(true); setError(''); setOk('');
  };
  const closeForm = () => { setShowForm(false); setEditingId(null); };

  const save = async () => {
    setError(''); setOk('');
    if (!form.title.trim()) { setError('Job title is required.'); return; }
    const body = {
      title: form.title.trim(), jobType: form.jobType, customerName: form.customerName.trim(), reference: form.reference.trim(),
      amount: form.amount ? Number(form.amount) : null, description: form.description, priority: form.priority,
      dueDate: form.dueDate || null, assignEmployeeId: form.assignEmployeeId ? Number(form.assignEmployeeId) : null,
      source: user?.role === 'SYSTEM_ADMIN' ? 'SYSTEM_ADMIN' : 'ADMIN',
    };
    setSaving(true);
    try {
      if (editingId) { await put(`${ADMIN_ACC_JOBS_URL}/${editingId}`, body); setOk('Job updated.'); }
      else {
        const j = await post<AccountsJob>(ADMIN_ACC_JOBS_URL, body);
        setOk(`Created ${j.jobNo}${j.assignedToName ? ` and sent it to ${j.assignedToName} as a message` : ''}.`);
      }
      closeForm(); load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Save failed'); }
    finally { setSaving(false); }
  };

  const assign = async (j: AccountsJob, empId: string) => {
    if (!empId) return;
    setError(''); setOk('');
    try {
      const r = await put<AccountsJob>(`${ADMIN_ACC_JOBS_URL}/${j.id}/assign/${empId}`, {});
      setOk(`${j.jobNo} assigned to ${r.assignedToName} — they have it in My Jobs and in Messages.`); load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not assign'); }
  };
  const reopen = async (j: AccountsJob) => {
    try { await put(`${ADMIN_ACC_JOBS_URL}/${j.id}`, { status: 'PENDING' }); setOk(`${j.jobNo} reopened.`); load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not reopen'); }
  };
  const remove = async (j: AccountsJob) => {
    if (!window.confirm(`Delete ${j.jobNo}?`)) return;
    try { await del(`${ADMIN_ACC_JOBS_URL}/${j.id}`); load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Delete failed'); }
  };

  const doExport = () => exportCsv<AccountsJob>('accounts-jobs', [
    { header: 'Job No', value: j => j.jobNo },
    { header: 'Title', value: j => j.title },
    { header: 'Job Type', value: j => accJobTypeLabel(j.jobType) },
    { header: 'Status', value: j => ACC_STATUS_LABEL[j.status] },
    { header: 'Priority', value: j => priorityLabel(j.priority) },
    { header: 'Customer', value: j => j.customerName },
    { header: 'Reference', value: j => j.reference },
    { header: 'Amount', value: j => j.amount },
    { header: 'Due Date', value: j => csvDate(j.dueDate) },
    { header: 'Assigned To', value: j => j.assignedToName },
    { header: 'Given By', value: j => j.requestedByName },
    { header: 'Work Notes', value: j => j.workNotes },
    { header: 'Completion Notes', value: j => j.completionNotes },
    { header: 'Reject Reason', value: j => j.rejectReason },
    { header: 'Completed', value: j => csvDateTime(j.completedAt) },
    { header: 'Created', value: j => csvDateTime(j.createdAt) },
  ], visibleRows);

  return (
    <>
      <div className="adm-head">
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!visibleRows.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>New job</button>
      </div>

      <div className="figs figs-4">
        <div className="fig"><div className="k">Accounts jobs</div><div className="v">{jobs.length}</div><div className="s">All time</div></div>
        <div className={`fig ${counts.overdue ? 'red' : 'amber'}`}><div className="k">Open</div><div className="v">{counts.open}</div><div className="s">{counts.overdue ? `${counts.overdue} past due date` : 'Pending or in progress'}</div></div>
        <div className="fig green"><div className="k">Completed</div><div className="v">{counts.completed}</div><div className="s">Done by the officer</div></div>
        <div className="fig"><div className="k">Unassigned</div><div className="v">{counts.unassigned}</div><div className="s">No officer yet</div></div>
      </div>

      {error && !showForm && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>All accounts jobs</h2>
            <p className="q-sub">{visibleRows.length === jobs.length ? `${jobs.length} jobs` : `Showing ${visibleRows.length} of ${jobs.length}`} · Every job given is also sent to the officer as a message</p>
          </div>
        </div>
        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="aj2-search">Search</label>
            <input id="aj2-search" type="search" className="q-search" style={{ width: '100%' }} value={q} onChange={e => setQ(e.target.value)} placeholder="Job no, title, customer, reference, officer…" />
          </div>
          <div className="fb-field">
            <label htmlFor="aj2-status">Status</label>
            <select id="aj2-status" className="tbar-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
              <option value="ALL">All ({tabCounts.ALL})</option>
              <option value="OPEN">Open ({tabCounts.OPEN})</option>
              <option value="PENDING">Pending ({tabCounts.PENDING})</option>
              <option value="IN_PROGRESS">In Progress ({tabCounts.IN_PROGRESS})</option>
              <option value="COMPLETED">Completed ({tabCounts.COMPLETED})</option>
              <option value="REJECTED">Rejected ({tabCounts.REJECTED})</option>
            </select>
          </div>
          <div className="fb-field">
            <label htmlFor="aj2-type">Job type</label>
            <select id="aj2-type" className="tbar-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              <option value="">All types</option>
              {ACC_JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="fb-field">
            <label htmlFor="aj2-priority">Priority</label>
            <select id="aj2-priority" className="tbar-select" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
              <option value="">All</option>
              {JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div className="fb-field">
            <label htmlFor="aj2-officer">Officer</label>
            <select id="aj2-officer" className="tbar-select" value={officerFilter} onChange={e => setOfficerFilter(e.target.value)}>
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
            <thead><tr><th>Job</th><th>Type</th><th>Customer / reference</th><th style={{ textAlign: 'right' }}>Amount</th><th>Priority</th><th>Due</th><th>Status</th><th>Officer</th><th /></tr></thead>
            <tbody>
              {visibleRows.length === 0 && <tr><td colSpan={9} className="empty">{jobs.length === 0 ? 'No accounts jobs yet.' : 'No accounts jobs match this filter or search.'}</td></tr>}
              {visibleRows.map(j => (
                <tr key={j.id}>
                  <td className="adm-issue">
                    <span className="doc">{j.jobNo}</span>
                    <div><b>{j.title}</b></div>
                    {j.description && <div className="q-meta adm-clip" title={j.description}>{j.description}</div>}
                  </td>
                  <td>{accJobTypeLabel(j.jobType)}</td>
                  <td>{j.customerName ?? '—'}{j.reference && <div className="q-meta mono">{j.reference}</div>}</td>
                  <td className="q-amt">{j.amount != null ? `LKR ${Number(j.amount).toLocaleString()}` : '—'}</td>
                  <td><span className={`pill pill-${j.priority ?? 'MEDIUM'}`}>{priorityLabel(j.priority)}</span></td>
                  <td className="q-nowrap"><span className={j.overdue ? 'bd-soon' : undefined}>{j.dueDate ? new Date(j.dueDate).toLocaleDateString('en-GB') : '—'}</span>{j.overdue && <div className="q-meta bd-soon">Past due</div>}</td>
                  <td>
                    <span className={accStatusBadge(j.status)}>{ACC_STATUS_LABEL[j.status]}</span>
                    {j.draft && isOpenAccJob(j) && <div className="q-meta">Draft saved</div>}
                    {j.status === 'REJECTED' && j.rejectReason && <div className="q-meta adm-clip" title={j.rejectReason}>{j.rejectReason}</div>}
                  </td>
                  <td>
                    <select className="adm-assign" value={j.assignedToId ?? ''} onChange={e => assign(j, e.target.value)}>
                      <option value="">— assign —</option>
                      {(pickable.some(e => e.id === j.assignedToId) ? pickable : employees).map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
                    </select>
                  </td>
                  <td>
                    <div className="q-acts">
                      {(j.status === 'COMPLETED' || j.status === 'REJECTED') && <button type="button" className="pd-textbtn" onClick={() => reopen(j)}>Reopen</button>}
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
          title={editingId ? 'Edit accounts job' : 'New accounts job'}
          subtitle="Accounts Department — the officer gets it in My Jobs and as a message"
          error={error}
          onClose={closeForm}
          onSubmit={e => { e.preventDefault(); save(); }}
          footer={<>
            <button type="button" className="btn btn-ghost" onClick={closeForm}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Update job' : 'Create & send job'}</button>
          </>}
        >
          <div className="adm-section">
            <h4>Job</h4>
            <div className="grid-2">
              <div className="f-input full"><label>Job title *</label><input autoFocus value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Raise invoice for PO 4521" /></div>
              <div className="f-input"><label>Job type</label>
                <select value={form.jobType} onChange={e => set('jobType', e.target.value)}>{ACC_JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
              <div className="f-input"><label>Priority</label>
                <select value={form.priority} onChange={e => set('priority', e.target.value as JobPriority)}>{JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}</select></div>
              <div className="f-input"><label>Due date</label><input type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} /></div>
              <div />
              <div className="f-input full"><label>Instructions</label><textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)} placeholder="What the officer should do" /></div>
            </div>
          </div>
          <div className="adm-section">
            <h4>Customer &amp; amount</h4>
            <div className="grid-2">
              <div className="f-input"><label>Customer</label><input value={form.customerName} onChange={e => set('customerName', e.target.value)} /></div>
              <div className="f-input"><label>Reference</label><input value={form.reference} onChange={e => set('reference', e.target.value)} placeholder="Invoice / PO / quotation no" /></div>
              <div className="f-input"><label>Amount (LKR)</label><input type="number" min={0} step="0.01" value={form.amount} onChange={e => set('amount', e.target.value)} /></div>
            </div>
          </div>
          <div className="adm-section">
            <h4>Assign</h4>
            <div className="grid-2">
              <div className="f-input full">
                <label>Accounts officer</label>
                <select value={form.assignEmployeeId} onChange={e => set('assignEmployeeId', e.target.value)}>
                  <option value="">— not assigned —</option>
                  {pickable.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}{emp.designation ? ` — ${emp.designation}` : ''}</option>)}
                </select>
                {accStaff.length > 0 && (
                  <label style={{ marginTop: 6, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="checkbox" style={{ width: 'auto' }} checked={allStaff} onChange={e => setAllStaff(e.target.checked)} />
                    Show all employees
                  </label>
                )}
                <span className="dbl-hint">{accStaff.length > 0 ? `${accStaff.length} in the accounts department.` : 'No accounts department found — listing every employee.'} The officer receives the job as a message too.</span>
              </div>
            </div>
          </div>
        </AdminFormModal>
      )}
    </>
  );
}
