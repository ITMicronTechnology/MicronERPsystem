import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { SerialNumber } from '../../api/invTypes';
import { IcClose, IcSearch } from '../../components/icons';

const STATUS_BADGE: Record<string, string> = {
  IN_STOCK: 'b-COMPLETED', OUT: 'b-PENDING', SOLD: 'b-IN_PROGRESS',
  IN_SERVICE: 'b-IN_PROGRESS', RETURNED: 'b-PENDING', SCRAPPED: 'b-red'
};

export default function InvSerialsPage() {
  const [rows, setRows] = useState<SerialNumber[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (status) params.set('status', status);
    get<SerialNumber[]>(`/api/inv/serials${params.toString() ? '?' + params : ''}`)
      .then(setRows).catch(e => setError(e.message)).finally(() => setLoading(false));
  };
  /* Debounced, so the list follows what is typed instead of waiting for a
     button — the same behaviour as every other search box in the ERP. */
  useEffect(() => {
    const t = window.setTimeout(load, 250);
    return () => window.clearTimeout(t);
    /* eslint-disable-next-line */
  }, [status, q]);

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Serial lookup</h2>
          <button type="button" className="btn btn-ghost" onClick={() => { setQ(''); setStatus(''); }}
                  disabled={!q.trim() && !status}>
            Clear filters
          </button>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="inv-serial-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="inv-serial-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Serial number or IMEI…"
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-serial-status">Status</label>
            <select
              id="inv-serial-status"
              className="tbar-select"
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="IN_STOCK">In stock</option>
              <option value="OUT">Out</option>
              <option value="SOLD">Sold</option>
              <option value="IN_SERVICE">In service</option>
              <option value="RETURNED">Returned</option>
              <option value="SCRAPPED">Scrapped</option>
            </select>
          </div>
        </div>

        <table>
          <thead><tr><th>Serial</th><th>IMEI</th><th>Item</th><th>Warehouse</th><th>Status</th><th>Warranty</th><th>Reference</th></tr></thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{s.serialNo}</td>
                <td className="mono">{s.imei || '—'}</td>
                <td>{s.item ? <><b>{s.item.name}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{s.item.itemCode}</span></> : '—'}</td>
                <td>{s.warehouse?.warehouseName ?? <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                <td><span className={`badge ${STATUS_BADGE[s.status] ?? 'b-PENDING'}`}>{s.status.replace('_', ' ').toLowerCase()}</span></td>
                <td>{s.warrantyEndDate ? `until ${s.warrantyEndDate}` : '—'}</td>
                <td style={{ color: 'var(--muted)', fontSize: 11 }}>{s.reference || '—'}</td>
              </tr>
            ))}
            {rows.length === 0 && !loading && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No serial numbers found.</td></tr>}
            {loading && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>Searching…</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
