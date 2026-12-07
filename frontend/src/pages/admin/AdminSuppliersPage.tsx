<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Supplier, SupplierRequest } from '../../api/customerTypes';
import { exportCsv } from '../../lib/csv';
import DetailsModal from '../../components/DetailsModal';
import { IcDownload, IcSearch } from '../../components/icons';

/**
 * Admin -> Suppliers.
 *
 * Warranty is gone from this screen — item warranty belongs to the item, not
 * to the supplier — and in its place the register now carries the VAT and BR
 * numbers plus the two addresses the office actually needs: the store goods
 * are collected from and the registered office. Addresses are truncated in the
 * table; double-click a row (or use Details) for the full record.
 */

const EMPTY: SupplierRequest = {
  supplierName: '', contactPerson: '', phone: '', mobile: '', email: '', address: '',
  vatNo: '', brNo: '', storeAddress: '', officeAddress: '', status: 'Active',
};

const ALL = '__ALL__';
type DocFilter = 'ALL' | 'ON_FILE' | 'MISSING';

/** Shorten a long address for the table cell; the full text stays in `title`. */
const clip = (v: string | null, n = 42) =>
  !v ? '—' : v.length <= n ? v : `${v.slice(0, n - 1)}…`;

export default function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [form, setForm] = useState<SupplierRequest>({ ...EMPTY });
=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { SupplierRec } from '../../api/types';

const EMPTY = { supplierName: '', contactPerson: '', phone: '', mobile: '', email: '', address: '', warrantyMonths: 0 };

export default function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState<SupplierRec[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
<<<<<<< HEAD
  const [details, setDetails] = useState<Supplier | null>(null);

  // filters + search
  const [q, setQ] = useState('');
  const [fStatus, setFStatus] = useState(ALL);
  const [fVat, setFVat] = useState<DocFilter>('ALL');
  const [fBr, setFBr] = useState<DocFilter>('ALL');

  const load = () => get<Supplier[]>('/api/admin/suppliers').then(setSuppliers).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = <K extends keyof SupplierRequest>(k: K, v: SupplierRequest[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const startEdit = (s: Supplier) => {
    setForm({
      supplierName: s.supplierName,
      contactPerson: s.contactPerson ?? '',
      phone: s.phone ?? '',
      mobile: s.mobile ?? '',
      email: s.email ?? '',
      address: s.address ?? '',
      vatNo: s.vatNo ?? '',
      brNo: s.brNo ?? '',
      storeAddress: s.storeAddress ?? '',
      officeAddress: s.officeAddress ?? '',
      status: s.status ?? 'Active',
    });
    setEditingId(s.id);
    setShowForm(true);
  };
=======

  const load = () => get<SupplierRec[]>('/api/admin/suppliers').then(setSuppliers).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }));
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/admin/suppliers/${editingId}`, form); setNotice('Supplier updated.'); }
      else { await post('/api/admin/suppliers', form); setNotice('Supplier created.'); }
<<<<<<< HEAD
      setShowForm(false); setForm({ ...EMPTY }); setEditingId(null);
=======
      setShowForm(false); setForm({ ...EMPTY });
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

<<<<<<< HEAD
  const remove = async (s: Supplier) => {
=======
  const remove = async (s: SupplierRec) => {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    if (!window.confirm(`Delete ${s.supplierName}?`)) return;
    try { await del(`/api/admin/suppliers/${s.id}`); setNotice('Supplier deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  /* ---------- filters, search, export ---------- */
  const statuses = useMemo(
    () => Array.from(new Set(suppliers.map(s => (s.status ?? '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b)),
    [suppliers]);

  const matchDoc = (v: string | null, f: DocFilter) => {
    const has = Boolean((v ?? '').trim());
    return f === 'ALL' ? true : f === 'ON_FILE' ? has : !has;
  };

  const visibleRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return suppliers.filter(s => {
      if (fStatus !== ALL && (s.status ?? '').trim() !== fStatus) return false;
      if (!matchDoc(s.vatNo, fVat)) return false;
      if (!matchDoc(s.brNo, fBr)) return false;
      if (!term) return true;
      return [s.supplierCode, s.supplierName, s.contactPerson, s.phone, s.mobile,
        s.email, s.vatNo, s.brNo]
        .some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [suppliers, q, fStatus, fVat, fBr]);

  const doExport = () => exportCsv<Supplier>('suppliers', [
    { header: 'Supplier Code', value: s => s.supplierCode },
    { header: 'Supplier', value: s => s.supplierName },
    { header: 'Contact Person', value: s => s.contactPerson },
    { header: 'Phone', value: s => s.phone },
    { header: 'Mobile', value: s => s.mobile },
    { header: 'Email', value: s => s.email },
    { header: 'VAT No', value: s => s.vatNo },
    { header: 'BR No', value: s => s.brNo },
    { header: 'Address', value: s => s.address },
    { header: 'Store Address', value: s => s.storeAddress },
    { header: 'Office Address', value: s => s.officeAddress },
    { header: 'Status', value: s => s.status },
  ], visibleRows);

  return (
    <>
      <div className="toolbar">
=======
  return (
    <>
      <div className="toolbar">
        <span className="chip">{suppliers.length} suppliers</span>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        <button className="btn btn-primary" onClick={() => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); }}>＋ Add supplier</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit supplier' : 'Add supplier'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Supplier name *</label>
              <input required value={form.supplierName} onChange={e => set('supplierName', e.target.value)} /></div>
            <div className="f-input"><label>Contact person</label>
              <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} /></div>
            <div className="f-input"><label>Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            <div className="f-input"><label>Mobile</label>
              <input value={form.mobile} onChange={e => set('mobile', e.target.value)} /></div>
            <div className="f-input"><label>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></div>
<<<<<<< HEAD
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option>Active</option><option>Inactive</option>
              </select></div>
            <div className="f-input"><label>VAT no</label>
              <input value={form.vatNo} onChange={e => set('vatNo', e.target.value)} /></div>
            <div className="f-input"><label>BR no</label>
              <input value={form.brNo} onChange={e => set('brNo', e.target.value)} /></div>
            <div className="f-input full"><label>Address</label>
              <input value={form.address} onChange={e => set('address', e.target.value)} /></div>
            <div className="f-input"><label>Store address</label>
              <textarea rows={3} value={form.storeAddress} onChange={e => set('storeAddress', e.target.value)} /></div>
            <div className="f-input"><label>Office address</label>
              <textarea rows={3} value={form.officeAddress} onChange={e => set('officeAddress', e.target.value)} /></div>
=======
            <div className="f-input"><label>Warranty (months)</label>
              <input type="number" min={0} value={form.warrantyMonths} onChange={e => set('warrantyMonths', Number(e.target.value))} /></div>
            <div className="f-input full"><label>Address</label>
              <input value={form.address} onChange={e => set('address', e.target.value)} /></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create supplier'}</button>
          </div>
        </form>
      )}

      <div className="card">
<<<<<<< HEAD
        <div className="card-head">
          <h2>Suppliers</h2>
          <div className="tbar">
            <span className="tbar-label">Status</span>
            <select value={fStatus} onChange={e => setFStatus(e.target.value)}>
              <option value={ALL}>All statuses</option>
              {statuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <span className="tbar-label">VAT</span>
            <select value={fVat} onChange={e => setFVat(e.target.value as DocFilter)}>
              <option value="ALL">All</option>
              <option value="ON_FILE">VAT on file</option>
              <option value="MISSING">VAT missing</option>
            </select>
            <span className="tbar-label">BR</span>
            <select value={fBr} onChange={e => setFBr(e.target.value as DocFilter)}>
              <option value="ALL">All</option>
              <option value="ON_FILE">BR on file</option>
              <option value="MISSING">BR missing</option>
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
        <table className="dtable">
          <thead>
            <tr>
              <th>Supplier</th><th>Contact person</th><th>Phone / Mobile</th><th>Email</th>
              <th>VAT no</th><th>BR no</th><th>Store address</th><th>Office address</th>
              <th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map(s => (
              <tr key={s.id} className="dbl" onDoubleClick={() => setDetails(s)}>
                <td>
                  <b>{s.supplierName}</b>
                  {(s.supplierCode || s.address) && (
                    <div className="muted" style={{ fontSize: 11 }}>
                      {[s.supplierCode, s.address].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </td>
                <td>{s.contactPerson || '—'}</td>
                <td>{s.phone || '—'}<br /><span style={{ color: 'var(--muted)' }}>{s.mobile ?? ''}</span></td>
                <td>{s.email || '—'}</td>
                <td>{s.vatNo || '—'}</td>
                <td>{s.brNo || '—'}</td>
                <td title={s.storeAddress ?? ''}>{clip(s.storeAddress)}</td>
                <td title={s.officeAddress ?? ''}>{clip(s.officeAddress)}</td>
                <td><span className={`badge ${s.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{s.status ?? '—'}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => setDetails(s)}>Details</button>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(s)}>Edit</button>
