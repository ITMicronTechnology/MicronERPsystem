import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { get, post, put } from '../../api/client';
import { Item, Warehouse } from '../../api/invTypes';
import { StockRequest, day, today } from '../../api/storeTypes';
<<<<<<< HEAD
import { SecHead, SubCard, Field, AddButton, Pill } from '../procrument/ui';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
=======
import { SecHead, SubCard, Field, SearchBox, AddButton, Pill } from '../procrument/ui';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import { IcClose } from '../../components/icons';

const PILL: Record<string, string> = { PENDING: 'pill-amber', APPROVED: 'pill-blue', ISSUED: 'pill-green', REJECTED: 'pill-red', CANCELLED: 'pill-blue' };

// ---------------------------------------------------------------------------
// Multi-item support
//
// A request can carry several stock lines (item + warehouse + qty + per-line
// remarks) instead of exactly one. Until the shared `StockRequest` type /
// backend response is updated to include an `items` array, we read it
// defensively via `any` and fall back to the old single-item shape so this
// still compiles against the current storeTypes.ts.
//
// >>> Backend / storeTypes.ts TODO <<<
//   - StockRequest should expose: items: StockRequestLine[]
//   - StockRequestLine: { id?, item: Item, warehouse?: Warehouse, quantity, remarks? }
//   - POST/PUT /api/store/requests should accept: { ...header fields, items: [{ itemId, warehouseId, quantity, remarks }] }
// ---------------------------------------------------------------------------

interface StockRequestLine {
  id?: number;
  item?: Item;
  warehouse?: Warehouse;
  quantity: number;
  remarks?: string;
}

function linesOf(r: StockRequest): StockRequestLine[] {
  const anyR = r as any;
  if (Array.isArray(anyR.items) && anyR.items.length) return anyR.items;
  if (anyR.item) return [{ item: anyR.item, warehouse: anyR.warehouse, quantity: anyR.quantity, remarks: anyR.remarks }];
  return [];
}

