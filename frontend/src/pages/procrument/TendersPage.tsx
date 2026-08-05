import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Tender, money, day, num } from '../../api/commercialTypes';
import { IcClose, IcExport, IcFilter } from '../../components/icons';
import { Crumbs, SecHead, Tabs, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill, OUTCOME_PILL } from './ui';

const TABS = ['General', 'Financials', 'Meeting & Sample', 'Readings'];
const RD = { companyName: '', itemName: '', qty: null as number | null, make: '', model: '', unitPrice: null as number | null, vat: null as number | null, usdRate: null as number | null, sample: '', bidBond: null as number | null, salesPerson: '', purchaser: '' };

export default function TendersPage() {
  const [rows, setRows] = useState<Tender[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [tab, setTab] = useState('General');
  const [f, setF] = useState<Record<string, any>>({});
  const [rd, setRd] = useState({ ...RD });
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => get<Tender[]>('/api/sales/tenders').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));
  const current = rows.find(r => r.id === editingId) || null;

  const startCreate = () => { setF({ advertiseDate: new Date().toISOString().slice(0, 10), outcome: 'OPEN', preBidMeetingParticipation: false, bidBondLetterSent: false, commission: false }); setEditingId(null); setTab('General'); setFormOpen(true); setError(''); setNotice(''); };
  const startEdit = (t: Tender) => { setF({ ...t }); setEditingId(t.id); setTab('General'); setFormOpen(true); setError(''); setNotice(''); };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.customer?.trim()) { setError('Customer is required.'); return; }
    try {
      if (editingId) { await put(`/api/sales/tenders/${editingId}`, f); setNotice('Saved.'); }
      else { const t = await post<Tender>('/api/sales/tenders', f); setNotice(`Created ${t.tenderNo}.`); setEditingId(t.id); }
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const outcome = async (t: Tender, o: string) => {
    let reason = ''; if (o === 'LOST') reason = window.prompt('Reason for losing?') ?? '';
    try { await put(`/api/sales/tenders/${t.id}/outcome`, { outcome: o, reason }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };
  const remove = async (t: Tender) => { if (!window.confirm(`Delete ${t.tenderNo}?`)) return; try { await del(`/api/sales/tenders/${t.id}`); setFormOpen(false); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const addReading = async () => {
    if (!editingId) { setError('Save the tender first, then add readings.'); return; }
    if (!rd.companyName.trim()) { setError('Reading needs a company name.'); return; }
    try { await post(`/api/sales/tenders/${editingId}/readings`, { ...rd, tenderReference: current?.tenderNo, closingDate: current?.closingDate }); setRd({ ...RD }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };
  const delReading = async (rid: number) => { if (!editingId) return; try { await del(`/api/sales/tenders/${editingId}/readings/${rid}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

  const shown = rows.filter(r => { const n = q.trim().toLowerCase(); return !n || [r.tenderNo, r.customer, r.referenceNo, r.salesPerson].some(v => (v ?? '').toLowerCase().includes(n)); });

  return (
    <>
      <Crumbs trail={['Tender Management']} />
      <SecHead title="Tender Management">
        <button className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><IcExport width={15} height={15} />Export</button>
        <button className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><IcFilter width={15} height={15} />Filter</button>
        <AddButton label="New Tender" onClick={startCreate} />
      </SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="panel">
        <div className="panel-head"><h2>Tenders List</h2><SearchBox value={q} onChange={setQ} placeholder="Search tender..." /></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Tender No</th><th>Customer</th><th>Closing</th><th className="icell" style={{ textAlign: 'right' }}>Value</th><th>Outcome</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(t => (
                <tr key={t.id} className={`row-click ${editingId === t.id ? 'row-sel' : ''}`}>
                  <td className="doc" onClick={() => startEdit(t)}>{t.tenderNo}</td>
                  <td onClick={() => startEdit(t)}><b>{t.customer ?? '—'}</b>{t.referenceNo && <div className="muted">{t.referenceNo}</div>}</td>
                  <td>{day(t.closingDate)}{t.closingTime && <div className="muted">{t.closingTime}</div>}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(t.totalValueWithVat ?? t.totalValueWithoutVat)}</td>
                  <td><Pill cls={OUTCOME_PILL[t.outcome]}>{t.outcome}</Pill>{t.outcome === 'LOST' && t.ifNoReason && <div className="muted">{t.ifNoReason}</div>}</td>
                  <td><div className="inline-actions">
                    {t.outcome === 'OPEN' && <button className="btn btn-primary btn-sm" onClick={() => outcome(t, 'SUBMITTED')}>Submit</button>}
                    {t.outcome === 'SUBMITTED' && <><button className="btn btn-primary btn-sm" onClick={() => outcome(t, 'WON')}>Won</button><button className="btn btn-danger btn-sm" onClick={() => outcome(t, 'LOST')}>Lost</button></>}
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(t)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(t)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={6} className="empty">No tenders yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? `Tender ${current?.tenderNo ?? ''}` : 'New Tender'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div style={{ padding: '0 20px' }}><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>
          <div className="panel-body">
            {tab === 'General' && (
              <div className="subcards one"><SubCard title="Tender Information">
                <div className="fgrid">
                  <Field label="Customer" required><input value={f.customer ?? ''} onChange={e => set('customer', e.target.value)} /></Field>
                  <Field label="Sales Person"><input value={f.salesPerson ?? ''} onChange={e => set('salesPerson', e.target.value)} /></Field>
                  <Field label="Reference No"><input value={f.referenceNo ?? ''} onChange={e => set('referenceNo', e.target.value)} /></Field>
                  <Field label="Advertise Date"><input type="date" value={f.advertiseDate ?? ''} onChange={e => set('advertiseDate', e.target.value || null)} /></Field>
                  <Field label="Closing Date"><input type="date" value={f.closingDate ?? ''} onChange={e => set('closingDate', e.target.value || null)} /></Field>
                  <Field label="Closing Time"><input value={f.closingTime ?? ''} onChange={e => set('closingTime', e.target.value)} placeholder="14:00" /></Field>
                  <Field label="City / Location"><input value={f.cityLocation ?? ''} onChange={e => set('cityLocation', e.target.value)} /></Field>
                  <Field label="Quantity"><input type="number" value={f.qty ?? ''} onChange={e => set('qty', num(e.target.value))} /></Field>
                  <Field label="Item Description" span={3}><textarea value={f.itemDescription ?? ''} onChange={e => set('itemDescription', e.target.value)} /></Field>
                </div>
              </SubCard></div>
            )}
            {tab === 'Financials' && (
              <div className="subcards one"><SubCard title="Financials">
                <div className="fgrid">
                  <Field label="Tender Doc Amount"><MoneyInput value={f.tenderDocAmount} onChange={v => set('tenderDocAmount', num(v))} /></Field>
                  <Field label="Bid Bond Value"><MoneyInput value={f.bidBondValue} onChange={v => set('bidBondValue', num(v))} /></Field>
                  <Field label="Sample Cost"><MoneyInput value={f.sampleCost} onChange={v => set('sampleCost', num(v))} /></Field>
                  <Field label="Total Value (excl. VAT)"><MoneyInput value={f.totalValueWithoutVat} onChange={v => set('totalValueWithoutVat', num(v))} /></Field>
                  <Field label="Total Value (incl. VAT)"><MoneyInput value={f.totalValueWithVat} onChange={v => set('totalValueWithVat', num(v))} /></Field>
                  <Field label="Deposited By"><input value={f.depositedBy ?? ''} onChange={e => set('depositedBy', e.target.value)} /></Field>
                </div>
              </SubCard></div>
            )}
            {tab === 'Meeting & Sample' && (
              <div className="subcards one"><SubCard title="Meeting, Sample & Compliance">
                <div className="fgrid">
                  <Field label="Sample"><input value={f.sample ?? ''} onChange={e => set('sample', e.target.value)} /></Field>
                  <Field label="PCA 3"><input value={f.pca3 ?? ''} onChange={e => set('pca3', e.target.value)} /></Field>
                  <Field label="Authorization"><input value={f.authorization ?? ''} onChange={e => set('authorization', e.target.value)} /></Field>
                  <Field label="Tender Validity Up To"><input type="date" value={f.validityUpTo ?? ''} onChange={e => set('validityUpTo', e.target.value || null)} /></Field>
                  <Field label="Pre Bid Meeting"><input value={f.preBidMeeting ?? ''} onChange={e => set('preBidMeeting', e.target.value)} /></Field>
                  <Field label="Due"><input type="date" value={f.due ?? ''} onChange={e => set('due', e.target.value || null)} /></Field>
                  <Field label="Pre Bid Meeting Participation"><select value={f.preBidMeetingParticipation ? 'yes' : 'no'} onChange={e => set('preBidMeetingParticipation', e.target.value === 'yes')}><option value="no">No</option><option value="yes">Yes</option></select></Field>
                  <Field label="Bid Bond Letter Sent"><select value={f.bidBondLetterSent ? 'yes' : 'no'} onChange={e => set('bidBondLetterSent', e.target.value === 'yes')}><option value="no">No</option><option value="yes">Yes</option></select></Field>
                  <Field label="Commission"><select value={f.commission ? 'yes' : 'no'} onChange={e => set('commission', e.target.value === 'yes')}><option value="no">No</option><option value="yes">Yes</option></select></Field>
                  <Field label="Complementary"><input value={f.complementary ?? ''} onChange={e => set('complementary', e.target.value)} /></Field>
                  <Field label="If No (reason)" span={2}><input value={f.ifNoReason ?? ''} onChange={e => set('ifNoReason', e.target.value)} /></Field>
                </div>
              </SubCard></div>
            )}
            {tab === 'Readings' && (
              <div style={{ padding: '18px 0' }}>
                {!editingId && <div className="empty">Save the tender first, then add competitor readings here.</div>}
                {editingId && (
                  <table className="items-table">
                    <thead><tr><th>Company</th><th>Item</th><th style={{ width: 55 }}>Qty</th><th>Make</th><th>Model</th><th style={{ width: 100 }}>Unit Price</th><th style={{ width: 90 }}>VAT</th><th style={{ width: 80 }}>USD Rate</th><th>Sample</th><th style={{ width: 100 }}>Bid Bond</th><th>Sales Person</th><th style={{ width: 40 }} /></tr></thead>
                    <tbody>
                      {current?.readings?.map(r => (
                        <tr key={r.id}>
                          <td><b>{r.companyName}</b></td><td>{r.itemName ?? '—'}</td><td>{r.qty ?? '—'}</td><td>{r.make ?? '—'}</td><td>{r.model ?? '—'}</td>
                          <td className="icell">{money(r.unitPrice)}</td><td className="icell">{money(r.vat)}</td><td className="icell">{r.usdRate ?? '—'}</td><td>{r.sample ?? '—'}</td><td className="icell">{money(r.bidBond)}</td><td>{r.salesPerson ?? '—'}</td>
                          <td><button type="button" className="btn btn-danger btn-sm" onClick={() => delReading(r.id)} aria-label="Remove"><IcClose width={13} height={13} /></button></td>
                        </tr>
                      ))}
                      {(!current?.readings || current.readings.length === 0) && <tr><td colSpan={12} className="empty">No readings.</td></tr>}
                      <tr>
                        <td><input placeholder="Company" value={rd.companyName} onChange={e => setRd({ ...rd, companyName: e.target.value })} /></td>
                        <td><input value={rd.itemName} onChange={e => setRd({ ...rd, itemName: e.target.value })} /></td>
                        <td><input type="number" value={rd.qty ?? ''} onChange={e => setRd({ ...rd, qty: num(e.target.value) })} /></td>
                        <td><input value={rd.make} onChange={e => setRd({ ...rd, make: e.target.value })} /></td>
                        <td><input value={rd.model} onChange={e => setRd({ ...rd, model: e.target.value })} /></td>
                        <td><input type="number" step="0.01" value={rd.unitPrice ?? ''} onChange={e => setRd({ ...rd, unitPrice: num(e.target.value) })} /></td>
                        <td><input type="number" step="0.01" value={rd.vat ?? ''} onChange={e => setRd({ ...rd, vat: num(e.target.value) })} /></td>
                        <td><input type="number" step="0.0001" value={rd.usdRate ?? ''} onChange={e => setRd({ ...rd, usdRate: num(e.target.value) })} /></td>
                        <td><input value={rd.sample} onChange={e => setRd({ ...rd, sample: e.target.value })} /></td>
                        <td><input type="number" step="0.01" value={rd.bidBond ?? ''} onChange={e => setRd({ ...rd, bidBond: num(e.target.value) })} /></td>
                        <td><input value={rd.salesPerson} onChange={e => setRd({ ...rd, salesPerson: e.target.value })} /></td>
                        <td><button type="button" className="btn btn-primary btn-sm" onClick={addReading}>Add</button></td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            )}
            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
