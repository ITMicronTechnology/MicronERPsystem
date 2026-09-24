import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { StockTransaction } from '../../api/invTypes';
import { IcClose, IcSearch } from '../../components/icons';

const TXN_BADGE: Record<string, string> = {
  OPENING: 'b-PENDING', IN: 'b-COMPLETED', OUT: 'b-red',
  ADJUSTMENT: 'b-IN_PROGRESS', TRANSFER_IN: 'b-COMPLETED', TRANSFER_OUT: 'b-PENDING'
};

export default function InvMovementsPage() {
  const [rows, setRows] = useState<StockTransaction[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { get<StockTransaction[]>('/api/inv/transactions').then(setRows).catch(e => setError(e.message)); }, []);

  const term = q.trim().toLowerCase();
  const visible = rows.filter(t => {
    if (type && t.txnType !== type) return false;
    if (!term) return true;
    return [t.txnNo, t.item?.name, t.item?.itemCode, t.warehouse?.warehouseName,
      t.reference, t.performedBy]
      .some(v => (v ?? '').toString().toLowerCase().includes(term));
  });

  /* Only the movement types actually present, so no option returns nothing. */
  const types = Array.from(new Set(rows.map(t => t.txnType).filter(Boolean))).sort();

  return (
    <>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <div className="card-head">
          <h2>Movement log</h2>
          <button type="button" className="btn btn-ghost"
                  onClick={() => { setQ(''); setType(''); }} disabled={!q && !type}>
            Clear filters
          </button>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="inv-move-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="inv-move-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Txn no, item, warehouse, reference or who did it…"
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-move-type">Movement</label>
            <select
              id="inv-move-type"
              className="tbar-select"
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option value="">All movements</option>
              {types.map(t => (
                <option key={t} value={t}>{t.replace(/_/g, ' ').toLowerCase()}</option>
              ))}
            </select>
          </div>
        </div>

        <table>
          <thead><tr><th>Txn No</th><th>Date</th><th>Type</th><th>Item</th><th>Warehouse</th><th>Qty</th><th>Balance</th><th>Reference</th><th>By</th></tr></thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={9} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0 ? 'No stock movements yet.' : 'No movement matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(t => (
              <tr key={t.id}>
                <td className="mono">{t.txnNo}</td>
                <td style={{ fontSize: 11 }}>{new Date(t.createdAt).toLocaleString()}</td>
                <td><span className={`badge ${TXN_BADGE[t.txnType] ?? 'b-PENDING'}`}>{t.txnType.replace('_', ' ').toLowerCase()}</span></td>
                <td>{t.item?.name ?? '—'}</td>
                <td>{t.warehouse?.warehouseName ?? '—'}</td>
                <td style={{ fontWeight: 700, color: t.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>{t.quantity > 0 ? `+${t.quantity}` : t.quantity}</td>
                <td>{t.balanceAfter ?? '—'}</td>
                <td style={{ fontSize: 11 }}>{t.reference || '—'}</td>
                <td style={{ color: 'var(--muted)', fontSize: 11 }}>{t.performedBy || '—'}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={9} style={{ color: 'var(--muted)' }}>No movements yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
