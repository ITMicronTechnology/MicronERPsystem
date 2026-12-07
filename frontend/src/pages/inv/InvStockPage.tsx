<<<<<<< HEAD
import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { StockSummary, Warehouse } from '../../api/invTypes';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Live stock across the stores.
 *
 * The warehouse filter is what ties this page to the Store section: picking a
 * store narrows the list to items it actually holds, and every quantity shown
 * — the column, the totals and the export — then describes THAT store rather
 * than the company. Without it the page could only ever answer "how much do we
 * have in total", which is rarely the question being asked.
 */

const STOCK_CSV: CsvColumn<StockSummary>[] = [
  { header: 'Item Code', value: r => r.itemCode },
  { header: 'Item', value: r => r.itemName },
  { header: 'Category', value: r => r.category },
  { header: 'Brand', value: r => r.brand },
  { header: 'Total Stock', value: r => r.totalQuantity },
  { header: 'Reorder Level', value: r => r.reorderLevel },
  { header: 'Low Stock', value: r => (r.lowStock ? 'Yes' : 'No') },
  { header: 'Warehouses', value: r => r.byWarehouse.length },
  { header: 'By Warehouse', value: r => r.byWarehouse.map(w => `${w.warehouseName}: ${w.quantity}`).join(' | ') },
];

