<<<<<<< HEAD
import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { StockTransaction, Warehouse } from '../../api/invTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Movement log — every stock transaction, newest first.
 *
 * The figures across the top describe whatever the filters left, not the whole
 * log: filter to one store and they tell you what went in and out of THAT
 * store. A total that ignores the filters below it is worse than no total.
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
  { header: 'Remarks', value: t => t.remarks },
  { header: 'By', value: t => t.performedBy },
];

export default function InvMovementsPage() {
  const [rows, setRows] = useState<StockTransaction[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [warehouse, setWarehouse] = useState('');
  const [details, setDetails] = useState<StockTransaction | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<StockTransaction[]>('/api/inv/transactions').then(setRows).catch(e => setError(e.message));
    /* The store list is a convenience — never block the page on it. */
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  }, []);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(t => {
      if (type && t.txnType !== type) return false;
      if (warehouse && (t.warehouse?.warehouseName ?? '') !== warehouse) return false;
      if (!term) return true;
      return [t.txnNo, t.item?.name, t.item?.itemCode, t.warehouse?.warehouseName,
        t.reference, t.remarks, t.performedBy]
        .some(v => (v ?? '').toString().toLowerCase().includes(term));
    });
  }, [rows, q, type, warehouse]);

  /** Only the types and stores actually present, so no option returns nothing. */
  const types = useMemo(
    () => Array.from(new Set(rows.map(t => t.txnType).filter(Boolean))).sort(),
    [rows],
  );
  const storeNames = useMemo(
    () => Array.from(new Set(rows.map(t => t.warehouse?.warehouseName ?? '').filter(Boolean))).sort(),
    [rows],
  );

  /* Units on and off the shelf across whatever the filters left. */
  const flow = useMemo(() => {
    let inQty = 0;
    let outQty = 0;
    for (const t of visible) {
      const n = Math.abs(Number(t.quantity) || 0);
      if (isOutward(t.txnType)) outQty += n; else inQty += n;
    }
    return { inQty, outQty, net: inQty - outQty };
  }, [visible]);

  const filtersOn = !!q.trim() || !!type || !!warehouse;
  const clearFilters = () => { setQ(''); setType(''); setWarehouse(''); };

  const detailRows = (t: StockTransaction): DetailRow[] => [
    { label: 'Txn no', value: <span className="mono">{t.txnNo}</span> },
    {
      label: 'Movement',
      value: <span className={`state ${isOutward(t.txnType) ? 'wait' : 'ok'}`}>{txnLabel(t.txnType)}</span>,
    },
    { label: 'Date', value: csvDateTime(t.createdAt) || '—' },
    { label: 'Performed by', value: t.performedBy },
    { label: 'Item', value: t.item?.name },
    { label: 'Item code', value: <span className="mono">{t.item?.itemCode ?? '—'}</span> },
    { label: 'Warehouse', value: t.warehouse?.warehouseName },
    {
      label: 'Quantity',
      value: (
        <b style={{ color: isOutward(t.txnType) ? 'var(--red)' : 'var(--green)' }}>
          {isOutward(t.txnType) ? '−' : '+'}{Math.abs(t.quantity)}
        </b>
      ),
    },
    { label: 'Balance after', value: t.balanceAfter == null ? '—' : String(t.balanceAfter) },
    { label: 'Reference', value: t.reference, full: true },
    { label: 'Remarks', value: t.remarks, full: true },
  ];

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Movements</div>
          <div className="v">{visible.length}</div>
          <div className="s">of {rows.length} on the log</div>
        </div>
        <div className="fig green">
          <div className="k">Units in</div>
          <div className="v">{flow.inQty.toLocaleString()}</div>
          <div className="s">received, returned or adjusted up</div>
        </div>
        <div className="fig amber">
          <div className="k">Units out</div>
          <div className="v">{flow.outQty.toLocaleString()}</div>
          <div className="s">issued or transferred out</div>
        </div>
        <div className="fig">
          <div className="k">Net change</div>
          <div className="v">{flow.net > 0 ? `+${flow.net.toLocaleString()}` : flow.net.toLocaleString()}</div>
          <div className="s">across the filtered movements</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Movement log</h2>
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
            <label htmlFor="inv-move-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="inv-move-q"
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
            <label htmlFor="inv-move-type">Movement</label>
            <select
              id="inv-move-type"
              className="tbar-select"
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option value="">All movements ({rows.length})</option>
              {types.map(t => (
                <option key={t} value={t}>
                  {txnLabel(t)} ({rows.filter(r => r.txnType === t).length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-move-wh">Store</label>
            <select
              id="inv-move-wh"
              className="tbar-select"
              value={warehouse}
              onChange={e => setWarehouse(e.target.value)}
            >
              <option value="">All stores</option>
              {(storeNames.length ? storeNames : warehouses.map(w => w.warehouseName)).map(w => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
        </div>


        <table>
          <thead>
            <tr>
              <th>Txn No</th><th>Date</th><th>Movement</th><th>Item</th>
              <th>Store</th><th>Qty</th><th>Balance</th><th>By</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0 ? 'No stock movements yet.' : 'No movement matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(t => (
              <tr key={t.id} className="dbl" onDoubleClick={() => setDetails(t)}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{t.txnNo}</td>
                <td style={{ whiteSpace: 'nowrap', fontSize: 11 }}>{csvDateTime(t.createdAt) || '—'}</td>
                <td>
                  <span className={`state ${isOutward(t.txnType) ? 'wait' : 'ok'}`}>{txnLabel(t.txnType)}</span>
                </td>
                <td>
                  <b>{t.item?.name ?? '—'}</b>
                  {t.item?.itemCode && (
                    <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{t.item.itemCode}</div>
                  )}
                </td>
                <td>{t.warehouse?.warehouseName ?? '—'}</td>
                <td style={{ fontWeight: 700, color: isOutward(t.txnType) ? 'var(--red)' : 'var(--green)' }}>
                  {isOutward(t.txnType) ? '−' : '+'}{Math.abs(t.quantity)}
                </td>
                <td>{t.balanceAfter ?? '—'}</td>
                <td style={{ color: 'var(--muted)', fontSize: 11 }}>{t.performedBy || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={`Movement ${details.txnNo}`}
          subtitle={[details.item?.name, details.warehouse?.warehouseName].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        />
      )}
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
