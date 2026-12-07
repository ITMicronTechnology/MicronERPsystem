import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Diagnosis, ReplacedPart, nn } from '../../api/cmTypes';
import { Section, YN } from './cmWidgets';

const EMPTY: Diagnosis = {
  jobNo: '', dateReceived: '', technician: '',
  verSerial: false, verInvoice: false, verWarranty: false, verModel: false,
  customerName: '', deviceModel: '', serial: '', warrantyType: 'In-Warranty',
  itemLocation: 'WORKSHOP', supplierName: '',
  sourcingStatus: '3rd party product included / sourced external',
  supplierPo: '', supplierWarranty: 'EXPIRED',
  actionPlan: 'In-house mod/repair — authorize internal modification or component swap',
  problemFound: '', partsRequired: '',
  estCost: '', quoteDate: '', quoteVia: 'Phone', customerApproved: false, approvalDate: '',
  finalInvoice: '', billingDate: '', partsCost: '', laborFee: '', workPerformed: '',
  parts: [], qcDiagnostics: false, qcInspection: false,
  techOfficer: '', signOffDate: '', accountsDept: '', acctApprovalDate: ''
};

export default function CmDiagnosesPage() {
  const [records, setRecords] = useState<Diagnosis[]>([]);
  const [form, setForm] = useState<Diagnosis>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Diagnosis[]>('/api/cm/diagnoses').then(setRecords).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = <K extends keyof Diagnosis>(k: K, v: Diagnosis[K]) => setForm(f => ({ ...f, [k]: v }));

  const setPart = (i: number, k: keyof ReplacedPart, v: string) =>
    setForm(f => ({ ...f, parts: f.parts.map((p, idx) => idx === i ? { ...p, [k]: v } : p) }));
  const addPart = () => setForm(f => ({ ...f, parts: [...f.parts, { partName: '', quantity: '' }] }));
  const removePart = (i: number) => setForm(f => ({ ...f, parts: f.parts.filter((_, idx) => idx !== i) }));

  const startCreate = () => { setForm({ ...EMPTY, parts: [] }); setEditingId(null); setShowForm(true); };
  const startEdit = (r: Diagnosis) => {
    setForm({
      ...EMPTY, ...r,
      estCost: r.estCost != null ? String(r.estCost) : '',
      partsCost: r.partsCost != null ? String(r.partsCost) : '',
      laborFee: r.laborFee != null ? String(r.laborFee) : '',
      parts: (r.parts ?? []).map(p => ({ ...p, quantity: p.quantity != null ? String(p.quantity) : '' }))
    });
    setEditingId(r.id!);
    setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body = {
      ...form,
      dateReceived: nn(form.dateReceived), quoteDate: nn(form.quoteDate),
      approvalDate: nn(form.approvalDate), billingDate: nn(form.billingDate),
      signOffDate: nn(form.signOffDate), acctApprovalDate: nn(form.acctApprovalDate),
      estCost: nn(form.estCost), partsCost: nn(form.partsCost), laborFee: nn(form.laborFee),
      parts: form.parts
        .filter(p => p.partName.trim() !== '')
        .map(p => ({ ...p, quantity: nn(p.quantity) }))
    };
    try {
      if (editingId) { await put(`/api/cm/diagnoses/${editingId}`, body); setNotice(`Diagnosis for ${form.jobNo} updated.`); }
      else { await post('/api/cm/diagnoses', body); setNotice(`Diagnosis for ${form.jobNo} saved — pipeline stage advanced.`); }
      setShowForm(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (r: Diagnosis) => {
    if (!window.confirm(`Delete diagnosis record for ${r.jobNo}?`)) return;
    try { await del(`/api/cm/diagnoses/${r.id}`); setNotice('Record deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">{records.length} diagnosis records</span>
        <button className="btn btn-primary" onClick={startCreate}>＋ New diagnosis</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="paper-head">
            <h2>Internal Technical Verification &amp; Diagnosis</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>

          <div className="form-section">
            <div className="grid-3">
              <div className="f-input"><label>Job No *</label>
                <input required className="mono" value={form.jobNo} onChange={e => set('jobNo', e.target.value)} placeholder="CM-0001" /></div>
              <div className="f-input"><label>Date received</label>
                <input type="date" value={form.dateReceived ?? ''} onChange={e => set('dateReceived', e.target.value)} /></div>
              <div className="f-input"><label>Technician name</label>
                <input value={form.technician} onChange={e => set('technician', e.target.value)} /></div>
            </div>
          </div>

          <div className="form-section">
            <div className="grid-2">
              <div>
                <div className="form-section-title">Verification parameters</div>
                <YN label="Serial number checked & matched with unit" value={form.verSerial} onChange={v => set('verSerial', v)} />
                <YN label="Intake invoice number validated" value={form.verInvoice} onChange={v => set('verInvoice', v)} />
                <YN label="Warranty status confirmed via database" value={form.verWarranty} onChange={v => set('verWarranty', v)} />
                <YN label="Product model & specifications verified" value={form.verModel} onChange={v => set('verModel', v)} />
              </div>
              <div>
                <div className="form-section-title">Job information</div>
                <div className="grid-2">
                  <div className="f-input"><label>Customer name</label>
                    <input value={form.customerName} onChange={e => set('customerName', e.target.value)} /></div>
                  <div className="f-input"><label>Device model</label>
                    <input value={form.deviceModel} onChange={e => set('deviceModel', e.target.value)} /></div>
                  <div className="f-input"><label>Device serial</label>
                    <input className="mono" value={form.serial} onChange={e => set('serial', e.target.value)} /></div>
                  <div className="f-input"><label>Warranty type</label>
                    <select value={form.warrantyType} onChange={e => set('warrantyType', e.target.value)}>
                      <option>In-Warranty</option><option>Out-of-Warranty</option><option>Other</option>
                    </select></div>
                </div>
              </div>
            </div>
          </div>

          <Section title="External supply chain & sourcing verification (third-party vendor items)">
            <div className="grid-2">
              <div className="f-input"><label>Current item location</label>
                <select value={form.itemLocation} onChange={e => set('itemLocation', e.target.value)}>
                  <option value="WORKSHOP">Product arrived at workshop</option>
                  <option value="SUPPLIER">Product still at supplier company</option>
                </select></div>
              <div className="f-input"><label>Original supplier name</label>
                <input value={form.supplierName} onChange={e => set('supplierName', e.target.value)} /></div>
              <div className="f-input"><label>3rd party sourcing status</label>
                <select value={form.sourcingStatus} onChange={e => set('sourcingStatus', e.target.value)}>
                  <option>3rd party product included / sourced external</option>
                  <option>Direct corporate procurement asset</option>
                </select></div>
              <div className="f-input"><label>Supplier PO / tracking no</label>
                <input className="mono" value={form.supplierPo} onChange={e => set('supplierPo', e.target.value)} /></div>
              <div className="f-input"><label>Supplier warranty verification</label>
                <select value={form.supplierWarranty} onChange={e => set('supplierWarranty', e.target.value)}>
                  <option value="VALID">Valid external supplier warranty</option>
                  <option value="EXPIRED">Supplier warranty expired</option>
                </select></div>
              <div className="f-input"><label>Cross-company action plan</label>
                <select value={form.actionPlan} onChange={e => set('actionPlan', e.target.value)}>
                  <option>In-house mod/repair — authorize internal modification or component swap</option>
                  <option>Route to supplier — packaged &amp; shipped back for repair/replacement</option>
                </select></div>
            </div>
          </Section>

          <div className="form-section">
            <div className="grid-2">
              <div className="f-input"><div className="form-section-title">Problem found / diagnosis breakdown</div>
                <textarea rows={3} value={form.problemFound} onChange={e => set('problemFound', e.target.value)} /></div>
              <div className="f-input"><div className="form-section-title">Parts required for repair</div>
                <textarea rows={3} value={form.partsRequired} onChange={e => set('partsRequired', e.target.value)} /></div>
            </div>
          </div>

          <Section title="Commercial authorizations">
            <div className="grid-3">
              <div className="f-input"><label>Est. repair cost (Rs.)</label>
                <input type="number" min="0" value={form.estCost} onChange={e => set('estCost', e.target.value)} /></div>
              <div className="f-input"><label>Quote date</label>
                <input type="date" value={form.quoteDate ?? ''} onChange={e => set('quoteDate', e.target.value)} /></div>
              <div className="f-input"><label>Quote via</label>
                <select value={form.quoteVia} onChange={e => set('quoteVia', e.target.value)}>
                  <option>Phone</option><option>Email</option><option>In-Person</option>
                </select></div>
              <div style={{ paddingTop: 4 }}>
                <YN label="Customer approved" value={form.customerApproved} onChange={v => set('customerApproved', v)} />
              </div>
              <div className="f-input"><label>Approval date</label>
                <input type="date" value={form.approvalDate ?? ''} onChange={e => set('approvalDate', e.target.value)} /></div>
            </div>
          </Section>

          <div className="cut-divider">Execution logistics &amp; final billing actions</div>

          <Section title="Post-repair billing & invoice details">
            <div className="grid-2">
              <div className="f-input"><label>Final invoice no</label>
                <input className="mono" value={form.finalInvoice} onChange={e => set('finalInvoice', e.target.value)} placeholder="INV-" /></div>
              <div className="f-input"><label>Billing date</label>
                <input type="date" value={form.billingDate ?? ''} onChange={e => set('billingDate', e.target.value)} /></div>
              <div className="f-input"><label>Parts total cost (Rs.)</label>
                <input type="number" min="0" value={form.partsCost} onChange={e => set('partsCost', e.target.value)} /></div>
              <div className="f-input"><label>Labor / service fee (Rs.)</label>
                <input type="number" min="0" value={form.laborFee} onChange={e => set('laborFee', e.target.value)} /></div>
              <div className="f-input full"><label>Work performed &amp; technical service logs</label>
                <textarea rows={3} value={form.workPerformed} onChange={e => set('workPerformed', e.target.value)} /></div>
            </div>
          </Section>

          <Section title="Parts replaced inventory">
            <table className="parts-table">
              <thead><tr><th style={{ width: 40 }}>No</th><th>Part name / description / SKU number</th><th style={{ width: 110 }}>Quantity</th><th style={{ width: 40 }}></th></tr></thead>
              <tbody>
                {form.parts.map((p, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td><input value={p.partName} onChange={e => setPart(i, 'partName', e.target.value)} /></td>
                    <td><input type="number" min="0" value={p.quantity} onChange={e => setPart(i, 'quantity', e.target.value)} /></td>
                    <td><button type="button" className="btn btn-danger" style={{ padding: '4px 9px' }} onClick={() => removePart(i)}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="btn btn-ghost" style={{ margin: '8px 0 12px' }} onClick={addPart}>＋ Add row</button>
          </Section>

          <div className="form-section">
            <div className="grid-2">
              <div>
                <div className="form-section-title">Quality checklist</div>
                <YN label="Diagnostics complete — functional stress tests passed" value={form.qcDiagnostics} onChange={v => set('qcDiagnostics', v)} />
                <YN label="Inspection passed — cleaned, checked, approved for delivery" value={form.qcInspection} onChange={v => set('qcInspection', v)} />
              </div>
              <div>
                <div className="form-section-title">Internal approvals &amp; signatures</div>
                <div className="grid-2">
                  <div className="f-input"><label>Technical officer</label>
                    <input value={form.techOfficer} onChange={e => set('techOfficer', e.target.value)} /></div>
                  <div className="f-input"><label>Sign-off date</label>
                    <input type="date" value={form.signOffDate ?? ''} onChange={e => set('signOffDate', e.target.value)} /></div>
                  <div className="f-input"><label>Accounts dept</label>
                    <input value={form.accountsDept} onChange={e => set('accountsDept', e.target.value)} /></div>
                  <div className="f-input"><label>Approval date</label>
                    <input type="date" value={form.acctApprovalDate ?? ''} onChange={e => set('acctApprovalDate', e.target.value)} /></div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '14px 20px 20px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Save diagnosis & repair log'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="card-head"><h2>Diagnosis &amp; repair records</h2></div>
        <table>
          <thead><tr><th>Job No</th><th>Customer</th><th>Technician</th><th>Problem found</th><th>Est. cost</th><th>QC</th><th></th></tr></thead>
          <tbody>
            {records.map(r => (
              <tr key={r.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.jobNo}</td>
                <td>{r.customerName || '—'}</td>
                <td>{r.technician || '—'}</td>
                <td>{r.problemFound || '—'}</td>
                <td>{r.estCost ? `Rs. ${r.estCost}` : '—'}</td>
                <td>{r.qcDiagnostics && r.qcInspection
                  ? <span className="badge b-READY">QC passed</span>
                  : <span className="badge b-DIAGNOSIS">QC pending</span>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {records.length === 0 && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No diagnosis records yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
