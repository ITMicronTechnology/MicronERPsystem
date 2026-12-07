import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { get, post, put } from '../../api/client';
import { Item, Warehouse } from '../../api/invTypes';
import { StockTransfer, day } from '../../api/storeTypes';
<<<<<<< HEAD
import { SecHead, SubCard, Field, AddButton, Pill } from '../procrument/ui';
import { exportCsv, csvDateTime } from '../../lib/csv';
=======
import { SecHead, SubCard, Field, SearchBox, AddButton, Pill } from '../procrument/ui';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import { IcClose } from '../../components/icons';

const PILL: Record<string, string> = { PENDING: 'pill-amber', COMPLETED: 'pill-green', CANCELLED: 'pill-red' };

// ---------------------------------------------------------------------------
// Multi-item support
//
// A transfer can carry several stock lines (item + qty + per-line remarks)
// moving together between the same source/destination warehouse, instead of
// exactly one item. Until the shared `StockTransfer` type / backend response
// is updated to include an `items` array, we read it defensively via `any`
// and fall back to the old single-item shape so this still compiles against
// the current storeTypes.ts.
//
// >>> Backend / storeTypes.ts TODO <<<
//   - StockTransfer should expose: items: StockTransferLine[]
//   - StockTransferLine: { id?, item: Item, quantity, remarks? }
//   - POST /api/store/transfers should accept:
//       { fromWarehouseId, toWarehouseId, requestedBy, remarks,
//         items: [{ itemId, quantity, remarks }] }
// ---------------------------------------------------------------------------

interface StockTransferLine {
  id?: number;
  item?: Item;
  quantity: number;
  remarks?: string;
}

function linesOf(t: StockTransfer): StockTransferLine[] {
  const anyT = t as any;
  if (Array.isArray(anyT.items) && anyT.items.length) return anyT.items;
  if (anyT.item) return [{ item: anyT.item, quantity: anyT.quantity, remarks: anyT.remarks }];
  return [];
}

type LineDraft = { key: string; itemId: string; itemQuery: string; quantity: number; remarks: string };
let lineKeySeq = 0;
const newLine = (): LineDraft => ({ key: `l${++lineKeySeq}`, itemId: '', itemQuery: '', quantity: 1, remarks: '' });

