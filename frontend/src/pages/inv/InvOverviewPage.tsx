import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import { InvOverview, StockSummary } from '../../api/invTypes';

const TXN_BADGE: Record<string, string> = {
  OPENING: 'b-PENDING', IN: 'b-COMPLETED', OUT: 'b-red',
  ADJUSTMENT: 'b-IN_PROGRESS', TRANSFER_IN: 'b-COMPLETED', TRANSFER_OUT: 'b-PENDING'
};

export default function InvOverviewPage() {
  const [data, setData] = useState<InvOverview | null>(null);
  const [low, setLow] = useState<StockSummary[]>([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    get<InvOverview>('/api/inv/overview').then(setData).catch(e => setError(e.message));
    get<StockSummary[]>('/api/inv/stock/low').then(setLow).catch(() => {});
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  return (
    <>
      <div className="kpis">
        <div className="kpi"><div className="kpi-label">Items</div><div className="kpi-value">{data.items}</div>
          <div className="kpi-delta">{data.categories} categories · {data.brands} brands</div></div>
        <div className="kpi"><div className="kpi-label">Total units in stock</div><div className="kpi-value">{data.totalUnits}</div>
          <div className="kpi-delta">{data.warehouses} warehouses</div></div>
        <div className="kpi"><div className="kpi-label">Serialized units</div><div className="kpi-value">{data.serialsInStock}</div>
          <div className="kpi-delta">in stock</div></div>
        <div className="kpi" style={{ borderTopColor: data.lowStockItems > 0 ? 'var(--red)' : 'var(--green)' }}>
          <div className="kpi-label">Low-stock items</div>
          <div className="kpi-value" style={{ color: data.lowStockItems > 0 ? 'var(--red)' : 'var(--text)' }}>{data.lowStockItems}</div>
          <div className="kpi-delta">at or below reorder level</div></div>
      </div>

      {low.length > 0 && (
        <div className="card">
          <div className="card-head">
            <h2 style={{ color: 'var(--red)' }}>⚠ Low-stock alerts</h2>
            <button className="btn btn-ghost" onClick={() => navigate('/admin/inv/stock')}>View all stock</button>
          </div>
          <table>
            <thead><tr><th>Code</th><th>Item</th><th>In stock</th><th>Reorder level</th><th>Short by</th></tr></thead>
            <tbody>
              {low.map(s => (
                <tr key={s.itemId}>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{s.itemCode ?? '—'}</td>
                  <td><b>{s.itemName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{[s.category, s.brand].filter(Boolean).join(' · ')}</span></td>
                  <td style={{ fontWeight: 700, color: 'var(--red)' }}>{s.totalQuantity}</td>
                  <td>{s.reorderLevel ?? '—'}</td>
                  <td>{s.reorderLevel != null ? Math.max(0, s.reorderLevel - s.totalQuantity + 1) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card">
        <div className="card-head"><h2>Recent stock movements</h2>
          <button className="btn btn-ghost" onClick={() => navigate('/admin/inv/movements')}>All movements</button></div>
        <table>
          <thead><tr><th>Txn No</th><th>Type</th><th>Item</th><th>Warehouse</th><th>Qty</th><th>Balance</th><th>By</th></tr></thead>
          <tbody>
            {data.recentTransactions.map(t => (
              <tr key={t.id}>
                <td className="mono">{t.txnNo}</td>
                <td><span className={`badge ${TXN_BADGE[t.txnType] ?? 'b-PENDING'}`}>{t.txnType.replace('_', ' ').toLowerCase()}</span></td>
                <td>{t.item?.name ?? '—'}</td>
                <td>{t.warehouse?.warehouseName ?? '—'}</td>
                <td style={{ fontWeight: 700, color: t.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>{t.quantity > 0 ? `+${t.quantity}` : t.quantity}</td>
                <td>{t.balanceAfter ?? '—'}</td>
                <td style={{ color: 'var(--muted)', fontSize: 11 }}>{t.performedBy ?? '—'}</td>
              </tr>
            ))}
            {data.recentTransactions.length === 0 && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No stock movements yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
