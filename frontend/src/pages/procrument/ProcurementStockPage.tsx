import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { day, money } from '../../api/commercialTypes';
import { PROC_DASHBOARD_URL, ProcurementDashboardResponse } from '../../api/quoteTypes';
import { Item, SerialNumber, StockSummary, StockTransaction } from '../../api/invTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import { Pill, SecHead, Tabs } from './ui';

/**
 * Procurement's stock window — mounted at /procurement/stock.
 *
 * Deliberately READ-ONLY: procurement needs to see what is on the shelf before
 * quoting, but every add / issue / transfer stays in the Store module. The lists
 * are the `stock` and `stockHistory` halves of GET /api/proc/dashboard; the
 * details pop-up reads the item and its full history from /api/inv (GET only).
 */

const TXN_PILL: Record<string, string> = {
  OPENING: 'pill-soft', IN: 'pill-green', TRANSFER_IN: 'pill-green',
  OUT: 'pill-red', TRANSFER_OUT: 'pill-red', ADJUSTMENT: 'pill-amber',
};
const TXN_TYPES = ['OPENING', 'IN', 'OUT', 'ADJUSTMENT', 'TRANSFER_IN', 'TRANSFER_OUT'];
const txnLabel = (t: string) => { const s = t.replace(/_/g, ' ').toLowerCase(); return s[0].toUpperCase() + s.slice(1); };
const uniq = (vals: (string | null | undefined)[]) =>
  [...new Set(vals.map(v => v?.trim()).filter((v): v is string => !!v))].sort();

type View = 'details' | 'history';

