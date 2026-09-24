import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { get, post, put, del } from '../../api/client';
import { exportCsv, csvDate } from '../../lib/csv';
import {
  Client, CustomerRequest, CUSTOMER_PRIORITIES, CUSTOMER_TYPES,
  customerPriorityLabel, customerTypeLabel, fmtDate, statusBadge,
} from '../../api/customerTypes';
import { monthLabel, monthOf, thisMonth } from '../../api/customerExtras';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';

/**
 * Customer List — search, filter, and the Add / Edit / Delete customer form.
 *
 * The form lives in a card above the table (same pattern as Admin > Clients),
 * not a modal. Leaving the customer code blank lets the backend generate one.
 *
 * "New customers" is the same register read through a month: the segmented
 * filter switches between everyone, whoever registered this month, and
 * whoever registered in the month picked next to it — so this month and any
 * previous month can be viewed and exported side by side. Client type
 * (Corporate / Individual) was dropped from the backend record; the register
 * now carries Priority (High / Medium / Low) in its place.
 */

type TypeFilter = 'ALL' | 'KEY' | 'REGULAR';
type StatusFilter = 'ALL' | 'Active' | 'Inactive';
/** All customers · New this month · New in the selected month. */
type View = 'ALL' | 'NEW_THIS_MONTH' | 'NEW_IN_MONTH';

const EMPTY: CustomerRequest = {
  customerCode: '', customerName: '', company: '', contactPerson: '', contactNo: '',
  mobile: '', email: '', address: '', city: '', billingAddress: '', deliveryAddress: '',
  priority: 'MEDIUM', customerType: 'REGULAR', taxVatNo: '', notes: '',
  status: 'Active', assignedOfficer: '',
};

const toForm = (c: Client): CustomerRequest => ({
  customerCode: c.customerCode ?? '',
  customerName: c.customerName,
  company: c.company ?? '',
  contactPerson: c.contactPerson ?? '',
  contactNo: c.contactNo ?? '',
  mobile: c.mobile ?? '',
  email: c.email ?? '',
  address: c.address ?? '',
  city: c.city ?? '',
  billingAddress: c.billingAddress ?? '',
  deliveryAddress: c.deliveryAddress ?? '',
  priority: c.priority ?? 'MEDIUM',
  customerType: c.customerType ?? 'REGULAR',
  taxVatNo: c.taxVatNo ?? '',
  notes: c.notes ?? '',
  status: c.status ?? 'Active',
  assignedOfficer: c.assignedOfficer ?? '',
});