type LineDraft = { key: string; itemId: string; itemQuery: string; warehouseId: string; quantity: number; remarks: string };
let lineKeySeq = 0;
const newLine = (): LineDraft => ({ key: `l${++lineKeySeq}`, itemId: '', itemQuery: '', warehouseId: '', quantity: 1, remarks: '' });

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
// Scoped styling for the "Items" line-editor. Self-contained so this
// component looks good regardless of what the surrounding app stylesheet
// provides — everything is prefixed with `mi-` to avoid clashing with the
// app's own classes.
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
        grid-template-columns:28px 2.1fr 1.3fr .7fr 1.4fr 34px;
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

      @media (max-width: 760px){
        .mi-row{ grid-template-columns:1fr; }
        .mi-idx{ display:none; }
        .mi-remove{ justify-self:flex-end; margin-top:0; }
      }
    `}</style>
  );
}

export default function RequestsPage() {
  const [rows, setRows] = useState<StockRequest[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING'>('ALL');
<<<<<<< HEAD
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusF, setStatusF] = useState('');
  const [deptF, setDeptF] = useState('');
  const [whF, setWhF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [itemLines, setItemLines] = useState<LineDraft[]>([newLine()]);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    get<StockRequest[]>('/api/store/requests').then(setRows).catch(e => setError(e.message));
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
    setF({ neededDate: today() });
    setItemLines([newLine()]);
    setEditingId(null); setFormOpen(true); setError(''); setNotice('');
  };
  const startEdit = (r: StockRequest) => {
    setF({ requestedBy: (r as any).requestedBy, department: (r as any).department, neededDate: (r as any).neededDate, remarks: (r as any).remarks });
    const lines = linesOf(r);
    setItemLines(
      lines.length
        ? lines.map(l => ({
            key: newLine().key,
            itemId: l.item?.id ? String(l.item.id) : '',
            itemQuery: l.item?.name ?? '',
            warehouseId: l.warehouse?.id ? String(l.warehouse.id) : '',
            quantity: l.quantity,
            remarks: l.remarks ?? '',
          }))
        : [newLine()]
    );
    setEditingId(r.id); setFormOpen(true); setError(''); setNotice('');
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');

    const validLines = itemLines.filter(l => l.itemId);
    if (!validLines.length) { setError('Add at least one item.'); return; }
    if (validLines.some(l => !l.quantity || Number(l.quantity) < 1)) { setError('Every item needs a quantity of at least 1.'); return; }

    const payload = {
      requestedBy: f.requestedBy,
      department: f.department,
      neededDate: f.neededDate || null,
      remarks: f.remarks,
      items: validLines.map(l => ({
        itemId: Number(l.itemId),
        warehouseId: l.warehouseId ? Number(l.warehouseId) : null,
        quantity: Number(l.quantity),
        remarks: l.remarks || null,
      })),
    };

    try {
      if (editingId) { await put(`/api/store/requests/${editingId}`, payload); setNotice('Saved.'); }
<<<<<<< HEAD
      else {
        const made = await post<StockRequest[]>('/api/store/requests', payload);
        setNotice(`Created ${(Array.isArray(made) ? made : [made]).map(r => (r as any).requestNo).join(', ')}.`);
      }
=======
      else { const r = await post<StockRequest>('/api/store/requests', payload); setNotice(`Created ${(r as any).requestNo}.`); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const decide = async (r: StockRequest, action: string) => {
    if (action === 'ISSUE' && !linesOf(r).some(l => l.warehouse)) { setError('This request has no warehouse set on its items — edit it and set one before issuing.'); return; }
    try { await put(`/api/store/requests/${r.id}/decide`, { action }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(r => {
      if (filter === 'PENDING' && r.status !== 'PENDING') return false;
<<<<<<< HEAD
      if (statusF && r.status !== statusF) return false;
      if (deptF && ((r as any).department ?? '').trim() !== deptF) return false;
      if (whF && !linesOf(r).some(l => String(l.warehouse?.id ?? '') === whF)) return false;
      const d = String((r as any).createdAt ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      if (!n) return true;
      const itemNames = linesOf(r).flatMap(l => [l.item?.name ?? '', l.item?.itemCode ?? '']);
      return [(r as any).requestNo, (r as any).requestedBy, (r as any).department, (r as any).remarks, ...itemNames].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q, filter, statusF, deptF, whF, fromDate, toDate]);

  const departments = useMemo(
    () => [...new Set(rows.map(r => ((r as any).department ?? '').trim()).filter(Boolean))].sort() as string[],
    [rows],
  );
  const activeFilters = [statusF, deptF, whF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setStatusF(''); setDeptF(''); setWhF(''); setFromDate(''); setToDate(''); };

  /* One row per requested item, so the sheet can be summed per item. */
  const doExport = () => {
    type Row = { r: StockRequest; l: StockRequestLine | null };
    const flat: Row[] = shown.flatMap((r): Row[] => { const ls = linesOf(r); return ls.length ? ls.map(l => ({ r, l })) : [{ r, l: null }]; });
    const a = (x: Row) => x.r as any;
    exportCsv<Row>('stock-requests', [
      { header: 'Request No', value: x => a(x).requestNo },
      { header: 'Created', value: x => csvDateTime(a(x).createdAt) },
      { header: 'Requested By', value: x => a(x).requestedBy },
      { header: 'Department', value: x => a(x).department },
      { header: 'Needed Date', value: x => csvDate(a(x).neededDate) },
      { header: 'Status', value: x => x.r.status },
      { header: 'Item Code', value: x => x.l?.item?.itemCode },
      { header: 'Item', value: x => x.l?.item?.name },
      { header: 'Warehouse', value: x => x.l?.warehouse?.warehouseName },
      { header: 'Quantity', value: x => x.l?.quantity },
      { header: 'Item Remarks', value: x => x.l?.remarks },
      { header: 'Request Remarks', value: x => a(x).remarks },
      { header: 'Decided By', value: x => a(x).decidedBy },
      { header: 'Decided At', value: x => csvDateTime(a(x).decidedAt) },
    ], flat);
  };
=======
      if (!n) return true;
      const itemNames = linesOf(r).map(l => l.item?.name ?? '');
      return [(r as any).requestNo, (r as any).requestedBy, (r as any).department, ...itemNames].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, q, filter]);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  return (
    <>
      <SecHead title=""><AddButton label="New Request" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginBottom: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? 'Edit Request' : 'New Stock Request'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Request Details">
              <div className="fgrid">
                <Field label="Requested By"><input value={f.requestedBy ?? ''} onChange={e => set('requestedBy', e.target.value)} /></Field>
                <Field label="Department"><input value={f.department ?? ''} onChange={e => set('department', e.target.value)} placeholder="IT / Sales / Service" /></Field>
                <Field label="Needed Date"><input type="date" value={f.neededDate ?? ''} onChange={e => set('neededDate', e.target.value)} /></Field>
                <Field label="Remarks" span={3}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
              </div>
            </SubCard></div>

            <ItemsSectionStyle />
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
                      <label>Warehouse</label>
                      <select className="mi-select" value={l.warehouseId} onChange={e => setLine(l.key, { warehouseId: e.target.value })}>
                        <option value="">— none —</option>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                      </select>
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
              <button className="btn btn-primary">{editingId ? 'Save' : 'Create Request'}</button>
            </div>
          </div>
        </form>
      )}

      <div className="panel">
        <div className="panel-head">
          <div className="seg-filter">
            <button type="button" className={filter === 'ALL' ? 'on' : ''} onClick={() => setFilter('ALL')}>All</button>
            <button type="button" className={filter === 'PENDING' ? 'on' : ''} onClick={() => setFilter('PENDING')}>Pending</button>
          </div>
<<<<<<< HEAD
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search request, person, department or item" aria-label="Search requests" />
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
              <label htmlFor="rq-status">Status</label>
              <select id="rq-status" className="tbar-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
                <option value="">All statuses</option>
                {Object.keys(PILL).map(s => <option key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="rq-dept">Department</label>
              <select id="rq-dept" className="tbar-select" value={deptF} onChange={e => setDeptF(e.target.value)}>
                <option value="">All departments</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="rq-wh">Warehouse</label>
              <select id="rq-wh" className="tbar-select" value={whF} onChange={e => setWhF(e.target.value)}>
                <option value="">All warehouses</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="rq-from">Created from</label>
              <input id="rq-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="rq-to">To</label>
              <input id="rq-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}
=======
          <SearchBox value={q} onChange={setQ} placeholder="Search request..." />
        </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Request No</th><th>Items</th><th>By / Dept</th><th style={{ textAlign: 'right' }}>Total Qty</th><th>Needed</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(r => {
                const lines = linesOf(r);
                const totalQty = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
                return (
                  <tr key={r.id}>
                    <td className="doc">{(r as any).requestNo}<div className="muted">{day((r as any).createdAt)}</div></td>
                    <td>
                      {lines.length === 0 && '—'}
                      {lines.length === 1 && <><b>{lines[0].item?.name ?? '—'}</b>{lines[0].warehouse && <div className="muted">{lines[0].warehouse.warehouseName}</div>}</>}
                      {lines.length > 1 && (
                        <>
                          <b>{lines[0].item?.name}</b>
                          <div className="muted">+{lines.length - 1} more item{lines.length - 1 > 1 ? 's' : ''}</div>
                        </>
                      )}
                    </td>
                    <td>{(r as any).requestedBy ?? '—'}<div className="muted">{(r as any).department ?? ''}</div></td>
                    <td style={{ textAlign: 'right' }}>{totalQty}</td>
                    <td>{day((r as any).neededDate)}</td>
                    <td><Pill cls={PILL[r.status]}>{r.status}</Pill></td>
                    <td><div className="inline-actions">
                      {r.status === 'PENDING' && <button className="btn btn-primary btn-sm" onClick={() => decide(r, 'APPROVE')}>Approve</button>}
                      {r.status === 'APPROVED' && <button className="btn btn-primary btn-sm" onClick={() => decide(r, 'ISSUE')}>Issue</button>}
                      {r.status === 'PENDING' && <button className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button>}
                    </div></td>
                  </tr>
                );
              })}
<<<<<<< HEAD
              {shown.length === 0 && <tr><td colSpan={7} className="empty">{rows.length ? 'No requests match the search or filters.' : 'No requests.'}</td></tr>}
=======
              {shown.length === 0 && <tr><td colSpan={7} className="empty">No requests.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}