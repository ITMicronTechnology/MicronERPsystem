import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { CreateJobReq, CustomerRec, Employee, JobCard } from '../../api/types';

const EMPTY: CreateJobReq = {
  customerId: null, customerName: '', company: '', contactNo: '', email: '',
  contactPerson: '', reportedIssue: '', productType: '', productName: '',
  serial: '', invoice: '', supportType: 'PHYSICAL', assignEmployeeId: null
};

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<JobCard[]>([]);
  const [customers, setCustomers] = useState<CustomerRec[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<CreateJobReq>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newCustomer, setNewCustomer] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => {
    get<JobCard[]>('/api/admin/jobs').then(setJobs).catch(e => setError(e.message));
    get<CustomerRec[]>('/api/admin/customers').then(setCustomers).catch(() => {});
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => {});
  };
  useEffect(load, []);

  const set = (k: keyof CreateJobReq, v: string | number | null) =>
    setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setNewCustomer(false); setShowForm(true); };

  const startEdit = (j: JobCard) => {
    const cust = customers.find(c => c.customerName === j.customerName);
    setForm({
      ...EMPTY,
      customerId: cust?.id ?? null,
      contactPerson: j.contactPerson ?? '', reportedIssue: j.reportedIssue ?? '',
      productType: j.productType ?? '', productName: j.productName ?? '',
      serial: j.serial ?? '', invoice: j.invoice ?? '',
      supportType: j.supportType ?? 'PHYSICAL',
      assignEmployeeId: employees.find(e => e.fullName === j.assignedToName)?.id ?? null
    });
    setNewCustomer(false);
    setEditingId(j.id);
    setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const body = { ...form, customerId: newCustomer ? null : form.customerId };
      if (editingId) {
        await put(`/api/admin/jobs/${editingId}`, body);
        setNotice('Job updated.');
      } else {
        await post('/api/admin/jobs', body);
        setNotice('Job created.');
      }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const assign = async (jobId: number, employeeId: string) => {
    if (!employeeId) return;
    try { await put(`/api/admin/jobs/${jobId}/assign/${employeeId}`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Assign failed'); }
  };

  const remove = async (j: JobCard) => {
    if (!window.confirm(`Delete ${j.jobNo}? This also removes its technical response.`)) return;
    try { await del(`/api/admin/jobs/${j.id}`); setNotice(`${j.jobNo} deleted.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{jobs.length} jobs in the system</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ New job</button>
      </div>

      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit job' : 'Create job'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input">
              <label>Customer</label>
              {!newCustomer ? (
                <select value={form.customerId ?? ''} onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">— select customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.customerName} ({c.company ?? 'no company'})</option>)}
                </select>
              ) : (
                <input value={form.customerName} onChange={e => set('customerName', e.target.value)} placeholder="Customer name *" required />
              )}
              <label style={{ marginTop: 6, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
                <input type="checkbox" style={{ width: 'auto' }} checked={newCustomer} onChange={e => setNewCustomer(e.target.checked)} />
                New customer
              </label>
            </div>
            {newCustomer && (
              <>
                <div className="f-input"><label>Company</label>
                  <input value={form.company} onChange={e => set('company', e.target.value)} /></div>
                <div className="f-input"><label>Contact no *</label>
                  <input value={form.contactNo} onChange={e => set('contactNo', e.target.value)} required /></div>
                <div className="f-input"><label>Email</label>
                  <input value={form.email} onChange={e => set('email', e.target.value)} /></div>
              </>
            )}
            <div className="f-input"><label>Contact person</label>
              <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} /></div>
            <div className="f-input full"><label>Reported issue *</label>
              <textarea rows={2} value={form.reportedIssue} onChange={e => set('reportedIssue', e.target.value)} required /></div>
            <div className="f-input"><label>Product type</label>
              <input value={form.productType} onChange={e => set('productType', e.target.value)} /></div>
            <div className="f-input"><label>Product name</label>
              <input value={form.productName} onChange={e => set('productName', e.target.value)} /></div>
            <div className="f-input"><label>Serial</label>
              <input className="mono" value={form.serial} onChange={e => set('serial', e.target.value)} /></div>
            <div className="f-input"><label>Invoice</label>
              <input className="mono" value={form.invoice} onChange={e => set('invoice', e.target.value)} /></div>
            <div className="f-input"><label>Support type</label>
              <select value={form.supportType} onChange={e => set('supportType', e.target.value)}>
                <option value="PHYSICAL">Physical</option>
                <option value="REMOTE">Remote</option>
              </select></div>
            <div className="f-input"><label>Assign to employee</label>
              <select value={form.assignEmployeeId ?? ''} onChange={e => set('assignEmployeeId', e.target.value ? Number(e.target.value) : null)}>
                <option value="">— leave in Job Portal —</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName} ({emp.designation ?? '—'})</option>)}
              </select></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create job'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="card-head"><h2>All jobs (all employees)</h2></div>
        <table>
          <thead><tr><th>Job No</th><th>Customer</th><th>Issue</th><th>Assigned to</th><th>Status</th><th>Waiting</th><th></th></tr></thead>
          <tbody>
            {jobs.map(j => (
              <tr key={j.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</td>
                <td><b>{j.customerName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{j.company ?? ''}</span></td>
                <td>{j.reportedIssue}</td>
                <td>
                  <select value="" onChange={e => assign(j.id, e.target.value)} style={{ padding: '5px 8px', border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}>
                    <option value="">{j.assignedToName ?? 'Unassigned — assign…'}</option>
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
                  </select>
                </td>
                <td><span className={`badge b-${j.status}`}>{j.status.replace('_', ' ').toLowerCase()}</span></td>
                <td><span className={`hours h-${j.urgency}`}>{j.status === 'COMPLETED' ? '—' : `${j.hoursOpen}h`}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(j)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(j)}>Delete</button>
                </td>
              </tr>
            ))}
            {jobs.length === 0 && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No jobs yet — create the first one.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
