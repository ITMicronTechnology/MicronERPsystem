import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { StockTransaction } from '../../api/invTypes';

const TXN_BADGE: Record<string, string> = {
  OPENING: 'b-PENDING', IN: 'b-COMPLETED', OUT: 'b-red',
  ADJUSTMENT: 'b-IN_PROGRESS', TRANSFER_IN: 'b-COMPLETED', TRANSFER_OUT: 'b-PENDING'
};

export default function InvMovementsPage() {
  const [rows, setRows] = useState<StockTransaction[]>([]);
  const [error, setError] = useState('');

  useEffect(() => { get<StockTransaction[]>('/api/inv/transactions').then(setRows).catch(e => setError(e.message)); }, []);

  return (
    <>
      <div className="toolbar"><span className="chip">{rows.length} recent movements</span></div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <table>
          <thead><tr><th>Txn No</th><th>Date</th><th>Type</th><th>Item</th><th>Warehouse</th><th>Qty</th><th>Balance</th><th>Reference</th><th>By</th></tr></thead>
          <tbody>
            {rows.map(t => (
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