export default function CustomerListPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Client[] | null>(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState<TypeFilter>('ALL');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [view, setView] = useState<View>('ALL');
  const [month, setMonth] = useState(thisMonth);

  const [form, setForm] = useState<CustomerRequest>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [details, setDetails] = useState<Client | null>(null);

  const load = (search = q, t = type, s = status) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    params.set('type', t);
    params.set('status', s);
    return get<Client[]>(`/api/admin/customers?${params.toString()}`)
      .then(setCustomers)
      .catch(e => setError((e as Error).message));
  };

  /* Debounced, so the list follows the box instead of waiting for a button —
     the same behaviour as every other search in the ERP. */
  useEffect(() => {
    const t = window.setTimeout(() => load(q, type, status), 250);
    return () => window.clearTimeout(t);
    /* eslint-disable-next-line */
  }, [type, status, q]);

  const set = <K extends keyof CustomerRequest>(k: K, v: CustomerRequest[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => {
    setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); setError(''); setOk('');
  };
  const startEdit = (c: Client) => {
    setForm(toForm(c)); setEditingId(c.id); setShowForm(true); setError(''); setOk('');
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setOk('');
    if (!form.customerName.trim()) { setError('Customer name is required.'); return; }
    if (!form.contactNo.trim()) { setError('Phone number is required.'); return; }
    setSaving(true);
    try {
      /* clientType is gone from the backend record — only `priority` is sent. */
      if (editingId) {
        await put<Client>(`/api/admin/customers/${editingId}`, form);
        setOk(`${form.customerName} updated.`);
      } else {
        await post<Client>('/api/admin/customers', form);
        setOk(`${form.customerName} added.`);
      }
      setShowForm(false); setForm({ ...EMPTY }); setEditingId(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Client) => {
    if (!window.confirm(`Delete ${c.customerName}? This cannot be undone.`)) return;
    setError(''); setOk('');
    try {
      await del(`/api/admin/customers/${c.id}`);
      setOk(`${c.customerName} deleted.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  /**
   * The month view filters on registeredDate, which the backend sends as a
   * timestamp — comparing the yyyy-MM prefix keeps it timezone-safe.
   */
  const activeMonth = view === 'NEW_THIS_MONTH' ? thisMonth() : month;

  const rows = useMemo(() => {
    const all = customers ?? [];
    if (view === 'ALL') return all;
    return all.filter(c => monthOf(c.registeredDate) === activeMonth);
  }, [customers, view, activeMonth]);

  const newThisMonthCount = useMemo(
    () => (customers ?? []).filter(c => monthOf(c.registeredDate) === thisMonth()).length,
    [customers],
  );

  const detailRows = (c: Client): DetailRow[] => [
    { label: 'Customer ID', value: <span className="mono">{c.customerCode ?? '—'}</span> },
    { label: 'Status', value: <span className={statusBadge(c.status)}>{c.status}</span> },
    { label: 'Customer', value: c.customerName },
    { label: 'Company', value: c.company },
    { label: 'Contact person', value: c.contactPerson },
    { label: 'Phone', value: c.contactNo ? <a href={`tel:${c.contactNo}`}>{c.contactNo}</a> : null },
    { label: 'Mobile', value: c.mobile ? <a href={`tel:${c.mobile}`}>{c.mobile}</a> : null },
    { label: 'Email', value: c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : null },
    { label: 'Priority', value: <span className={`pill pill-${c.priority ?? 'MEDIUM'}`}>{customerPriorityLabel(c.priority)}</span> },
    { label: 'Customer type', value: customerTypeLabel(c.customerType) },
    { label: 'Tax / VAT no', value: c.taxVatNo },
    { label: 'Assigned officer', value: c.assignedOfficer },
    { label: 'City', value: c.city },
    { label: 'Registered', value: fmtDate(c.registeredDate) },
    { label: 'Last order', value: fmtDate(c.lastOrderDate) },
    { label: 'Address', value: c.address, full: true },
    { label: 'Billing address', value: c.billingAddress, full: true },
    { label: 'Delivery address', value: c.deliveryAddress, full: true },
    { label: 'Notes', value: c.notes, full: true },
  ];

  const filtersOn = !!q.trim() || type !== 'ALL' || status !== 'ALL' || view !== 'ALL';
  const clearFilters = () => { setQ(''); setType('ALL'); setStatus('ALL'); setView('ALL'); };

  const doExport = () => exportCsv<Client>(
    view === 'ALL' ? 'customers' : `customers-new-${activeMonth}`, [
      { header: 'Customer ID', value: c => c.customerCode },
      { header: 'Customer Name', value: c => c.customerName },
      { header: 'Company', value: c => c.company },
      { header: 'Contact Person', value: c => c.contactPerson },
      { header: 'Phone', value: c => c.contactNo },
      { header: 'Mobile', value: c => c.mobile },
      { header: 'Email', value: c => c.email },
      { header: 'Address', value: c => c.address },
      { header: 'City', value: c => c.city },
      { header: 'Priority', value: c => customerPriorityLabel(c.priority) },
      { header: 'Customer Type', value: c => customerTypeLabel(c.customerType) },
      { header: 'Tax / VAT', value: c => c.taxVatNo },
      { header: 'Status', value: c => c.status },
      { header: 'Assigned Officer', value: c => c.assignedOfficer },
      { header: 'Registered', value: c => csvDate(c.registeredDate) },
      { header: 'Last Order', value: c => csvDate(c.lastOrderDate) },
    ], rows);

  if (!customers) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="card">
        <div className="card-head">
          <h2>Customers</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>＋ Add customer</button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="cust-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="cust-q"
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
            <label htmlFor="cust-view">Registered</label>
            <select id="cust-view" className="tbar-select"
                    value={view} onChange={e => setView(e.target.value as View)}>
              <option value="ALL">All customers ({customers.length})</option>
              <option value="NEW_THIS_MONTH">New this month ({newThisMonthCount})</option>
              <option value="NEW_IN_MONTH">New in selected month</option>
            </select>
          </div>

          {view === 'NEW_IN_MONTH' && (
            <div className="fb-field">
              <label htmlFor="cust-month">Month</label>
              <input
                id="cust-month"
                type="month"
                value={month}
                max={thisMonth()}
                onChange={e => setMonth(e.target.value || thisMonth())}
              />
            </div>
          )}

          <div className="fb-field">
            <label htmlFor="cust-type">Type</label>
            <select id="cust-type" className="tbar-select"
                    value={type} onChange={e => setType(e.target.value as TypeFilter)}>
              <option value="ALL">All types</option>
              <option value="KEY">Key customers</option>
              <option value="REGULAR">Regular customers</option>
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="cust-status">Status</label>
            <select id="cust-status" className="tbar-select"
                    value={status} onChange={e => setStatus(e.target.value as StatusFilter)}>
              <option value="ALL">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

       
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit customer' : 'Add customer'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="pad">
            <div className="section-title">Identification</div>
            <div className="grid-2">
              <div className="f-input">
                <label>Customer ID / code</label>
                <input
                  className="mono"
                  value={form.customerCode}
                  onChange={e => set('customerCode', e.target.value)}
                  placeholder="Leave blank to auto-generate"
                />
              </div>
              <div className="f-input">
                <label>Company name</label>
                <input value={form.company} onChange={e => set('company', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Customer name *</label>
                <input required value={form.customerName} onChange={e => set('customerName', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Contact person</label>
                <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} />
              </div>
            </div>

            <div className="section-title">Contact details</div>
            <div className="grid-2">
              <div className="f-input">
                <label>Phone number *</label>
                <input required value={form.contactNo} onChange={e => set('contactNo', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Mobile</label>
                <input value={form.mobile} onChange={e => set('mobile', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Email</label>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
              </div>
              <div className="f-input">
                <label>City</label>
                <input value={form.city} onChange={e => set('city', e.target.value)} />
              </div>
              <div className="f-input full">
                <label>Address</label>
                <input value={form.address} onChange={e => set('address', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Billing address</label>
                <textarea rows={2} value={form.billingAddress} onChange={e => set('billingAddress', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Delivery address</label>
                <textarea rows={2} value={form.deliveryAddress} onChange={e => set('deliveryAddress', e.target.value)} />
              </div>
            </div>

            <div className="section-title">Classification</div>
            <div className="grid-2">
              <div className="f-input">
                <label>Priority</label>
                <select
                  value={form.priority ?? 'MEDIUM'}
                  onChange={e => set('priority', e.target.value as CustomerRequest['priority'])}
                >
                  {CUSTOMER_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Customer type</label>
                <select value={form.customerType} onChange={e => set('customerType', e.target.value)}>
                  {CUSTOMER_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Tax / VAT information</label>
                <input value={form.taxVatNo} onChange={e => set('taxVatNo', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Assigned customer officer</label>
                <input value={form.assignedOfficer} onChange={e => set('assignedOfficer', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Status</label>
                <select value={form.status} onChange={e => set('status', e.target.value)}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="f-input full">
                <label>Notes</label>
                <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} />
              </div>
            </div>

            <div style={{ marginTop: 16, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create customer'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Customer ID</th><th>Company / name</th><th>Contact person</th>
              <th>Phone</th><th>Email</th><th>Address</th><th>Priority</th><th>Type</th>
              <th>Status</th><th>Assigned officer</th><th>Registered</th><th>Last order</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={13} style={{ color: 'var(--muted)' }}>
                {view === 'ALL'
                  ? 'No customers match this filter.'
                  : `No customers were registered in ${monthLabel(activeMonth)}.`}
              </td></tr>
            )}
            {rows.map(c => (
              <tr key={c.id} className="dbl" onDoubleClick={() => setDetails(c)}>
                <td className="mono">{c.customerCode ?? '—'}</td>
                <td>
                  <Link to={`/admin/customers/${c.id}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                    {c.company || c.customerName}
                  </Link>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.company ? c.customerName : ''}</div>
                </td>
                <td>{c.contactPerson ?? '—'}</td>
                <td>
                  {c.contactNo || '—'}
                  {c.mobile ? <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.mobile}</div> : null}
                </td>
                <td>{c.email ?? '—'}</td>
                <td style={{ maxWidth: 200 }}>{c.address ?? c.billingAddress ?? '—'}</td>
                <td>
                  <span className={`pill pill-${c.priority ?? 'MEDIUM'}`}>
                    {customerPriorityLabel(c.priority)}
                  </span>
                </td>
                <td>
                  <span className="chip" style={c.customerType === 'KEY' ? { color: 'var(--accent)' } : undefined}>
                    {customerTypeLabel(c.customerType)}
                  </span>
                </td>
                <td><span className={statusBadge(c.status)}>{c.status}</span></td>
                <td>{c.assignedOfficer ?? '—'}</td>
                <td className="mono">{fmtDate(c.registeredDate)}</td>
                <td className="mono">{fmtDate(c.lastOrderDate)}</td>
                <td style={{ whiteSpace: 'nowrap' }} onDoubleClick={e => e.stopPropagation()}>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '5px 10px', marginRight: 6 }}
                    onClick={() => navigate(`/admin/customers/${c.id}`)}
                  >
                    View
                  </button>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '5px 10px', marginRight: 6 }}
                    onClick={() => startEdit(c)}
                  >
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(c)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {details && (
        <DetailsModal
          title={details.company || details.customerName}
          subtitle={[details.customerCode, details.company ? details.customerName : null]
            .filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <button
              className="btn btn-ghost"
              onClick={() => { const c = details; setDetails(null); startEdit(c); }}
            >
              Edit customer
            </button>
          }
        />
      )}
    </>
  );
}
