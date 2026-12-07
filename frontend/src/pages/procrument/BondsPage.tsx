<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { BidBond, money, day, num } from '../../api/commercialTypes';
import { exportCsv, csvDate } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { SecHead, SubCard, Field, MoneyInput, Pill, BOND_PILL } from './ui';

const TYPES = ['Bid Bond', 'Performance Bond', 'Advance Payment Bond', 'Retention Bond'];
const STATUSES = ['ACTIVE', 'RELEASED', 'EXPIRED', 'CLAIMED', 'RETURNED'];
const DAY_MS = 86400000;
const ageDays = (d: string | null) => (d ? Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / DAY_MS)) : null);
const daysLeft = (d: string | null) => (d ? Math.ceil((new Date(d).getTime() - Date.now()) / DAY_MS) : null);
const title = (s: string) => s[0] + s.slice(1).toLowerCase();

export default function BondsPage() {
  const [rows, setRows] = useState<BidBond[] | null>(null);
=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { BidBond, money, day, num } from '../../api/commercialTypes';
import { IcClose, IcBond, IcTrendUp } from '../../components/icons';
import { Crumbs, SecHead, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill, BOND_PILL } from './ui';

const TYPES = ['Bid Bond', 'Performance Bond', 'Advance Payment Bond', 'Retention Bond'];
const STATUSES = ['ACTIVE', 'RELEASED', 'EXPIRED', 'CLAIMED', 'RETURNED'];
const ageOf = (d: string | null) => d ? Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000)) + ' days' : '—';

