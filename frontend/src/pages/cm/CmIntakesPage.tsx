import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Intake, nn } from '../../api/cmTypes';
import { Section, YN, Check, StageBadge } from './cmWidgets';

const EMPTY: Intake = {
  dateIn: '', timeIn: '',
  customerName: '', company: '', contactNo: '', email: '',
  productType: '', brandModel: '', serial: '', invoice: '', warranty: 'In-Warranty',
  reportedIssue: '',
  adapterReceived: true, sealsIntact: true, visibleDamage: false, powersOn: true,
  accPower: false, accUsb: false, accNetwork: false, accDriver: false, accTray: false, accOther: false,
  damageNotes: '', collectedBy: '', customerSign: ''
};

export default function CmIntakesPage() {
  const [records, setRecords] = useState<Intake[]>([]);
  const [form, setForm] = useState<Intake>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Intake[]>('/api/cm/intakes').then(setRecords).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = <K extends keyof Intake>(k: K, v: Intake[K]) => setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (r: Intake) => {
    setForm({ ...EMPTY, ...r, timeIn: r.timeIn ? r.timeIn.slice(0, 5) : '' });
    setEditingId(r.id!);
    setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body = { ...form, dateIn: nn(form.dateIn), timeIn: nn(form.timeIn) };
    try {
      if (editingId) { await put(`/api/cm/intakes/${editingId}`, body); setNotice(`${form.jobNo} updated.`); }
      else { const r = await post<Intake>('/api/cm/intakes', body); setNotice(`Intake ${r.jobNo} saved.`); }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (r: Intake) => {
    if (!window.confirm(`Delete ${r.jobNo}?`)) return;
    try { await del(`/api/cm/intakes/${r.id}`); setNotice(`${r.jobNo} deleted.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{records.length} intake records</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ New intake</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="paper-head">
            <h2>Product Acceptance Form (Intake)</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>

          <div className="form-section">
            <div className="grid-3">
              <div className="f-input"><label>Job No</label>
                <input className="mono" value={form.jobNo ?? ''} readOnly placeholder="auto (CM-xxxx)" /></div>
              <div className="f-input"><label>Date in</label>
                <input type="date" value={form.dateIn ?? ''} onChange={e => set('dateIn', e.target.value)} /></div>
              <div className="f-input"><label>Time in</label>
                <input type="time" value={form.timeIn ?? ''} onChange={e => set('timeIn', e.target.value)} /></div>
            </div>
          </div>

          <Section title="Customer information">
            <div className="grid-2">
              <div className="f-input"><label>Customer name *</label>
                <input required value={form.customerName} onChange={e => set('customerName', e.target.value)} /></div>
              <div className="f-input"><label>Company name</label>
                <input value={form.company} onChange={e => set('company', e.target.value)} /></div>
              <div className="f-input"><label>Contact number *</label>
                <input required value={form.contactNo} onChange={e => set('contactNo', e.target.value)} /></div>
              <div className="f-input"><label>Email / address</label>
                <input value={form.email} onChange={e => set('email', e.target.value)} /></div>
            </div>
          </Section>

          <Section title="Product information">
            <div className="grid-2">
              <div className="f-input"><label>Product type</label>
                <input value={form.productType} onChange={e => set('productType', e.target.value)} placeholder="Laptop, Printer, CCTV…" /></div>
              <div className="f-input"><label>Brand / model</label>
                <input value={form.brandModel} onChange={e => set('brandModel', e.target.value)} /></div>
              <div className="f-input"><label>Serial number</label>
                <input className="mono" value={form.serial} onChange={e => set('serial', e.target.value)} /></div>
              <div className="f-input"><label>Invoice no</label>
                <input className="mono" value={form.invoice} onChange={e => set('invoice', e.target.value)} /></div>
              <div className="f-input"><label>Warranty status</label>
                <select value={form.warranty} onChange={e => set('warranty', e.target.value)}>
                  <option>In-Warranty</option><option>Out-of-Warranty</option><option>Other</option>
                </select></div>
              <div className="f-input full"><label>Reported issue / customer error description</label>
                <textarea rows={3} value={form.reportedIssue} onChange={e => set('reportedIssue', e.target.value)} /></div>
            </div>
          </Section>

          <div className="form-section">
            <div className="grid-2">
              <div>
                <div className="form-section-title">Physical condition check</div>
                <YN label="Power adapter / cable received" value={form.adapterReceived} onChange={v => set('adapterReceived', v)} />
                <YN label="External enclosure seals intact" value={form.sealsIntact} onChange={v => set('sealsIntact', v)} />
                <YN label="Visible scratch / dent / damage" value={form.visibleDamage} onChange={v => set('visibleDamage', v)} />
                <YN label="Device powers on successfully" value={form.powersOn} onChange={v => set('powersOn', v)} />
              </div>
              <div>
                <div className="form-section-title">Accessories &amp; condition notes</div>
                <div className="checks">
                  <Check label="Power cable" checked={form.accPower} onChange={v => set('accPower', v)} />
                  <Check label="USB cable" checked={form.accUsb} onChange={v => set('accUsb', v)} />
                  <Check label="Network cable" checked={form.accNetwork} onChange={v => set('accNetwork', v)} />
                  <Check label="Driver CD" checked={form.accDriver} onChange={v => set('accDriver', v)} />
                  <Check label="Extra tray" checked={form.accTray} onChange={v => set('accTray', v)} />
                  <Check label="Other" checked={form.accOther} onChange={v => set('accOther', v)} />
                </div>
                <div className="f-input" style={{ marginTop: 10 }}><label>Physical damage notes</label>
                  <input value={form.damageNotes} onChange={e => set('damageNotes', e.target.value)} /></div>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="grid-2">
              <div className="f-input"><label>Collected by (employee)</label>
                <input value={form.collectedBy} onChange={e => set('collectedBy', e.target.value)} /></div>
              <div className="f-input"><label>Customer signature</label>
                <input value={form.customerSign} onChange={e => set('customerSign', e.target.value)} placeholder="Signed on device / on paper" /></div>
            </div>
          </div>

          <div className="form-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 20px 20px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Save intake'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="card-head"><h2>Intake records</h2></div>
        <table>
          <thead><tr><th>Job No</th><th>Customer</th><th>Product</th><th>Serial</th><th>Warranty</th><th>Stage</th><th></th></tr></thead>
          <tbody>
            {records.map(r => (
              <tr key={r.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.jobNo}</td>
                <td><b>{r.customerName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{r.company || ''}</span></td>
                <td>{[r.productType, r.brandModel].filter(Boolean).join(' · ') || '—'}</td>
                <td className="mono">{r.serial || '—'}</td>
                <td><span className="chip">{r.warranty || '—'}</span></td>
                <td><StageBadge stage={r.stage} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {records.length === 0 && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No intake records yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
