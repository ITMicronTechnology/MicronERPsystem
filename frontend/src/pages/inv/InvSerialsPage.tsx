import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { SerialNumber } from '../../api/invTypes';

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
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [status]);

  return (
    <>
      <div className="toolbar">
        <form style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
              onSubmit={e => { e.preventDefault(); load(); }}>
          <input placeholder="Search serial or IMEI…" value={q} onChange={e => setQ(e.target.value)}
                 style={{ padding: '9px 12px', border: '1px solid var(--line)', borderRadius: 8, minWidth: 220 }} />
          <select value={status} onChange={e => setStatus(e.target.value)}
                  style={{ padding: '9px 12px', border: '1px solid var(--line)', borderRadius: 8 }}>
            <option value="">All statuses</option>
            <option value="IN_STOCK">In stock</option><option value="OUT">Out</option>
            <option value="SOLD">Sold</option><option value="IN_SERVICE">In service</option>
            <option value="RETURNED">Returned</option><option value="SCRAPPED">Scrapped</option>
          </select>
          <button className="btn btn-primary" style={{ padding: '9px 16px' }}>Search</button>
        </form>
        <span className="chip">{rows.length} serials</span>
      </div>
      {error && <div className="error">{error}</div>}

      <div className="card">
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