export default function BondsPage() {
  const [rows, setRows] = useState<BidBond[]>([]);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
<<<<<<< HEAD
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusF, setStatusF] = useState('');
  const [typeF, setTypeF] = useState('');
  const [companyF, setCompanyF] = useState('');
  const [expiryF, setExpiryF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const load = () => get<BidBond[]>('/api/sales/bonds').then(setRows).catch(e => setError(e.message));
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
  const startCreate = () => { setF({ bondDate: new Date().toISOString().slice(0, 10), bondType: 'Bid Bond', status: 'ACTIVE' }); setEditingId(null); setFormOpen(true); setError(''); setNotice(''); };
  const startEdit = (b: BidBond) => { setF({ ...b }); setEditingId(b.id); setFormOpen(true); setError(''); setNotice(''); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.beneficiary?.trim()) { setError('Beneficiary is required.'); return; }
    try {
      if (editingId) { await put(`/api/sales/bonds/${editingId}`, f); setNotice('Saved.'); }
      else { const b = await post<BidBond>('/api/sales/bonds', f); setNotice(`Created ${b.bondNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const setStatus = async (b: BidBond, status: string) => { try { await put(`/api/sales/bonds/${b.id}/status`, { status }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const remove = async (b: BidBond) => { if (!window.confirm(`Delete ${b.bondNo}?`)) return; try { await del(`/api/sales/bonds/${b.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

<<<<<<< HEAD
  const all = rows ?? [];
  const expSoon = (b: BidBond) => { const d = daysLeft(b.expiryDate); return b.status === 'ACTIVE' && d != null && d <= 30; };
  const companies = useMemo(
    () => [...new Set(all.map(b => b.company?.trim()).filter((v): v is string => !!v))].sort(),
    [rows],
  );

  /* Search + filters run in the browser; the date range is on the bond date. */
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter(b => {
      if (statusF && b.status !== statusF) return false;
      if (typeF && (b.bondType ?? '') !== typeF) return false;
      if (companyF && (b.company ?? '').trim() !== companyF) return false;
      if (expiryF === 'soon' && !expSoon(b)) return false;
      if (expiryF === 'past') { const d = daysLeft(b.expiryDate); if (d == null || d >= 0) return false; }
      const d = (b.bondDate ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return !n || [b.bondNo, b.beneficiary, b.company, b.bondReference, b.item, b.bondAccount]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
    /* eslint-disable-next-line */
  }, [rows, q, statusF, typeF, companyF, expiryF, fromDate, toDate]);

  const activeFilters = [statusF, typeF, companyF, expiryF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setStatusF(''); setTypeF(''); setCompanyF(''); setExpiryF(''); setFromDate(''); setToDate(''); };

  const figures = useMemo(() => {
    const active = shown.filter(b => b.status === 'ACTIVE');
    return {
      active: active.length,
      held: active.reduce((s, b) => s + (b.amount ?? 0), 0),
      soon: shown.filter(expSoon).length,
      charges: shown.reduce((s, b) => s + (b.bondCharges ?? 0), 0),
    };
    /* eslint-disable-next-line */
  }, [shown]);

  const doExport = () => {
    const cols: CsvColumn<BidBond>[] = [
      { header: 'Bond No', value: b => b.bondNo },
      { header: 'Bond Reference', value: b => b.bondReference },
      { header: 'Beneficiary', value: b => b.beneficiary },
      { header: 'Company / Bank', value: b => b.company },
      { header: 'Item', value: b => b.item },
      { header: 'Bond Type', value: b => b.bondType },
      { header: 'Bond Date', value: b => csvDate(b.bondDate) },
      { header: 'Expiry Date', value: b => csvDate(b.expiryDate) },
      { header: 'Age (days)', value: b => ageDays(b.bondDate) },
      { header: 'Amount', value: b => b.amount },
      { header: 'Bond Charges', value: b => b.bondCharges },
      { header: 'Bond Account', value: b => b.bondAccount },
      { header: 'Status', value: b => b.status },
      { header: 'Created By', value: b => b.createdBy },
    ];
    exportCsv('bid-bonds', cols, shown);
  };

  return (
    <>
      <SecHead>
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!shown.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>New Bond</button>
      </SecHead>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Bonds</div>
          <div className="v">{shown.length}</div>
          <div className="s">{figures.active} active</div>
        </div>
        <div className="fig green">
          <div className="k">Value held</div>
          <div className="v q-fig-money">{money(figures.held)}</div>
          <div className="s">In active bonds</div>
        </div>
        <div className={`fig ${figures.soon ? 'red' : 'amber'}`}>
          <div className="k">Expiring in 30 days</div>
          <div className="v">{figures.soon}</div>
          <div className="s">{figures.soon ? 'Need action' : 'Nothing due'}</div>
        </div>
        <div className="fig">
          <div className="k">Bond charges</div>
          <div className="v q-fig-money">{money(figures.charges)}</div>
          <div className="s">Paid to banks</div>
        </div>
      </div>

      {error && !formOpen && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Bonds list</h2>
            <p className="q-sub">{rows == null ? 'Loading…' : shown.length === all.length ? `${all.length} bonds` : `Showing ${shown.length} of ${all.length}`}</p>
          </div>
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search bond, beneficiary, bank or reference" aria-label="Search bonds" />
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="bf-status">Status</label>
              <select id="bf-status" className="tbar-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
                <option value="">All statuses</option>
                {STATUSES.map(s => <option key={s} value={s}>{title(s)}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="bf-type">Bond type</label>
              <select id="bf-type" className="tbar-select" value={typeF} onChange={e => setTypeF(e.target.value)}>
                <option value="">All types</option>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="bf-company">Company / Bank</label>
              <select id="bf-company" className="tbar-select" value={companyF} onChange={e => setCompanyF(e.target.value)}>
                <option value="">All</option>
                {companies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="bf-expiry">Expiry</label>
              <select id="bf-expiry" className="tbar-select" value={expiryF} onChange={e => setExpiryF(e.target.value)}>
                <option value="">Any</option>
                <option value="soon">Active, expiring in 30 days</option>
                <option value="past">Already expired</option>
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="bf-from">Bond date from</label>
              <input id="bf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="bf-to">To</label>
              <input id="bf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Bond</th><th>Beneficiary</th><th>Type</th><th style={{ textAlign: 'right' }}>Amount</th>
              <th>Expiry</th><th style={{ textAlign: 'right' }}>Age</th><th>Status</th><th />
            </tr></thead>
            <tbody>
              {shown.map(b => {
                const left = daysLeft(b.expiryDate);
                const soon = expSoon(b);
                const age = ageDays(b.bondDate);
                return (
                  <tr key={b.id} className={`row-click ${editingId === b.id && formOpen ? 'row-sel' : ''}`}>
                    <td onClick={() => startEdit(b)}>
                      <span className="doc">{b.bondNo}</span>
                      <div className="q-meta mono">{b.bondReference || '—'}</div>
                    </td>
                    <td onClick={() => startEdit(b)}>
                      <b>{b.beneficiary ?? '—'}</b>
                      <div className="q-meta">{[b.company, b.item].filter(Boolean).join(' · ') || '—'}</div>
                    </td>
                    <td>{b.bondType ?? '—'}</td>
                    <td className="q-amt">
                      {money(b.amount)}
                      {b.bondCharges ? <div className="q-meta">charges {money(b.bondCharges)}</div> : null}
                    </td>
                    <td className="q-nowrap">
                      <span className={soon ? 'bd-soon' : undefined}>{day(b.expiryDate)}</span>
                      {b.status === 'ACTIVE' && left != null && (
                        <div className={`q-meta${soon ? ' bd-soon' : ''}`}>
                          {left < 0 ? `${-left} days overdue` : left === 0 ? 'Expires today' : `${left} days left`}
                        </div>
                      )}
                    </td>
                    <td className="q-amt">{age == null ? '—' : `${age} days`}</td>
                    <td><Pill cls={BOND_PILL[b.status]}>{title(b.status)}</Pill></td>
                    <td><div className="q-acts">
                      {b.status === 'ACTIVE' && <>
                        <button type="button" className="pd-textbtn" onClick={() => setStatus(b, 'RELEASED')}>Release</button>
                        <button type="button" className="pd-textbtn" onClick={() => setStatus(b, 'CLAIMED')}>Claimed</button>
                      </>}
                      <button type="button" className="pd-textbtn" onClick={() => startEdit(b)}>Edit</button>
                      <button type="button" className="pd-textbtn danger" onClick={() => remove(b)}>Delete</button>
                    </div></td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr><td colSpan={8} className="empty">
                  {rows == null ? 'Loading…' : all.length === 0 ? 'No bonds yet.' : 'Nothing matches the current search or filters.'}
                </td></tr>
              )}
=======
  const expSoon = (b: BidBond) => b.expiryDate && b.status === 'ACTIVE' && (new Date(b.expiryDate).getTime() - Date.now()) / 86400000 <= 30;
  const activeVal = rows.filter(b => b.status === 'ACTIVE').reduce((s, b) => s + (b.amount ?? 0), 0);
  const shown = rows.filter(b => { const n = q.trim().toLowerCase(); return !n || [b.bondNo, b.beneficiary, b.company, b.bondReference].some(v => (v ?? '').toLowerCase().includes(n)); });

  return (
    <>
      <Crumbs trail={['Bid Bonds']} />
      <SecHead title="Bid Bonds"><AddButton label="New Bond" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="kpi-row" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Total Bonds</div><div className="val">{rows.length}</div></div><div className="ico"><IcBond /></div></div><div className="delta">{rows.filter(b => b.status === 'ACTIVE').length} active</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Value Held</div><div className="val" style={{ fontSize: 26 }}>{money(activeVal)}</div></div><div className="ico"><IcTrendUp /></div></div><div className="delta">active bonds</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Expiring ≤30 days</div><div className="val" style={{ color: rows.some(expSoon) ? 'var(--red)' : undefined }}>{rows.filter(expSoon).length}</div></div><div className="ico"><IcBond /></div></div><div className="delta">need action</div></div>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Bonds List</h2><SearchBox value={q} onChange={setQ} placeholder="Search bond..." /></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Bond No</th><th>Beneficiary</th><th>Type</th><th className="icell" style={{ textAlign: 'right' }}>Amount</th><th>Expiry</th><th>Age</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(b => (
                <tr key={b.id} className={editingId === b.id ? 'row-sel' : ''}>
                  <td className="doc" onClick={() => startEdit(b)}>{b.bondNo}{b.bondReference && <div className="muted">{b.bondReference}</div>}</td>
                  <td><b>{b.beneficiary ?? '—'}</b>{b.company && <div className="muted">{b.company}</div>}</td>
                  <td>{b.bondType ?? '—'}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(b.amount)}{b.bondCharges ? <div className="muted">chg {money(b.bondCharges)}</div> : null}</td>
                  <td style={{ color: expSoon(b) ? 'var(--red)' : undefined, fontWeight: expSoon(b) ? 700 : 400 }}>{day(b.expiryDate)}</td>
                  <td>{ageOf(b.bondDate)}</td>
                  <td><Pill cls={BOND_PILL[b.status]}>{b.status}</Pill></td>
                  <td><div className="inline-actions">
                    {b.status === 'ACTIVE' && <><button className="btn btn-primary btn-sm" onClick={() => setStatus(b, 'RELEASED')}>Release</button><button className="btn btn-ghost btn-sm" onClick={() => setStatus(b, 'CLAIMED')}>Claimed</button></>}
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(b)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(b)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={8} className="empty">No bonds yet.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
<<<<<<< HEAD
        <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <form className="modal-panel q-modal bd-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="bd-modal-title">
            <div className="q-modal-top">
              <div className="modal-head">
                <h3 id="bd-modal-title">{editingId ? `${f.bondNo ?? 'Bond'} — Details` : 'New Bond'}</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)}>Close</button>
              </div>
            </div>
            <div className="q-modal-body">
              {error && <div className="error">{error}</div>}
              <div className="subcards one"><SubCard title="Bond Details">
                <div className="fgrid">
                  <Field label="Customer / Beneficiary" required><input autoFocus value={f.beneficiary ?? ''} onChange={e => set('beneficiary', e.target.value)} /></Field>
                  <Field label="Date"><input type="date" value={f.bondDate ?? ''} onChange={e => set('bondDate', e.target.value || null)} /></Field>
                  <Field label="Expiry Date"><input type="date" value={f.expiryDate ?? ''} onChange={e => set('expiryDate', e.target.value || null)} /></Field>
                  <Field label="Item"><input value={f.item ?? ''} onChange={e => set('item', e.target.value)} /></Field>
                  <Field label="Bond Reference"><input value={f.bondReference ?? ''} onChange={e => set('bondReference', e.target.value)} /></Field>
                  <Field label="Company / Bank"><input value={f.company ?? ''} onChange={e => set('company', e.target.value)} /></Field>
                  <Field label="Bond Type"><select value={f.bondType ?? ''} onChange={e => set('bondType', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
                  <Field label="Amount"><MoneyInput value={f.amount} onChange={v => set('amount', num(v))} /></Field>
                  <Field label="Bond Charges"><MoneyInput value={f.bondCharges} onChange={v => set('bondCharges', num(v))} /></Field>
                  <Field label="Bond Account"><input value={f.bondAccount ?? ''} onChange={e => set('bondAccount', e.target.value)} /></Field>
                  <Field label="Status"><select value={f.status ?? 'ACTIVE'} onChange={e => set('status', e.target.value)}>{STATUSES.map(s => <option key={s} value={s}>{title(s)}</option>)}</select></Field>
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
            <h2>{editingId ? 'Bond Details' : 'New Bond'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Bond Details">
              <div className="fgrid">
                <Field label="Customer / Beneficiary" required><input value={f.beneficiary ?? ''} onChange={e => set('beneficiary', e.target.value)} /></Field>
                <Field label="Date"><input type="date" value={f.bondDate ?? ''} onChange={e => set('bondDate', e.target.value || null)} /></Field>
                <Field label="Expiry Date"><input type="date" value={f.expiryDate ?? ''} onChange={e => set('expiryDate', e.target.value || null)} /></Field>
                <Field label="Item"><input value={f.item ?? ''} onChange={e => set('item', e.target.value)} /></Field>
                <Field label="Bond Reference"><input value={f.bondReference ?? ''} onChange={e => set('bondReference', e.target.value)} /></Field>
                <Field label="Company / Bank"><input value={f.company ?? ''} onChange={e => set('company', e.target.value)} /></Field>
                <Field label="Bond Type"><select value={f.bondType ?? ''} onChange={e => set('bondType', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Amount"><MoneyInput value={f.amount} onChange={v => set('amount', num(v))} /></Field>
                <Field label="Bond Charges"><MoneyInput value={f.bondCharges} onChange={v => set('bondCharges', num(v))} /></Field>
                <Field label="Bond Account"><input value={f.bondAccount ?? ''} onChange={e => set('bondAccount', e.target.value)} /></Field>
                <Field label="Status"><select value={f.status ?? 'ACTIVE'} onChange={e => set('status', e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></Field>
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
