import { Fragment, useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { StockSummary } from '../../api/invTypes';
import { IcClose, IcSearch } from '../../components/icons';

export default function InvStockPage() {
  const [rows, setRows] = useState<StockSummary[]>([]);
  const [q, setQ] = useState('');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { get<StockSummary[]>('/api/inv/stock').then(setRows).catch(e => setError(e.message)); }, []);

  const filtered = useMemo(() => rows.filter(r => {
    if (stockFilter === 'LOW' && !r.lowStock) return false;
    if (stockFilter === 'OUT' && r.totalQuantity !== 0) return false;
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return r.itemName.toLowerCase().includes(s) || (r.itemCode ?? '').toLowerCase().includes(s)
        || (r.category ?? '').toLowerCase().includes(s) || (r.brand ?? '').toLowerCase().includes(s);
  }), [rows, q, stockFilter]);

  const lowCount = useMemo(() => rows.filter(r => r.lowStock).length, [rows]);
  const outCount = useMemo(() => rows.filter(r => r.totalQuantity === 0).length, [rows]);
  const filtersOn = !!q.trim() || stockFilter !== 'ALL';

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Live stock</h2>
          <button type="button" className="btn btn-ghost" onClick={() => { setQ(''); setStockFilter('ALL'); }}
                  disabled={!filtersOn}>
            Clear filters
          </button>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="inv-stock-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="inv-stock-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Item, code, category or brand…"
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-stock-level">Stock level</label>
            <select
              id="inv-stock-level"
              className="tbar-select"
              value={stockFilter}
              onChange={e => setStockFilter(e.target.value as 'ALL' | 'LOW' | 'OUT')}
            >
              <option value="ALL">All items ({rows.length})</option>
              <option value="LOW">Low stock ({lowCount})</option>
              <option value="OUT">Out of stock ({outCount})</option>
            </select>
          </div>
        </div>

        <table>
          <thead><tr><th>Code</th><th>Item</th><th>Category / Brand</th><th>Total stock</th><th>Reorder</th><th>Warehouses</th><th></th></tr></thead>
          <tbody>
            {filtered.map(r => (
              <Fragment key={r.itemId}>
                <tr>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.itemCode ?? '—'}</td>
                  <td><b>{r.itemName}</b></td>
                  <td>{[r.category, r.brand].filter(Boolean).join(' · ') || '—'}</td>
                  <td style={{ fontWeight: 700, color: r.lowStock ? 'var(--red)' : 'var(--text)' }}>
                    {r.totalQuantity}{r.lowStock && <span className="badge b-red" style={{ marginLeft: 8 }}>LOW</span>}
                  </td>
                  <td>{r.reorderLevel ?? '—'}</td>
                  <td>{r.byWarehouse.length}</td>
                  <td><button className="btn btn-ghost" style={{ padding: '5px 10px' }}
                              onClick={() => setExpanded(expanded === r.itemId ? null : r.itemId)}>
                    {expanded === r.itemId ? 'Hide' : 'By warehouse'}</button></td>
                </tr>
                {expanded === r.itemId && (
                  <tr key={`${r.itemId}-wh`}>
                    <td colSpan={7} style={{ background: '#FAFAFA', padding: 16 }}>
                      {r.byWarehouse.length === 0
                        ? <span style={{ color: 'var(--muted)' }}>No stock in any warehouse.</span>
                        : <table style={{ background: '#fff' }}>
                            <thead><tr><th>Warehouse</th><th>Quantity</th></tr></thead>
                            <tbody>{r.byWarehouse.map(w => (
                              <tr key={w.warehouseId}><td>{w.warehouseName}</td><td style={{ fontWeight: 700 }}>{w.quantity}</td></tr>
                            ))}</tbody>
                          </table>}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {filtered.length === 0 && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No items match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
