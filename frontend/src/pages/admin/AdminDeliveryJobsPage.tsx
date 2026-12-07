import {
  CSSProperties, KeyboardEvent, useEffect, useMemo, useRef, useState,
} from 'react';
import { del, get, post, put } from '../../api/client';
import { Employee } from '../../api/types';
import { DELIVERY_MODES, DeliveryJobRec, DeliveryMode } from '../../api/logisticsTypes';
import {
  AdminDeliveryJob, AdminDeliveryJobReq, CustomerLookup, JOB_PRIORITIES,
  JobPriority, priorityLabel,
} from '../../api/itTypes';
import { csvDate, csvDateTime, exportCsv } from '../../lib/csv';
import SerialListInput from '../../components/SerialListInput';
import AdminFormModal from './AdminFormModal';

/**
 * Admin -> Jobs -> Logistic Department.
 *
 * Create a delivery job, filter and search all of them, edit or delete, and
 * assign one to a delivery officer — assigning is what puts the job in that
 * officer's "My Jobs" queue. A job can be LOCKED to its officer, in which case
 * the row's reassign box is disabled and the server refuses a move as well.
 * The customer box suggests names already in the customer database; a brand
 * new name is still accepted and simply saves without a customer link.
 */

const blank = () => ({
  customerId: null as number | null,
  customerName: '',
  address: '',
  productDetails: '',
  quantity: '1',
  serials: [] as string[],
  invoice: '',
  deliveryMode: 'VEHICLE' as DeliveryMode,
  issueDate: '',
  assignEmployeeId: '',
  priority: 'MEDIUM' as JobPriority,
  expectedDeliveryDate: '',
  officerLocked: false,
});

type Form = ReturnType<typeof blank>;
type StatusFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

const badgeClass = (s: DeliveryJobRec['status']) =>
  s === 'COMPLETED' ? 'badge b-COMPLETED'
    : s === 'REJECTED' ? 'badge b-red'
    : s === 'IN_PROGRESS' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

const dt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

/** Today as yyyy-MM-dd in the officer's own timezone, for the overdue check. */
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/* Suggestion panel — plain inline positioning, no new CSS classes. */
const DROPDOWN: CSSProperties = {
  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 40, marginTop: 4,
  background: '#fff', border: '1px solid var(--line)', borderRadius: 8,
  boxShadow: '0 10px 28px rgba(0,0,0,.13)', maxHeight: 270, overflowY: 'auto',
};

const OPTION = (on: boolean): CSSProperties => ({
  padding: '8px 11px', cursor: 'pointer', borderBottom: '1px solid var(--line)',
  background: on ? 'var(--accent-soft)' : '#fff',
});