export default function InvStockPage() {
  const [rows, setRows] = useState<StockSummary[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
  const [warehouseId, setWarehouseId] = useState<number | ''>('');
  const [details, setDetails] = useState<StockSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<StockSummary[]>('/api/inv/stock').then(setRows).catch(e => setError(e.message));
    /* The store list is a convenience — never block the page on it. */
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  }, []);

  /** Quantity in the selected store, or the company total when none is picked. */
  const qtyOf = (r: StockSummary) =>
    warehouseId === ''
      ? r.totalQuantity
      : r.byWarehouse.find(w => w.warehouseId === warehouseId)?.quantity ?? 0;

  const filtered = useMemo(() => rows.filter(r => {
    if (warehouseId !== '' && !r.byWarehouse.some(w => w.warehouseId === warehouseId)) return false;
    if (stockFilter === 'LOW' && !r.lowStock) return false;
    if (stockFilter === 'OUT' && r.totalQuantity !== 0) return false;
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return r.itemName.toLowerCase().includes(s) || (r.itemCode ?? '').toLowerCase().includes(s)
        || (r.category ?? '').toLowerCase().includes(s) || (r.brand ?? '').toLowerCase().includes(s)
        || r.byWarehouse.some(w => w.warehouseName.toLowerCase().includes(s));
  }), [rows, q, stockFilter, warehouseId]);

  const lowCount = useMemo(() => rows.filter(r => r.lowStock).length, [rows]);
  const outCount = useMemo(() => rows.filter(r => r.totalQuantity === 0).length, [rows]);

  /** Units on screen — of the selected store when one is picked. */
  const shownUnits = useMemo(
    () => filtered.reduce((n, r) => n + qtyOf(r), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, warehouseId],
  );

  const storeName = warehouses.find(w => w.id === warehouseId)?.warehouseName ?? '';
  const filtersOn = !!q.trim() || stockFilter !== 'ALL' || warehouseId !== '';
  const clearFilters = () => { setQ(''); setStockFilter('ALL'); setWarehouseId(''); };

  const doExport = () => exportCsv(
    warehouseId === '' ? 'inventory-stock' : `inventory-stock-${storeName.toLowerCase().replace(/\s+/g, '-')}`,
    STOCK_CSV,
    filtered,
  );

  const detailRows = (r: StockSummary): DetailRow[] => [
    { label: 'Item code', value: <span className="mono">{r.itemCode ?? '—'}</span> },
    { label: 'Item', value: r.itemName },
    { label: 'Category', value: r.category },
    { label: 'Brand', value: r.brand },
    { label: 'Total in stock', value: String(r.totalQuantity) },
    { label: 'Reorder level', value: r.reorderLevel == null ? '—' : String(r.reorderLevel) },
    {
      label: 'Stock level',
      value: r.totalQuantity === 0
        ? <span className="state wait">out of stock</span>
        : r.lowStock
          ? <span className="state wait">low</span>
          : <span className="state ok">in stock</span>,
    },
    { label: 'Held in', value: `${r.byWarehouse.length} ${r.byWarehouse.length === 1 ? 'store' : 'stores'}` },
  ];

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Live stock</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!filtered.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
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
            <label htmlFor="inv-stock-wh">Store</label>
            <select
              id="inv-stock-wh"
              className="tbar-select"
              value={warehouseId}
              onChange={e => setWarehouseId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">All stores</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
            </select>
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
          <thead>
            <tr>
              <th>Code</th><th>Item</th><th>Category / Brand</th>
              <th>{storeName ? `Stock in ${storeName}` : 'Total stock'}</th>
              <th>Reorder</th><th>Stores</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>
                {rows.length === 0 ? 'No stock recorded yet.' : 'No item matches these filters.'}
              </td></tr>
            )}
            {filtered.map(r => {
              const qty = qtyOf(r);
              return (
                <tr key={r.itemId} className="dbl" onDoubleClick={() => setDetails(r)}>
=======
import { Fragment, useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { StockSummary } from '../../api/invTypes';

export default function InvStockPage() {
  const [rows, setRows] = useState<StockSummary[]>([]);
  const [q, setQ] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { get<StockSummary[]>('/api/inv/stock').then(setRows).catch(e => setError(e.message)); }, []);

  const filtered = useMemo(() => rows.filter(r => {
    if (lowOnly && !r.lowStock) return false;
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return r.itemName.toLowerCase().includes(s) || (r.itemCode ?? '').toLowerCase().includes(s)
        || (r.category ?? '').toLowerCase().includes(s) || (r.brand ?? '').toLowerCase().includes(s);
  }), [rows, q, lowOnly]);

  return (
    <>
      <div className="toolbar">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input placeholder="Search item, code, brand…" value={q} onChange={e => setQ(e.target.value)}
                 style={{ padding: '9px 12px', border: '1px solid var(--line)', borderRadius: 8, minWidth: 220 }} />
          <label className="check" style={{ fontSize: 12.5 }}>
            <input type="checkbox" checked={lowOnly} onChange={e => setLowOnly(e.target.checked)} /> Low stock only
          </label>
        </div>
        <span className="chip">{filtered.length} items</span>
      </div>
      {error && <div className="error">{error}</div>}

      <div className="card">
        <table>
          <thead><tr><th>Code</th><th>Item</th><th>Category / Brand</th><th>Total stock</th><th>Reorder</th><th>Warehouses</th><th></th></tr></thead>
          <tbody>
            {filtered.map(r => (
              <Fragment key={r.itemId}>
                <tr>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.itemCode ?? '—'}</td>
                  <td><b>{r.itemName}</b></td>
                  <td>{[r.category, r.brand].filter(Boolean).join(' · ') || '—'}</td>
                  <td style={{ fontWeight: 700, color: r.lowStock ? 'var(--red)' : 'var(--text)' }}>
<<<<<<< HEAD
                    {qty}
                    {r.lowStock && <span className="badge b-red" style={{ marginLeft: 8 }}>LOW</span>}
                  </td>
                  <td>{r.reorderLevel ?? '—'}</td>
                  <td>
                    {r.byWarehouse.length === 0
                      ? <span className="muted">—</span>
                      : r.byWarehouse.map(w => (
                        <span key={w.warehouseId} className="chip" style={{ marginRight: 6 }}>
                          {w.warehouseName}: <b>{w.quantity}</b>
                        </span>
                      ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={details.itemName}
          subtitle={[details.itemCode, details.category, details.brand].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        >
          {/* Where the units actually sit — the point of the page. */}
          <div style={{ marginTop: 14 }}>
            <div className="tbar-label" style={{ marginBottom: 8 }}>Stock by store</div>
            {details.byWarehouse.length === 0 ? (
              <div className="muted" style={{ fontSize: 12.5 }}>No stock in any store.</div>
            ) : (
              <table className="dtable">
                <thead>
                  <tr><th>Store</th><th style={{ textAlign: 'right' }}>Quantity</th></tr>
                </thead>
                <tbody>
                  {details.byWarehouse.map(w => (
                    <tr key={w.warehouseId}>
                      <td>{w.warehouseName}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{w.quantity}</td>
                    </tr>
                  ))}
                  <tr>
                    <td style={{ fontWeight: 700 }}>Total</td>
                    <td style={{ textAlign: 'right', fontWeight: 800 }}>{details.totalQuantity}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </DetailsModal>
      )}
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
