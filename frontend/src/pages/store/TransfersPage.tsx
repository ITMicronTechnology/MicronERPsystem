import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { get, post, put } from '../../api/client';
import { Item, Warehouse } from '../../api/invTypes';
import { StockTransfer, day } from '../../api/storeTypes';
import { SecHead, SubCard, Field, SearchBox, AddButton, Pill } from '../commercial/ui';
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
  items, query, hasSelection, onQueryChange, onSelect, placeholder,
}: {
  items: Item[];
  query: string;
  hasSelection: boolean;
  onQueryChange: (v: string) => void;
  onSelect: (item: Item) => void;
  placeholder?: string;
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
          {matches.length === 0 && <div className="mi-ac-empty">No matching item</div>}
          {matches.map((it, i) => (
            <div
              key={it.id}
              className={`mi-ac-row ${i === highlight ? 'mi-ac-row-hi' : ''}`}
              onMouseEnter={() => setHighlight(i)}
              onMouseDown={e => { e.preventDefault(); pick(it); }}
            >
              <span className="mi-ac-name">{it.name}</span>
              {it.itemCode && <span className="mi-ac-code">{it.itemCode}</span>}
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
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    get<StockTransfer[]>('/api/store/transfers').then(setRows).catch(e => setError(e.message));
    get<Item[]>('/api/inv/items').then(setItems).catch(() => {});
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const setLine = (key: string, patch: Partial<LineDraft>) =>
    setItemLines(prev => prev.map(l => (l.key === key ? { ...l, ...patch } : l)));
  const addLine = () => setItemLines(prev => [...prev, newLine()]);
  const removeLine = (key: string) => setItemLines(prev => (prev.length > 1 ? prev.filter(l => l.key !== key) : prev));

  const startCreate = () => {
    setF({});
    setItemLines([newLine()]);
    setFormOpen(true); setError(''); setNotice('');
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.fromWarehouseId || !f.toWarehouseId) { setError('Source and destination warehouse are required.'); return; }
    if (f.fromWarehouseId === f.toWarehouseId) { setError('Source and destination must differ.'); return; }

    const validLines = itemLines.filter(l => l.itemId);
    if (!validLines.length) { setError('Add at least one item.'); return; }
    if (validLines.some(l => !l.quantity || Number(l.quantity) < 1)) { setError('Every item needs a quantity of at least 1.'); return; }

    try {
      const t = await post<StockTransfer>('/api/store/transfers', {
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
      setNotice(`Created ${(t as any).transferNo} (pending).`); setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const complete = async (t: StockTransfer) => { try { await put(`/api/store/transfers/${t.id}/complete`, {}); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const cancel = async (t: StockTransfer) => { try { await put(`/api/store/transfers/${t.id}/cancel`, {}); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(t => {
      if (!n) return true;
      const itemNames = linesOf(t).map(l => l.item?.name ?? '');
      return [(t as any).transferNo, (t as any).fromWarehouse?.warehouseName, (t as any).toWarehouse?.warehouseName, ...itemNames].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q]);

  return (
    <>
      <ItemsSectionStyle />
      <SecHead title="Transfers"><AddButton label="New Transfer" onClick={startCreate} /></SecHead>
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
                  <select value={f.fromWarehouseId ?? ''} onChange={e => set('fromWarehouseId', e.target.value)}>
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
              <p className="muted" style={{ marginTop: 8 }}>The transfer stays pending until you complete it — only then does stock move between warehouses.</p>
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
                        items={items}
                        query={l.itemQuery}
                        hasSelection={!!l.itemId}
                        placeholder="Type item name or code…"
                        onQueryChange={v => setLine(l.key, { itemQuery: v, itemId: '' })}
                        onSelect={it => setLine(l.key, { itemId: String(it.id), itemQuery: it.name })}
                      />
                    </div>

                    <div className="mi-field">
                      <label>Qty</label>
                      <input className="mi-input" type="number" min="1" value={l.quantity} onChange={e => setLine(l.key, { quantity: Number(e.target.value) })} />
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
        <div className="panel-head"><h2>Transfer Orders</h2><SearchBox value={q} onChange={setQ} placeholder="Search transfer..." /></div>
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
              {shown.length === 0 && <tr><td colSpan={6} className="empty">No transfers.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && <TransferDetailsModal t={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}