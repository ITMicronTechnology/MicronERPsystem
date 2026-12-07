<<<<<<< HEAD
import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { InvOverview, StockSummary, StockTransaction } from '../../api/invTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Inventory overview — what the stores hold right now, what is running out,
 * and what has moved lately.
 *
 * The movement list is filterable and exportable in place, so "what went out
 * of the main store this week" is answered here rather than on the full
 * movement log.
 */

/** OUT and TRANSFER_OUT leave the shelf; everything else adds to it. */
const isOutward = (t: string) => t === 'OUT' || t === 'TRANSFER_OUT';

const txnLabel = (t: string) => t.replace(/_/g, ' ').toLowerCase();

const MOVEMENT_CSV: CsvColumn<StockTransaction>[] = [
  { header: 'Txn No', value: t => t.txnNo },
  { header: 'Date', value: t => csvDateTime(t.createdAt) },
  { header: 'Type', value: t => t.txnType },
  { header: 'Item', value: t => t.item?.name },
  { header: 'Item Code', value: t => t.item?.itemCode },
  { header: 'Warehouse', value: t => t.warehouse?.warehouseName },
  { header: 'Quantity', value: t => t.quantity },
  { header: 'Balance After', value: t => t.balanceAfter },
  { header: 'Reference', value: t => t.reference },
  { header: 'By', value: t => t.performedBy },
];
=======
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import { InvOverview, StockSummary } from '../../api/invTypes';

const TXN_BADGE: Record<string, string> = {
  OPENING: 'b-PENDING', IN: 'b-COMPLETED', OUT: 'b-red',
  ADJUSTMENT: 'b-IN_PROGRESS', TRANSFER_IN: 'b-COMPLETED', TRANSFER_OUT: 'b-PENDING'
};
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

