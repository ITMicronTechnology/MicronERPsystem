import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Delivery, nn } from '../../api/cmTypes';
import { Section, Check } from './cmWidgets';

const EMPTY: Delivery = {
  jobNo: '', deliveryDate: '', deliveryTime: '',
  scRepair: false, scTested: false, scDelivered: false,
  cvCondition: false, cvResolved: false, cvAccessories: false, cvBenchmark: false,
  remarks: '', customerName: '', deliveredBy: '', customerSign: '', employeeSign: ''
};

export default function CmDeliveriesPage() {
  const [records, setRecords] = useState<Delivery[]>([]);
  const [form, setForm] = useState<Delivery>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Delivery[]>('/api/cm/deliveries').then(setRecords).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = <K extends keyof Delivery>(k: K, v: Delivery[K]) => setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (r: Delivery) => {
    setForm({ ...EMPTY, ...r, deliveryTime: r.deliveryTime ? r.deliveryTime.slice(0, 5) : '' });
    setEditingId(r.id!);
    setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body = { ...form, deliveryDate: nn(form.deliveryDate), deliveryTime: nn(form.deliveryTime) };
    try {
      if (editingId) { await put(`/api/cm/deliveries/${editingId}`, body); setNotice(`Delivery record for ${form.jobNo} updated.`); }
      else { await post('/api/cm/deliveries', body); setNotice(`Delivery for ${form.jobNo} saved — job marked Delivered.`); }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (r: Delivery) => {
    if (!window.confirm(`Delete delivery record for ${r.jobNo}?`)) return;
    try { await del(`/api/cm/deliveries/${r.id}`); setNotice('Record deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  const verifiedCount = (r: Delivery) =>
    [r.cvCondition, r.cvResolved, r.cvAccessories, r.cvBenchmark].filter(Boolean).length;

  return (
    <>
      <div className="toolbar">
        <span className="chip">{records.length} delivery records</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ New delivery record</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="paper-head">
            <h2>Product Delivery &amp; Customer Acceptance</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>

          <div className="form-section">
            <div className="grid-3">
              <div className="f-input"><label>Job No *</label>
                <input required className="mono" value={form.jobNo} onChange={e => set('jobNo', e.target.value)} placeholder="CM-0001" /></div>
              <div className="f-input"><label>Delivery date</label>
                <input type="date" value={form.deliveryDate ?? ''} onChange={e => set('deliveryDate', e.target.value)} /></div>
              <div className="f-input"><label>Delivery time</label>
                <input type="time" value={form.deliveryTime ?? ''} onChange={e => set('deliveryTime', e.target.value)} /></div>
            </div>
          </div>

          <div className="form-section">
            <div className="grid-2">
              <div>
                <div className="form-section-title">Service completion status (Micron)</div>
                <div className="check-list">
                  <Check label="Repair completed — core hardware defects rectified" checked={form.scRepair} onChange={v => set('scRepair', v)} />
                  <Check label="Quality tested — passed internal verification diagnostics" checked={form.scTested} onChange={v => set('scTested', v)} />
                  <Check label="Product delivered — cleaned, packaged & released" checked={form.scDelivered} onChange={v => set('scDelivered', v)} />
                </div>
              </div>
              <div>
                <div className="form-section-title">Customer verification</div>
                <div className="check-list">
                  <Check label="Received back in excellent physical & cosmetic condition" checked={form.cvCondition} onChange={v => set('cvCondition', v)} />
                  <Check label="Reported technical issue demonstrated as resolved" checked={form.cvResolved} onChange={v => set('cvResolved', v)} />
                  <Check label="All original accessories safely returned" checked={form.cvAccessories} onChange={v => set('cvAccessories', v)} />
                  <Check label="Benchmarked / tested in my physical presence" checked={form.cvBenchmark} onChange={v => set('cvBenchmark', v)} />
                </div>
              </div>
            </div>
          </div>

          <Section title="Customer remarks / feedback">
            <div className="f-input">
              <textarea rows={2} value={form.remarks} onChange={e => set('remarks', e.target.value)} />
            </div>
          </Section>

          <div className="form-section">
            <div className="grid-2">
              <div className="f-input"><label>Customer name</label>
                <input value={form.customerName} onChange={e => set('customerName', e.target.value)} /></div>
              <div className="f-input"><label>Delivered by (employee)</label>
                <input value={form.deliveredBy} onChange={e => set('deliveredBy', e.target.value)} /></div>
              <div className="f-input"><label>Customer signature</label>
                <input value={form.customerSign} onChange={e => set('customerSign', e.target.value)} placeholder="Signed on device / on paper" /></div>
              <div className="f-input"><label>Employee signature</label>
                <input value={form.employeeSign} onChange={e => set('employeeSign', e.target.value)} placeholder="Signed on device / on paper" /></div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 20px 20px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Save delivery record'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="card-head"><h2>Delivery &amp; acceptance records</h2></div>
        <table>
          <thead><tr><th>Job No</th><th>Customer</th><th>Delivered by</th><th>Date</th><th>Verification</th><th></th></tr></thead>
          <tbody>
            {records.map(r => (
              <tr key={r.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.jobNo}</td>
                <td>{r.customerName || '—'}</td>
                <td>{r.deliveredBy || '—'}</td>
                <td>{r.deliveryDate || '—'}</td>
                <td>{verifiedCount(r) === 4
                  ? <span className="badge b-DELIVERED">Fully verified</span>
                  : <span className="badge b-DIAGNOSIS">{verifiedCount(r)}/4 verified</span>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {records.length === 0 && <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>No delivery records yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