export default function ProcurementStockPage() {
  const [data, setData] = useState<ProcurementDashboardResponse | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<View>('details');
  const [q, setQ] = useState('');
  const [hq, setHq] = useState('');
  const [categoryF, setCategoryF] = useState('');
  const [brandF, setBrandF] = useState('');
  const [levelF, setLevelF] = useState('');
  const [typeF, setTypeF] = useState('');
  const [whF, setWhF] = useState('');
  const [stockWhF, setStockWhF] = useState('');
  const [byF, setByF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [stockFiltersOpen, setStockFiltersOpen] = useState(false);
  const [historyFiltersOpen, setHistoryFiltersOpen] = useState(false);
  const [openItem, setOpenItem] = useState<StockSummary | null>(null);

  useEffect(() => {
    get<ProcurementDashboardResponse>(PROC_DASHBOARD_URL).then(setData).catch(e => setError(e.message));
  }, []);

  const stock = data?.stock ?? [];
  const history = data?.stockHistory ?? [];

  const categories = useMemo(() => uniq(stock.map(r => r.category)), [stock]);
  const brands = useMemo(() => uniq(stock.map(r => r.brand)), [stock]);
  const warehouses = useMemo(() => uniq(history.map(t => t.warehouse?.warehouseName)), [history]);

  const totals = useMemo(() => ({
    items: stock.length,
    units: stock.reduce((s, r) => s + (r.totalQuantity ?? 0), 0),
    low: stock.filter(r => r.lowStock).length,
    movements: history.length,
  }), [stock, history]);

  const shownStock = useMemo(() => {
    const n = q.trim().toLowerCase();
    return stock.filter(r => {
      if (categoryF && (r.category ?? '').trim() !== categoryF) return false;
      if (brandF && (r.brand ?? '').trim() !== brandF) return false;
      if (levelF === 'low' && !r.lowStock) return false;
      if (levelF === 'ok' && r.lowStock) return false;
      if (stockWhF && !r.byWarehouse.some(w => w.warehouseName === stockWhF && w.quantity > 0)) return false;
      return !n || [r.itemCode, r.itemName, r.category, r.brand].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [stock, q, categoryF, brandF, levelF, stockWhF]);

  const shownHistory = useMemo(() => {
    const n = hq.trim().toLowerCase();
    return history.filter(t => {
      if (typeF && t.txnType !== typeF) return false;
      if (whF && (t.warehouse?.warehouseName ?? '').trim() !== whF) return false;
      if (byF && (t.performedBy ?? '').trim() !== byF) return false;
      const d = (t.createdAt ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return !n || [t.txnNo, t.item?.name, t.item?.itemCode, t.warehouse?.warehouseName, t.reference, t.performedBy]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [history, hq, typeF, whF, byF, fromDate, toDate]);

  const stockFilters = [categoryF, brandF, levelF, stockWhF].filter(Boolean).length;
  const historyFilters = [typeF, whF, byF, fromDate, toDate].filter(Boolean).length;
  const stockWarehouses = useMemo(
    () => [...new Set(stock.flatMap(r => r.byWarehouse.map(w => w.warehouseName)).filter(Boolean))].sort(),
    [stock],
  );
  const people = useMemo(
    () => [...new Set(history.map(t => (t.performedBy ?? '').trim()).filter(Boolean))].sort(),
    [history],
  );

  const exportStock = () => exportCsv<StockSummary>('procurement-stock', [
    { header: 'Item Code', value: r => r.itemCode },
    { header: 'Item', value: r => r.itemName },
    { header: 'Category', value: r => r.category },
    { header: 'Brand', value: r => r.brand },
    { header: 'Warehouses', value: r => r.byWarehouse.map(w => `${w.warehouseName}: ${w.quantity}`).join('; ') },
    { header: 'Reorder Level', value: r => r.reorderLevel },
    { header: 'Quantity', value: r => r.totalQuantity },
    { header: 'Status', value: r => (r.lowStock ? 'Low' : 'OK') },
  ], shownStock);

  const exportHistory = () => exportCsv<StockTransaction>('procurement-stock-history', [
    { header: 'Txn No', value: t => t.txnNo },
    { header: 'Date', value: t => csvDateTime(t.createdAt) },
    { header: 'Type', value: t => txnLabel(t.txnType) },
    { header: 'Item Code', value: t => t.item?.itemCode },
    { header: 'Item', value: t => t.item?.name },
    { header: 'Warehouse', value: t => t.warehouse?.warehouseName },
    { header: 'Quantity', value: t => ((t.txnType === 'OUT' || t.txnType === 'TRANSFER_OUT') ? -Math.abs(t.quantity) : t.quantity) },
    { header: 'Balance After', value: t => t.balanceAfter },
    { header: 'Reference', value: t => t.reference },
    { header: 'Remarks', value: t => t.remarks },
    { header: 'By', value: t => t.performedBy },
  ], shownHistory);

  /* Clicking a history row opens the same pop-up for its item. */
  const openFromHistory = (t: StockTransaction) => {
    const s = stock.find(r => r.itemId === t.item?.id);
    if (s) setOpenItem(s);
    else if (t.item) setOpenItem({
      itemId: t.item.id, itemCode: t.item.itemCode, itemName: t.item.name, category: t.item.category,
      brand: t.item.brand, reorderLevel: t.item.reorderLevel, totalQuantity: 0, lowStock: false, byWarehouse: [],
    });
  };

  return (
    <>
      <SecHead><Pill cls="pill-soft">Read only</Pill></SecHead>

      {error && <div className="error">{error}</div>}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Stocked items</div>
          <div className="v">{totals.items}</div>
          <div className="s">Items with a stock position</div>
        </div>
        <div className="fig green">
          <div className="k">Total units</div>
          <div className="v">{totals.units.toLocaleString()}</div>
          <div className="s">Across every warehouse</div>
        </div>
        <div className={`fig ${totals.low ? 'red' : 'amber'}`}>
          <div className="k">Low stock</div>
          <div className="v">{totals.low}</div>
          <div className="s">At or under the reorder level</div>
        </div>
        <div className="fig">
          <div className="k">Recent movements</div>
          <div className="v">{totals.movements}</div>
          <div className="s">Latest stock transactions</div>
        </div>
      </div>

      <div className="seg-filter kc-switch" role="tablist" aria-label="Stock view">
        <button type="button" role="tab" aria-selected={view === 'details'} className={view === 'details' ? 'on' : ''} onClick={() => setView('details')}>Stock details</button>
        <button type="button" role="tab" aria-selected={view === 'history'} className={view === 'history' ? 'on' : ''} onClick={() => setView('history')}>Stock history</button>
      </div>

      {/* ---------- stock details ---------- */}
      {view === 'details' && (
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Stock details</h2>
              <p className="q-sub">
                {data ? (shownStock.length === stock.length ? `${stock.length} items` : `Showing ${shownStock.length} of ${stock.length}`) : 'Loading…'}
                {' · '}Double-click an item to see its details and history
              </p>
            </div>
            <div className="head-tools">
              <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
                placeholder="Search item, code, category or brand" aria-label="Search stock" />
              <button type="button" className="btn btn-export" onClick={exportStock} disabled={!shownStock.length}>Download Excel</button>
              <button type="button" className={`btn btn-ghost q-filter-btn${stockFiltersOpen || stockFilters ? ' on' : ''}`}
                onClick={() => setStockFiltersOpen(o => !o)} aria-expanded={stockFiltersOpen}>
                Filter{stockFilters > 0 && <span className="q-count">{stockFilters}</span>}
              </button>
            </div>
          </div>

          {stockFiltersOpen && <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="sf-cat">Category</label>
              <select id="sf-cat" className="tbar-select" value={categoryF} onChange={e => setCategoryF(e.target.value)}>
                <option value="">All categories</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="sf-brand">Brand</label>
              <select id="sf-brand" className="tbar-select" value={brandF} onChange={e => setBrandF(e.target.value)}>
                <option value="">All brands</option>
                {brands.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="sf-level">Stock level</label>
              <select id="sf-level" className="tbar-select" value={levelF} onChange={e => setLevelF(e.target.value)}>
                <option value="">All</option>
                <option value="low">Low stock</option>
                <option value="ok">OK</option>
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="sf-wh">Warehouse</label>
              <select id="sf-wh" className="tbar-select" value={stockWhF} onChange={e => setStockWhF(e.target.value)}>
                <option value="">All warehouses</option>
                {stockWarehouses.map(w => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" disabled={!stockFilters}
                onClick={() => { setCategoryF(''); setBrandF(''); setLevelF(''); setStockWhF(''); }}>Clear filters</button>
            </div>
          </div>}

          <div className="q-table">
            <table className="dtable">
              <thead><tr>
                <th>Item</th><th>Category</th><th>Brand</th><th>Warehouses</th>
                <th style={{ textAlign: 'right' }}>Reorder level</th><th style={{ textAlign: 'right' }}>Quantity</th><th>Status</th>
              </tr></thead>
              <tbody>
                {shownStock.map(r => (
                  <tr key={r.itemId} className="row-click" onDoubleClick={() => setOpenItem(r)}
                    title="Double-click to see details">
                    <td>
                      <b>{r.itemName}</b>
                      <div className="q-meta mono">{r.itemCode ?? '—'}</div>
                    </td>
                    <td>{r.category ?? '—'}</td>
                    <td>{r.brand ?? '—'}</td>
                    <td className="q-meta">
                      {r.byWarehouse.length ? r.byWarehouse.map(w => `${w.warehouseName}: ${w.quantity}`).join(' · ') : '—'}
                    </td>
                    <td className="q-amt">{r.reorderLevel ?? '—'}</td>
                    <td className={`q-amt${r.lowStock ? ' neg' : ''}`}>{r.totalQuantity.toLocaleString()}</td>
                    <td>{r.lowStock ? <Pill cls="pill-red">Low</Pill> : <Pill cls="pill-green">OK</Pill>}</td>
                  </tr>
                ))}
                {shownStock.length === 0 && (
                  <tr><td colSpan={7} className="empty">{data ? 'No stock matches the search or filters.' : 'Loading stock…'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------- stock history ---------- */}
      {view === 'history' && (
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Stock history</h2>
              <p className="q-sub">
                {data ? (shownHistory.length === history.length ? `${history.length} recent movements` : `Showing ${shownHistory.length} of ${history.length}`) : 'Loading…'}
                {' · '}Double-click a movement to open its item
              </p>
            </div>
            <div className="head-tools">
              <input type="search" className="q-search" value={hq} onChange={e => setHq(e.target.value)}
                placeholder="Search txn, item, warehouse or reference" aria-label="Search stock history" />
              <button type="button" className="btn btn-export" onClick={exportHistory} disabled={!shownHistory.length}>Download Excel</button>
              <button type="button" className={`btn btn-ghost q-filter-btn${historyFiltersOpen || historyFilters ? ' on' : ''}`}
                onClick={() => setHistoryFiltersOpen(o => !o)} aria-expanded={historyFiltersOpen}>
                Filter{historyFilters > 0 && <span className="q-count">{historyFilters}</span>}
              </button>
            </div>
          </div>

          {historyFiltersOpen && <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="hf-type">Type</label>
              <select id="hf-type" className="tbar-select" value={typeF} onChange={e => setTypeF(e.target.value)}>
                <option value="">All types</option>
                {TXN_TYPES.map(t => <option key={t} value={t}>{txnLabel(t)}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="hf-wh">Warehouse</label>
              <select id="hf-wh" className="tbar-select" value={whF} onChange={e => setWhF(e.target.value)}>
                <option value="">All warehouses</option>
                {warehouses.map(w => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="hf-by">Recorded by</label>
              <select id="hf-by" className="tbar-select" value={byF} onChange={e => setByF(e.target.value)}>
                <option value="">Everyone</option>
                {people.map(p2 => <option key={p2} value={p2}>{p2}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="hf-from">From</label>
              <input id="hf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="hf-to">To</label>
              <input id="hf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" disabled={!historyFilters}
                onClick={() => { setTypeF(''); setWhF(''); setByF(''); setFromDate(''); setToDate(''); }}>Clear filters</button>
            </div>
          </div>}

          <div className="q-table">
            <HistoryTable rows={shownHistory} onOpen={openFromHistory}
              empty={data ? 'No stock movements match the search or filters.' : 'Loading history…'} />
          </div>
        </div>
      )}

      {openItem && <StockItemDetails s={openItem} onClose={() => setOpenItem(null)} />}
    </>
  );
}

/* ---------- movement table, shared by the page and the pop-up ---------- */
function HistoryTable({ rows, empty, onOpen, showItem = true }: {
  rows: StockTransaction[]; empty: string; onOpen?: (t: StockTransaction) => void; showItem?: boolean;
}) {
  return (
    <table className="dtable">
      <thead><tr>
        <th>Txn</th><th>Date</th>{showItem && <th>Item</th>}<th>Warehouse</th><th>Type</th>
        <th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Balance</th>
        <th>Reference</th><th>By</th>
      </tr></thead>
      <tbody>
        {rows.map(t => {
          const out = t.txnType === 'OUT' || t.txnType === 'TRANSFER_OUT';
          return (
            <tr key={t.id} className={onOpen ? 'row-click' : undefined} onDoubleClick={onOpen ? () => onOpen(t) : undefined}>
              <td><span className="doc">{t.txnNo}</span></td>
              <td className="q-nowrap">{csvDateTime(t.createdAt) || '—'}</td>
              {showItem && (
                <td>
                  {t.item?.name ?? '—'}
                  <div className="q-meta mono">{t.item?.itemCode ?? ''}</div>
                </td>
              )}
              <td>{t.warehouse?.warehouseName ?? '—'}</td>
              <td><Pill cls={TXN_PILL[t.txnType] ?? 'pill-blue'}>{txnLabel(t.txnType)}</Pill></td>
              <td className={`q-amt ${out ? 'neg' : 'pos'}`}>{out ? '−' : '+'}{Math.abs(t.quantity)}</td>
              <td className="q-amt">{t.balanceAfter ?? '—'}</td>
              <td className="q-clip" title={t.remarks ?? undefined}>{t.reference || '—'}</td>
              <td>{t.performedBy ?? '—'}</td>
            </tr>
          );
        })}
        {rows.length === 0 && <tr><td colSpan={showItem ? 9 : 8} className="empty">{empty}</td></tr>}
      </tbody>
    </table>
  );
}

/* ---------- details pop-up: stock details + stock history ---------- */
const DETAIL_TABS = ['Stock details', 'Serials', 'Stock history'];
const SERIAL_PILL: Record<string, string> = {
  IN_STOCK: 'pill-green', OUT: 'pill-amber', SOLD: 'pill-soft', IN_SERVICE: 'pill-amber', RETURNED: 'pill-soft', SCRAPPED: 'pill-red',
};
const SOURCE_LABEL: Record<string, string> = { SUPPLIER: 'Supplier', CUSTOMER: 'Customer', THIRD_PARTY: 'Third party' };

function StockItemDetails({ s, onClose }: { s: StockSummary; onClose: () => void }) {
  const [tab, setTab] = useState(DETAIL_TABS[0]);
  const [item, setItem] = useState<Item | null>(null);
  const [txns, setTxns] = useState<StockTransaction[] | null>(null);
  const [serials, setSerials] = useState<SerialNumber[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setItem(null); setTxns(null); setSerials(null); setError('');
    get<SerialNumber[]>(`/api/inv/serials?itemId=${s.itemId}`).then(setSerials).catch(() => setSerials([]));
    get<Item>(`/api/inv/items/${s.itemId}`).then(setItem).catch(() => {});
    get<StockTransaction[]>(`/api/inv/transactions?itemId=${s.itemId}`).then(setTxns).catch(e => setError(e.message));
  }, [s.itemId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const warranty = item && (item.warrantyYears || item.warrantyMonths)
    ? [item.warrantyYears ? `${item.warrantyYears} yr` : '', item.warrantyMonths ? `${item.warrantyMonths} mo` : ''].filter(Boolean).join(' ')
    : '—';
  const moved = (txns ?? []).reduce((acc, t) => {
    if (t.txnType === 'IN' || t.txnType === 'OPENING' || t.txnType === 'TRANSFER_IN') acc.inQ += Math.abs(t.quantity);
    else if (t.txnType === 'OUT' || t.txnType === 'TRANSFER_OUT') acc.outQ += Math.abs(t.quantity);
    return acc;
  }, { inQ: 0, outQ: 0 });
  const margin = item?.costPrice != null && item?.sellingPrice != null && item.costPrice > 0
    ? `${(((item.sellingPrice - item.costPrice) / item.costPrice) * 100).toFixed(1)}%` : '—';
  const inStockSerials = (serials ?? []).filter(x => x.status === 'IN_STOCK').length;
  const sup = item?.supplier;
  const sticker = item?.stickerWidthMm && item?.stickerHeightMm
    ? `${item.stickerWidthMm} × ${item.stickerHeightMm} mm` : (item?.stickerSizeKey || '—');
  const counts: Record<string, string> = {
    'Stock details': DETAIL_TABS[0],
    Serials: serials ? `Serials (${serials.length})` : 'Serials',
    'Stock history': txns ? `Stock history (${txns.length})` : 'Stock history',
  };

  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel q-modal" role="dialog" aria-modal="true" aria-labelledby="st-title">
        <div className="q-modal-top">
          <div className="modal-head">
            <div>
              <h3 id="st-title">{s.itemName}</h3>
              <div className="q-meta">{[s.itemCode, s.category, s.brand].filter(Boolean).join(' · ') || '—'}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {s.lowStock ? <Pill cls="pill-red">Low stock</Pill> : <Pill cls="pill-green">OK</Pill>}
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
            </div>
          </div>
          <div className="q-modal-tabs">
            <Tabs tabs={DETAIL_TABS.map(t => counts[t])} active={counts[tab]}
              onChange={t => setTab(t.replace(/ \(\d+\)$/, ''))} />
          </div>
        </div>

        <div className="q-modal-body">
          {tab === 'Stock details' && (
            <>
              <div className="figs figs-4">
                <div className="fig">
                  <div className="k">On hand</div>
                  <div className={`v${s.lowStock ? ' st-low' : ''}`}>{s.totalQuantity.toLocaleString()}</div>
                  <div className="s">All warehouses</div>
                </div>
                <div className="fig amber">
                  <div className="k">Reorder level</div>
                  <div className="v">{s.reorderLevel ?? '—'}</div>
                  <div className="s">{s.lowStock ? 'At or below — reorder' : 'Above the level'}</div>
                </div>
                <div className="fig green">
                  <div className="k">Selling price</div>
                  <div className="v q-fig-money">{money(item?.sellingPrice)}</div>
                  <div className="s">Per unit</div>
                </div>
                <div className="fig">
                  <div className="k">Cost price</div>
                  <div className="v q-fig-money">{money(item?.costPrice)}</div>
                  <div className="s">Per unit</div>
                </div>
              </div>

              <div className="info-strip kc-info">
                <div><label>Item code</label><div className="val mono">{s.itemCode ?? '—'}</div></div>
                <div><label>Category</label><div className="val">{item?.categoryRef?.categoryName ?? s.category ?? '—'}</div></div>
                <div><label>Brand</label><div className="val">{item?.brandRef?.brandName ?? s.brand ?? '—'}</div></div>
                <div><label>Type</label><div className="val">{item?.typeRef?.typeName ?? '—'}</div></div>
                <div><label>Model no</label><div className="val">{item?.modelNo || '—'}</div></div>
                <div><label>Warranty</label><div className="val">{warranty}</div></div>
                <div><label>Item status</label><div className="val">{item?.status || '—'}</div></div>
                <div><label>Last movement</label><div className="val">{txns?.length ? day(txns[0].createdAt) : '—'}</div></div>
                <div><label>Product type</label><div className="val">{item?.productType || '—'}</div></div>
                <div><label>Office serial no</label><div className="val mono">{item?.officeSerialNo || '—'}</div></div>
                <div><label>IMEI</label><div className="val mono">{item?.emi || '—'}</div></div>
                <div><label>Invoice</label><div className="val">{item?.invoice || '—'}</div></div>
                <div><label>Margin</label><div className="val">{margin}</div></div>
                <div><label>Total received</label><div className="val">{txns ? moved.inQ.toLocaleString() : '—'}</div></div>
                <div><label>Total issued</label><div className="val">{txns ? moved.outQ.toLocaleString() : '—'}</div></div>
                <div><label>Serials in stock</label><div className="val">{serials ? `${inStockSerials} of ${serials.length}` : '—'}</div></div>
                <div><label>Barcode format</label><div className="val">{item?.barcodeFormat || '—'}</div></div>
                <div><label>Sticker size</label><div className="val">{sticker}</div></div>
                <div><label>Added to store</label><div className="val">{item?.createdAt ? day(item.createdAt) : '—'}</div></div>
                {item?.description && <div style={{ gridColumn: '1 / -1' }}><label>Description</label><div className="val kc-pre">{item.description}</div></div>}
              </div>

              <div className="section-title">Source &amp; supplier</div>
              <div className="info-strip kc-info">
                <div><label>Source</label><div className="val">{item?.sourceType ? SOURCE_LABEL[item.sourceType] ?? item.sourceType : '—'}</div></div>
                <div><label>{sup ? 'Supplier' : 'Source name'}</label><div className="val">{sup?.supplierName || item?.sourceName || '—'}</div></div>
                <div><label>Supplier code</label><div className="val mono">{sup?.supplierCode || '—'}</div></div>
                <div><label>Contact person</label><div className="val">{sup?.contactPerson || '—'}</div></div>
                <div><label>Phone</label><div className="val">{[sup?.phone, sup?.mobile].filter(Boolean).join(' / ') || '—'}</div></div>
                <div><label>Email</label><div className="val">{sup?.email || '—'}</div></div>
                {sup?.address && <div style={{ gridColumn: '1 / -1' }}><label>Address</label><div className="val kc-pre">{sup.address}</div></div>}
              </div>

              <div className="section-title">Quantity by warehouse</div>
              <div className="q-table">
                <table className="dtable">
                  <thead><tr><th>Warehouse</th><th style={{ textAlign: 'right' }}>Quantity</th><th style={{ width: '45%' }}>Share</th></tr></thead>
                  <tbody>
                    {s.byWarehouse.map(w => {
                      const pct = s.totalQuantity > 0 ? Math.round((w.quantity / s.totalQuantity) * 100) : 0;
                      return (
                        <tr key={w.warehouseId}>
                          <td><b>{w.warehouseName}</b></td>
                          <td className="q-amt">{w.quantity.toLocaleString()}</td>
                          <td>
                            <div className="st-bar"><span style={{ width: `${pct}%` }} /></div>
                            <div className="q-meta">{pct}%</div>
                          </td>
                        </tr>
                      );
                    })}
                    {s.byWarehouse.length === 0 && <tr><td colSpan={3} className="empty">Not held in any warehouse.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'Serials' && (
            <div className="q-table">
              <table className="dtable">
                <thead><tr>
                  <th>Serial no</th><th>Barcode</th><th>IMEI</th><th>Warehouse</th><th>Status</th>
                  <th>Warranty</th><th>Reference</th><th>Added</th>
                </tr></thead>
                <tbody>
                  {(serials ?? []).map(x => (
                    <tr key={x.id}>
                      <td className="mono"><b>{x.serialNo}</b></td>
                      <td className="mono">{x.barcode || '—'}</td>
                      <td className="mono">{x.imei || '—'}</td>
                      <td>{x.warehouse?.warehouseName ?? '—'}</td>
                      <td><Pill cls={SERIAL_PILL[x.status] ?? 'pill-soft'}>{txnLabel(x.status)}</Pill></td>
                      <td>{x.warrantyEndDate ? `${day(x.warrantyStartDate)} – ${day(x.warrantyEndDate)}` : '—'}</td>
                      <td>{x.reference || '—'}</td>
                      <td>{day(x.createdAt)}</td>
                    </tr>
                  ))}
                  {serials != null && serials.length === 0 && <tr><td colSpan={8} className="empty">No serial numbers recorded for this item.</td></tr>}
                  {serials == null && <tr><td colSpan={8} className="empty">Loading serials…</td></tr>}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'Stock history' && (
            <>
              {error && <div className="error">{error}</div>}
              <div className="q-table">
                <HistoryTable rows={txns ?? []} showItem={false}
                  empty={txns == null && !error ? 'Loading history…' : 'No stock movements recorded for this item.'} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
