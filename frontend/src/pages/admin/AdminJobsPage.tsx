<<<<<<< HEAD
import {
  CSSProperties, FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState,
} from 'react';
import { get, post, put, del } from '../../api/client';
import { Employee } from '../../api/types';
import {
  AdminJobCard, AdminJobForm, CustomerLookup, JOB_PRIORITIES, JobPriority,
  SerialSuggestion, priorityLabel, serialStatusPill,
} from '../../api/itTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import JobDetailsModal from '../../components/JobDetailsModal';
import SerialListInput from '../../components/SerialListInput';
import AdminFormModal from './AdminFormModal';

/**
 * Admin -> Jobs -> IT Department.
 *
 * The form keeps the order the client asked for — customer, then SERIAL, then
 * product type/name, then the rest — because the serial is what the officer has
 * in his hand: typing it pulls the unit out of the store's records and fills
 * the product boxes in. Contact person and contact number auto-fill from the
 * customer record but stay editable, and the list above the table filters by
 * status, searches every column and exports exactly what is on screen.
 */

const EMPTY: AdminJobForm = {
  customerId: null, customerName: '', company: '', contactNo: '', email: '',
  contactPerson: '', reportedIssue: '', productType: '', productName: '',
  serial: '', quantity: '1', serials: [], invoice: '', supportType: 'PHYSICAL', assignEmployeeId: null,
  priority: 'MEDIUM',
};

type StatusFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

/* The suggestion list. No new CSS — a plain absolutely-positioned panel using
   the same palette variables as everything else. */
const DROPDOWN: CSSProperties = {
  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 40, marginTop: 4,
  background: '#fff', border: '1px solid var(--line)', borderRadius: 8,
  boxShadow: '0 10px 28px rgba(0,0,0,.13)', maxHeight: 270, overflowY: 'auto',
};

const OPTION = (on: boolean): CSSProperties => ({
  display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between',
  padding: '8px 11px', cursor: 'pointer', borderBottom: '1px solid var(--line)',
  background: on ? 'var(--accent-soft)' : '#fff',
});

