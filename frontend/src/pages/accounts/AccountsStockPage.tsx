import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { Warehouse } from '../../api/invTypes';
import { AccountsStockRow, ACCOUNTS_STOCK_CSV, StockTransaction } from '../../api/accountsTypes';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcBox, IcLayers, IcValue, IcWarning, IcSearch, IcDownload } from '../../components/icons';
import type { CsvColumn } from '../../lib/csv';

/**
 * Accounts > Stock Details.
 *
 * Two tabs over the same read-only data, matching what the Store keeper sees
 * across its Stock and Stock History pages:
 *
 *   Stock list     — the company's stock on hand, filtered by item / store /
 *                    date added / quantity, with a details pop-up per row.
 *   Stock history  — the whole movement log, filtered by item / store /
 *                    movement type / movement date.
 *
 * Both tabs search, both export exactly what is on screen as CSV. Accounts
 * never writes stock, so there is deliberately no Add / Edit / Delete control
 * anywhere here.
 */

type StockTab = 'LIST' | 'HISTORY';

const TXN_TYPES: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All movements' },
  { key: 'IN', label: 'Stock in' },
  { key: 'OUT', label: 'Stock out' },
  { key: 'ADJUSTMENT', label: 'Adjustment' },
  { key: 'TRANSFER', label: 'Transfer' },
];

const txnLabel = (t: string) => t.replace(/_/g, ' ').toLowerCase();

/** Signed so the column reads as a change, not a bare magnitude. */
const signedQty = (t: StockTransaction): number => {
  const q = Number(t.quantity) || 0;
  if (t.txnType === 'OUT' || t.txnType === 'TRANSFER_OUT') return -Math.abs(q);
  if (t.txnType === 'ADJUSTMENT') return q;
  return Math.abs(q);
};

const HISTORY_CSV: CsvColumn<StockTransaction>[] = [
  { header: 'Txn No', value: t => t.txnNo ?? '' },
  { header: 'Date', value: t => csvDateTime(t.createdAt) },
  { header: 'Item Code', value: t => t.item?.itemCode ?? '' },
  { header: 'Item', value: t => t.item?.name ?? '' },
  { header: 'Category', value: t => t.item?.category ?? '' },
  { header: 'Store', value: t => t.warehouse?.warehouseName ?? '' },
  { header: 'Type', value: t => t.txnType },
  { header: 'Quantity', value: t => signedQty(t) },
  { header: 'Balance After', value: t => t.balanceAfter ?? '' },
  { header: 'Reference', value: t => t.reference ?? '' },
  { header: 'Remarks', value: t => t.remarks ?? '' },
  { header: 'By', value: t => t.performedBy ?? '' },
];

/* ---- money ---------------------------------------------------------------
 * LKR with two decimals; a missing price is an em dash, never NaN. */