export default function InvOverviewPage() {
  const [data, setData] = useState<InvOverview | null>(null);
  const [low, setLow] = useState<StockSummary[]>([]);
  const [error, setError] = useState('');
<<<<<<< HEAD

  /* movement filters */
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [warehouse, setWarehouse] = useState('');
=======
  const navigate = useNavigate();
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  useEffect(() => {
    get<InvOverview>('/api/inv/overview').then(setData).catch(e => setError(e.message));
    get<StockSummary[]>('/api/inv/stock/low').then(setLow).catch(() => {});
  }, []);

<<<<<<< HEAD
  const moves = data?.recentTransactions ?? [];

  /** Only the types and stores actually present, so no option returns nothing. */
  const types = useMemo(
    () => Array.from(new Set(moves.map(t => t.txnType).filter(Boolean))).sort(),
    [moves],
  );
  const warehouses = useMemo(
    () => Array.from(new Set(moves.map(t => t.warehouse?.warehouseName ?? '').filter(Boolean))).sort(),
    [moves],
  );

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return moves.filter(t => {
      if (type && t.txnType !== type) return false;
      if (warehouse && (t.warehouse?.warehouseName ?? '') !== warehouse) return false;
      if (!term) return true;
      return [t.txnNo, t.item?.name, t.item?.itemCode, t.warehouse?.warehouseName,
        t.reference, t.performedBy]
        .some(v => (v ?? '').toString().toLowerCase().includes(term));
    });
  }, [moves, q, type, warehouse]);

  const filtersOn = !!q.trim() || !!type || !!warehouse;
  const clearFilters = () => { setQ(''); setType(''); setWarehouse(''); };

  /* Units on and off the shelf across whatever the filters left. */
  const flow = useMemo(() => {
    let inQty = 0;
    let outQty = 0;
    for (const t of visible) {
      const n = Math.abs(Number(t.quantity) || 0);
      if (isOutward(t.txnType)) outQty += n; else inQty += n;
    }
    return { inQty, outQty };
  }, [visible]);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  return (
    <>
<<<<<<< HEAD
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Items</div>
          <div className="v">{data.items}</div>
          <div className="s">{data.categories} categories · {data.brands} brands</div>
        </div>
        <div className="fig">
          <div className="k">Units in stock</div>
          <div className="v">{data.totalUnits.toLocaleString()}</div>
          <div className="s">across {data.warehouses} warehouses</div>
        </div>
        <div className="fig green">
          <div className="k">Serialized units</div>
          <div className="v">{data.serialsInStock.toLocaleString()}</div>
          <div className="s">individually tracked</div>
        </div>
        <div className={`fig${data.lowStockItems > 0 ? ' amber' : ' green'}`}>
          <div className="k">Low stock</div>
          <div className="v">{data.lowStockItems}</div>
          <div className="s">
            {data.lowStockItems > 0 ? 'at or below reorder level' : 'nothing needs reordering'}
          </div>
        </div>
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      </div>

      {low.length > 0 && (
        <div className="card">
          <div className="card-head">
<<<<<<< HEAD
            <h2>Low-stock alerts</h2>
          </div>
          <table>
            <thead>
              <tr><th>Code</th><th>Item</th><th>In stock</th><th>Reorder level</th><th>Short by</th></tr>
            </thead>
=======
            <h2 style={{ color: 'var(--red)' }}>⚠ Low-stock alerts</h2>
            <button className="btn btn-ghost" onClick={() => navigate('/admin/inv/stock')}>View all stock</button>
          </div>
          <table>
            <thead><tr><th>Code</th><th>Item</th><th>In stock</th><th>Reorder level</th><th>Short by</th></tr></thead>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <tbody>
              {low.map(s => (
                <tr key={s.itemId}>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{s.itemCode ?? '—'}</td>
<<<<<<< HEAD
                  <td>
                    <b>{s.itemName}</b>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {[s.category, s.brand].filter(Boolean).join(' · ')}
                    </div>
                  </td>
=======
                  <td><b>{s.itemName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{[s.category, s.brand].filter(Boolean).join(' · ')}</span></td>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
        <div className="card-head">
          <h2>Recent stock movements</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv('stock-movements', MOVEMENT_CSV, visible)}
              disabled={!visible.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="mv-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="mv-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search..."
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="mv-type">Movement</label>
            <select id="mv-type" className="tbar-select" value={type} onChange={e => setType(e.target.value)}>
              <option value="">All movements</option>
              {types.map(t => <option key={t} value={t}>{txnLabel(t)}</option>)}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="mv-wh">Warehouse</label>
            <select id="mv-wh" className="tbar-select" value={warehouse} onChange={e => setWarehouse(e.target.value)}>
              <option value="">All warehouses</option>
              {warehouses.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
        </div>

        <div className="pad" style={{ paddingTop: 12, paddingBottom: 0 }}>
          <div className="chart-key">
            <span><i style={{ background: 'var(--green)' }} />In {flow.inQty.toLocaleString()}</span>
            <span><i style={{ background: 'var(--red)' }} />Out {flow.outQty.toLocaleString()}</span>
            <span style={{ marginLeft: 'auto', color: 'var(--muted)' }}>
              {visible.length} of {moves.length} movements
            </span>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Txn No</th><th>Date</th><th>Type</th><th>Item</th>
              <th>Warehouse</th><th>Qty</th><th>Balance</th><th>By</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} style={{ color: 'var(--muted)' }}>
                  {moves.length === 0 ? 'No stock movements yet.' : 'No movement matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(t => (
              <tr key={t.id}>
                <td className="mono">{t.txnNo}</td>
                <td style={{ whiteSpace: 'nowrap', fontSize: 11 }}>{csvDateTime(t.createdAt) || '—'}</td>
                <td><span className={`state ${isOutward(t.txnType) ? 'wait' : 'ok'}`}>{txnLabel(t.txnType)}</span></td>
                <td>
                  <b>{t.item?.name ?? '—'}</b>
                  {t.item?.itemCode && (
                    <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{t.item.itemCode}</div>
                  )}
                </td>
                <td>{t.warehouse?.warehouseName ?? '—'}</td>
                <td style={{ fontWeight: 700, color: t.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>
                  {t.quantity > 0 ? `+${t.quantity}` : t.quantity}
                </td>
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                <td>{t.balanceAfter ?? '—'}</td>
                <td style={{ color: 'var(--muted)', fontSize: 11 }}>{t.performedBy ?? '—'}</td>
              </tr>
            ))}
<<<<<<< HEAD
=======
            {data.recentTransactions.length === 0 && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No stock movements yet.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </tbody>
        </table>
      </div>
    </>
  );
}