/* ---------------------------------------------------------------------------
   Serial box with store-item suggestions.

   Hits /api/admin/lookup/serials once the officer has typed two characters,
   debounced so a fast typist makes one call instead of ten. Units the store
   has issued out come back first; the serialStatus pill says which ones left,
   so an IN_STOCK hit is obvious. A serial that matches nothing is still
   accepted — the box is a plain text input underneath.
--------------------------------------------------------------------------- */
function SerialSuggestBox({
  value, onChange, onPick,
}: {
  value: string;
  onChange: (v: string) => void;
  onPick: (s: SerialSuggestion) => void;
}) {
  const [rows, setRows] = useState<SerialSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const [busy, setBusy] = useState(false);
  const wrap = useRef<HTMLDivElement | null>(null);
  /** Set while a pick rewrites the box, so choosing a serial does not re-search. */
  const quiet = useRef(false);

  useEffect(() => {
    if (quiet.current) { quiet.current = false; setRows([]); setOpen(false); return; }
    const term = value.trim();
    if (term.length < 2) { setRows([]); setOpen(false); setBusy(false); return; }

    let alive = true;
    setBusy(true);
    const timer = window.setTimeout(() => {
      get<SerialSuggestion[]>(`/api/admin/lookup/serials?q=${encodeURIComponent(term)}&limit=15`)
        .then(r => {
          if (!alive) return;
          setRows(r); setHi(r.length ? 0 : -1); setOpen(true);
        })
        .catch(() => { if (alive) { setRows([]); setOpen(false); } })
        .finally(() => { if (alive) setBusy(false); });
    }, 250);

    return () => { alive = false; window.clearTimeout(timer); };
  }, [value]);

  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const choose = (s: SerialSuggestion | undefined) => {
    if (!s) return;
    quiet.current = true;
    setOpen(false);
    onPick(s);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'ArrowDown' && !open && rows.length) { setOpen(true); return; }
    if (!open || rows.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(i => (i + 1) % rows.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(i => (i - 1 + rows.length) % rows.length); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(rows[hi] ?? rows[0]); }
  };

  return (
    <div className="f-input" style={{ position: 'relative' }} ref={wrap}>
      <label>Serial</label>
      <input
        className="mono"
        value={value}
        autoComplete="off"
        placeholder="Type 2+ characters — store out items are suggested"
        onChange={e => { quiet.current = false; onChange(e.target.value); }}
        onKeyDown={onKey}
        onFocus={() => { if (rows.length) setOpen(true); }}
      />
      {busy && <span className="dbl-hint">Searching store items…</span>}
      {open && (
        <div style={DROPDOWN}>
          {rows.length === 0 && <div className="empty" style={{ padding: '14px 0' }}>No store item with that serial — it can still be saved.</div>}
          {rows.map((s, i) => (
            <div
              key={`${s.serial ?? 'x'}-${s.itemId ?? i}`}
              style={OPTION(i === hi)}
              onMouseEnter={() => setHi(i)}
              onMouseDown={e => { e.preventDefault(); choose(s); }}
            >
              <span style={{ minWidth: 0 }}>
                <b className="mono" style={{ fontSize: 12.5 }}>{s.serial ?? '—'}</b>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  {[s.productName, s.productType, s.warehouseName].filter(Boolean).join(' · ') || '—'}
                </div>
              </span>
              <span className={`pill ${serialStatusPill(s.serialStatus)}`} style={{ flexShrink: 0 }}>
                {(s.serialStatus ?? '—').toString().replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<AdminJobCard[]>([]);
  const [details, setDetails] = useState<AdminJobCard | null>(null);
  const [customers, setCustomers] = useState<CustomerLookup[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<AdminJobForm>({ ...EMPTY });
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newCustomer, setNewCustomer] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

<<<<<<< HEAD
  /* list controls */
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | JobPriority>('ALL');
  const [officerFilter, setOfficerFilter] = useState('');
  const [q, setQ] = useState('');

  /** The customer the store recorded a picked serial against, offered but not forced. */
  const [serialCustomer, setSerialCustomer] = useState('');

  /** Last values auto-filled from a customer — overwritten freely, typed values never are. */
  const autoFilled = useRef({ contactPerson: '', contactNo: '' });

  const load = () => {
    get<AdminJobCard[]>('/api/admin/jobs').then(setJobs).catch(e => setError(e.message));
    get<CustomerLookup[]>('/api/admin/customers').then(setCustomers).catch(() => {});
=======
  const load = () => {
    get<JobCard[]>('/api/admin/jobs').then(setJobs).catch(e => setError(e.message));
    get<CustomerRec[]>('/api/admin/customers').then(setCustomers).catch(() => {});
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => {});
  };
  useEffect(load, []);

<<<<<<< HEAD
  const set = <K extends keyof AdminJobForm>(k: K, v: AdminJobForm[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  /* ---- customer picked -> fill contact person + contact number ---- */
  const pickCustomer = (id: number | null) => {
    const c = id != null ? customers.find(x => x.id === id) : undefined;
    const person = c?.contactPerson ?? '';
    const phone = c?.contactNo ?? c?.mobile ?? '';
    const previous = autoFilled.current;
    if (c) autoFilled.current = { contactPerson: person, contactNo: phone };

    setForm(f => ({
      ...f,
      customerId: id,
      contactPerson: c && (!f.contactPerson || f.contactPerson === previous.contactPerson)
        ? person : f.contactPerson,
      contactNo: c && (!f.contactNo || f.contactNo === previous.contactNo)
        ? phone : f.contactNo,
    }));
  };

  /* ---- serial picked -> fill product type / name / invoice ---- */
  const pickSerial = (s: SerialSuggestion) => {
    setForm(f => ({
      ...f,
      serial: s.serial ?? f.serial,
      productType: s.productType ?? f.productType,
      productName: s.productName ?? f.productName,
      invoice: s.invoice ?? f.invoice,
    }));

    const who = s.customerName ?? '';
    if (!who) { setSerialCustomer(''); return; }
    const match = customers.find(c => (c.customerName ?? '').toLowerCase() === who.toLowerCase());
    if (match && !newCustomer && form.customerId == null) {
      pickCustomer(match.id);
      setSerialCustomer('');
    } else {
      setSerialCustomer(who);
    }
  };

  /** "Use" next to the serial's recorded customer — select it, or start a new one. */
  const useSerialCustomer = () => {
    const match = customers.find(
      c => (c.customerName ?? '').toLowerCase() === serialCustomer.toLowerCase());
    if (match) { setNewCustomer(false); pickCustomer(match.id); }
    else {
      setNewCustomer(true);
      setForm(f => ({ ...f, customerId: null, customerName: serialCustomer }));
    }
    setSerialCustomer('');
  };

  const startCreate = () => {
    setForm({ ...EMPTY });
    autoFilled.current = { contactPerson: '', contactNo: '' };
    setSerialCustomer('');
    setEditingId(null);
    setNewCustomer(false);
    setShowForm(true);
    setError(''); setNotice('');
  };

  /** At least one, so the serial list always has room for the first unit. */
  const jobQty = Math.max(1, Number(form.quantity) || 1);

  const startEdit = (j: AdminJobCard) => {
    setForm({
      ...EMPTY,
      customerId: j.customerId ?? null,
      customerName: j.customerName ?? '',
      company: j.company ?? '',
      contactPerson: j.contactPerson ?? '',
      contactNo: j.contactNo ?? '',
      reportedIssue: j.reportedIssue ?? '',
      productType: j.productType ?? '',
      productName: j.productName ?? '',
      serial: j.serial ?? '',
      quantity: j.quantity != null ? String(j.quantity) : '1',
      serials: j.serials ?? [],
      invoice: j.invoice ?? '',
      supportType: (j.supportType === 'REMOTE' ? 'REMOTE' : 'PHYSICAL'),
      priority: (j.priority ?? 'MEDIUM') as JobPriority,
      assignEmployeeId: employees.find(e => e.fullName === j.assignedToName)?.id ?? null,
    });
    autoFilled.current = { contactPerson: '', contactNo: '' };
    setSerialCustomer('');
    setNewCustomer(j.customerId == null && !!j.customerName);
    setEditingId(j.id);
    setShowForm(true);
    setError(''); setNotice('');
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
<<<<<<< HEAD
      const body = {
        ...form,
        customerId: newCustomer ? null : form.customerId,
        quantity: jobQty,
      };
=======
      const body = { ...form, customerId: newCustomer ? null : form.customerId };
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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

<<<<<<< HEAD
  const remove = async (j: AdminJobCard) => {
=======
  const remove = async (j: JobCard) => {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    if (!window.confirm(`Delete ${j.jobNo}? This also removes its technical response.`)) return;
    try { await del(`/api/admin/jobs/${j.id}`); setNotice(`${j.jobNo} deleted.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  /* ---------------- filter + search + export ---------------- */

  const counts = useMemo(() => ({
    ALL: jobs.length,
    PENDING: jobs.filter(j => j.status === 'PENDING').length,
    IN_PROGRESS: jobs.filter(j => j.status === 'IN_PROGRESS').length,
    COMPLETED: jobs.filter(j => j.status === 'COMPLETED').length,
  }), [jobs]);

  /** Officers who actually hold a job, so the dropdown never offers an empty pick. */
  const jobOfficers = useMemo(
    () => Array.from(new Set(jobs.map(j => (j.assignedToName ?? '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b)),
    [jobs]
  );

  const visibleRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return jobs.filter(j => {
      if (statusFilter !== 'ALL' && j.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && (j.priority ?? 'MEDIUM') !== priorityFilter) return false;
      if (officerFilter === 'UNASSIGNED' ? !!j.assignedToName
        : officerFilter && (j.assignedToName ?? '').trim() !== officerFilter) return false;
      if (!term) return true;
      return [
        j.jobNo, j.customerName, j.company, j.contactPerson, j.contactNo,
        j.serial, j.productType, j.productName, j.invoice, j.assignedToName,
      ].some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [jobs, statusFilter, priorityFilter, officerFilter, q]);

  const filtersOn = statusFilter !== 'ALL' || priorityFilter !== 'ALL' || !!officerFilter || !!q.trim();
  const clearFilters = () => {
    setStatusFilter('ALL'); setPriorityFilter('ALL'); setOfficerFilter(''); setQ('');
  };

  const doExport = () => exportCsv<AdminJobCard>('it-jobs', [
    { header: 'Job No', value: j => j.jobNo },
    { header: 'Status', value: j => j.status },
    { header: 'Priority', value: j => priorityLabel(j.priority) },
    { header: 'Customer', value: j => j.customerName },
    { header: 'Company', value: j => j.company },
    { header: 'Contact Person', value: j => j.contactPerson },
    { header: 'Contact No', value: j => j.contactNo },
    { header: 'Serial', value: j => j.serial },
    { header: 'Product Type', value: j => j.productType },
    { header: 'Product', value: j => j.productName },
    { header: 'Invoice', value: j => j.invoice },
    { header: 'Support Type', value: j => j.supportType },
    { header: 'Assigned To', value: j => j.assignedToName },
    { header: 'Hours Open', value: j => j.hoursOpen },
    { header: 'Created', value: j => csvDateTime(j.createdAt) },
  ], visibleRows);

  const unassigned = jobs.filter(j => !j.assignedToName && j.status !== 'COMPLETED').length;
  const waitingLong = jobs.filter(j => j.status !== 'COMPLETED' && j.urgency === 'RED').length;

  return (
    <>
      <div className="adm-head">
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!visibleRows.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>New job</button>
      </div>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">IT jobs</div>
          <div className="v">{counts.ALL}</div>
          <div className="s">All time</div>
        </div>
        <div className={`fig ${waitingLong ? 'red' : 'amber'}`}>
          <div className="k">Open</div>
          <div className="v">{counts.PENDING + counts.IN_PROGRESS}</div>
          <div className="s">{waitingLong ? `${waitingLong} waiting over 4 hours` : `${counts.PENDING} pending · ${counts.IN_PROGRESS} in progress`}</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{counts.COMPLETED}</div>
          <div className="s">Closed by the officer</div>
        </div>
        <div className="fig">
          <div className="k">Unassigned</div>
          <div className="v">{unassigned}</div>
          <div className="s">Waiting in the Job Portal</div>
        </div>
      </div>

      {error && !showForm && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>All IT jobs</h2>
            <p className="q-sub">
              {visibleRows.length === jobs.length ? `${jobs.length} jobs` : `Showing ${visibleRows.length} of ${jobs.length}`}
              {' · '}Double-click a job to see full details
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="aj-search">Search</label>
            <input id="aj-search" type="search" className="q-search" style={{ width: '100%' }} value={q}
              onChange={e => setQ(e.target.value)} placeholder="Job no, customer, serial, product, invoice, officer…" />
          </div>

          <div className="fb-field">
            <label htmlFor="aj-status">Status</label>
            <select
              id="aj-status"
              className="tbar-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="ALL">All ({counts.ALL})</option>
              <option value="PENDING">Pending ({counts.PENDING})</option>
              <option value="IN_PROGRESS">In Progress ({counts.IN_PROGRESS})</option>
              <option value="COMPLETED">Completed ({counts.COMPLETED})</option>
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="aj-level">Level</label>
            <select
              id="aj-level"
              className="tbar-select"
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value as 'ALL' | JobPriority)}
            >
              <option value="ALL">All levels</option>
              {JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="aj-officer">Officer</label>
            <select
              id="aj-officer"
              className="tbar-select"
              value={officerFilter}
              onChange={e => setOfficerFilter(e.target.value)}
            >
              <option value="">All officers</option>
              <option value="UNASSIGNED">Unassigned</option>
              {jobOfficers.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="fb-actions">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
          </div>
        </div>

        <div className="q-table" style={{ borderTop: 'none' }}>
          <table className="dtable">
            <thead><tr>
              <th>Job</th><th>Customer</th><th>Level</th><th>Issue</th><th>Assigned to</th>
              <th>Status</th><th style={{ textAlign: 'right' }}>Waiting</th><th />
            </tr></thead>
            <tbody>
              {visibleRows.map(j => (
                <tr key={j.id} className="row-click" onDoubleClick={() => setDetails(j)}>
                  <td className="q-nowrap">
                    <span className="doc">{j.jobNo}</span>
                    <div className="q-meta">{j.supportType === 'REMOTE' ? 'Remote' : 'Physical'}</div>
                  </td>
                  <td>
                    <b>{j.customerName ?? '—'}</b>
                    <div className="q-meta">{[j.company, j.contactPerson, j.contactNo].filter(Boolean).join(' · ') || '—'}</div>
                  </td>
                  <td><span className={`pill pill-${j.priority ?? 'MEDIUM'}`}>{priorityLabel(j.priority)}</span></td>
                  <td className="adm-issue">
                    {j.reportedIssue}
                    {(j.serial || j.productName) && (
                      <div className="q-meta">{[j.serial, j.productType, j.productName].filter(Boolean).join(' · ')}</div>
                    )}
                  </td>
                  <td onDoubleClick={e => e.stopPropagation()}>
                    <select className="adm-assign" value="" onChange={e => assign(j.id, e.target.value)}>
                      <option value="">{j.assignedToName ?? 'Unassigned — assign…'}</option>
                      {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
                    </select>
                  </td>
                  <td><span className={`badge b-${j.status}`}>{j.status.replace('_', ' ').toLowerCase()}</span></td>
                  <td className="q-amt"><span className={`hours h-${j.urgency}`}>{j.status === 'COMPLETED' ? '—' : `${j.hoursOpen}h`}</span></td>
                  <td onDoubleClick={e => e.stopPropagation()}>
                    <div className="q-acts">
                      <button type="button" className="pd-textbtn" onClick={() => setDetails(j)}>View</button>
                      <button type="button" className="pd-textbtn" onClick={() => startEdit(j)}>Edit</button>
                      <button type="button" className="pd-textbtn danger" onClick={() => remove(j)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr><td colSpan={8} className="empty">
                  {jobs.length === 0 ? 'No jobs yet — create the first one.' : 'No jobs match this filter or search.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <AdminFormModal
          title={editingId ? 'Edit IT job' : 'New IT job'}
          subtitle="IT Department — assigning puts the job in that officer's queue; unassigned jobs wait in the Job Portal"
          error={error}
          onClose={() => setShowForm(false)}
          onSubmit={save}
          footer={<>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create job'}</button>
          </>}
        >
          <div className="adm-section">
            <h4>Customer</h4>
            <div className="grid-2">
              <div className="f-input">
                <label>Customer</label>
                {!newCustomer ? (
                  <select
                    value={form.customerId ?? ''}
                    onChange={e => pickCustomer(e.target.value ? Number(e.target.value) : null)}
                  >
                    <option value="">— select customer —</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.customerName} ({c.company ?? 'no company'})</option>
                    ))}
                  </select>
                ) : (
                  <input value={form.customerName} onChange={e => set('customerName', e.target.value)} placeholder="Customer name *" required />
                )}
                <label style={{ marginTop: 6, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="checkbox" style={{ width: 'auto' }} checked={newCustomer} onChange={e => setNewCustomer(e.target.checked)} />
                  New customer
                </label>
                {serialCustomer && (
                  <span className="dbl-hint" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    Store issued this serial to <b>{serialCustomer}</b>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={useSerialCustomer}>Use</button>
                  </span>
                )}
              </div>
              {newCustomer ? (
                <>
                  <div className="f-input"><label>Company</label>
                    <input value={form.company} onChange={e => set('company', e.target.value)} /></div>
                  <div className="f-input"><label>Email</label>
                    <input value={form.email} onChange={e => set('email', e.target.value)} /></div>
                </>
              ) : <div />}
              <div className="f-input"><label>Contact person</label>
                <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} placeholder="Auto-filled from the customer" /></div>
              <div className="f-input"><label>Contact number{newCustomer ? ' *' : ''}</label>
                <input value={form.contactNo} onChange={e => set('contactNo', e.target.value)} required={newCustomer} /></div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Product</h4>
            <div className="grid-2">
              {/* serial first — it fills product type / name / invoice from the store */}
              <SerialSuggestBox
                value={form.serial}
                onChange={v => set('serial', v)}
                onPick={pickSerial}
              />
              <div className="f-input">
                <label>Quantity</label>
                <input type="number" min={1} value={form.quantity} onChange={e => set('quantity', e.target.value)} />
              </div>
              <div className="f-input full">
                <SerialListInput
                  serials={form.serials}
                  onChange={next => set('serials', next)}
                  max={jobQty}
                  label={`Serial numbers (${form.serials.length} of ${jobQty})`}
                  placeholder="Type a serial and press Enter, or paste the whole list"
                />
              </div>
              <div className="f-input"><label>Product type</label>
                <input value={form.productType} onChange={e => set('productType', e.target.value)} /></div>
              <div className="f-input"><label>Product name</label>
                <input value={form.productName} onChange={e => set('productName', e.target.value)} /></div>
              <div className="f-input"><label>Invoice</label>
                <input className="mono" value={form.invoice} onChange={e => set('invoice', e.target.value)} /></div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Job</h4>
            <div className="grid-2">
              <div className="f-input"><label>Job level</label>
                <select value={form.priority} onChange={e => set('priority', e.target.value as JobPriority)}>
                  {JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select></div>
              <div className="f-input"><label>Support type</label>
                <select value={form.supportType} onChange={e => set('supportType', e.target.value === 'REMOTE' ? 'REMOTE' : 'PHYSICAL')}>
                  <option value="PHYSICAL">Physical</option>
                  <option value="REMOTE">Remote</option>
                </select></div>
              <div className="f-input full"><label>Assign to employee</label>
                <select value={form.assignEmployeeId ?? ''} onChange={e => set('assignEmployeeId', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">— leave in Job Portal —</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName} ({emp.designation ?? '—'})</option>)}
                </select></div>
              <div className="f-input full"><label>Reported issue *</label>
                <textarea rows={3} value={form.reportedIssue} onChange={e => set('reportedIssue', e.target.value)} required /></div>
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
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
