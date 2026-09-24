import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, del } from '../../api/client';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
import {
  Client, COMMUNICATION_TYPES, CUSTOMER_PRIORITIES, CommunicationRequest,
  CommunicationType, CustomerCommunication, CustomerRequest,
  communicationTypeLabel, customerPriorityLabel, customerTypeLabel, fmtDate,
  fmtDateTime, statusBadge,
} from '../../api/customerTypes';
import { IcClose, IcDownload, IcPlus, IcSearch } from '../../components/icons';

/** Two letters standing in for a logo on the profile card. */
const initials = (name: string) =>
  name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

/**
 * Customer Communication — emails, phone calls, follow-ups, complaints, notes
 * and reminders logged against one customer, newest first.
 *
 * Pick the customer first: the history endpoint is scoped to a customer, so
 * nothing loads until one is chosen. "＋ New customer" next to the picker
 * creates the customer there and then (POST /api/admin/customers) and selects
 * it, so a first call from somebody who is not on the register yet can be
 * logged without leaving the screen.
 */

/** Just enough of the customer form to raise a record mid-call. */
const blankCustomer = (): CustomerRequest => ({
  customerCode: '', customerName: '', company: '', contactPerson: '', contactNo: '',
  mobile: '', email: '', address: '', city: '', billingAddress: '', deliveryAddress: '',
  priority: 'MEDIUM', customerType: 'REGULAR', taxVatNo: '', notes: '',
  status: 'Active', assignedOfficer: '',
});

/** yyyy-MM-ddTHH:mm, the value shape a datetime-local input wants. */
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const blankForm = (clientId: number | null): CommunicationRequest => ({
  clientId,
  type: 'PHONE_CALL',
  subject: '',
  details: '',
  communicatedOn: nowLocal(),
  handledBy: '',
  followUpDate: '',
});

const TABS: { key: 'ALL' | CommunicationType; label: string }[] = [
  { key: 'ALL', label: 'All' },
  ...COMMUNICATION_TYPES.map(t => ({ key: t.value as 'ALL' | CommunicationType, label: t.label })),
];

