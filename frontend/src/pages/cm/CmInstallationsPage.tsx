import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Installation, nn } from '../../api/cmTypes';
import { Section, YN, Check } from './cmWidgets';

const EMPTY: Installation = {
  dateIn: '', timeIn: '',
  company: '', contactPerson: '', contactNo: '', email: '',
  productType: '', brandModel: '', serial: '', invoice: '', warranty: 'In-Warranty',
  adapterReceived: true, sealsIntact: true, visibleDamage: false, powersOn: true,
  accPower: false, accUsb: false, accNetwork: false, accToner: false, accDriver: false, accTray: false,
  damageNotes: '',
  reportedIssue: '', troubleshooting: '', installDetails: '', remarks: '',
  cvCondition: false, cvResolved: false, cvAccessories: false, cvInstalled: false, cvBenchmark: false,
  customerName: '', deliveredBy: ''
};

export default function CmInstallationsPage() {
  const [records, setRecords] = useState<Installation[]>([]);
  const [form, setForm] = useState<Installation>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Installation[]>('/api/cm/installations').then(setRecords).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = <K extends keyof Installation>(k: K, v: Installation[K]) => setForm(f => ({ ...f, [k]: v }));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (r: Installation) => {
    setForm({ ...EMPTY, ...r, timeIn: r.timeIn ? r.timeIn.slice(0, 5) : '' });
    setEditingId(r.id!);
    setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body = { ...form, dateIn: nn(form.dateIn), timeIn: nn(form.timeIn) };
    try {
      if (editingId) { await put(`/api/cm/installations/${editingId}`, body); setNotice(`${form.jobNo} updated.`); }
      else { const r = await post<Installation>('/api/cm/installations', body); setNotice(`Job sheet ${r.jobNo} saved.`); }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (r: Installation) => {
    if (!window.confirm(`Delete ${r.jobNo}?`)) return;
    try { await del(`/api/cm/installations/${r.id}`); setNotice(`${r.jobNo} deleted.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{records.length} job sheets</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ New job sheet</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="paper-head">
            <h2>New Installation / Product Repair Job Sheet</h2>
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

          <div className="form-section">
            <div className="grid-2">
              <div>
                <div className="form-section-title">Customer information</div>
                <div className="grid-2">
                  <div className="f-input full"><label>Company name *</label>
                    <input required value={form.company} onChange={e => set('company', e.target.value)} /></div>
                  <div className="f-input"><label>Contact person</label>
                    <input value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} /></div>
                  <div className="f-input"><label>Contact number</label>
                    <input value={form.contactNo} onChange={e => set('contactNo', e.target.value)} /></div>
                  <div className="f-input full"><label>Email / address</label>
                    <input value={form.email} onChange={e => set('email', e.target.value)} /></div>
                </div>
              </div>
              <div>
                <div className="form-section-title">Product information</div>
                <div className="grid-2">
                  <div className="f-input"><label>Product type</label>
                    <input value={form.productType} onChange={e => set('productType', e.target.value)} /></div>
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
                </div>
              </div>
            </div>
          </div>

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
                  <Check label="Toner" checked={form.accToner} onChange={v => set('accToner', v)} />
                  <Check label="Driver CD" checked={form.accDriver} onChange={v => set('accDriver', v)} />
                  <Check label="Extra tray" checked={form.accTray} onChange={v => set('accTray', v)} />
                </div>
                <div className="f-input" style={{ marginTop: 10 }}><label>Physical damage notes</label>
                  <input value={form.damageNotes} onChange={e => set('damageNotes', e.target.value)} /></div>
              </div>
            </div>
          </div>

          <Section title="Reported issue / customer error description">
            <div className="f-input"><textarea rows={2} value={form.reportedIssue} onChange={e => set('reportedIssue', e.target.value)} /></div>
          </Section>
          <Section title="Troubleshooting performed / solution details">
            <div className="f-input"><textarea rows={2} value={form.troubleshooting} onChange={e => set('troubleshooting', e.target.value)} /></div>
          </Section>
          <Section title="New installation performed / update details">
            <div className="f-input"><textarea rows={2} value={form.installDetails} onChange={e => set('installDetails', e.target.value)} /></div>
          </Section>
          <Section title="Customer remarks / feedback">
            <div className="f-input"><textarea rows={2} value={form.remarks} onChange={e => set('remarks', e.target.value)} /></div>
          </Section>

          <Section title="Customer verification">
            <div className="check-list">
              <Check label="Product received back in excellent physical & cosmetic condition" checked={form.cvCondition} onChange={v => set('cvCondition', v)} />
              <Check label="The core reported technical issue has been demonstrated as resolved" checked={form.cvResolved} onChange={v => set('cvResolved', v)} />
              <Check label="All original accessories provided during intake safely returned" checked={form.cvAccessories} onChange={v => set('cvAccessories', v)} />
              <Check label="New installation / upgraded successfully" checked={form.cvInstalled} onChange={v => set('cvInstalled', v)} />
              <Check label="Product successfully benchmarked / tested in my physical presence" checked={form.cvBenchmark} onChange={v => set('cvBenchmark', v)} />
            </div>
          </Section>

          <div className="form-section">
            <div className="grid-2">
              <div className="f-input"><label>Customer name</label>
                <input value={form.customerName} onChange={e => set('customerName', e.target.value)} /></div>
              <div className="f-input"><label>Delivered by (employee)</label>
                <input value={form.deliveredBy} onChange={e => set('deliveredBy', e.target.value)} /></div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 20px 20px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Save job sheet'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="card-head"><h2>Installation / repair job sheets</h2></div>
        <table>
          <thead><tr><th>Job No</th><th>Company</th><th>Product</th><th>Installation details</th><th>Verified</th><th></th></tr></thead>
          <tbody>
            {records.map(r => (
              <tr key={r.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.jobNo}</td>
                <td><b>{r.company}</b></td>
                <td>{[r.productType, r.brandModel].filter(Boolean).join(' · ') || '—'}</td>
                <td>{r.installDetails || '—'}</td>
                <td>{r.cvInstalled
                  ? <span className="badge b-DELIVERED">Verified</span>
                  : <span className="badge b-DIAGNOSIS">Pending</span>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {records.length === 0 && <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>No job sheets yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
