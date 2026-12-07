import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { Tender, TenderReading, money, day } from '../../api/commercialTypes';
<<<<<<< HEAD
import { exportCsv, csvDate } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { Pill, SecHead } from './ui';

interface Row extends TenderReading { _tenderNo: string; _customer: string | null; }

const ref = (r: Row) => r.tenderReference || r._tenderNo;
/** Readings compete when they are for the same tender and the same item. */
const groupKey = (r: Row) => `${ref(r)}|${(r.itemName ?? '').trim().toLowerCase()}`;

export default function TenderReadingsPage() {
  const [tenders, setTenders] = useState<Tender[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [tenderF, setTenderF] = useState('');
  const [companyF, setCompanyF] = useState('');
  const [salesF, setSalesF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => { get<Tender[]>('/api/sales/tenders').then(setTenders).catch(e => setError(e.message)); }, []);

  const all = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const t of tenders ?? []) {
      for (const r of t.readings ?? []) {
        out.push({ ...r, _tenderNo: t.tenderNo, _customer: t.customer, closingDate: r.closingDate ?? t.closingDate });
      }
    }
    return out.sort((a, b) => (b.closingDate ?? '').localeCompare(a.closingDate ?? '') || ref(a).localeCompare(ref(b)));
  }, [tenders]);

  const uniq = (vals: (string | null | undefined)[]) =>
    [...new Set(vals.map(v => v?.trim()).filter((v): v is string => !!v))].sort();
  const tenderRefs = useMemo(() => uniq(all.map(ref)), [all]);
  const companies = useMemo(() => uniq(all.map(r => r.companyName)), [all]);
  const salesPeople = useMemo(() => uniq(all.map(r => r.salesPerson)), [all]);

  /** Lowest unit price per tender + item — the bid to beat. */
  const lowest = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of all) {
      if (r.unitPrice == null) continue;
      const k = groupKey(r);
      m.set(k, Math.min(m.get(k) ?? Infinity, r.unitPrice));
    }
    return m;
  }, [all]);
  const isLowest = (r: Row) => r.unitPrice != null && lowest.get(groupKey(r)) === r.unitPrice;

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter(r => {
      if (tenderF && ref(r) !== tenderF) return false;
      if (companyF && (r.companyName ?? '').trim() !== companyF) return false;
      if (salesF && (r.salesPerson ?? '').trim() !== salesF) return false;
      const d = (r.closingDate ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return !n || [r.companyName, r.itemName, ref(r), r.purchaser, r._customer, r.make, r.model, r.salesPerson]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [all, q, tenderF, companyF, salesF, fromDate, toDate]);

  const activeFilters = [tenderF, companyF, salesF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setTenderF(''); setCompanyF(''); setSalesF(''); setFromDate(''); setToDate(''); };

  const figures = useMemo(() => ({
    tenders: new Set(rows.map(ref)).size,
    companies: new Set(rows.map(r => (r.companyName ?? '').trim()).filter(Boolean)).size,
    bidBonds: rows.reduce((s, r) => s + (r.bidBond ?? 0), 0),
  }), [rows]);

  const doExport = () => {
    const cols: CsvColumn<Row>[] = [
      { header: 'Tender Ref', value: r => ref(r) },
      { header: 'Customer', value: r => r._customer },
      { header: 'Purchaser', value: r => r.purchaser },
      { header: 'Closing Date', value: r => csvDate(r.closingDate) },
      { header: 'Item', value: r => r.itemName },
      { header: 'Company', value: r => r.companyName },
      { header: 'Qty', value: r => r.qty },
      { header: 'Make', value: r => r.make },
      { header: 'Model', value: r => r.model },
      { header: 'Unit Price', value: r => r.unitPrice },
      { header: 'VAT', value: r => r.vat },
      { header: 'USD Rate', value: r => r.usdRate },
      { header: 'Sample', value: r => r.sample },
      { header: 'Bid Bond', value: r => r.bidBond },
      { header: 'Sales Person', value: r => r.salesPerson },
      { header: 'Lowest Bid', value: r => (isLowest(r) ? 'Yes' : '') },
    ];
    exportCsv('tender-readings', cols, rows);
  };

  return (
    <>
      <SecHead>
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>Download Excel</button>
      </SecHead>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Readings</div>
          <div className="v">{rows.length}</div>
          <div className="s">{rows.length === all.length ? 'All recorded bids' : `of ${all.length} total`}</div>
        </div>
        <div className="fig amber">
          <div className="k">Tenders</div>
          <div className="v">{figures.tenders}</div>
          <div className="s">With competitor bids</div>
        </div>
        <div className="fig green">
          <div className="k">Competitors</div>
          <div className="v">{figures.companies}</div>
          <div className="s">Companies that bid</div>
        </div>
        <div className="fig">
          <div className="k">Bid bonds</div>
          <div className="v q-fig-money">{money(figures.bidBonds)}</div>
          <div className="s">Across these readings</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Competitor bid readings</h2>
            <p className="q-sub">Bids recorded at tender opening. Add or remove readings inside each tender.</p>
          </div>
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search company, item, tender or purchaser" aria-label="Search readings" />
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="rf-tender">Tender</label>
              <select id="rf-tender" className="tbar-select" value={tenderF} onChange={e => setTenderF(e.target.value)}>
                <option value="">All tenders</option>
                {tenderRefs.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="rf-company">Company</label>
              <select id="rf-company" className="tbar-select" value={companyF} onChange={e => setCompanyF(e.target.value)}>
                <option value="">All companies</option>
                {companies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="rf-sales">Sales person</label>
              <select id="rf-sales" className="tbar-select" value={salesF} onChange={e => setSalesF(e.target.value)}>
                <option value="">Everyone</option>
                {salesPeople.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="rf-from">Closing from</label>
              <input id="rf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="rf-to">To</label>
              <input id="rf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Tender</th><th>Closing</th><th>Item</th><th>Company</th>
              <th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Unit price</th>
              <th style={{ textAlign: 'right' }}>VAT</th><th style={{ textAlign: 'right' }}>USD rate</th>
              <th>Sample</th><th style={{ textAlign: 'right' }}>Bid bond</th><th>Sales person</th>
            </tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className={isLowest(r) ? 'rd-low' : undefined}>
                  <td>
                    <span className="doc">{ref(r)}</span>
                    <div className="q-meta">{r.purchaser || r._customer || '—'}</div>
                  </td>
                  <td className="q-nowrap">{day(r.closingDate)}</td>
                  <td>
                    {r.itemName || '—'}
                    {(r.make || r.model) && <div className="q-meta">{[r.make, r.model].filter(Boolean).join(' · ')}</div>}
                  </td>
                  <td>
                    <b>{r.companyName}</b>
                    {isLowest(r) && <div style={{ marginTop: 4 }}><Pill cls="pill-green">Lowest bid</Pill></div>}
                  </td>
                  <td className="q-amt">{r.qty ?? '—'}</td>
                  <td className="q-amt">{money(r.unitPrice)}</td>
                  <td className="q-amt">{money(r.vat)}</td>
                  <td className="q-amt">{r.usdRate ?? '—'}</td>
                  <td>{r.sample || '—'}</td>
                  <td className="q-amt">{money(r.bidBond)}</td>
                  <td>{r.salesPerson || '—'}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={11} className="empty">
                  {tenders == null ? 'Loading…' : all.length === 0 ? 'No readings recorded yet.' : 'Nothing matches the current search or filters.'}
                </td></tr>
              )}
=======
import { Crumbs, SecHead, SearchBox } from './ui';

interface Row extends TenderReading { _tenderNo: string; }

export default function TenderReadingsPage() {
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { get<Tender[]>('/api/sales/tenders').then(setTenders).catch(e => setError(e.message)); }, []);

  const rows = useMemo<Row[]>(() => {
    const all: Row[] = [];
    for (const t of tenders) for (const r of (t.readings ?? [])) all.push({ ...r, _tenderNo: t.tenderNo });
    const n = q.trim().toLowerCase();
    return n ? all.filter(r => [r.companyName, r.itemName, r._tenderNo, r.purchaser].some(v => (v ?? '').toLowerCase().includes(n))) : all;
  }, [tenders, q]);

  return (
    <>
      <Crumbs trail={['Tender Reading']} />
      <SecHead title="Tender Reading" />
      {error && <div className="error">{error}</div>}
      <div className="panel">
        <div className="panel-head"><h2>Competitor Bid Readings</h2><SearchBox value={q} onChange={setQ} placeholder="Search company / item..." /></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <p className="muted" style={{ margin: '0 0 8px' }}>Bids recorded at tender opening, across every tender. Add or remove readings inside each tender on the Tender Management page.</p>
          <table className="dtable">
            <thead><tr>
              <th>Tender Ref</th><th>Purchaser</th><th>Closing</th><th>Item</th><th>Company</th><th>Qty</th><th>Make</th><th>Model</th>
              <th className="icell" style={{ textAlign: 'right' }}>Unit Price</th><th className="icell" style={{ textAlign: 'right' }}>VAT</th><th>USD Rate</th><th>Sample</th><th className="icell" style={{ textAlign: 'right' }}>Bid Bond</th><th>Sales Person</th>
            </tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td className="doc">{r.tenderReference || r._tenderNo}</td>
                  <td>{r.purchaser ?? '—'}</td><td>{day(r.closingDate)}</td><td>{r.itemName ?? '—'}</td>
                  <td><b>{r.companyName}</b></td><td>{r.qty ?? '—'}</td><td>{r.make ?? '—'}</td><td>{r.model ?? '—'}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(r.unitPrice)}</td><td className="icell" style={{ textAlign: 'right' }}>{money(r.vat)}</td>
                  <td>{r.usdRate ?? '—'}</td><td>{r.sample ?? '—'}</td><td className="icell" style={{ textAlign: 'right' }}>{money(r.bidBond)}</td><td>{r.salesPerson ?? '—'}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={14} className="empty">No readings recorded yet.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