export default function CustomerCommunicationPage() {
  const [customers, setCustomers] = useState<Client[] | null>(null);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [history, setHistory] = useState<CustomerCommunication[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [tab, setTab] = useState<'ALL' | CommunicationType>('ALL');

  const [form, setForm] = useState<CommunicationRequest>(() => blankForm(null));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [q, setQ] = useState('');
  /** Search over the register itself, not the message history. */
  const [custQ, setCustQ] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [followFilter, setFollowFilter] = useState<'ALL' | 'DUE' | 'SET' | 'NONE'>('ALL');

  /* "give box to click and new customer and then can enter details" */
  const [showNew, setShowNew] = useState(false);
  const [newCustomer, setNewCustomer] = useState<CustomerRequest>(blankCustomer);
  const [creating, setCreating] = useState(false);
  const [newError, setNewError] = useState('');

  useEffect(() => {
    get<Client[]>('/api/admin/customers?type=ALL&status=ALL')
      .then(setCustomers)
      .catch(e => setError((e as Error).message));
  }, []);

  const loadHistory = (id: number) => {
    setLoadingHistory(true);
    return get<CustomerCommunication[]>(`/api/admin/customers/${id}/communications`)
      .then(setHistory)
      .catch(e => setError((e as Error).message))
      .finally(() => setLoadingHistory(false));
  };

  const pick = (id: number | null) => {
    setCustomerId(id);
    setError(''); setOk('');
    setForm(blankForm(id));
    setHistory([]);
    if (id) loadHistory(id);
  };

  const set = <K extends keyof CommunicationRequest>(k: K, v: CommunicationRequest[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const setNew = <K extends keyof CustomerRequest>(k: K, v: CustomerRequest[K]) =>
    setNewCustomer(c => ({ ...c, [k]: v }));

  const openNew = () => { setNewCustomer(blankCustomer()); setNewError(''); setShowNew(true); };

  /** Create the customer, then select it so the communication can be logged. */
  const createCustomer = async (ev: FormEvent) => {
    ev.preventDefault();
    setNewError('');
    if (!newCustomer.customerName.trim()) { setNewError('Customer name is required.'); return; }
    if (!newCustomer.contactNo.trim()) { setNewError('Phone number is required.'); return; }
    setCreating(true);
    try {
      const created = await post<Client>('/api/admin/customers', newCustomer);
      const list = await get<Client[]>('/api/admin/customers?type=ALL&status=ALL');
      setCustomers(list);
      setShowNew(false);
      pick(created.id);
      setOk(`${created.customerName} added — log the communication below.`);
    } catch (e) {
      setNewError((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setOk('');
    if (!customerId) { setError('Pick a customer before logging a communication.'); return; }
    if (!form.subject.trim()) { setError('Please give this communication a subject.'); return; }
    setSaving(true);
    try {
      await post<CustomerCommunication>('/api/admin/customers/communications', { ...form, clientId: customerId });
      setOk(`${communicationTypeLabel(form.type)} logged.`);
      setForm(blankForm(customerId));
      await loadHistory(customerId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (m: CustomerCommunication) => {
    if (!window.confirm(`Delete this ${communicationTypeLabel(m.type).toLowerCase()} entry?`)) return;
    setError(''); setOk('');
    try {
      await del(`/api/admin/customers/communications/${m.id}`);
      setOk('Entry deleted.');
      if (customerId) await loadHistory(customerId);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  // Newest first: communicatedOn when we have it, otherwise the created stamp.
  const rows = useMemo(() => {
    const when = (m: CustomerCommunication) => new Date(m.communicatedOn ?? m.createdAt).getTime() || 0;
    const term = q.trim().toLowerCase();
    /* yyyy-MM-dd, so a string compare is a date compare. */
    const today = new Date().toISOString().slice(0, 10);
    return history
      .filter(m => tab === 'ALL' || m.type === tab)
      .filter(m => {
        if (followFilter === 'SET') return !!m.followUpDate;
        if (followFilter === 'NONE') return !m.followUpDate;
        if (followFilter === 'DUE') return !!m.followUpDate && m.followUpDate <= today;
        return true;
      })
      .filter(m => !term || [m.subject, m.details, m.handledBy, communicationTypeLabel(m.type)]
        .some(v => (v ?? '').toLowerCase().includes(term)))
      .slice()
      .sort((a, b) => when(b) - when(a));
  }, [history, tab, q, followFilter]);

  const historyFiltersOn = !!q.trim() || tab !== 'ALL' || followFilter !== 'ALL';
  const clearHistoryFilters = () => { setQ(''); setTab('ALL'); setFollowFilter('ALL'); };

  useEffect(() => {
    if (!showLog) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) setShowLog(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showLog, saving]);

  /* The register can be long, so the picker is a searchable list rather than
     a dropdown — the same fields the customer list searches on. */
  const pickList = useMemo(() => {
    const term = custQ.trim().toLowerCase();
    const all = customers ?? [];
    if (!term) return all;
    return all.filter(c => [c.customerName, c.company, c.customerCode, c.contactPerson,
      c.contactNo, c.mobile, c.email]
      .some(v => (v ?? '').toLowerCase().includes(term)));
  }, [customers, custQ]);

  const doExport = () => exportCsv<CustomerCommunication>(
    `customer-communications-${customerId ?? 'all'}`, [
      { header: 'Customer', value: m => m.customerName },
      { header: 'Type', value: m => communicationTypeLabel(m.type) },
      { header: 'Subject', value: m => m.subject },
      { header: 'Details', value: m => m.details },
      { header: 'Communicated On', value: m => csvDateTime(m.communicatedOn ?? m.createdAt) },
      { header: 'Handled By', value: m => m.handledBy },
      { header: 'Follow-up Date', value: m => csvDate(m.followUpDate) },
    ], rows);

  if (!customers) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const selected = customers.find(c => c.id === customerId) ?? null;

  return (
    <>
      <div className="card">
        <div className="card-head">
          <h2>Customer communication</h2>
          <div className="head-tools">
            {selected && (
              <>
                <button type="button" className="btn btn-primary" onClick={() => setShowLog(true)}>
                  Log a communication
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setShowProfile(true)}>
                  Open profile
                </button>
              </>
            )}
            <button type="button" className="btn btn-primary btn-wide" onClick={openNew}>
              <IcPlus width={14} height={14} /> New customer
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="comm-cust">Find a customer</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="comm-cust"
                value={custQ}
                onChange={e => setCustQ(e.target.value)}
                placeholder="Search..."
              />
              {custQ && (
                <button type="button" className="clear-search" onClick={() => setCustQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="pad">
          {pickList.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>
              No customer matches that search.
            </div>
          ) : (
            <div className="picklist">
              {pickList.map(c => (
                <button
                  type="button"
                  key={c.id}
                  className={`pick${c.id === customerId ? ' on' : ''}`}
                  onClick={() => { pick(c.id); setShowLog(true); }}
                >
                  <span className="av">{initials(c.company || c.customerName)}</span>
                  <span className="who">
                    <b>{c.company || c.customerName}</b>
                    <span>{c.company ? c.customerName : (c.contactPerson ?? '—')}</span>
                  </span>
                  <span className="meta">
                    <span className="mono">{c.customerCode ?? `#${c.id}`}</span>
                    <span>{c.contactNo || c.mobile || '—'}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showProfile && selected && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowProfile(false); }}
        >
          <div className="modal-panel idcard" role="dialog" aria-modal="true"
               aria-label={`${selected.company || selected.customerName} profile`}>
            <button
              type="button"
              className="modal-close idcard-x"
              onClick={() => setShowProfile(false)}
              aria-label="Close"
            >
              &times;
            </button>

            {/* left band: who they are */}
            <div className="idc-side">
              <span className="idc-av">{initials(selected.company || selected.customerName)}</span>
              <b>{selected.company || selected.customerName}</b>
              <span>{selected.company ? selected.customerName : (selected.contactPerson ?? '')}</span>
              <span className="idc-code mono">{selected.customerCode ?? `#${selected.id}`}</span>
              <span className={statusBadge(selected.status)}>{selected.status}</span>
            </div>

            {/* right band: the details */}
            <div className="idc-main">
              <div className="idc-grid">
                <div><i>Contact person</i>{selected.contactPerson || '—'}</div>
                <div><i>Phone</i>{selected.contactNo
                  ? <a href={`tel:${selected.contactNo}`}>{selected.contactNo}</a> : '—'}</div>
                <div><i>Mobile</i>{selected.mobile
                  ? <a href={`tel:${selected.mobile}`}>{selected.mobile}</a> : '—'}</div>
                <div><i>Email</i>{selected.email
                  ? <a href={`mailto:${selected.email}`}>{selected.email}</a> : '—'}</div>
                <div><i>Priority</i>{customerPriorityLabel(selected.priority)}</div>
                <div><i>Account type</i>{customerTypeLabel(selected.customerType)}</div>
                <div><i>City</i>{selected.city || '—'}</div>
                <div><i>Assigned officer</i>{selected.assignedOfficer || '—'}</div>
                <div><i>Registered</i>{fmtDate(selected.registeredDate)}</div>
                <div><i>Last order</i>{fmtDate(selected.lastOrderDate)}</div>
                <div className="wide"><i>Address</i>{selected.address || selected.billingAddress || '—'}</div>
              </div>

              <div className="idc-foot">
                <span>{history.length} {history.length === 1 ? 'message' : 'messages'} logged</span>
                <button type="button" className="btn btn-primary" onClick={() => setShowProfile(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showNew && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowNew(false); }}
        >
          <form className="modal-panel wide" onSubmit={createCustomer}>
            <div className="modal-head">
              <div>
                <h3>New customer</h3>
                <div className="muted" style={{ fontSize: 12 }}>
                  Added to the customer register, then selected here so you can log the call straight away.
                </div>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowNew(false)}
                aria-label="Close"
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {newError && <div className="error">{newError}</div>}
              <div className="fgrid c2">
                <div className="field">
                  <label>Company</label>
                  <input value={newCustomer.company} onChange={e => setNew('company', e.target.value)} />
                </div>
                <div className="field">
                  <label>Customer name<span className="req">*</span></label>
                  <input
                    required
                    value={newCustomer.customerName}
                    onChange={e => setNew('customerName', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Contact person</label>
                  <input
                    value={newCustomer.contactPerson}
                    onChange={e => setNew('contactPerson', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Contact no<span className="req">*</span></label>
                  <input
                    required
                    value={newCustomer.contactNo}
                    onChange={e => setNew('contactNo', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Mobile</label>
                  <input value={newCustomer.mobile} onChange={e => setNew('mobile', e.target.value)} />
                </div>
                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={newCustomer.email}
                    onChange={e => setNew('email', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>City</label>
                  <input value={newCustomer.city} onChange={e => setNew('city', e.target.value)} />
                </div>
                <div className="field">
                  <label>Priority</label>
                  <select
                    value={newCustomer.priority ?? 'MEDIUM'}
                    onChange={e => setNew('priority', e.target.value as CustomerRequest['priority'])}
                  >
                    {CUSTOMER_PRIORITIES.map(p => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div className="field span2">
                  <label>Address</label>
                  <textarea
                    rows={2}
                    value={newCustomer.address}
                    onChange={e => setNew('address', e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowNew(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" disabled={creating}>
                  {creating ? 'Saving…' : 'Add customer & select'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      {!customerId && (
        <div className="card">
          <div className="pad" style={{ color: 'var(--muted)' }}>
            Choose a customer above to see and add their communication history — or press
            “＋ New customer” to add someone who is not on the register yet.
          </div>
        </div>
      )}

      {customerId && (
        <>
          {showLog && (
          <div
            className="modal-overlay"
            onClick={e => { if (e.target === e.currentTarget && !saving) setShowLog(false); }}
          >
            <form
              className="modal-panel wide form-modal"
              onSubmit={save}
              role="dialog"
              aria-modal="true"
              aria-label="Log a communication"
            >
              <div className="modal-head">
                <div>
                  <h3>Log a communication</h3>
                  {selected && (
                    <div className="muted" style={{ fontSize: 12 }}>
                      {selected.company || selected.customerName}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setShowLog(false)}
                  disabled={saving}
                  aria-label="Close"
                >
                  &times;
                </button>
              </div>
              <div className="modal-body">
              <div className="grid-2">
                <div className="f-input">
                  <label>Type</label>
                  <select value={form.type} onChange={e => set('type', e.target.value)}>
                    {COMMUNICATION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="f-input">
                  <label>Subject *</label>
                  <input required value={form.subject} onChange={e => set('subject', e.target.value)} />
                </div>
                <div className="f-input">
                  <label>Communicated on</label>
                  <input
                    type="datetime-local"
                    value={form.communicatedOn}
                    onChange={e => set('communicatedOn', e.target.value)}
                  />
                </div>
                <div className="f-input">
                  <label>Handled by</label>
                  <input value={form.handledBy} onChange={e => set('handledBy', e.target.value)} />
                </div>
                <div className="f-input">
                  <label>Follow-up date</label>
                  <input type="date" value={form.followUpDate} onChange={e => set('followUpDate', e.target.value)} />
                </div>
                <div className="f-input full">
                  <label>Details</label>
                  <textarea rows={3} value={form.details} onChange={e => set('details', e.target.value)} />
                </div>
              </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-ghost"
                          onClick={() => setForm(blankForm(customerId))} disabled={saving}>
                    Clear
                  </button>
                  <button className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving…' : 'Log communication'}
                  </button>
                </div>
              </div>
            </form>
          </div>
          )}

          <div className="card">
            <div className="card-head">
              <h2>Communication history</h2>
              <div className="head-tools">
                <button type="button" className="btn btn-ghost"
                        onClick={clearHistoryFilters} disabled={!historyFiltersOn}>
                  Clear filters
                </button>
                <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>
                  <IcDownload width={16} height={16} /> Download Excel
                </button>
              </div>
            </div>

            <div className="filter-bar">
              <div className="fb-field fb-grow">
                <label htmlFor="comm-q">Search</label>
                <div className="searchbox clearable">
                  <span className="ico"><IcSearch /></span>
                  <input
                    id="comm-q"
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
                <label htmlFor="comm-type">Type</label>
                <select id="comm-type" className="tbar-select"
                        value={tab} onChange={e => setTab(e.target.value as 'ALL' | CommunicationType)}>
                  {TABS.map(t => (
                    <option key={t.key} value={t.key}>
                      {t.key === 'ALL'
                        ? `All types (${history.length})`
                        : `${t.label} (${history.filter(m => m.type === t.key).length})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fb-field">
                <label htmlFor="comm-follow">Follow-up</label>
                <select id="comm-follow" className="tbar-select"
                        value={followFilter}
                        onChange={e => setFollowFilter(e.target.value as 'ALL' | 'DUE' | 'SET' | 'NONE')}>
                  <option value="ALL">All messages</option>
                  <option value="DUE">Follow-up due</option>
                  <option value="SET">Has a follow-up</option>
                  <option value="NONE">No follow-up</option>
                </select>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>Type</th><th>Subject</th><th>Details</th>
                  <th>Communicated on</th><th>Handled by</th><th>Follow-up</th><th></th>
                </tr>
              </thead>
              <tbody>
                {loadingHistory && (
                  <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>Loading…</td></tr>
                )}
                {!loadingHistory && rows.length === 0 && (
                  <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>
                    {history.length === 0
                      ? 'Nothing logged for this customer yet.'
                      : 'No message matches these filters.'}
                  </td></tr>
                )}
                {!loadingHistory && rows.map(m => (
                  <tr key={m.id}>
                    <td><span className="chip">{communicationTypeLabel(m.type)}</span></td>
                    <td><b>{m.subject ?? '—'}</b></td>
                    <td style={{ maxWidth: 320 }}>{m.details ?? '—'}</td>
                    <td className="mono">{fmtDateTime(m.communicatedOn ?? m.createdAt)}</td>
                    <td>{m.handledBy ?? '—'}</td>
                    <td className="mono">{fmtDate(m.followUpDate)}</td>
                    <td>
                      <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(m)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
