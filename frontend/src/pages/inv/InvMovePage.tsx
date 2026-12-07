<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api/client';
import { Item, StockTransaction, Warehouse, SerialEntry, nn } from '../../api/invTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Stock Movements — record a movement, and see the ones just recorded.
 *
 * The form alone gave no confirmation beyond a one-line notice, so the log
 * below it is part of the page: post a movement and it appears at the top,
 * which is how you check you posted the right thing.
 */

type Mode = 'IN' | 'OUT' | 'ADJUSTMENT' | 'TRANSFER';

const MODES: { key: Mode; label: string }[] = [
  { key: 'IN', label: 'Goods In — receive stock' },
  { key: 'OUT', label: 'Goods Out — issue stock' },
  { key: 'ADJUSTMENT', label: 'Stock adjustment' },
  { key: 'TRANSFER', label: 'Warehouse transfer' },
];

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

=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post } from '../../api/client';
import { Item, Warehouse, SerialEntry, nn } from '../../api/invTypes';

type Mode = 'IN' | 'OUT' | 'ADJUSTMENT' | 'TRANSFER';

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export default function InvMovePage() {
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [mode, setMode] = useState<Mode>('IN');
  const [itemId, setItemId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [toWarehouseId, setToWarehouseId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [serials, setSerials] = useState<SerialEntry[]>([]);
  const [warrantyStart, setWarrantyStart] = useState('');
  const [warrantyEnd, setWarrantyEnd] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

<<<<<<< HEAD
  /* the log below the form */
  const [moves, setMoves] = useState<StockTransaction[]>([]);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [whFilter, setWhFilter] = useState('');
  const [details, setDetails] = useState<StockTransaction | null>(null);

  const loadMoves = () =>
    get<StockTransaction[]>('/api/inv/transactions').then(setMoves).catch(() => {});

  useEffect(() => {
    get<Item[]>('/api/inv/items').then(setItems).catch(e => setError(e.message));
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
    loadMoves();
  }, []);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return moves.filter(t => {
      if (typeFilter && t.txnType !== typeFilter) return false;
      if (whFilter && (t.warehouse?.warehouseName ?? '') !== whFilter) return false;
      if (!term) return true;
      return [t.txnNo, t.item?.name, t.item?.itemCode, t.warehouse?.warehouseName,
        t.reference, t.remarks, t.performedBy]
        .some(v => (v ?? '').toString().toLowerCase().includes(term));
    });
  }, [moves, q, typeFilter, whFilter]);

  /** Only what is actually in the log, so no option returns nothing. */
  const txnTypes = useMemo(
    () => Array.from(new Set(moves.map(t => t.txnType).filter(Boolean))).sort(),
    [moves],
  );
  const storeNames = useMemo(
    () => Array.from(new Set(moves.map(t => t.warehouse?.warehouseName ?? '').filter(Boolean))).sort(),
    [moves],
  );

  const logFiltersOn = !!q.trim() || !!typeFilter || !!whFilter;
  const clearLogFilters = () => { setQ(''); setTypeFilter(''); setWhFilter(''); };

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

=======
  useEffect(() => {
    get<Item[]>('/api/inv/items').then(setItems).catch(e => setError(e.message));
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  }, []);

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const reset = () => {
    setItemId(''); setWarehouseId(''); setToWarehouseId(''); setQuantity('');
    setReference(''); setRemarks(''); setSerials([]); setWarrantyStart(''); setWarrantyEnd('');
  };

  const setSerial = (i: number, k: keyof SerialEntry, v: string) =>
    setSerials(s => s.map((e, idx) => idx === i ? { ...e, [k]: v } : e));
  const addSerial = () => setSerials(s => [...s, { serialNo: '', imei: '' }]);
  const removeSerial = (i: number) => setSerials(s => s.filter((_, idx) => idx !== i));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      if (mode === 'TRANSFER') {
        await post('/api/inv/transfer', {
          itemId: Number(itemId), fromWarehouseId: Number(warehouseId),
          toWarehouseId: Number(toWarehouseId), quantity: Number(quantity),
          remarks, serialNos: serials.filter(s => s.serialNo.trim()).map(s => s.serialNo.trim())
        });
        setNotice('Transfer completed.');
      } else {
        const cleanSerials = serials.filter(s => s.serialNo.trim());
        await post('/api/inv/transactions', {
          itemId: Number(itemId), warehouseId: Number(warehouseId),
          txnType: mode, quantity: Number(quantity), reference, remarks,
          serials: cleanSerials.length ? cleanSerials : null,
          warrantyStartDate: nn(warrantyStart), warrantyEndDate: nn(warrantyEnd)
        });
        setNotice(`Stock ${mode === 'IN' ? 'received' : mode === 'OUT' ? 'issued' : 'adjusted'} — ${quantity} unit(s).`);
      }
      reset();
<<<<<<< HEAD
      loadMoves();
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    } catch (err) { setError(err instanceof Error ? err.message : 'Movement failed'); }
  };

  const showSerials = mode === 'IN' || mode === 'OUT' || mode === 'TRANSFER';

  return (
    <>
<<<<<<< HEAD
=======
      <div className="toolbar">
        <div className="seg" style={{ flexWrap: 'wrap' }}>
          {(['IN', 'OUT', 'ADJUSTMENT', 'TRANSFER'] as Mode[]).map(m => (
            <button key={m} type="button" className={mode === m ? 'on-yes' : ''}
                    onClick={() => { setMode(m); setError(''); setNotice(''); }}>
              {m === 'IN' ? 'Goods In' : m === 'OUT' ? 'Goods Out' : m === 'ADJUSTMENT' ? 'Adjustment' : 'Transfer'}
            </button>
          ))}
        </div>
      </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <form className="card" onSubmit={submit}>
        <div className="card-head">
<<<<<<< HEAD
          <h2>Record a stock movement</h2>
          <div className="head-tools">
            <select
              className="tbar-select"
              aria-label="Movement type"
              value={mode}
              onChange={e => { setMode(e.target.value as Mode); setError(''); setNotice(''); }}
            >
              {MODES.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
            </select>
          </div>
        </div>
        <div className="grid-2" style={{ padding: '16px 20px' }}>
=======
          <h2>{mode === 'IN' ? 'Goods In — receive stock' : mode === 'OUT' ? 'Goods Out — issue stock'
               : mode === 'ADJUSTMENT' ? 'Stock adjustment' : 'Warehouse transfer'}</h2>
        </div>
        <div className="grid-2" style={{ padding: '0 20px 16px' }}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <div className="f-input"><label>Item *</label>
            <select required value={itemId} onChange={e => setItemId(e.target.value)}>
              <option value="">— select item —</option>
              {items.map(i => <option key={i.id} value={i.id}>{i.itemCode} · {i.name}</option>)}
            </select></div>
          <div className="f-input"><label>{mode === 'TRANSFER' ? 'From warehouse *' : 'Warehouse *'}</label>
            <select required value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
              <option value="">— select warehouse —</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
            </select></div>
          {mode === 'TRANSFER' && (
            <div className="f-input"><label>To warehouse *</label>
              <select required value={toWarehouseId} onChange={e => setToWarehouseId(e.target.value)}>
                <option value="">— select warehouse —</option>
                {warehouses.filter(w => String(w.id) !== warehouseId).map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select></div>
          )}
          <div className="f-input"><label>Quantity * {mode === 'ADJUSTMENT' && <span style={{ color: 'var(--muted)' }}>(use −5 to reduce)</span>}</label>
            <input required type="number" value={quantity} onChange={e => setQuantity(e.target.value)} /></div>
          {mode !== 'TRANSFER' && (
            <div className="f-input"><label>Reference</label>
              <input value={reference} onChange={e => setReference(e.target.value)} placeholder="GRN no, invoice, count sheet…" /></div>
          )}
          <div className="f-input full"><label>Remarks</label>
            <input value={remarks} onChange={e => setRemarks(e.target.value)} /></div>
          {mode === 'IN' && (
            <>
              <div className="f-input"><label>Warranty start (for serials)</label>
                <input type="date" value={warrantyStart} onChange={e => setWarrantyStart(e.target.value)} /></div>
              <div className="f-input"><label>Warranty end (for serials)</label>
                <input type="date" value={warrantyEnd} onChange={e => setWarrantyEnd(e.target.value)} /></div>
            </>
          )}
        </div>

        {showSerials && (
          <div className="form-section" style={{ padding: '0 20px 12px' }}>
            <div className="form-section-title" style={{ marginBottom: 10 }}>
              Serial numbers {mode === 'IN' ? '(register received units)' : mode === 'OUT' ? '(units leaving stock)' : '(units to move)'} — optional
            </div>
            {serials.map((s, i) => (
<<<<<<< HEAD
              <div key={i} className="serial-row">
                <input placeholder="Serial no" value={s.serialNo}
                       onChange={e => setSerial(i, 'serialNo', e.target.value)} />
                {mode === 'IN' && (
                  <input placeholder="IMEI (optional)" value={s.imei}
                         onChange={e => setSerial(i, 'imei', e.target.value)} />
                )}
                <button type="button" className="ph-del" onClick={() => removeSerial(i)}
                        aria-label="Remove serial">✕</button>
=======
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                <input placeholder="Serial no" value={s.serialNo} onChange={e => setSerial(i, 'serialNo', e.target.value)}
                       style={{ flex: '1 1 160px', padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 6 }} />
                {mode === 'IN' && <input placeholder="IMEI (optional)" value={s.imei} onChange={e => setSerial(i, 'imei', e.target.value)}
                       style={{ flex: '1 1 140px', padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 6 }} />}
                <button type="button" className="btn btn-danger" style={{ padding: '6px 10px' }} onClick={() => removeSerial(i)}>✕</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              </div>
            ))}
            <button type="button" className="btn btn-ghost" onClick={addSerial}>＋ Add serial</button>
            {(mode === 'OUT' || mode === 'TRANSFER') && serials.length > 0 &&
              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 6 }}>These serials must currently be in stock in the source warehouse.</div>}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
          <button className="btn btn-primary">
            {mode === 'IN' ? 'Receive stock' : mode === 'OUT' ? 'Issue stock' : mode === 'ADJUSTMENT' ? 'Post adjustment' : 'Transfer stock'}
          </button>
        </div>
      </form>
<<<<<<< HEAD

      {/* ---- what has been posted ---- */}
      <div className="card">
        <div className="card-head">
          <h2>Movements</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearLogFilters} disabled={!logFiltersOn}>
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
            <select id="mv-type" className="tbar-select"
                    value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              <option value="">All movements ({moves.length})</option>
              {txnTypes.map(t => (
                <option key={t} value={t}>
                  {txnLabel(t)} ({moves.filter(m => m.txnType === t).length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="mv-wh">Store</label>
            <select id="mv-wh" className="tbar-select"
                    value={whFilter} onChange={e => setWhFilter(e.target.value)}>
              <option value="">All stores</option>
              {storeNames.map(w => <option key={w} value={w}>{w}</option>)}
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
                  {moves.length === 0 ? 'Nothing posted yet.' : 'No movement matches these filters.'}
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
