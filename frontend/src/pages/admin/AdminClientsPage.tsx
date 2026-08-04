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
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // contacts panel
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [contacts, setContacts] = useState<ClientContact[]>([]);
  const [contactForm, setContactForm] = useState<ClientContact>({ ...EMPTY_CONTACT });
  const [editingContactId, setEditingContactId] = useState<number | null>(null);

  const load = () => get<ClientRec[]>('/api/admin/customers').then(setClients).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = (k: keyof typeof EMPTY, v: string) => setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (c: ClientRec) => {
    setForm({
      customerName: c.customerName, company: c.company ?? '', contactNo: c.contactNo,
      email: c.email ?? '', mobile: c.mobile ?? '', address: c.address ?? '',
      city: c.city ?? '', clientType: c.clientType ?? 'Corporate', status: c.status
    });
    setEditingId(c.id);
    setShowForm(true);
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/admin/customers/${editingId}`, form); setNotice('Client updated.'); }
      else { await post('/api/admin/customers', form); setNotice('Client created.'); }
      setShowForm(false); setForm({ ...EMPTY });
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (c: ClientRec) => {
    if (!window.confirm(`Delete ${c.customerName}?`)) return;
    try { await del(`/api/admin/customers/${c.id}`); setNotice('Client deleted.'); load(); }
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

  return (
    <>
      <div className="toolbar">
        <span className="chip">{clients.length} clients</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ Add client</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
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
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option>Active</option><option>Inactive</option>
              </select></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create client'}</button>
          </div>
        </form>
      )}

      <div className="card">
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
          </tbody>
        </table>
      </div>
    </>
  );
}
