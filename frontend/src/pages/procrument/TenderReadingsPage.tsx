import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { Tender, TenderReading, money, day } from '../../api/commercialTypes';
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
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