/* ---------------------------------------------------------------------------
   Customer box with suggestions from the customer database.

   The whole register is fetched once and filtered here, so typing is instant.
   Picking a customer links the job to that record and fills the address;
   typing a name nobody has registered yet is still allowed — customerId just
   stays null and the backend keeps the typed name.
--------------------------------------------------------------------------- */
function CustomerSuggestBox({
  value, customers, onType, onPick, linked,
}: {
  value: string;
  customers: CustomerLookup[];
  onType: (v: string) => void;
  onPick: (c: CustomerLookup) => void;
  linked: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const wrap = useRef<HTMLDivElement | null>(null);
  const quiet = useRef(false);

  const rows = useMemo(() => {
    const term = value.trim().toLowerCase();
    if (term.length < 2) return [];
    return customers.filter(c => [c.customerName, c.company, c.contactPerson, c.contactNo, c.mobile]
      .some(v => (v ?? '').toLowerCase().includes(term))).slice(0, 15);
  }, [customers, value]);

  useEffect(() => {
    if (quiet.current) { quiet.current = false; setOpen(false); return; }
    setHi(rows.length ? 0 : -1);
    setOpen(rows.length > 0);
  }, [rows]);

  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const choose = (c: CustomerLookup | undefined) => {
    if (!c) return;
    quiet.current = true;
    setOpen(false);
    onPick(c);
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
      <label>Customer</label>
      <input
        value={value}
        autoComplete="off"
        placeholder="Type 2+ characters — registered customers are suggested"
        onChange={e => { quiet.current = false; onType(e.target.value); }}
        onKeyDown={onKey}
        onFocus={() => { if (rows.length) setOpen(true); }}
      />
      {value.trim() !== '' && (
        <span className="dbl-hint">
          {linked ? 'Linked to a customer in the database.' : 'Not in the database yet — the typed name is saved as is.'}
        </span>
      )}
      {open && (
        <div style={DROPDOWN}>
          {rows.map((c, i) => (
            <div
              key={c.id}
              style={OPTION(i === hi)}
              onMouseEnter={() => setHi(i)}
              onMouseDown={e => { e.preventDefault(); choose(c); }}
            >
              <b style={{ fontSize: 12.5 }}>{c.customerName}</b>
              <div className="muted" style={{ fontSize: 11.5 }}>
                {[c.company, c.contactPerson, c.contactNo ?? c.mobile, c.city].filter(Boolean).join(' · ') || '—'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminDeliveryJobsPage() {
  const [jobs, setJobs] = useState<AdminDeliveryJob[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [customers, setCustomers] = useState<CustomerLookup[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [officerFilter, setOfficerFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [form, setForm] = useState<Form>(blank);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    get<AdminDeliveryJob[]>('/api/admin/delivery-jobs')
      .then(setJobs)
      .catch(e => setError((e as Error).message));

  useEffect(() => {
    load();
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => { /* dropdown only */ });
    get<CustomerLookup[]>('/api/admin/customers').then(setCustomers).catch(() => { /* suggestions only */ });
    // eslint-disable-next-line
  }, []);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(f => ({ ...f, [key]: value }));

  /** At least one, so the serial list always has room for the first unit. */
  const deliveryQty = Math.max(1, Number(form.quantity) || 1);

  const startCreate = () => { setForm(blank()); setEditingId(null); setShowForm(true); setError(''); setOk(''); };

  const startEdit = (j: AdminDeliveryJob) => {
    setForm({
      customerId: j.customerId ?? null,
      customerName: j.customerName ?? '',
      address: j.address ?? '',
      productDetails: j.productDetails ?? '',
      quantity: j.quantity != null ? String(j.quantity) : '1',
      serials: j.serials ?? [],
      invoice: j.invoice ?? '',
      deliveryMode: j.deliveryMode ?? 'VEHICLE',
      issueDate: j.issueDate ? j.issueDate.slice(0, 16) : '',
      assignEmployeeId: j.deliveryOfficerId != null ? String(j.deliveryOfficerId) : '',
      priority: (j.priority ?? 'MEDIUM') as JobPriority,
      expectedDeliveryDate: j.expectedDeliveryDate ?? '',
      officerLocked: !!j.officerLocked,
    });
    setEditingId(j.id);
    setShowForm(true);
    setError(''); setOk('');
  };

  /** Typing by hand breaks the link to the customer record. */
  const typeCustomer = (v: string) => setForm(f => ({ ...f, customerName: v, customerId: null }));

  const pickCustomer = (c: CustomerLookup) => setForm(f => ({
    ...f,
    customerId: c.id,
    customerName: c.customerName,
    address: c.deliveryAddress || c.address || f.address,
  }));

  const save = async () => {
    if (!form.customerName.trim()) { setError('Customer is required.'); return; }
    setError(''); setOk(''); setSaving(true);

    const body: AdminDeliveryJobReq = {
      customerName: form.customerName.trim(),
      address: form.address,
      productDetails: form.productDetails,
      quantity: form.quantity ? Number(form.quantity) : undefined,
      serials: form.serials,
      invoice: form.invoice,
      deliveryMode: form.deliveryMode,
      issueDate: form.issueDate || undefined,
      assignEmployeeId: form.assignEmployeeId ? Number(form.assignEmployeeId) : null,
      customerId: form.customerId,
      priority: form.priority,
      expectedDeliveryDate: form.expectedDeliveryDate || null,
      officerLocked: form.officerLocked,
      source: 'ADMIN',
    };

    try {
      if (editingId) {
        await put<AdminDeliveryJob>(`/api/admin/delivery-jobs/${editingId}`, body);
        setOk('Delivery job updated.');
      } else {
        const created = await post<AdminDeliveryJob>('/api/admin/delivery-jobs', body);
        setOk(`Delivery job ${created.jobNo} created.`);
      }
      setShowForm(false);
      setEditingId(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const assign = async (job: AdminDeliveryJob, employeeId: string) => {
    if (!employeeId) return;
    setError(''); setOk('');
    try {
      await put<AdminDeliveryJob>(`/api/admin/delivery-jobs/${job.id}/assign/${employeeId}`);
      setOk(`${job.jobNo} assigned — it is now in that officer's My Jobs queue.`);
      await load();
    } catch (e) { setError((e as Error).message); }
  };

  const remove = async (job: AdminDeliveryJob) => {
    if (!window.confirm(`Delete delivery job ${job.jobNo}?`)) return;
    setError(''); setOk('');
    try {
      await del(`/api/admin/delivery-jobs/${job.id}`);
      setOk('Delivery job deleted.');
      await load();
    } catch (e) { setError((e as Error).message); }
  };

  const counts = useMemo(() => ({
    pending: jobs.filter(j => j.status === 'PENDING' || j.status === 'IN_PROGRESS').length,
    completed: jobs.filter(j => j.status === 'COMPLETED').length,
    unassigned: jobs.filter(j => !j.deliveryOfficerId).length,
  }), [jobs]);

  const tabCounts = useMemo(() => ({
    ALL: jobs.length,
    PENDING: jobs.filter(j => j.status === 'PENDING').length,
    IN_PROGRESS: jobs.filter(j => j.status === 'IN_PROGRESS').length,
    COMPLETED: jobs.filter(j => j.status === 'COMPLETED').length,
    REJECTED: jobs.filter(j => j.status === 'REJECTED').length,
  }), [jobs]);

  /** Officers and sources present in the list, so no dropdown option is dead. */
  const deliveryOfficers = useMemo(
    () => Array.from(new Set(jobs.map(j => (j.deliveryOfficerName ?? '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b)),
    [jobs]
  );
  const sources = useMemo(
    () => Array.from(new Set(jobs.map(j => j.source ?? '').filter(Boolean))).sort(),
    [jobs]
  );

  const visibleRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return jobs.filter(j => {
      if (statusFilter !== 'ALL' && j.status !== statusFilter) return false;
      if (officerFilter === 'UNASSIGNED' ? !!j.deliveryOfficerName
        : officerFilter && (j.deliveryOfficerName ?? '').trim() !== officerFilter) return false;
      if (sourceFilter && j.source !== sourceFilter) return false;
      if (!term) return true;
      return [j.jobNo, j.customerName, j.deliveryOfficerName, j.invoice, j.productDetails, j.address]
        .some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [jobs, statusFilter, officerFilter, sourceFilter, q]);

  const filtersOn = statusFilter !== 'ALL' || !!officerFilter || !!sourceFilter || !!q.trim();
  const clearFilters = () => {
    setStatusFilter('ALL'); setOfficerFilter(''); setSourceFilter(''); setQ('');
  };

  const today = localToday();
  const overdue = (j: AdminDeliveryJob) =>
    !!j.expectedDeliveryDate && j.expectedDeliveryDate < today && j.status !== 'COMPLETED';

  const doExport = () => exportCsv<AdminDeliveryJob>('logistics-jobs', [
    { header: 'Job No', value: j => j.jobNo },
    { header: 'Status', value: j => j.status },
    { header: 'Priority', value: j => priorityLabel(j.priority) },
    { header: 'Customer', value: j => j.customerName },
    { header: 'Address', value: j => j.address },
    { header: 'Product Details', value: j => j.productDetails },
    { header: 'Qty', value: j => j.quantity },
    { header: 'Invoice', value: j => j.invoice },
    { header: 'Delivery Mode', value: j => (j.deliveryMode === 'PICK_ME' ? 'Pick me' : j.deliveryMode === 'VEHICLE' ? 'Vehicle' : '') },
    { header: 'Delivery Officer', value: j => j.deliveryOfficerName },
    { header: 'Locked', value: j => (j.officerLocked ? 'Yes' : 'No') },
    { header: 'Expected Delivery', value: j => csvDate(j.expectedDeliveryDate) },
    { header: 'Issue Date', value: j => csvDateTime(j.issueDate) },
    { header: 'Handover Date', value: j => csvDateTime(j.handoverDate) },
    { header: 'Source', value: j => j.source },
    { header: 'Requested By', value: j => j.requestedByName },
    { header: 'Created', value: j => csvDateTime(j.createdAt) },
  ], visibleRows);

  const lateCount = jobs.filter(j => j.status !== 'COMPLETED' && j.status !== 'REJECTED' && (j.latePercent > 0 || overdue(j))).length;
  const closeForm = () => { setShowForm(false); setEditingId(null); };

  return (
    <>
      <div className="adm-head">
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!visibleRows.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>New job</button>
      </div>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Delivery jobs</div>
          <div className="v">{jobs.length}</div>
          <div className="s">All time</div>
        </div>
        <div className={`fig ${lateCount ? 'red' : 'amber'}`}>
          <div className="k">Open</div>
          <div className="v">{counts.pending}</div>
          <div className="s">{lateCount ? `${lateCount} running late` : 'Pending or in progress'}</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{counts.completed}</div>
          <div className="s">Delivered</div>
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
            <h2>All delivery jobs</h2>
            <p className="q-sub">{visibleRows.length === jobs.length ? `${jobs.length} jobs` : `Showing ${visibleRows.length} of ${jobs.length}`}</p>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="dj-search">Search</label>
            <input id="dj-search" type="search" className="q-search" style={{ width: '100%' }} value={q}
              onChange={e => setQ(e.target.value)} placeholder="Job no, customer, officer, invoice, product, address…" />
          </div>

          <div className="fb-field">
            <label htmlFor="dj-status">Status</label>
            <select
              id="dj-status"
              className="tbar-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="ALL">All ({tabCounts.ALL})</option>
              <option value="PENDING">Pending ({tabCounts.PENDING})</option>
              <option value="IN_PROGRESS">In Progress ({tabCounts.IN_PROGRESS})</option>
              <option value="COMPLETED">Completed ({tabCounts.COMPLETED})</option>
              <option value="REJECTED">Rejected ({tabCounts.REJECTED})</option>
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="dj-officer">Officer</label>
            <select
              id="dj-officer"
              className="tbar-select"
              value={officerFilter}
              onChange={e => setOfficerFilter(e.target.value)}
            >
              <option value="">All officers</option>
              <option value="UNASSIGNED">Unassigned</option>
              {deliveryOfficers.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="dj-source">Source</label>
            <select
              id="dj-source"
              className="tbar-select"
              value={sourceFilter}
              onChange={e => setSourceFilter(e.target.value)}
            >
              <option value="">All sources</option>
              {sources.map(src => (
                <option key={src} value={src}>{src.replace(/_/g, ' ')}</option>
              ))}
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
            <thead>
              <tr>
                <th>Job</th><th>Customer</th><th>Product</th><th style={{ textAlign: 'right' }}>Qty</th>
                <th>Priority</th><th>Expected</th><th>Issued</th>
                <th>Status</th><th>Delivery officer</th><th />
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 && (
                <tr><td colSpan={10} className="empty">
                  {jobs.length === 0 ? 'No delivery jobs yet.' : 'No delivery jobs match this filter or search.'}
                </td></tr>
              )}
              {visibleRows.map(j => (
                <tr key={j.id}>
                  <td className="q-nowrap">
                    <span className="doc">{j.jobNo}</span>
                    <div className="q-meta">{j.deliveryMode === 'PICK_ME' ? 'Pick me' : 'Vehicle'}{j.invoice ? ` · ${j.invoice}` : ''}</div>
                  </td>
                  <td>
                    <b>{j.customerName}</b>
                    <div className="q-meta adm-clip">{j.address ?? '—'}</div>
                  </td>
                  <td className="adm-issue">{j.productDetails ?? '—'}</td>
                  <td className="q-amt">{j.quantity ?? '—'}</td>
                  <td><span className={`pill pill-${j.priority ?? 'MEDIUM'}`}>{priorityLabel(j.priority)}</span></td>
                  <td className="q-nowrap">
                    <span className={overdue(j) ? 'bd-soon' : undefined}>
                      {j.expectedDeliveryDate ? new Date(j.expectedDeliveryDate).toLocaleDateString('en-GB') : '—'}
                    </span>
                  </td>
                  <td className="q-nowrap">{dt(j.issueDate)}</td>
                  <td>
                    <span className={badgeClass(j.status)}>{j.status.replace('_', ' ').toLowerCase()}</span>
                    {j.latePercent > 0 && j.status !== 'COMPLETED' && (
                      <div style={{ marginTop: 4 }}><span className="badge b-red">Late</span></div>
                    )}
                  </td>
                  <td>
                    <select
                      className="adm-assign"
                      value={j.deliveryOfficerId ?? ''}
                      onChange={e => assign(j, e.target.value)}
                      disabled={j.officerLocked}
                      title={j.officerLocked
                        ? `Locked to ${j.deliveryOfficerName ?? 'this officer'} — unlock to reassign`
                        : undefined}
                    >
                      <option value="">— assign —</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.fullName}</option>
                      ))}
                    </select>
                    {j.officerLocked && <div className="q-meta">Locked to this officer</div>}
                  </td>
                  <td>
                    <div className="q-acts">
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
          title={editingId ? 'Edit delivery job' : 'New delivery job'}
          subtitle="Logistic Department — assigning puts the job in that officer's My Jobs"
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
            <h4>Customer &amp; delivery</h4>
            <div className="grid-2">
              <CustomerSuggestBox
                value={form.customerName}
                customers={customers}
                onType={typeCustomer}
                onPick={pickCustomer}
                linked={form.customerId != null}
              />
              <div className="f-input">
                <label>Invoice</label>
                <input value={form.invoice} onChange={e => set('invoice', e.target.value)} />
              </div>
              <div className="f-input full">
                <label>Address</label>
                <input value={form.address} onChange={e => set('address', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Products</h4>
            <div className="grid-2">
              <div className="f-input full">
                <label>Product details</label>
                <textarea rows={2} value={form.productDetails} onChange={e => set('productDetails', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Quantity</label>
                <input type="number" min={1} value={form.quantity} onChange={e => set('quantity', e.target.value)} />
              </div>
              <div />
              <div className="f-input full">
                <SerialListInput
                  serials={form.serials}
                  onChange={next => set('serials', next)}
                  max={deliveryQty}
                  label={`Serial numbers (${form.serials.length} of ${deliveryQty})`}
                  placeholder="Type a serial and press Enter, or paste the whole list"
                />
              </div>
            </div>
          </div>

          <div className="adm-section">
            <h4>Schedule &amp; officer</h4>
            <div className="grid-2">
              <div className="f-input">
                <label>Delivery mode</label>
                <select value={form.deliveryMode} onChange={e => set('deliveryMode', e.target.value as DeliveryMode)}>
                  {DELIVERY_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Priority</label>
                <select value={form.priority} onChange={e => set('priority', e.target.value as JobPriority)}>
                  {JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Expected delivery date</label>
                <input type="date" value={form.expectedDeliveryDate} onChange={e => set('expectedDeliveryDate', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Delivery issue date &amp; time</label>
                <input type="datetime-local" value={form.issueDate} onChange={e => set('issueDate', e.target.value)} />
              </div>
              <div className="f-input full">
                <label>Delivery officer</label>
                <select value={form.assignEmployeeId} onChange={e => set('assignEmployeeId', e.target.value)}>
                  <option value="">— not assigned —</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.fullName}{emp.designation ? ` — ${emp.designation}` : ''}</option>
                  ))}
                </select>
                <label style={{ marginTop: 6, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    style={{ width: 'auto' }}
                    checked={form.officerLocked}
                    onChange={e => set('officerLocked', e.target.checked)}
                  />
                  Lock to this delivery officer
                </label>
                <span className="dbl-hint">A locked job cannot be moved to another officer until it is unlocked.</span>
              </div>
            </div>
          </div>
        </AdminFormModal>
      )}
    </>
  );
}
