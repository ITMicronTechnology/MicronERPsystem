<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Commission, money, day, num } from '../../api/commercialTypes';
import { exportCsv, csvDate } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { SecHead, SubCard, Field, MoneyInput, Pill } from './ui';

type PayView = 'ALL' | 'PENDING' | 'PAID';

export default function CommissionsPage() {
  const [rows, setRows] = useState<Commission[] | null>(null);
  const [q, setQ] = useState('');
  const [view, setView] = useState<PayView>('ALL');
=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Commission, money, day, num } from '../../api/commercialTypes';
import { IcClose, IcCommission, IcTrendUp } from '../../components/icons';
import { Crumbs, SecHead, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill } from './ui';

export default function CommissionsPage() {
  const [rows, setRows] = useState<Commission[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'PAID'>('ALL');
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
<<<<<<< HEAD
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [salesF, setSalesF] = useState('');
  const [methodF, setMethodF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const load = () => get<Commission[]>('/api/sales/commissions').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

<<<<<<< HEAD
  /* Esc closes the pop-up form. */
  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFormOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [formOpen]);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const startCreate = () => { setF({ date: new Date().toISOString().slice(0, 10) }); setEditingId(null); setFormOpen(true); setError(''); setNotice(''); };
  const startEdit = (c: Commission) => { setF({ ...c }); setEditingId(c.id); setFormOpen(true); setError(''); setNotice(''); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.salesPerson?.trim()) { setError('Sales person is required.'); return; }
    try {
      if (editingId) { await put(`/api/sales/commissions/${editingId}`, f); setNotice('Saved.'); }
      else { const c = await post<Commission>('/api/sales/commissions', f); setNotice(`Created ${c.commissionNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const pay = async (c: Commission) => { const m = window.prompt('Payment method?', 'Bank Transfer'); if (m === null) return; try { await put(`/api/sales/commissions/${c.id}/pay`, { paidMethod: m }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const remove = async (c: Commission) => { if (!window.confirm(`Delete ${c.commissionNo}?`)) return; try { await del(`/api/sales/commissions/${c.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

<<<<<<< HEAD
  const all = rows ?? [];
  const uniq = (vals: (string | null | undefined)[]) =>
    [...new Set(vals.map(v => v?.trim()).filter((v): v is string => !!v))].sort();
  const salesPeople = useMemo(() => uniq(all.map(c => c.salesPerson)), [rows]);
  const methods = useMemo(() => uniq(all.map(c => c.paidMethod)), [rows]);

  /* Search + filters run in the browser; the date range is on the commission date. */
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter(c => {
      if (view === 'PAID' && !c.paymentDate) return false;
      if (view === 'PENDING' && c.paymentDate) return false;
      if (salesF && (c.salesPerson ?? '').trim() !== salesF) return false;
      if (methodF && (c.paidMethod ?? '').trim() !== methodF) return false;
      const d = (c.date ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return !n || [c.commissionNo, c.salesPerson, c.poNumber, c.invoiceNo, c.item, c.reference]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
    /* eslint-disable-next-line */
  }, [rows, q, view, salesF, methodF, fromDate, toDate]);

  const activeFilters = [salesF, methodF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setSalesF(''); setMethodF(''); setFromDate(''); setToDate(''); };

  const figures = useMemo(() => {
    const pendingRows = shown.filter(c => !c.paymentDate);
    const paidRows = shown.filter(c => !!c.paymentDate);
    const sum = (xs: Commission[]) => xs.reduce((s, c) => s + (c.commission ?? 0), 0);
    return {
      pendingCount: pendingRows.length, pending: sum(pendingRows),
      paidCount: paidRows.length, paid: sum(paidRows),
      people: new Set(shown.map(c => (c.salesPerson ?? '').trim()).filter(Boolean)).size,
    };
  }, [shown]);

  const doExport = () => {
    const cols: CsvColumn<Commission>[] = [
      { header: 'Commission No', value: c => c.commissionNo },
      { header: 'Date', value: c => csvDate(c.date) },
      { header: 'Sales Person', value: c => c.salesPerson },
      { header: 'PO Number', value: c => c.poNumber },
      { header: 'Invoice No', value: c => c.invoiceNo },
      { header: 'Item', value: c => c.item },
      { header: 'Qty', value: c => c.qty },
      { header: 'Quoted Price', value: c => c.quotedPrice },
      { header: 'Revised Price', value: c => c.revisedPrice },
      { header: 'Commission Per Unit', value: c => c.commissionPerUnit },
      { header: 'Commission', value: c => c.commission },
      { header: 'Beneficiary Date', value: c => csvDate(c.beneficiaryDate) },
      { header: 'Payment', value: c => (c.paymentDate ? 'Paid' : 'Pending') },
      { header: 'Payment Date', value: c => csvDate(c.paymentDate) },
      { header: 'Paid Method', value: c => c.paidMethod },
      { header: 'Reference', value: c => c.reference },
      { header: 'Created By', value: c => c.createdBy },
    ];
    exportCsv('sales-commissions', cols, shown);
  };

  return (
    <>
      <SecHead>
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!shown.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>New Commission</button>
      </SecHead>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Commission records</div>
          <div className="v">{shown.length}</div>
          <div className="s">{figures.people} sales people</div>
        </div>
        <div className={`fig ${figures.pending > 0 ? 'red' : 'amber'}`}>
          <div className="k">Pending payout</div>
          <div className="v q-fig-money">{money(figures.pending)}</div>
          <div className="s">{figures.pendingCount} to pay</div>
        </div>
        <div className="fig green">
          <div className="k">Paid</div>
          <div className="v q-fig-money">{money(figures.paid)}</div>
          <div className="s">{figures.paidCount} settled</div>
        </div>
        <div className="fig">
          <div className="k">Total commission</div>
          <div className="v q-fig-money">{money(figures.pending + figures.paid)}</div>
          <div className="s">Paid and pending</div>
        </div>
      </div>

      {error && !formOpen && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Commissions list</h2>
            <p className="q-sub">{rows == null ? 'Loading…' : shown.length === all.length ? `${all.length} records` : `Showing ${shown.length} of ${all.length}`}</p>
          </div>
          <div className="head-tools">
            <div className="seg-filter">
              {(['ALL', 'PENDING', 'PAID'] as const).map(x => (
                <button key={x} type="button" className={view === x ? 'on' : ''} onClick={() => setView(x)}>{x[0] + x.slice(1).toLowerCase()}</button>
              ))}
            </div>
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search commission, sales person, PO or invoice" aria-label="Search commissions" />
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="cf-sales">Sales person</label>
              <select id="cf-sales" className="tbar-select" value={salesF} onChange={e => setSalesF(e.target.value)}>
                <option value="">Everyone</option>
                {salesPeople.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="cf-method">Paid method</label>
              <select id="cf-method" className="tbar-select" value={methodF} onChange={e => setMethodF(e.target.value)}>
                <option value="">Any</option>
                {methods.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="cf-from">Date from</label>
              <input id="cf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="cf-to">To</label>
              <input id="cf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Commission</th><th>Sales person</th><th>PO / Invoice</th><th>Item</th>
              <th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Per unit</th>
              <th style={{ textAlign: 'right' }}>Commission</th><th>Payment</th><th />
            </tr></thead>
            <tbody>
              {shown.map(c => (
                <tr key={c.id} className={`row-click ${editingId === c.id && formOpen ? 'row-sel' : ''}`}>
                  <td onClick={() => startEdit(c)}>
                    <span className="doc">{c.commissionNo}</span>
                    <div className="q-meta">{day(c.date)}</div>
                  </td>
                  <td onClick={() => startEdit(c)}><b>{c.salesPerson ?? '—'}</b></td>
                  <td>
                    <span className="mono">{c.poNumber || '—'}</span>
                    {c.invoiceNo && <div className="q-meta mono">{c.invoiceNo}</div>}
                  </td>
                  <td className="q-clip" title={c.item ?? undefined}>{c.item || '—'}</td>
                  <td className="q-amt">{c.qty ?? '—'}</td>
                  <td className="q-amt">{money(c.commissionPerUnit)}</td>
                  <td className="q-amt"><b>{money(c.commission)}</b></td>
                  <td>
                    {c.paymentDate
                      ? <><Pill cls="pill-green">Paid</Pill><div className="q-meta">{day(c.paymentDate)}{c.paidMethod ? ` · ${c.paidMethod}` : ''}</div></>
                      : <Pill cls="pill-amber">Pending</Pill>}
                  </td>
                  <td><div className="q-acts">
                    {!c.paymentDate && <button type="button" className="pd-textbtn" onClick={() => pay(c)}>Mark paid</button>}
                    <button type="button" className="pd-textbtn" onClick={() => startEdit(c)}>Edit</button>
                    <button type="button" className="pd-textbtn danger" onClick={() => remove(c)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan={9} className="empty">
                  {rows == null ? 'Loading…' : all.length === 0 ? 'No commissions yet.' : 'Nothing matches the current search or filters.'}
                </td></tr>
              )}
=======
  const filtered = rows.filter(c => filter === 'ALL' || (filter === 'PAID' ? !!c.paymentDate : !c.paymentDate));
  const shown = filtered.filter(c => { const n = q.trim().toLowerCase(); return !n || [c.commissionNo, c.salesPerson, c.poNumber, c.invoiceNo].some(v => (v ?? '').toLowerCase().includes(n)); });
  const pending = rows.filter(c => !c.paymentDate).reduce((s, c) => s + (c.commission ?? 0), 0);
  const paid = rows.filter(c => !!c.paymentDate).reduce((s, c) => s + (c.commission ?? 0), 0);

  return (
    <>
      <Crumbs trail={['Sales Commission']} />
      <SecHead title="Sales Commission"><AddButton label="New Commission" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="kpi-row" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Total Records</div><div className="val">{rows.length}</div></div><div className="ico"><IcCommission /></div></div><div className="delta">{rows.filter(c => !c.paymentDate).length} pending</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Pending Payout</div><div className="val" style={{ fontSize: 26, color: pending > 0 ? 'var(--red)' : undefined }}>{money(pending)}</div></div><div className="ico"><IcCommission /></div></div><div className="delta">to pay</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Paid</div><div className="val" style={{ fontSize: 26, color: 'var(--green)' }}>{money(paid)}</div></div><div className="ico"><IcTrendUp /></div></div><div className="delta">settled</div></div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="seg-filter">
            {(['ALL', 'PENDING', 'PAID'] as const).map(x => <button key={x} type="button" className={filter === x ? 'on' : ''} onClick={() => setFilter(x)}>{x[0] + x.slice(1).toLowerCase()}</button>)}
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Search commission..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>No</th><th>Sales Person</th><th>PO / Invoice</th><th>Item</th><th>Qty</th><th className="icell" style={{ textAlign: 'right' }}>Per Unit</th><th className="icell" style={{ textAlign: 'right' }}>Commission</th><th>Payment</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(c => (
                <tr key={c.id} className={editingId === c.id ? 'row-sel' : ''}>
                  <td className="doc" onClick={() => startEdit(c)}>{c.commissionNo}<div className="muted">{day(c.date)}</div></td>
                  <td><b>{c.salesPerson ?? '—'}</b></td>
                  <td className="muted">{c.poNumber ?? '—'}{c.invoiceNo && <div>{c.invoiceNo}</div>}</td>
                  <td>{c.item ?? '—'}</td><td>{c.qty ?? '—'}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(c.commissionPerUnit)}</td>
                  <td className="icell" style={{ textAlign: 'right', fontWeight: 700 }}>{money(c.commission)}</td>
                  <td>{c.paymentDate ? <><Pill cls="pill-green">Paid</Pill><div className="muted">{day(c.paymentDate)} · {c.paidMethod}</div></> : <Pill cls="pill-amber">Pending</Pill>}</td>
                  <td><div className="inline-actions">
                    {!c.paymentDate && <button className="btn btn-primary btn-sm" onClick={() => pay(c)}>Mark Paid</button>}
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(c)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(c)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={9} className="empty">No commissions match.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
<<<<<<< HEAD
        <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <form className="modal-panel q-modal bd-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="cm-modal-title">
            <div className="q-modal-top">
              <div className="modal-head">
                <h3 id="cm-modal-title">{editingId ? `${f.commissionNo ?? 'Commission'} — Details` : 'New Commission'}</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)}>Close</button>
              </div>
            </div>
            <div className="q-modal-body">
              {error && <div className="error">{error}</div>}
              <div className="subcards one"><SubCard title="Commission Details">
                <div className="fgrid">
                  <Field label="Sales Person" required><input autoFocus value={f.salesPerson ?? ''} onChange={e => set('salesPerson', e.target.value)} /></Field>
                  <Field label="Date"><input type="date" value={f.date ?? ''} onChange={e => set('date', e.target.value || null)} /></Field>
                  <Field label="Beneficiary Date"><input type="date" value={f.beneficiaryDate ?? ''} onChange={e => set('beneficiaryDate', e.target.value || null)} /></Field>
                  <Field label="PO Number"><input value={f.poNumber ?? ''} onChange={e => set('poNumber', e.target.value)} /></Field>
                  <Field label="Invoice No"><input value={f.invoiceNo ?? ''} onChange={e => set('invoiceNo', e.target.value)} /></Field>
                  <Field label="Item"><input value={f.item ?? ''} onChange={e => set('item', e.target.value)} /></Field>
                  <Field label="Qty"><input type="number" value={f.qty ?? ''} onChange={e => set('qty', num(e.target.value))} /></Field>
                  <Field label="Quoted Price"><MoneyInput value={f.quotedPrice} onChange={v => set('quotedPrice', num(v))} /></Field>
                  <Field label="Revised Price"><MoneyInput value={f.revisedPrice} onChange={v => set('revisedPrice', num(v))} /></Field>
                  <Field label="Commission Per Unit"><MoneyInput value={f.commissionPerUnit} onChange={v => set('commissionPerUnit', num(v))} /></Field>
                  <Field label="Commission"><MoneyInput value={f.commission} onChange={v => set('commission', num(v))} /></Field>
                  <Field label="Paid Method"><input value={f.paidMethod ?? ''} onChange={e => set('paidMethod', e.target.value)} /></Field>
                  <Field label="Payment Date (blank = pending)"><input type="date" value={f.paymentDate ?? ''} onChange={e => set('paymentDate', e.target.value || null)} /></Field>
                  <Field label="Reference"><input value={f.reference ?? ''} onChange={e => set('reference', e.target.value)} /></Field>
                </div>
              </SubCard></div>
            </div>
            <div className="q-modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
            </div>
          </form>
        </div>
=======
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? 'Commission Details' : 'New Commission'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Commission Details">
              <div className="fgrid">
                <Field label="Sales Person" required><input value={f.salesPerson ?? ''} onChange={e => set('salesPerson', e.target.value)} /></Field>
                <Field label="Date"><input type="date" value={f.date ?? ''} onChange={e => set('date', e.target.value || null)} /></Field>
                <Field label="Beneficiary Date"><input type="date" value={f.beneficiaryDate ?? ''} onChange={e => set('beneficiaryDate', e.target.value || null)} /></Field>
                <Field label="PO Number"><input value={f.poNumber ?? ''} onChange={e => set('poNumber', e.target.value)} /></Field>
                <Field label="Invoice No"><input value={f.invoiceNo ?? ''} onChange={e => set('invoiceNo', e.target.value)} /></Field>
                <Field label="Item"><input value={f.item ?? ''} onChange={e => set('item', e.target.value)} /></Field>
                <Field label="Qty"><input type="number" value={f.qty ?? ''} onChange={e => set('qty', num(e.target.value))} /></Field>
                <Field label="Quoted Price"><MoneyInput value={f.quotedPrice} onChange={v => set('quotedPrice', num(v))} /></Field>
                <Field label="Revised Price"><MoneyInput value={f.revisedPrice} onChange={v => set('revisedPrice', num(v))} /></Field>
                <Field label="Commission Per Unit"><MoneyInput value={f.commissionPerUnit} onChange={v => set('commissionPerUnit', num(v))} /></Field>
                <Field label="Commission"><MoneyInput value={f.commission} onChange={v => set('commission', num(v))} /></Field>
                <Field label="Paid Method"><input value={f.paidMethod ?? ''} onChange={e => set('paidMethod', e.target.value)} /></Field>
                <Field label="Payment Date (blank = pending)"><input type="date" value={f.paymentDate ?? ''} onChange={e => set('paymentDate', e.target.value || null)} /></Field>
                <Field label="Reference"><input value={f.reference ?? ''} onChange={e => set('reference', e.target.value)} /></Field>
              </div>
            </SubCard></div>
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
