import { useCallback, useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { WarehouseOption, formatOfficeSerial } from './StockPage';
import { SecHead, SearchBox, Pill } from '../procrument/ui';
<<<<<<< HEAD
import { IcDownload } from '../../components/icons';
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

// ===========================================================================
// TYPES
// One row per stock transaction. Mirrors whatever the backend's transaction
// log table looks like — adjust field names here if your entity differs,
// everything else in this file only depends on this shape.
// ===========================================================================
export interface StockTxn {
  id: number;
  txnNo: string | null;
  txnDate: string; // ISO timestamp
  itemId: number;
  itemName: string;
  itemCode: string | null;
  category: string | null;
  officeSerialNo: string | null;
  serial: string | null;
  warehouseId: number;
  warehouseName: string;
  txnType: 'IN' | 'OUT' | 'ADJUSTMENT' | 'TRANSFER_IN' | 'TRANSFER_OUT';
  quantity: number; // magnitude for IN/OUT/TRANSFER_*; signed delta for ADJUSTMENT
  balanceAfter: number | null;
  reference: string | null;
  remarks: string | null;
  performedBy: string | null;
}

function txnTypeLabel(t: StockTxn['txnType']): string {
  switch (t) {
    case 'TRANSFER_IN': return 'Transfer In';
    case 'TRANSFER_OUT': return 'Transfer Out';
    default: return t;
  }
}

// ===========================================================================
// NORMALIZATION
//
// Maps the real com.micron.backend.entity.StockTransaction JSON shape.
// Since there's no dedicated response DTO, the entity serializes with
// nested `item` and `warehouse` objects (from the @ManyToOne relations)
// rather than flat itemName/warehouseName strings — this pulls the fields
// the table needs out of that nested shape.
// ===========================================================================
type RawTxn = Record<string, any>;

function normalizeTxn(raw: RawTxn): StockTxn {
  const item = raw.item ?? {};
  const warehouse = raw.warehouse ?? {};

  return {
    id: Number(raw.id ?? 0),
    txnNo: raw.txnNo ?? null,
    txnDate: String(raw.createdAt ?? ''),
    itemId: Number(item.id ?? 0),
    itemName: String(item.name ?? ''),
    itemCode: item.itemCode ?? null,
    category: item.category ?? null,
    officeSerialNo: item.officeSerialNo ?? null,
    serial: item.serial ?? null,
    warehouseId: Number(warehouse.id ?? 0),
    warehouseName: String(warehouse.warehouseName ?? ''),
    txnType: (raw.txnType as StockTxn['txnType']) ?? 'ADJUSTMENT',
    quantity: Number(raw.quantity ?? 0),
    balanceAfter: raw.balanceAfter ?? null,
    reference: raw.reference ?? null,
    remarks: raw.remarks ?? null,
    performedBy: raw.performedBy ?? null,
  };
}

const PAGE_SIZE = 50;

type TypeFilter = 'ALL' | 'IN' | 'OUT' | 'ADJUSTMENT' | 'TRANSFER';

function signedQuantity(t: StockTxn): number {
  if (t.txnType === 'IN' || t.txnType === 'TRANSFER_IN') return Math.abs(t.quantity);
  if (t.txnType === 'OUT' || t.txnType === 'TRANSFER_OUT') return -Math.abs(t.quantity);
  return t.quantity; // ADJUSTMENT — trust whatever sign the backend sent
}

function formatQty(t: StockTxn): string {
  const q = signedQuantity(t);
  return q > 0 ? `+${q}` : String(q);
}

function qtyColor(t: StockTxn): string {
  const q = signedQuantity(t);
  if (q > 0) return 'var(--green)';
  if (q < 0) return 'var(--red)';
  return 'var(--amber)';
}

function typePillClass(t: StockTxn['txnType']): string {
  if (t === 'IN' || t === 'TRANSFER_IN') return 'pill-green';
  if (t === 'OUT' || t === 'TRANSFER_OUT') return 'pill-red';
  return 'pill-amber';
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

/** Client-side CSV export of whatever's currently loaded/filtered on screen. */
function downloadCsv(rows: StockTxn[]) {
  const headers = ['Txn No', 'Date', 'Item', 'Code', 'Warehouse', 'Type', 'Quantity', 'Balance After', 'Reference', 'Remarks', 'Performed By'];
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    headers.join(','),
    ...rows.map((t) => [
      t.txnNo ?? '',
      formatDateTime(t.txnDate),
      t.itemName,
      t.itemCode ?? '',
      t.warehouseName,
      t.txnType,
      formatQty(t),
      t.balanceAfter ?? '',
      t.reference ?? '',
      t.remarks ?? '',
      t.performedBy ?? '',
    ].map((v) => escape(String(v))).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `stock-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ===========================================================================
// PAGE
// ===========================================================================
export default function StockHistoryPage() {
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [rows, setRows] = useState<StockTxn[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState<number | null>(null);

  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [warehouseId, setWarehouseId] = useState<number | ''>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    get<WarehouseOption[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  }, []);

  const buildQuery = useCallback((pageNum: number) => {
    const params = new URLSearchParams();
    params.set('page', String(pageNum));
    params.set('size', String(PAGE_SIZE));
    if (q.trim()) params.set('q', q.trim());
    if (typeFilter !== 'ALL') params.set('txnType', typeFilter);
    if (warehouseId) params.set('warehouseId', String(warehouseId));
    if (dateFrom) params.set('from', dateFrom);
    if (dateTo) params.set('to', dateTo);
    return params.toString();
  }, [q, typeFilter, warehouseId, dateFrom, dateTo]);

  const load = useCallback((pageNum: number, append: boolean) => {
    setLoading(true);
    setError('');
    // Falls back to an unpaged array response so this still renders against
    // a simpler backend that hasn't added pagination/filtering yet.
    get<any>(`/api/inv/transactions?${buildQuery(pageNum)}`)
      .then((r) => {
        const rawContent: RawTxn[] = Array.isArray(r) ? r : (r.content ?? []);
        const last = Array.isArray(r) ? true : Boolean(r.last);
        const total = Array.isArray(r) ? r.length : (r.totalElements ?? rawContent.length);
        const content = rawContent.map(normalizeTxn);
        setRows((prev) => (append ? [...prev, ...content] : content));
        setHasMore(!last);
        setTotalCount(total);
        setPage(pageNum);
      })
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  // Filtering is applied client-side (see visibleRows above), so this only
  // needs to run once on mount — not on every filter change.
  useEffect(() => {
    load(0, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    const c = { IN: 0, OUT: 0, ADJUSTMENT: 0, TRANSFER: 0 };
    rows.forEach((r) => {
      if (r.txnType === 'TRANSFER_IN' || r.txnType === 'TRANSFER_OUT') c.TRANSFER += 1;
      else c[r.txnType] += 1;
    });
    return c;
  }, [rows]);

  // The backend's transaction endpoint (per its DTOs) doesn't appear to
  // support page/size/q/warehouseId/from/to yet — the params above are sent
  // in case it grows that support later, but filtering is also applied here
  // against whatever came back, so Search/Type/Warehouse/Date all work today
  // regardless of backend support.
  const visibleRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((t) => {
      if (typeFilter === 'TRANSFER' && t.txnType !== 'TRANSFER_IN' && t.txnType !== 'TRANSFER_OUT') return false;
      if (typeFilter !== 'ALL' && typeFilter !== 'TRANSFER' && t.txnType !== typeFilter) return false;
      if (warehouseId && t.warehouseId !== warehouseId) return false;
      const day = t.txnDate ? t.txnDate.slice(0, 10) : '';
      if (dateFrom && day && day < dateFrom) return false;
      if (dateTo && day && day > dateTo) return false;
      if (!term) return true;
      return [t.itemName, t.itemCode, t.serial, t.officeSerialNo, t.reference, t.txnNo]
        .some((v) => (v ?? '').toLowerCase().includes(term));
    });
  }, [rows, q, typeFilter, warehouseId, dateFrom, dateTo]);

  const clearFilters = () => {
    setQ(''); setTypeFilter('ALL'); setWarehouseId(''); setDateFrom(''); setDateTo('');
  };

  return (
    <div className="stock-history-page">
     
      {error && <div className="error">{error}</div>}

      <div className="panel" style={{ marginBottom: 12 }}>
        <div className="panel-body" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="field">
            <label>From</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="field">
            <label>To</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className="field">
            <label>Warehouse</label>
            <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">All warehouses</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
            </select>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={clearFilters}>Clear Filters</button>
<<<<<<< HEAD
            <button type="button" className="btn btn-export" onClick={() => downloadCsv(visibleRows)} disabled={!visibleRows.length}>
              <IcDownload width={16} height={16} /> Download Excel
=======
            <button type="button" className="btn-secondary" onClick={() => downloadCsv(visibleRows)} disabled={!visibleRows.length}>
              Export CSV
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </button>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div className="seg-filter">
            <button type="button" className={typeFilter === 'ALL' ? 'on' : ''} onClick={() => setTypeFilter('ALL')}>
              All {totalCount !== null ? `(${totalCount})` : ''}
            </button>
            <button type="button" className={typeFilter === 'IN' ? 'on' : ''} onClick={() => setTypeFilter('IN')}>IN ({counts.IN})</button>
            <button type="button" className={typeFilter === 'OUT' ? 'on' : ''} onClick={() => setTypeFilter('OUT')}>OUT ({counts.OUT})</button>
            <button type="button" className={typeFilter === 'TRANSFER' ? 'on' : ''} onClick={() => setTypeFilter('TRANSFER')}>Transfer ({counts.TRANSFER})</button>
            <button type="button" className={typeFilter === 'ADJUSTMENT' ? 'on' : ''} onClick={() => setTypeFilter('ADJUSTMENT')}>Adjust ({counts.ADJUSTMENT})</button>
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Search..." />
        </div>

        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Txn No</th>
                <th>Date</th>
                <th>Item</th>
                <th>Warehouse</th>
                <th>Type</th>
                <th style={{ textAlign: 'right' }}>Quantity</th>
                <th style={{ textAlign: 'right' }}>Balance</th>
                <th>Reference</th>
                <th>Remarks</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((t) => (
                <tr key={t.id}>
                  <td className="doc">{t.txnNo ?? '—'}</td>
                  <td className="muted">{formatDateTime(t.txnDate)}</td>
                  <td>
                    <b>{t.itemName}</b>
                    {(t.itemCode || t.officeSerialNo || t.serial) && (
                      <div className="muted" style={{ fontSize: 12 }}>
                        {[t.itemCode, t.serial, t.officeSerialNo ? formatOfficeSerial(t.officeSerialNo) : null]
                          .filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </td>
                  <td>{t.warehouseName}</td>
                  <td><Pill cls={typePillClass(t.txnType)}>{txnTypeLabel(t.txnType)}</Pill></td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: qtyColor(t) }}>{formatQty(t)}</td>
                  <td style={{ textAlign: 'right' }}>{t.balanceAfter ?? '—'}</td>
                  <td className="doc">{t.reference ?? '—'}</td>
                  <td>{t.remarks ?? '—'}</td>
                  <td>{t.performedBy ?? '—'}</td>
                </tr>
              ))}
              {!loading && visibleRows.length === 0 && (
                <tr><td colSpan={10} className="empty">No stock movements match these filters.</td></tr>
              )}
            </tbody>
          </table>

          {loading && <div className="muted" style={{ padding: 12, textAlign: 'center' }}>Loading…</div>}

          {hasMore && !loading && (
            <div style={{ textAlign: 'center', padding: 12 }}>
              <button type="button" className="btn-secondary" onClick={() => load(page + 1, true)}>
                Load More
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}