// ---------------------------------------------------------------------------
// Item type-ahead: type to search the item catalog, matching items are
// suggested in a dropdown, click (or Enter) to pick one.
// ---------------------------------------------------------------------------
function ItemAutocomplete({
<<<<<<< HEAD
  items, query, hasSelection, onQueryChange, onSelect, placeholder, available, disabled,
=======
  items, query, hasSelection, onQueryChange, onSelect, placeholder,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}: {
  items: Item[];
  query: string;
  hasSelection: boolean;
  onQueryChange: (v: string) => void;
  onSelect: (item: Item) => void;
  placeholder?: string;
<<<<<<< HEAD
  /** itemId -> quantity the source warehouse can still give. */
  available?: Record<number, number>;
  disabled?: boolean;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const n = query.trim().toLowerCase();
    const pool = !n ? items : items.filter(it => it.name.toLowerCase().includes(n) || (it.itemCode ?? '').toLowerCase().includes(n));
    return pool.slice(0, 8);
  }, [items, query]);

  useEffect(() => { setHighlight(0); }, [query, open]);

  const pick = (it: Item) => { onSelect(it); setOpen(false); };

  return (
    <div
      ref={boxRef}
      className={`mi-ac ${hasSelection ? 'mi-ac-ok' : ''}`}
      onBlur={e => { if (!boxRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
    >
      <input
        className="mi-ac-input"
        value={query}
<<<<<<< HEAD
        disabled={disabled}
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        placeholder={placeholder ?? 'Type to search item…'}
        onFocus={() => setOpen(true)}
        onChange={e => { onQueryChange(e.target.value); setOpen(true); }}
        onKeyDown={e => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) { setOpen(true); return; }
          if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(h + 1, matches.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); if (matches[highlight]) pick(matches[highlight]); }
          else if (e.key === 'Escape') { setOpen(false); }
        }}
      />
      {hasSelection && <span className="mi-ac-check" title="Item selected">✓</span>}
      {open && (
        <div className="mi-ac-panel">
<<<<<<< HEAD
          {matches.length === 0 && <div className="mi-ac-empty">{items.length === 0 ? 'Nothing in stock in this warehouse' : 'No matching item'}</div>}
=======
          {matches.length === 0 && <div className="mi-ac-empty">No matching item</div>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          {matches.map((it, i) => (
            <div
              key={it.id}
              className={`mi-ac-row ${i === highlight ? 'mi-ac-row-hi' : ''}`}
              onMouseEnter={() => setHighlight(i)}
              onMouseDown={e => { e.preventDefault(); pick(it); }}
            >
              <span className="mi-ac-name">{it.name}</span>
<<<<<<< HEAD
              <span className="mi-ac-code">
                {it.itemCode ?? ''}{available ? `${it.itemCode ? ' · ' : ''}${available[it.id] ?? 0} available` : ''}
              </span>
=======
              {it.itemCode && <span className="mi-ac-code">{it.itemCode}</span>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scoped styling for the "Items" line-editor and the details modal.
// Self-contained so this component looks good regardless of what the
// surrounding app stylesheet provides — everything is prefixed with `mi-`
// to avoid clashing with the app's own classes.
// ---------------------------------------------------------------------------
function ItemsSectionStyle() {
  return (
    <style>{`
      .mi-card{
        background:#ffffff;
        border:1px solid #eceef1;
        border-radius:14px;
        box-shadow:0 1px 2px rgba(16,24,40,.04);
        overflow:hidden;
      }
      .mi-card-head{
        display:flex;
        align-items:center;
        justify-content:space-between;
        padding:14px 18px;
        border-bottom:1px solid #f0f1f3;
        background:linear-gradient(180deg,#fff, #fbfbfc);
      }
      .mi-card-title{
        font-size:13px;
        font-weight:700;
        letter-spacing:.2px;
        color:#1f2328;
        display:flex;
        align-items:center;
        gap:8px;
      }
      .mi-card-title::before{
        content:"";
        width:8px; height:8px;
        border-radius:50%;
        background:#c41230;
        display:inline-block;
      }
      .mi-add-btn{
        border:1px solid #c41230;
        color:#c41230;
        background:#fff;
        font-size:12.5px;
        font-weight:600;
        padding:7px 14px;
        border-radius:8px;
        cursor:pointer;
        transition:background .15s ease, color .15s ease;
      }
      .mi-add-btn:hover{ background:#c41230; color:#fff; }

      .mi-rows{ padding:10px 14px 16px; display:flex; flex-direction:column; gap:10px; }

      .mi-row{
        display:grid;
        grid-template-columns:28px 2.4fr .7fr 1.6fr 34px;
        gap:10px;
        align-items:start;
        padding:12px;
        background:#fafbfc;
        border:1px solid #eef0f2;
        border-radius:12px;
        transition:border-color .15s ease, background .15s ease;
      }
      .mi-row:hover{ border-color:#e3d3d6; background:#fdfbfb; }

      .mi-idx{
        display:flex;
        align-items:center;
        justify-content:center;
        margin-top:22px;
        width:26px; height:26px;
        border-radius:50%;
        background:#f1f2f4;
        color:#666;
        font-size:11.5px;
        font-weight:700;
      }

      .mi-field{ display:flex; flex-direction:column; gap:5px; min-width:0; }
      .mi-field label{
        font-size:10.5px;
        font-weight:700;
        text-transform:uppercase;
        letter-spacing:.4px;
        color:#8a8f98;
      }

      .mi-select, .mi-input, .mi-ac-input{
        width:100%;
        border:1px solid #dfe2e6;
        border-radius:8px;
        padding:8px 10px;
        font-size:12.5px;
        background:#fff;
        color:#1f2328;
        outline:none;
        transition:border-color .15s ease, box-shadow .15s ease;
      }
      .mi-select:focus, .mi-input:focus, .mi-ac-input:focus{
        border-color:#c41230;
        box-shadow:0 0 0 3px rgba(196,18,48,.12);
      }

      .mi-ac{ position:relative; }
      .mi-ac-input{ padding-right:26px; }
      .mi-ac-ok .mi-ac-input{ border-color:#22a06b; }
      .mi-ac-check{
        position:absolute;
        right:8px; top:8px;
        color:#22a06b;
        font-size:12px;
        font-weight:700;
        pointer-events:none;
      }
      .mi-ac-panel{
        position:absolute;
        left:0; right:0; top:calc(100% + 4px);
        background:#fff;
        border:1px solid #e6e8eb;
        border-radius:10px;
        box-shadow:0 10px 24px rgba(16,24,40,.10);
        max-height:230px;
        overflow-y:auto;
        z-index:30;
        padding:4px;
      }
      .mi-ac-row{
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:8px;
        padding:8px 9px;
        border-radius:7px;
        cursor:pointer;
        font-size:12.5px;
      }
      .mi-ac-row-hi{ background:#fdeef0; }
      .mi-ac-name{ color:#1f2328; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .mi-ac-code{ color:#9aa0a8; font-size:11px; flex-shrink:0; }
      .mi-ac-empty{ padding:10px; font-size:12px; color:#9aa0a8; text-align:center; }
<<<<<<< HEAD
      .mi-ac-input:disabled, .mi-input:disabled{ background:#f4f5f6; color:#9aa0a8; cursor:not-allowed; }
      .mi-qty-hint{ font-size:10.5px; color:#22a06b; font-weight:700; }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

      .mi-remove{
        margin-top:20px;
        width:30px; height:30px;
        display:flex; align-items:center; justify-content:center;
        border:1px solid #ecdadd;
        background:#fff;
        color:#c41230;
        border-radius:8px;
        cursor:pointer;
        transition:background .15s ease, color .15s ease;
      }
      .mi-remove:hover:not(:disabled){ background:#c41230; color:#fff; }
      .mi-remove:disabled{ opacity:.35; cursor:not-allowed; }

      .mi-row-click{ cursor:pointer; }
      .mi-row-click:hover{ background:#fafbfc; }

      .mi-modal-backdrop{
        position:fixed; inset:0;
        background:rgba(20,20,22,.45);
        display:flex; align-items:center; justify-content:center;
        z-index:100;
        padding:20px;
      }
      .mi-modal{
        background:#fff;
        border-radius:16px;
        width:100%;
        max-width:620px;
        max-height:88vh;
        overflow-y:auto;
        box-shadow:0 24px 60px rgba(16,24,40,.25);
      }
      .mi-modal-head{
        display:flex;
        align-items:flex-start;
        justify-content:space-between;
        gap:12px;
        padding:20px 22px 14px;
        border-bottom:1px solid #f0f1f3;
      }
      .mi-modal-title{ font-size:16px; font-weight:800; color:#1f2328; }
      .mi-modal-sub{ font-size:12px; color:#8a8f98; margin-top:3px; }
      .mi-modal-close{
        border:none; background:#f1f2f4; color:#555;
        width:30px; height:30px; border-radius:8px;
        display:flex; align-items:center; justify-content:center;
        cursor:pointer; flex-shrink:0;
      }
      .mi-modal-close:hover{ background:#e7e8ea; }
      .mi-modal-body{ padding:18px 22px 22px; }

      .mi-meta-grid{
        display:grid;
        grid-template-columns:1fr 1fr;
        gap:14px 18px;
        margin-bottom:18px;
      }
      .mi-meta{ display:flex; flex-direction:column; gap:3px; }
      .mi-meta label{
        font-size:10.5px; font-weight:700; text-transform:uppercase;
        letter-spacing:.4px; color:#8a8f98;
      }
      .mi-meta span, .mi-meta div{ font-size:13px; color:#1f2328; font-weight:600; }
      .mi-route{
        display:flex; align-items:center; gap:8px;
        font-size:14px; font-weight:700; color:#1f2328;
      }
      .mi-route-arrow{ color:#c41230; }

      .mi-modal-items-title{
        font-size:11px; font-weight:700; text-transform:uppercase;
        letter-spacing:.4px; color:#8a8f98; margin-bottom:8px;
      }
      .mi-modal-table{ width:100%; border-collapse:collapse; }
      .mi-modal-table th{
        text-align:left; font-size:10.5px; text-transform:uppercase; letter-spacing:.3px;
        color:#8a8f98; padding:7px 8px; border-bottom:1px solid #eceef1;
      }
      .mi-modal-table td{
        font-size:12.5px; color:#1f2328; padding:9px 8px; border-bottom:1px solid #f4f5f6;
      }
      .mi-modal-table tr:last-child td{ border-bottom:none; }

      @media (max-width: 760px){
        .mi-row{ grid-template-columns:1fr; }
        .mi-idx{ display:none; }
        .mi-remove{ justify-self:flex-end; margin-top:0; }
        .mi-meta-grid{ grid-template-columns:1fr; }
      }
    `}</style>
  );
}

// ---------------------------------------------------------------------------
// Details modal — opened by clicking a transfer row.
// ---------------------------------------------------------------------------
function TransferDetailsModal({ t, onClose }: { t: StockTransfer; onClose: () => void }) {
  const lines = linesOf(t);
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
  const anyT = t as any;

  return (
    <div className="mi-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mi-modal">
        <div className="mi-modal-head">
          <div>
            <div className="mi-modal-title">{anyT.transferNo}</div>
            <div className="mi-modal-sub">Created {day(anyT.createdAt)}</div>
          </div>
          <button className="mi-modal-close" onClick={onClose} aria-label="Close"><IcClose width={14} height={14} /></button>
        </div>
        <div className="mi-modal-body">
          <div className="mi-meta-grid">
            <div className="mi-meta">
              <label>Route</label>
              <div className="mi-route">
                <span>{anyT.fromWarehouse?.warehouseName ?? '—'}</span>
                <span className="mi-route-arrow">&rarr;</span>
                <span>{anyT.toWarehouse?.warehouseName ?? '—'}</span>
              </div>
            </div>
            <div className="mi-meta">
              <label>Status</label>
              <div><Pill cls={PILL[t.status]}>{t.status}</Pill></div>
            </div>
            <div className="mi-meta">
              <label>Requested By</label>
              <span>{anyT.requestedBy || '—'}</span>
            </div>
            <div className="mi-meta">
              <label>{t.status === 'COMPLETED' ? 'Completed By' : 'Total Qty'}</label>
              <span>{t.status === 'COMPLETED' ? (anyT.completedBy || '—') : totalQty}</span>
            </div>
            {anyT.remarks && (
              <div className="mi-meta" style={{ gridColumn: '1 / -1' }}>
                <label>Remarks</label>
                <span>{anyT.remarks}</span>
              </div>
            )}
          </div>

          <div className="mi-modal-items-title">Items ({lines.length})</div>
          <table className="mi-modal-table">
            <thead><tr><th>Item</th><th style={{ textAlign: 'right' }}>Qty</th><th>Remarks</th></tr></thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.id ?? i}>
                  <td><b>{l.item?.name ?? '—'}</b>{l.item?.itemCode && <div className="mi-modal-sub">{l.item.itemCode}</div>}</td>
                  <td style={{ textAlign: 'right' }}>{l.quantity}</td>
                  <td>{l.remarks || '—'}</td>
                </tr>
              ))}
              {lines.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', color: '#9aa0a8' }}>No items on this transfer.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function TransfersPage() {
  const [rows, setRows] = useState<StockTransfer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [f, setF] = useState<Record<string, any>>({});
  const [itemLines, setItemLines] = useState<LineDraft[]>([newLine()]);
  const [viewing, setViewing] = useState<StockTransfer | null>(null);
<<<<<<< HEAD
  /** What the chosen From warehouse can still give, per item. */
  const [available, setAvailable] = useState<Record<number, number> | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusF, setStatusF] = useState('');
  const [fromWhF, setFromWhF] = useState('');
  const [toWhF, setToWhF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    get<StockTransfer[]>('/api/store/transfers').then(setRows).catch(e => setError(e.message));
    get<Item[]>('/api/inv/items').then(setItems).catch(() => {});
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

<<<<<<< HEAD
  /* Picking the From warehouse loads what it holds and clears lines from another warehouse. */
  const pickFrom = (id: string) => {
    set('fromWarehouseId', id);
    setItemLines([newLine()]);
    setAvailable(null);
    if (!id) return;
    get<Record<number, number>>(`/api/store/transfers/available?warehouseId=${id}`)
      .then(setAvailable)
      .catch(e => setError(e.message));
  };
  const sourceItems = useMemo(
    () => (available ? items.filter(it => (available[it.id] ?? 0) > 0) : []),
    [items, available],
  );
  /** Units of this item still free after the other lines of this transfer. */
  const leftFor = (itemId: string, exceptKey: string) => {
    if (!available || !itemId) return 0;
    const used = itemLines.filter(l => l.key !== exceptKey && l.itemId === itemId).reduce((s, l) => s + (Number(l.quantity) || 0), 0);
    return Math.max(0, (available[Number(itemId)] ?? 0) - used);
  };

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const setLine = (key: string, patch: Partial<LineDraft>) =>
    setItemLines(prev => prev.map(l => (l.key === key ? { ...l, ...patch } : l)));
  const addLine = () => setItemLines(prev => [...prev, newLine()]);
  const removeLine = (key: string) => setItemLines(prev => (prev.length > 1 ? prev.filter(l => l.key !== key) : prev));

  const startCreate = () => {
    setF({});
    setItemLines([newLine()]);
<<<<<<< HEAD
    setAvailable(null);
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    setFormOpen(true); setError(''); setNotice('');
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.fromWarehouseId || !f.toWarehouseId) { setError('Source and destination warehouse are required.'); return; }
    if (f.fromWarehouseId === f.toWarehouseId) { setError('Source and destination must differ.'); return; }

    const validLines = itemLines.filter(l => l.itemId);
    if (!validLines.length) { setError('Add at least one item.'); return; }
    if (validLines.some(l => !l.quantity || Number(l.quantity) < 1)) { setError('Every item needs a quantity of at least 1.'); return; }
<<<<<<< HEAD
    if (available) {
      const totals = new Map<string, number>();
      validLines.forEach(l => totals.set(l.itemId, (totals.get(l.itemId) ?? 0) + Number(l.quantity)));
      for (const [itemId, qty] of totals) {
        const have = available[Number(itemId)] ?? 0;
        if (qty > have) {
          const name = items.find(it => String(it.id) === itemId)?.name ?? 'An item';
          setError(`${name}: only ${have} available in the source warehouse (you asked for ${qty}).`);
          return;
        }
      }
    }

    try {
      const made = await post<StockTransfer[]>('/api/store/transfers', {
=======

    try {
      const t = await post<StockTransfer>('/api/store/transfers', {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        fromWarehouseId: Number(f.fromWarehouseId),
        toWarehouseId: Number(f.toWarehouseId),
        requestedBy: f.requestedBy,
        remarks: f.remarks,
        items: validLines.map(l => ({
          itemId: Number(l.itemId),
          quantity: Number(l.quantity),
          remarks: l.remarks || null,
        })),
      });
<<<<<<< HEAD
      const nos = (Array.isArray(made) ? made : [made]).map(t => (t as any).transferNo).join(', ');
      setNotice(`Created ${nos} (pending — stock moves when you complete it).`); setFormOpen(false); load();
=======
      setNotice(`Created ${(t as any).transferNo} (pending).`); setFormOpen(false); load();
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const complete = async (t: StockTransfer) => { try { await put(`/api/store/transfers/${t.id}/complete`, {}); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const cancel = async (t: StockTransfer) => { try { await put(`/api/store/transfers/${t.id}/cancel`, {}); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(t => {
<<<<<<< HEAD
      const anyT = t as any;
      if (statusF && t.status !== statusF) return false;
      if (fromWhF && String(anyT.fromWarehouse?.id ?? '') !== fromWhF) return false;
      if (toWhF && String(anyT.toWarehouse?.id ?? '') !== toWhF) return false;
      const d = String(anyT.createdAt ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      if (!n) return true;
      const itemNames = linesOf(t).flatMap(l => [l.item?.name ?? '', l.item?.itemCode ?? '']);
      return [anyT.transferNo, anyT.fromWarehouse?.warehouseName, anyT.toWarehouse?.warehouseName, anyT.requestedBy, anyT.remarks, ...itemNames].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q, statusF, fromWhF, toWhF, fromDate, toDate]);

  const activeFilters = [statusF, fromWhF, toWhF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setStatusF(''); setFromWhF(''); setToWhF(''); setFromDate(''); setToDate(''); };

  /* One row per transferred item. */
  const doExport = () => {
    type Row = { t: StockTransfer; l: StockTransferLine | null };
    const flat: Row[] = shown.flatMap((t): Row[] => { const ls = linesOf(t); return ls.length ? ls.map(l => ({ t, l })) : [{ t, l: null }]; });
    const a = (x: Row) => x.t as any;
    exportCsv<Row>('stock-transfers', [
      { header: 'Transfer No', value: x => a(x).transferNo },
      { header: 'Created', value: x => csvDateTime(a(x).createdAt) },
      { header: 'From Warehouse', value: x => a(x).fromWarehouse?.warehouseName },
      { header: 'To Warehouse', value: x => a(x).toWarehouse?.warehouseName },
      { header: 'Status', value: x => x.t.status },
      { header: 'Item Code', value: x => x.l?.item?.itemCode },
      { header: 'Item', value: x => x.l?.item?.name },
      { header: 'Quantity', value: x => x.l?.quantity },
      { header: 'Item Remarks', value: x => x.l?.remarks },
      { header: 'Requested By', value: x => a(x).requestedBy },
      { header: 'Completed By', value: x => a(x).completedBy },
      { header: 'Transfer Remarks', value: x => a(x).remarks },
    ], flat);
  };
=======
      if (!n) return true;
      const itemNames = linesOf(t).map(l => l.item?.name ?? '');
      return [(t as any).transferNo, (t as any).fromWarehouse?.warehouseName, (t as any).toWarehouse?.warehouseName, ...itemNames].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q]);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  return (
    <>
      <ItemsSectionStyle />
      <SecHead title={''}><AddButton label="New Transfer" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginBottom: 18 }}>
          <div className="panel-head">
            <h2>New Transfer Order</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Transfer Details">
              <div className="fgrid">
                <Field label="From Warehouse" required>
<<<<<<< HEAD
                  <select value={f.fromWarehouseId ?? ''} onChange={e => pickFrom(e.target.value)}>
=======
                  <select value={f.fromWarehouseId ?? ''} onChange={e => set('fromWarehouseId', e.target.value)}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    <option value="">— source —</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                  </select>
                </Field>
                <Field label="To Warehouse" required>
                  <select value={f.toWarehouseId ?? ''} onChange={e => set('toWarehouseId', e.target.value)}>
                    <option value="">— destination —</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                  </select>
                </Field>
                <Field label="Requested By"><input value={f.requestedBy ?? ''} onChange={e => set('requestedBy', e.target.value)} /></Field>
                <Field label="Remarks" span={3}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
              </div>
<<<<<<< HEAD
              <p className="muted" style={{ marginTop: 8 }}>
                {f.fromWarehouseId
                  ? (available == null ? 'Loading what this warehouse holds…' : `${sourceItems.length} item${sourceItems.length === 1 ? '' : 's'} in stock in this warehouse — only those can be transferred.`)
                  : 'Choose the From warehouse first — the item list then shows only what that warehouse holds.'}
                {' '}The transfer stays pending until you complete it — only then does stock move between warehouses.
              </p>
=======
              <p className="muted" style={{ marginTop: 8 }}>The transfer stays pending until you complete it — only then does stock move between warehouses.</p>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </SubCard></div>

            <div className="mi-card" style={{ marginTop: 14 }}>
              <div className="mi-card-head">
                <div className="mi-card-title">Items ({itemLines.filter(l => l.itemId).length || 0})</div>
                <button type="button" className="mi-add-btn" onClick={addLine}>+ Add Item</button>
              </div>
              <div className="mi-rows">
                {itemLines.map((l, idx) => (
                  <div className="mi-row" key={l.key}>
                    <div className="mi-idx">{idx + 1}</div>

                    <div className="mi-field">
                      <label>Item</label>
                      <ItemAutocomplete
<<<<<<< HEAD
                        items={sourceItems}
                        available={available ?? undefined}
                        disabled={!f.fromWarehouseId || available == null}
                        query={l.itemQuery}
                        hasSelection={!!l.itemId}
                        placeholder={f.fromWarehouseId ? 'Type item name or code…' : 'Choose the From warehouse first'}
                        onQueryChange={v => setLine(l.key, { itemQuery: v, itemId: '' })}
                        onSelect={it => {
                          const left = leftFor(String(it.id), l.key);
                          setLine(l.key, { itemId: String(it.id), itemQuery: it.name, quantity: Math.min(Math.max(1, l.quantity || 1), Math.max(1, left)) });
                        }}
=======
                        items={items}
                        query={l.itemQuery}
                        hasSelection={!!l.itemId}
                        placeholder="Type item name or code…"
                        onQueryChange={v => setLine(l.key, { itemQuery: v, itemId: '' })}
                        onSelect={it => setLine(l.key, { itemId: String(it.id), itemQuery: it.name })}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                      />
                    </div>

                    <div className="mi-field">
<<<<<<< HEAD
                      <label>Qty{l.itemId ? ` (max ${leftFor(l.itemId, l.key)})` : ''}</label>
                      <input
                        className="mi-input"
                        type="number"
                        min="1"
                        max={l.itemId ? Math.max(1, leftFor(l.itemId, l.key)) : undefined}
                        disabled={!l.itemId}
                        value={l.quantity}
                        onChange={e => {
                          const max = l.itemId ? leftFor(l.itemId, l.key) : Infinity;
                          const v = Number(e.target.value);
                          setLine(l.key, { quantity: Number.isFinite(v) ? Math.min(Math.max(0, v), max) : 1 });
                        }}
                      />
                      {l.itemId && <span className="mi-qty-hint">{leftFor(l.itemId, l.key)} available</span>}
=======
                      <label>Qty</label>
                      <input className="mi-input" type="number" min="1" value={l.quantity} onChange={e => setLine(l.key, { quantity: Number(e.target.value) })} />
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    </div>

                    <div className="mi-field">
                      <label>Remarks</label>
                      <input className="mi-input" value={l.remarks} onChange={e => setLine(l.key, { remarks: e.target.value })} placeholder="Optional" />
                    </div>

                    <button
                      type="button"
                      className="mi-remove"
                      onClick={() => removeLine(l.key)}
                      disabled={itemLines.length === 1}
                      title="Remove item"
                    >
                      <IcClose width={14} height={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">Create Transfer</button>
            </div>
          </div>
        </form>
      )}

      <div className="panel">
<<<<<<< HEAD
        <div className="panel-head">
          <h2>Transfer Orders</h2>
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search transfer, warehouse, person or item" aria-label="Search transfers" />
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!shown.length}>Download Excel</button>
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="tr-status">Status</label>
              <select id="tr-status" className="tbar-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
                <option value="">All statuses</option>
                {Object.keys(PILL).map(s => <option key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="tr-from-wh">From warehouse</label>
              <select id="tr-from-wh" className="tbar-select" value={fromWhF} onChange={e => setFromWhF(e.target.value)}>
                <option value="">Any</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="tr-to-wh">To warehouse</label>
              <select id="tr-to-wh" className="tbar-select" value={toWhF} onChange={e => setToWhF(e.target.value)}>
                <option value="">Any</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="tr-from">Created from</label>
              <input id="tr-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="tr-to">To</label>
              <input id="tr-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}
=======
        <div className="panel-head"><h2>Transfer Orders</h2><SearchBox value={q} onChange={setQ} placeholder="Search transfer..." /></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Transfer No</th><th>Items</th><th>From &rarr; To</th><th style={{ textAlign: 'right' }}>Total Qty</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(t => {
                const lines = linesOf(t);
                const totalQty = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
                const anyT = t as any;
                return (
                  <tr key={t.id} className="mi-row-click" onClick={() => setViewing(t)} title="Click to view details">
                    <td className="doc">{anyT.transferNo}<div className="muted">{day(anyT.createdAt)}</div></td>
                    <td>
                      {lines.length === 0 && '—'}
                      {lines.length === 1 && <b>{lines[0].item?.name ?? '—'}</b>}
                      {lines.length > 1 && (
                        <>
                          <b>{lines[0].item?.name}</b>
                          <div className="muted">+{lines.length - 1} more item{lines.length - 1 > 1 ? 's' : ''}</div>
                        </>
                      )}
                    </td>
                    <td>{anyT.fromWarehouse?.warehouseName ?? '—'} &rarr; {anyT.toWarehouse?.warehouseName ?? '—'}</td>
                    <td style={{ textAlign: 'right' }}>{totalQty}</td>
                    <td><Pill cls={PILL[t.status]}>{t.status}</Pill>{t.status === 'COMPLETED' && anyT.completedBy && <div className="muted">{anyT.completedBy}</div>}</td>
                    <td onClick={e => e.stopPropagation()}><div className="inline-actions">
                      {t.status === 'PENDING' && <>
                        <button className="btn btn-primary btn-sm" onClick={() => complete(t)}>Complete</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => cancel(t)}>Cancel</button>
                      </>}
                    </div></td>
                  </tr>
                );
              })}
<<<<<<< HEAD
              {shown.length === 0 && <tr><td colSpan={6} className="empty">{rows.length ? 'No transfers match the search or filters.' : 'No transfers.'}</td></tr>}
=======
              {shown.length === 0 && <tr><td colSpan={6} className="empty">No transfers.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>

      {viewing && <TransferDetailsModal t={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}