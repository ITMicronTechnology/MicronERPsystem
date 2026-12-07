<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Tender, money, day, num } from '../../api/commercialTypes';
import { IcClose } from '../../components/icons';
import { exportCsv, csvDate } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { SecHead, Tabs, SubCard, Field, MoneyInput, AddButton, Pill, OUTCOME_PILL } from './ui';

const TABS = ['General', 'Financials', 'Meeting & Sample', 'Readings'];
const OUTCOMES = ['OPEN', 'SUBMITTED', 'WON', 'LOST', 'CANCELLED'];
=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Tender, money, day, num } from '../../api/commercialTypes';
import { IcClose, IcExport, IcFilter } from '../../components/icons';
import { Crumbs, SecHead, Tabs, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill, OUTCOME_PILL } from './ui';

const TABS = ['General', 'Financials', 'Meeting & Sample', 'Readings'];
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [outcomeF, setOutcomeF] = useState('');
  const [salesF, setSalesF] = useState('');
  const [cityF, setCityF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const load = () => get<Tender[]>('/api/sales/tenders').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  /* Esc closes the pop-up form. */
  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFormOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [formOpen]);
=======

  const load = () => get<Tender[]>('/api/sales/tenders').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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

<<<<<<< HEAD
  const uniq = (vals: (string | null)[]) => [...new Set(vals.map(v => v?.trim()).filter((v): v is string => !!v))].sort();
  const salesPeople = useMemo(() => uniq(rows.map(r => r.salesPerson)), [rows]);
  const cities = useMemo(() => uniq(rows.map(r => r.cityLocation)), [rows]);

  /* Search + filters run in the browser; the date range is on the closing date. */
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(r => {
      if (outcomeF && r.outcome !== outcomeF) return false;
      if (salesF && (r.salesPerson ?? '').trim() !== salesF) return false;
      if (cityF && (r.cityLocation ?? '').trim() !== cityF) return false;
      const d = (r.closingDate ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return !n || [r.tenderNo, r.customer, r.referenceNo, r.salesPerson, r.itemDescription, r.cityLocation]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q, outcomeF, salesF, cityF, fromDate, toDate]);

  const activeFilters = [outcomeF, salesF, cityF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setOutcomeF(''); setSalesF(''); setCityF(''); setFromDate(''); setToDate(''); };

  const doExport = () => {
    const yn = (b: boolean) => (b ? 'Yes' : 'No');
    const cols: CsvColumn<Tender>[] = [
      { header: 'Tender No', value: t => t.tenderNo },
      { header: 'Customer', value: t => t.customer },
      { header: 'Reference No', value: t => t.referenceNo },
      { header: 'Sales Person', value: t => t.salesPerson },
      { header: 'City / Location', value: t => t.cityLocation },
      { header: 'Item Description', value: t => t.itemDescription },
      { header: 'Quantity', value: t => t.qty },
      { header: 'Advertise Date', value: t => csvDate(t.advertiseDate) },
      { header: 'Closing Date', value: t => csvDate(t.closingDate) },
      { header: 'Closing Time', value: t => t.closingTime },
      { header: 'Tender Doc Amount', value: t => t.tenderDocAmount },
      { header: 'Bid Bond Value', value: t => t.bidBondValue },
      { header: 'Sample Cost', value: t => t.sampleCost },
      { header: 'Total Value (excl. VAT)', value: t => t.totalValueWithoutVat },
      { header: 'Total Value (incl. VAT)', value: t => t.totalValueWithVat },
      { header: 'Tender Validity Up To', value: t => csvDate(t.validityUpTo) },
      { header: 'Due', value: t => csvDate(t.due) },
      { header: 'Pre Bid Meeting Participation', value: t => yn(t.preBidMeetingParticipation) },
      { header: 'Bid Bond Letter Sent', value: t => yn(t.bidBondLetterSent) },
      { header: 'Outcome', value: t => t.outcome },
      { header: 'Reason (if lost)', value: t => t.ifNoReason },
      { header: 'Deposited By', value: t => t.depositedBy },
      { header: 'Readings', value: t => t.readings?.length ?? 0 },
    ];
    exportCsv('tenders', cols, shown);
  };

  return (
    <>
      <SecHead>
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!shown.length}>Download Excel</button>
        <AddButton label="New Tender" onClick={startCreate} />
      </SecHead>
      {error && !formOpen && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Tenders list</h2>
            <p className="q-sub">{shown.length === rows.length ? `${rows.length} tenders` : `Showing ${shown.length} of ${rows.length}`}</p>
          </div>
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search tender, customer, reference or item" aria-label="Search tenders" />
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="tf-outcome">Outcome</label>
              <select id="tf-outcome" className="tbar-select" value={outcomeF} onChange={e => setOutcomeF(e.target.value)}>
                <option value="">All outcomes</option>
                {OUTCOMES.map(o => <option key={o} value={o}>{o[0] + o.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="tf-sales">Sales person</label>
              <select id="tf-sales" className="tbar-select" value={salesF} onChange={e => setSalesF(e.target.value)}>
                <option value="">Everyone</option>
                {salesPeople.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="tf-city">City / Location</label>
              <select id="tf-city" className="tbar-select" value={cityF} onChange={e => setCityF(e.target.value)}>
                <option value="">All locations</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="tf-from">Closing from</label>
              <input id="tf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="tf-to">To</label>
              <input id="tf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
              {shown.length === 0 && (
                <tr><td colSpan={6} className="empty">
                  {rows.length === 0 ? 'No tenders yet.' : 'Nothing matches the current search or filters.'}
                </td></tr>
              )}
=======
              {shown.length === 0 && <tr><td colSpan={6} className="empty">No tenders yet.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
<<<<<<< HEAD
        <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setFormOpen(false); }}>
        <form className="modal-panel q-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="t-modal-title">
          <div className="q-modal-top">
            <div className="modal-head">
              <h3 id="t-modal-title">{editingId ? `Tender ${current?.tenderNo ?? ''}` : 'New Tender'}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)}>Close</button>
            </div>
            <div className="q-modal-tabs"><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>
          </div>
          <div className="q-modal-body">
            {error && <div className="error">{error}</div>}
            {notice && <div className="ok">{notice}</div>}
=======
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? `Tender ${current?.tenderNo ?? ''}` : 'New Tender'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div style={{ padding: '0 20px' }}><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>
          <div className="panel-body">
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
              <div style={{ padding: '4px 0', overflowX: 'auto' }}>
=======
              <div style={{ padding: '18px 0' }}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
          </div>
          <div className="q-modal-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
            <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
          </div>
        </form>
        </div>
=======
            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
            </div>
          </div>
        </form>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      )}
    </>
  );
}
