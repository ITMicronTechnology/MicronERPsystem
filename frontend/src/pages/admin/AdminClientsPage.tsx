<<<<<<< HEAD
import { Fragment, FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { ClientContact } from '../../api/types';
import {
  Client, CustomerPriority, CustomerRequest, CUSTOMER_PRIORITIES,
  customerPriorityLabel, customerTypeLabel,
} from '../../api/customerTypes';
import { csvDate, exportCsv } from '../../lib/csv';
import { IcDownload, IcSearch } from '../../components/icons';

/**
 * Admin -> Customers (the section the client asked us to stop calling Clients).
 *
 * Company reads first — on the table and on the form — because that is how the
 * office looks a customer up. Priority (High / Medium / Low) replaced the old
 * Corporate/Individual "client type" box, which is gone from the screen and is
 * never sent to the server. Above the table: filter by name, company or city,
 * a search box over every column that matters, and an Download Excel that writes
 * exactly the rows those controls leave on screen.
 */

/** The whole request body. Fields the form does not show are carried through
 *  unchanged on edit, because the server rewrites the record from the body. */
type Form = {
  customerCode: string;
  customerName: string;
  company: string;
  contactPerson: string;
  contactNo: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  billingAddress: string;
  deliveryAddress: string;
  priority: CustomerPriority;
  customerType: string;
  taxVatNo: string;
  notes: string;
  status: string;
  assignedOfficer: string;
  lastOrderDate: string | null;
};

const EMPTY: Form = {
  customerCode: '', customerName: '', company: '', contactPerson: '', contactNo: '',
  mobile: '', email: '', address: '', city: '', billingAddress: '', deliveryAddress: '',
  priority: 'MEDIUM', customerType: 'REGULAR', taxVatNo: '', notes: '',
  status: 'Active', assignedOfficer: '', lastOrderDate: null,
};

const EMPTY_CONTACT: ClientContact = { contactName: '', designation: '', mobile: '', email: '' };

const ALL = '__ALL__';

/** Sorted distinct values of one column, for the filter dropdowns. */
const distinct = (rows: Client[], pick: (c: Client) => string | null) =>
  Array.from(new Set(rows.map(pick).map(v => (v ?? '').trim()).filter(Boolean)))
    .sort((a, b) => a.localeCompare(b));

export default function AdminClientsPage() {
  const [customers, setCustomers] = useState<Client[]>([]);
  const [form, setForm] = useState<Form>({ ...EMPTY });
=======
import { Fragment, FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { ClientRec, ClientContact } from '../../api/types';

const EMPTY: Omit<ClientRec, 'id' | 'registeredDate'> = {
  customerName: '', company: '', contactNo: '', email: '',
  mobile: '', address: '', city: '', clientType: 'Corporate', status: 'Active'
};
const EMPTY_CONTACT: ClientContact = { contactName: '', designation: '', mobile: '', email: '' };

export default function AdminClientsPage() {
  const [clients, setClients] = useState<ClientRec[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

<<<<<<< HEAD
  // filters + search
  const [q, setQ] = useState('');
  const [fName, setFName] = useState(ALL);
  const [fCompany, setFCompany] = useState(ALL);
  const [fCity, setFCity] = useState(ALL);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  // contacts panel
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [contacts, setContacts] = useState<ClientContact[]>([]);
  const [contactForm, setContactForm] = useState<ClientContact>({ ...EMPTY_CONTACT });
  const [editingContactId, setEditingContactId] = useState<number | null>(null);

<<<<<<< HEAD
  const load = () => get<Client[]>('/api/admin/customers').then(setCustomers).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (c: Client) => {
    setForm({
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
      lastOrderDate: c.lastOrderDate ?? null,
=======
  const load = () => get<ClientRec[]>('/api/admin/customers').then(setClients).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = (k: keyof typeof EMPTY, v: string) => setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (c: ClientRec) => {
    setForm({
      customerName: c.customerName, company: c.company ?? '', contactNo: c.contactNo,
      email: c.email ?? '', mobile: c.mobile ?? '', address: c.address ?? '',
      city: c.city ?? '', clientType: c.clientType ?? 'Corporate', status: c.status
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    });
    setEditingId(c.id);
    setShowForm(true);
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
<<<<<<< HEAD
    // clientType is deliberately absent — it is no longer part of the record.
    const body: CustomerRequest = {
      customerCode: form.customerCode.trim(),
      customerName: form.customerName.trim(),
      company: form.company.trim(),
      contactPerson: form.contactPerson.trim(),
      contactNo: form.contactNo.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      billingAddress: form.billingAddress.trim(),
      deliveryAddress: form.deliveryAddress.trim(),
      priority: form.priority,
      customerType: form.customerType,
      taxVatNo: form.taxVatNo.trim(),
      notes: form.notes.trim(),
      status: form.status,
      assignedOfficer: form.assignedOfficer.trim(),
      lastOrderDate: form.lastOrderDate || null,
    };
    try {
      if (editingId) { await put(`/api/admin/customers/${editingId}`, body); setNotice('Customer updated.'); }
      else { await post('/api/admin/customers', body); setNotice('Customer created.'); }
      setShowForm(false); setForm({ ...EMPTY }); setEditingId(null);
=======
    try {
      if (editingId) { await put(`/api/admin/customers/${editingId}`, form); setNotice('Client updated.'); }
      else { await post('/api/admin/customers', form); setNotice('Client created.'); }
      setShowForm(false); setForm({ ...EMPTY });
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

<<<<<<< HEAD
  const remove = async (c: Client) => {
    if (!window.confirm(`Delete customer ${c.company || c.customerName}?`)) return;
    try { await del(`/api/admin/customers/${c.id}`); setNotice('Customer deleted.'); load(); }
=======
  const remove = async (c: ClientRec) => {
    if (!window.confirm(`Delete ${c.customerName}?`)) return;
    try { await del(`/api/admin/customers/${c.id}`); setNotice('Client deleted.'); load(); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  /* ---------- contacts ---------- */
  const toggleContacts = async (clientId: number) => {
    if (expandedId === clientId) { setExpandedId(null); return; }
    setExpandedId(clientId);
    setContactForm({ ...EMPTY_CONTACT }); setEditingContactId(null);
    try { setContacts(await get<ClientContact[]>(`/api/sysadmin/clients/${clientId}/contacts`)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not load contacts'); }
  };

  const saveContact = async (ev: FormEvent, clientId: number) => {
    ev.preventDefault();
    setError('');
    try {
      if (editingContactId) await put(`/api/sysadmin/contacts/${editingContactId}`, contactForm);
      else await post(`/api/sysadmin/clients/${clientId}/contacts`, contactForm);
      setContactForm({ ...EMPTY_CONTACT }); setEditingContactId(null);
      setContacts(await get<ClientContact[]>(`/api/sysadmin/clients/${clientId}/contacts`));
    } catch (err) { setError(err instanceof Error ? err.message : 'Contact save failed'); }
  };

  const removeContact = async (contactId: number, clientId: number) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await del(`/api/sysadmin/contacts/${contactId}`);
      setContacts(await get<ClientContact[]>(`/api/sysadmin/clients/${clientId}/contacts`));
    } catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  /* ---------- filters, search, export ---------- */
  const names = useMemo(() => distinct(customers, c => c.customerName), [customers]);
  const companies = useMemo(() => distinct(customers, c => c.company), [customers]);
  const cities = useMemo(() => distinct(customers, c => c.city), [customers]);

  const visibleRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return customers.filter(c => {
      if (fName !== ALL && (c.customerName ?? '').trim() !== fName) return false;
      if (fCompany !== ALL && (c.company ?? '').trim() !== fCompany) return false;
      if (fCity !== ALL && (c.city ?? '').trim() !== fCity) return false;
      if (!term) return true;
      return [c.customerCode, c.customerName, c.company, c.contactPerson,
        c.contactNo, c.mobile, c.email, c.city]
        .some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [customers, q, fName, fCompany, fCity]);

  const doExport = () => exportCsv<Client>('customers', [
    { header: 'Customer Code', value: c => c.customerCode },
    { header: 'Company', value: c => c.company },
    { header: 'Customer', value: c => c.customerName },
    { header: 'Priority', value: c => customerPriorityLabel(c.priority) },
    { header: 'Contact Person', value: c => c.contactPerson },
    { header: 'Contact No', value: c => c.contactNo },
    { header: 'Mobile', value: c => c.mobile },
    { header: 'Email', value: c => c.email },
    { header: 'Address', value: c => c.address },
    { header: 'City', value: c => c.city },
    { header: 'Billing Address', value: c => c.billingAddress },
    { header: 'Delivery Address', value: c => c.deliveryAddress },
    { header: 'VAT No', value: c => c.taxVatNo },
    { header: 'Customer Type', value: c => customerTypeLabel(c.customerType) },
    { header: 'Status', value: c => c.status },
    { header: 'Assigned Officer', value: c => c.assignedOfficer },
    { header: 'Last Order', value: c => csvDate(c.lastOrderDate) },
    { header: 'Registered', value: c => csvDate(c.registeredDate) },
  ], visibleRows);

  return (
    <>
      <div className="toolbar">
        <button className="btn btn-primary" onClick={startCreate}>＋ Add Customer</button>
=======
  return (
    <>
      <div className="toolbar">
        <span className="chip">{clients.length} clients</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ Add client</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
<<<<<<< HEAD
            <h2>{editingId ? 'Edit customer' : 'Add customer'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            {/* Company first — the client asked for it in this order. */}
            <div className="f-input"><label>Company</label>
              <input value={form.company} onChange={e => set('company', e.target.value)} /></div>
            <div className="f-input"><label>Customer *</label>
              <input required value={form.customerName} onChange={e => set('customerName', e.target.value)} /></div>
            <div className="f-input"><label>Priority</label>
              <select value={form.priority} onChange={e => set('priority', e.target.value as CustomerPriority)}>
                {CUSTOMER_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select></div>
            <div className="f-input"><label>Contact no *</label>
              <input required value={form.contactNo} onChange={e => set('contactNo', e.target.value)} /></div>
            <div className="f-input"><label>Mobile</label>
              <input value={form.mobile} onChange={e => set('mobile', e.target.value)} /></div>
            <div className="f-input"><label>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></div>
            <div className="f-input"><label>City</label>
              <input value={form.city} onChange={e => set('city', e.target.value)} /></div>
=======
            <h2>{editingId ? 'Edit client' : 'Add client'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Client / contact name *</label>
              <input required value={form.customerName} onChange={e => set('customerName', e.target.value)} /></div>
            <div className="f-input"><label>Company</label>
              <input value={form.company ?? ''} onChange={e => set('company', e.target.value)} /></div>
            <div className="f-input"><label>Contact no *</label>
              <input required value={form.contactNo} onChange={e => set('contactNo', e.target.value)} /></div>
            <div className="f-input"><label>Mobile</label>
              <input value={form.mobile ?? ''} onChange={e => set('mobile', e.target.value)} /></div>
            <div className="f-input"><label>Email</label>
              <input type="email" value={form.email ?? ''} onChange={e => set('email', e.target.value)} /></div>
            <div className="f-input"><label>City</label>
              <input value={form.city ?? ''} onChange={e => set('city', e.target.value)} /></div>
            <div className="f-input full"><label>Address</label>
              <input value={form.address ?? ''} onChange={e => set('address', e.target.value)} /></div>
            <div className="f-input"><label>Client type</label>
              <select value={form.clientType ?? ''} onChange={e => set('clientType', e.target.value)}>
                <option>Corporate</option><option>Individual</option>
              </select></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option>Active</option><option>Inactive</option>
              </select></div>
<<<<<<< HEAD
            <div className="f-input full"><label>Address</label>
              <input value={form.address} onChange={e => set('address', e.target.value)} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create customer'}</button>
=======
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create client'}</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </div>
        </form>
      )}

      <div className="card">
<<<<<<< HEAD
        <div className="card-head">
          <h2>Customers</h2>
          <div className="tbar">
            <span className="tbar-label">Name</span>
            <select value={fName} onChange={e => setFName(e.target.value)}>
              <option value={ALL}>All names</option>
              {names.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <span className="tbar-label">Company</span>
            <select value={fCompany} onChange={e => setFCompany(e.target.value)}>
              <option value={ALL}>All companies</option>
              {companies.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <span className="tbar-label">City</span>
            <select value={fCity} onChange={e => setFCity(e.target.value)}>
              <option value={ALL}>All cities</option>
              {cities.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <div className="searchbox">
              <span className="ico"><IcSearch /></span>
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search…"
              />
            </div>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!visibleRows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>
        <table>
          <thead><tr><th>Company</th><th>Customer</th><th>Priority</th><th>Contact</th><th>City</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {visibleRows.map(c => (
              <Fragment key={c.id}>
                <tr>
                  <td><b>{c.company || '—'}</b></td>
                  <td>{c.customerName}
                    {c.customerCode && <><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{c.customerCode}</span></>}
                  </td>
                  <td><span className={`pill pill-${c.priority ?? 'MEDIUM'}`}>{customerPriorityLabel(c.priority)}</span></td>
                  <td>{c.contactNo}<br /><span style={{ color: 'var(--muted)' }}>{c.mobile ?? ''}</span></td>
                  <td>{c.city || '—'}</td>
=======
        <table>
          <thead><tr><th>Client</th><th>Company</th><th>Type</th><th>Contact</th><th>City</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {clients.map(c => (
              <Fragment key={c.id}>
                <tr>
                  <td><b>{c.customerName}</b></td>
                  <td>{c.company ?? '—'}</td>
                  <td><span className="chip">{c.clientType ?? '—'}</span></td>
                  <td>{c.contactNo}<br /><span style={{ color: 'var(--muted)' }}>{c.mobile ?? ''}</span></td>
                  <td>{c.city ?? '—'}</td>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                  <td><span className={`badge ${c.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{c.status}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => toggleContacts(c.id)}>
                      {expandedId === c.id ? 'Hide' : 'Contacts'}
                    </button>
                    <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(c)}>Edit</button>
                    <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
                {expandedId === c.id && (
                  <tr key={`${c.id}-contacts`}>
                    <td colSpan={7} style={{ background: '#FAFAFA', padding: 16 }}>
                      <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 10 }}>Contacts for {c.company || c.customerName}</div>
                      <table style={{ marginBottom: 12, background: '#fff' }}>
                        <thead><tr><th>Name</th><th>Designation</th><th>Mobile</th><th>Email</th><th></th></tr></thead>
                        <tbody>
                          {contacts.map(ct => (
                            <tr key={ct.id}>
                              <td><b>{ct.contactName}</b></td>
                              <td>{ct.designation || '—'}</td>
                              <td>{ct.mobile || '—'}</td>
                              <td>{ct.email || '—'}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>
                                <button className="btn btn-ghost" style={{ padding: '4px 9px', marginRight: 6 }}
                                        onClick={() => { setContactForm({ contactName: ct.contactName, designation: ct.designation, mobile: ct.mobile, email: ct.email }); setEditingContactId(ct.id!); }}>Edit</button>
                                <button className="btn btn-danger" style={{ padding: '4px 9px' }} onClick={() => removeContact(ct.id!, c.id)}>✕</button>
                              </td>
                            </tr>
                          ))}
                          {contacts.length === 0 && <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No contacts yet.</td></tr>}
                        </tbody>
                      </table>
                      <form onSubmit={e => saveContact(e, c.id)} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        <div className="f-input" style={{ flex: '1 1 140px' }}><label>Contact name *</label>
                          <input required value={contactForm.contactName} onChange={e => setContactForm(f => ({ ...f, contactName: e.target.value }))} /></div>
                        <div className="f-input" style={{ flex: '1 1 120px' }}><label>Designation</label>
                          <input value={contactForm.designation} onChange={e => setContactForm(f => ({ ...f, designation: e.target.value }))} /></div>
                        <div className="f-input" style={{ flex: '1 1 120px' }}><label>Mobile</label>
                          <input value={contactForm.mobile} onChange={e => setContactForm(f => ({ ...f, mobile: e.target.value }))} /></div>
                        <div className="f-input" style={{ flex: '1 1 140px' }}><label>Email</label>
                          <input value={contactForm.email} onChange={e => setContactForm(f => ({ ...f, email: e.target.value }))} /></div>
                        <button className="btn btn-primary" style={{ padding: '8px 14px' }}>{editingContactId ? 'Save' : '＋ Add'}</button>
                        {editingContactId && <button type="button" className="btn btn-ghost" onClick={() => { setContactForm({ ...EMPTY_CONTACT }); setEditingContactId(null); }}>Cancel</button>}
                      </form>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
<<<<<<< HEAD
            {visibleRows.length === 0 && (
              <tr><td colSpan={7} className="empty">
                {customers.length === 0 ? 'No customers yet — add the first one.' : 'No customers match these filters.'}
              </td></tr>
            )}
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </tbody>
        </table>
      </div>
    </>
  );
}