const money = (v: number | null | undefined): string => {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  return `LKR ${Number(v).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function AccountsStockPage() {
  const [tab, setTab] = useState<StockTab>('LIST');
  const [rows, setRows] = useState<AccountsStockRow[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  /* filters — everything except "By item" is sent to the backend */
  const [q, setQ] = useState('');
  const [itemName, setItemName] = useState('');      // client-side
  const [warehouseId, setWarehouseId] = useState<number | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [minQty, setMinQty] = useState('');
  const [maxQty, setMaxQty] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<AccountsStockRow | null>(null);

  useEffect(() => {
    get<Warehouse[]>('/api/accounts/warehouses')
      .then(setWarehouses)
      .catch(() => { /* the store dropdown is a convenience — never block the page on it */ });
  }, []);

  /* One debounced fetch for every server-side filter, so typing in the search
     box or nudging a quantity does not fire a request per keystroke. */
  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (warehouseId) params.set('warehouseId', String(warehouseId));
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (minQty.trim()) params.set('minQty', minQty.trim());
    if (maxQty.trim()) params.set('maxQty', maxQty.trim());
    if (lowOnly) params.set('lowOnly', 'true');

    const qs = params.toString();
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      get<AccountsStockRow[]>(`/api/accounts/stock${qs ? `?${qs}` : ''}`)
        .then(r => { if (!cancelled) setRows(r ?? []); })
        .catch(e => { if (!cancelled) setError((e as Error).message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 250);

    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [q, warehouseId, from, to, minQty, maxQty, lowOnly]);

  /* "By item" narrows what came back, so the dropdown always lists the item
     names that actually exist under the current server-side filters. */
  const itemNames = useMemo(
    () => Array.from(new Set(rows.map(r => r.itemName).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  const visibleRows = useMemo(
    () => (itemName ? rows.filter(r => r.itemName === itemName) : rows),
    [rows, itemName]
  );

  const totals = useMemo(() => {
    let units = 0;
    let value = 0;
    let low = 0;
    for (const r of visibleRows) {
      units += Number(r.quantity) || 0;
      value += Number(r.stockValue) || 0;
      if (r.lowStock) low += 1;
    }
    return { products: visibleRows.length, units, value, low };
  }, [visibleRows]);

  const clearFilters = () => {
    setQ(''); setItemName(''); setWarehouseId('');
    setFrom(''); setTo(''); setMinQty(''); setMaxQty(''); setLowOnly(false);
  };

  const doExport = () => exportCsv('accounts-stock', ACCOUNTS_STOCK_CSV, visibleRows);

  const detailRows = (r: AccountsStockRow): DetailRow[] => [
    { label: 'Item code', value: <span className="mono">{r.itemCode ?? '—'}</span> },
    { label: 'Item', value: r.itemName },
    { label: 'Brand', value: r.brand },
    { label: 'Category', value: r.category },
    { label: 'Product type', value: r.productType },
    { label: 'Model no', value: r.modelNo },
    { label: 'Serial', value: r.serial },
    { label: 'Store', value: r.warehouseName },
    { label: 'Quantity', value: <span className={`lg-avail ${r.lowStock ? 'low' : 'ok'}`}>{r.quantity}</span> },
    { label: 'Reorder level', value: r.reorderLevel ?? '—' },
    { label: 'Low stock', value: r.lowStock ? 'Yes — at or below the reorder level' : 'No' },
    { label: 'Cost price', value: money(r.costPrice) },
    { label: 'Selling price', value: money(r.sellingPrice) },
    { label: 'Stock value', value: money(r.stockValue) },
    { label: 'Supplier', value: r.supplierName },
    { label: 'Created', value: csvDate(r.createdAt) || '—' },
    { label: 'Last updated', value: csvDateTime(r.updatedAt) || '—' },
    { label: 'Description', value: r.description, full: true },
  ];

  return (
    <>
      <div className="seg-filter" style={{ marginBottom: 16 }}>
        <button type="button" className={tab === 'LIST' ? 'on' : ''} onClick={() => setTab('LIST')}>
          Stock list
        </button>
        <button type="button" className={tab === 'HISTORY' ? 'on' : ''} onClick={() => setTab('HISTORY')}>
          Stock history
        </button>
      </div>

      {tab === 'HISTORY' && <StockHistory warehouses={warehouses} />}

      {tab === 'LIST' && (
      <>
      <div className="kpi-row">
        <div className="kpi-tile">
          <div className="top">
            <div><div className="lbl">Products</div><div className="val">{totals.products}</div></div>
            <div className="ico"><IcBox /></div>
          </div>
        </div>
        <div className="kpi-tile">
          <div className="top">
            <div><div className="lbl">Total Quantity</div><div className="val">{totals.units.toLocaleString()}</div></div>
            <div className="ico"><IcLayers /></div>
          </div>
        </div>
        <div className="kpi-tile">
          <div className="top">
            <div><div className="lbl">Stock Value</div><div className="val" style={{ fontSize: 22 }}>{money(totals.value)}</div></div>
            <div className="ico"><IcValue /></div>
          </div>
        </div>
        <div className="kpi-tile">
          <div className="top">
            <div><div className="lbl">At / Below Reorder</div><div className="val">{totals.low}</div></div>
            <div className="ico"><IcWarning /></div>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="panel">
        <div className="panel-head">
          <h2>Stock on hand</h2>
        </div>

        <div className="panel-body">
          <div className="tbar">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} className="grow">
              <span className="tbar-label">Search</span>
              <div className="searchbox">
                <span className="ico"><IcSearch /></span>
                <input
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  placeholder="Search item code, name, brand, category, model, serial or type…"
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">By item</span>
              <select value={itemName} onChange={e => setItemName(e.target.value)}>
                <option value="">All items</option>
                {itemNames.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">By store</span>
              <select
                value={warehouseId}
                onChange={e => setWarehouseId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">All stores</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Item added from</span>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Item added to</span>
              <input type="date" value={to} onChange={e => setTo(e.target.value)} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Qty from</span>
              <input
                type="number" min={0} value={minQty} placeholder="0"
                onChange={e => setMinQty(e.target.value)} style={{ width: 90 }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Qty to</span>
              <input
                type="number" min={0} value={maxQty} placeholder="Any"
                onChange={e => setMaxQty(e.target.value)} style={{ width: 90 }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Low stock</span>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600 }}>
                <input type="checkbox" checked={lowOnly} onChange={e => setLowOnly(e.target.checked)} />
                Low stock only
              </label>
            </div>

            <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear filters</button>
            <button
              type="button" className="btn btn-export"
              onClick={doExport} disabled={visibleRows.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>

          <div className="dbl-hint" style={{ padding: '10px 0 0' }}>
            Double-click a row to see full details.
          </div>
        </div>

        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Item Code</th>
                <th>Item</th>
                <th>Category</th>
                <th>Store</th>
                <th style={{ textAlign: 'right' }}>Quantity</th>
                <th style={{ textAlign: 'right' }}>Reorder</th>
                <th style={{ textAlign: 'right' }}>Cost</th>
                <th style={{ textAlign: 'right' }}>Value</th>
                <th>Supplier</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={10} style={{ color: 'var(--muted)' }}>Loading…</td></tr>}
              {!loading && visibleRows.length === 0 && (
                <tr><td colSpan={10} className="empty">
                  {rows.length === 0 ? 'No stock to show.' : 'Nothing matches these filters.'}
                </td></tr>
              )}
              {!loading && visibleRows.map(r => (
                <tr key={r.stockId} className="dbl" onDoubleClick={() => setDetails(r)}>
                  <td className="mono">{r.itemCode ?? '—'}</td>
                  <td>
                    <b>{r.itemName}</b>
                    {(r.brand || r.modelNo) && (
                      <div className="muted" style={{ fontSize: 11 }}>
                        {[r.brand, r.modelNo].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </td>
                  <td>{r.category ?? '—'}</td>
                  <td>{r.warehouseName}</td>
                  <td style={{ textAlign: 'right' }}>
                    <span className={'lg-avail ' + (r.lowStock ? 'low' : 'ok')}>{r.quantity}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>{r.reorderLevel ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>{money(r.costPrice)}</td>
                  <td style={{ textAlign: 'right' }}>{money(r.stockValue)}</td>
                  <td>{r.supplierName ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button" className="btn btn-ghost btn-sm"
                      onClick={e => { e.stopPropagation(); setDetails(r); }}
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

      {details && (
        <DetailsModal
          title={details.itemName}
          subtitle={[details.itemCode, details.warehouseName, details.category].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        >
          <RecentMovements itemId={details.itemId} />
        </DetailsModal>
      )}
    </>
  );
}

/* ===========================================================================
 * STOCK HISTORY
 * The whole movement log — the Store keeper's Stock History page, read-only.
 * Filters are sent to the server; the export writes what came back.
 * ========================================================================= */
function StockHistory({ warehouses }: { warehouses: Warehouse[] }) {
  const [txns, setTxns] = useState<StockTransaction[]>([]);
  const [q, setQ] = useState('');
  const [warehouseId, setWarehouseId] = useState<number | ''>('');
  const [type, setType] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  /* Debounced like the stock list, so typing does not fire a request per key. */
  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (warehouseId) params.set('warehouseId', String(warehouseId));
    if (type !== 'ALL') params.set('type', type);
    if (from) params.set('from', from);
    if (to) params.set('to', to);

    const qs = params.toString();
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      get<StockTransaction[]>(`/api/accounts/stock/history${qs ? `?${qs}` : ''}`)
        .then(r => { if (!cancelled) setTxns(r ?? []); })
        .catch(e => { if (!cancelled) setError((e as Error).message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 250);

    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [q, warehouseId, type, from, to]);

  const totals = useMemo(() => {
    let inQty = 0;
    let outQty = 0;
    for (const t of txns) {
      const d = signedQty(t);
      if (d >= 0) inQty += d; else outQty += -d;
    }
    return { moves: txns.length, inQty, outQty };
  }, [txns]);

  const filtersOn = !!q.trim() || warehouseId !== '' || type !== 'ALL' || !!from || !!to;
  const clearFilters = () => { setQ(''); setWarehouseId(''); setType('ALL'); setFrom(''); setTo(''); };

  return (
    <>
      <div className="kpi-row" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div className="kpi-tile">
          <div className="top">
            <div><div className="lbl">Movements</div><div className="val">{totals.moves}</div></div>
            <div className="ico"><IcLayers /></div>
          </div>
        </div>
        <div className="kpi-tile">
          <div className="top">
            <div>
              <div className="lbl">Units In</div>
              <div className="val" style={{ color: 'var(--green)' }}>{totals.inQty.toLocaleString()}</div>
            </div>
            <div className="ico"><IcBox /></div>
          </div>
        </div>
        <div className="kpi-tile">
          <div className="top">
            <div>
              <div className="lbl">Units Out</div>
              <div className="val" style={{ color: 'var(--red)' }}>{totals.outQty.toLocaleString()}</div>
            </div>
            <div className="ico"><IcWarning /></div>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="panel">
        <div className="panel-head">
          <h2>Stock history</h2>
        </div>

        <div className="panel-body">
          <div className="tbar">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} className="grow">
              <span className="tbar-label">Search</span>
              <div className="searchbox">
                <span className="ico"><IcSearch /></span>
                <input
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  placeholder="Search item, code, txn no, reference, remarks or who did it…"
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Movement</span>
              <select value={type} onChange={e => setType(e.target.value)}>
                {TXN_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">By store</span>
              <select
                value={warehouseId}
                onChange={e => setWarehouseId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">All stores</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Moved from</span>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Moved to</span>
              <input type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} />
            </div>

            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button" className="btn btn-export"
              onClick={() => exportCsv('accounts-stock-history', HISTORY_CSV, txns)}
              disabled={txns.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Txn No</th>
                <th>Date</th>
                <th>Item</th>
                <th>Store</th>
                <th>Type</th>
                <th style={{ textAlign: 'right' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>Balance</th>
                <th>Reference</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={9} style={{ color: 'var(--muted)' }}>Loading…</td></tr>}
              {!loading && txns.length === 0 && (
                <tr><td colSpan={9} className="empty">
                  {filtersOn ? 'No movements match these filters.' : 'No stock movements recorded yet.'}
                </td></tr>
              )}
              {!loading && txns.map(t => {
                const delta = signedQty(t);
                return (
                  <tr key={t.id}>
                    <td className="mono">{t.txnNo ?? '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{csvDateTime(t.createdAt) || '—'}</td>
                    <td>
                      <b>{t.item?.name ?? '—'}</b>
                      {t.item?.itemCode && (
                        <div className="muted mono" style={{ fontSize: 11 }}>{t.item.itemCode}</div>
                      )}
                    </td>
                    <td>{t.warehouse?.warehouseName ?? '—'}</td>
                    <td><span className="chip">{txnLabel(t.txnType)}</span></td>
                    <td style={{
                      textAlign: 'right', fontWeight: 700,
                      color: delta < 0 ? 'var(--red)' : 'var(--green)',
                    }}>
                      {delta > 0 ? `+${delta}` : delta}
                    </td>
                    <td style={{ textAlign: 'right' }}>{t.balanceAfter ?? '—'}</td>
                    <td>{t.reference ?? '—'}</td>
                    <td>{t.performedBy ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ===========================================================================
 * RECENT MOVEMENTS
 * The last movements of the item whose pop-up is open. Loaded when the pop-up
 * opens, read-only like the rest of the section.
 * ========================================================================= */
function RecentMovements({ itemId }: { itemId: number }) {
  const [txns, setTxns] = useState<StockTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    get<StockTransaction[]>(`/api/accounts/stock/${itemId}/history?limit=25`)
      .then(r => { if (!cancelled) setTxns(r ?? []); })
      .catch(e => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [itemId]);

  return (
    <div style={{ marginTop: 14 }}>
      <div className="tbar-label" style={{ marginBottom: 8 }}>Recent movements</div>

      {error && <div className="error">{error}</div>}
      {loading && <div className="muted" style={{ fontSize: 12.5 }}>Loading movements…</div>}

      {!loading && !error && (
        <div style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Txn No</th>
                <th>Date</th>
                <th>Type</th>
                <th style={{ textAlign: 'right' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>Balance</th>
                <th>Reference</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {txns.length === 0 && (
                <tr><td colSpan={7} className="empty">No movements recorded for this item.</td></tr>
              )}
              {txns.map(t => (
                <tr key={t.id}>
                  <td className="mono">{t.txnNo ?? '—'}</td>
                  <td>{csvDateTime(t.createdAt) || '—'}</td>
                  <td><span className="chip">{t.txnType.replace(/_/g, ' ')}</span></td>
                  <td style={{ textAlign: 'right' }}>{t.quantity}</td>
                  <td style={{ textAlign: 'right' }}>{t.balanceAfter ?? '—'}</td>
                  <td>{t.reference ?? '—'}</td>
                  <td>{t.performedBy ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