=======
        <table>
          <thead><tr><th>Supplier</th><th>Contact person</th><th>Phone / Mobile</th><th>Email</th><th>Warranty</th><th></th></tr></thead>
          <tbody>
            {suppliers.map(s => (
              <tr key={s.id}>
                <td><b>{s.supplierName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{s.address ?? ''}</span></td>
                <td>{s.contactPerson ?? '—'}</td>
                <td>{s.phone ?? '—'}<br /><span style={{ color: 'var(--muted)' }}>{s.mobile ?? ''}</span></td>
                <td>{s.email ?? '—'}</td>
                <td>{s.warrantyMonths ?? 0} months</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => { setForm({ supplierName: s.supplierName, contactPerson: s.contactPerson ?? '', phone: s.phone ?? '', mobile: s.mobile ?? '', email: s.email ?? '', address: s.address ?? '', warrantyMonths: s.warrantyMonths ?? 0 }); setEditingId(s.id); setShowForm(true); }}>Edit</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(s)}>Delete</button>
                </td>
              </tr>
            ))}
<<<<<<< HEAD
            {visibleRows.length === 0 && (
              <tr><td colSpan={10} className="empty">
                {suppliers.length === 0 ? 'No suppliers yet — add the first one.' : 'No suppliers match these filters.'}
              </td></tr>
            )}
          </tbody>
        </table>
        <div className="dbl-hint" style={{ padding: '0 20px 14px' }}>Double-click a row to see the full supplier record.</div>
      </div>

      {details && (
        <DetailsModal
          title={details.supplierName}
          subtitle={details.supplierCode ?? undefined}
          onClose={() => setDetails(null)}
          rows={[
            { label: 'Supplier code', value: details.supplierCode },
            { label: 'Status', value: details.status },
            { label: 'Contact person', value: details.contactPerson },
            { label: 'Phone', value: details.phone },
            { label: 'Mobile', value: details.mobile },
            { label: 'Email', value: details.email },
            { label: 'VAT no', value: details.vatNo },
            { label: 'BR no', value: details.brNo },
            { label: 'Address', value: details.address, full: true },
            { label: 'Store address', value: details.storeAddress, full: true },
            { label: 'Office address', value: details.officeAddress, full: true },
          ]}
        />
      )}
=======
          </tbody>
        </table>
      </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
