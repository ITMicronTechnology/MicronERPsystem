import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { get, post, put } from '../../api/client';
import { Item, Warehouse } from '../../api/invTypes';
import { StockRequest, day, today } from '../../api/storeTypes';
import { SubCard, Field } from '../procrument/ui';
import { csvDate, csvDateTime, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';
import { useAuth } from '../../auth/AuthContext';
import MicronLogo from './micronLogo.png';

/** Issued is done, approved is moving, rejected is a refusal. */
const tone = (s: string) =>
  s === 'ISSUED' ? 'ok'
    : s === 'APPROVED' ? 'busy'
    : s === 'REJECTED' ? 'bad'
    : s === 'CANCELLED' ? 'off'
    : 'wait';

type ViewKey = 'MINE' | 'ACCEPTED' | 'ALL';

const VIEWS: { key: ViewKey; label: string }[] = [
  { key: 'MINE', label: 'My requests' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'ALL', label: 'All requests' },
];

// Statuses that still belong to the employee's own working list.
const MINE_STATUSES = ['PENDING', 'REJECTED', 'CANCELLED'];
// Statuses that have moved to the "other side" — approved/issued, view only.
const ACCEPTED_STATUSES = ['APPROVED', 'ISSUED'];

// ---------------------------------------------------------------------------
// Multi-item support
//
// A request can now carry several stock lines (item + warehouse + qty +
// per-line remarks) instead of exactly one. Until the shared `StockRequest`
// type / backend response is updated to include an `items` array, we read
// it defensively via `any` and fall back to the old single-item shape so
// this still compiles against the current storeTypes.ts.
//
// >>> Backend / storeTypes.ts TODO <<<
//   - StockRequest should expose: items: StockRequestLine[]
//   - StockRequestLine: { id?, item: Item, warehouse?: Warehouse, quantity, remarks? }
//   - POST/PUT /api/employee/requests should accept: { ...header fields, items: [{ itemId, warehouseId, quantity, remarks }] }
// ---------------------------------------------------------------------------

interface StockRequestLine {
  id?: number;
  item?: Item;
  warehouse?: Warehouse;
  quantity: number;
  remarks?: string;
}

// Reads the line items off a request regardless of whether the API already
// returns the new `items[]` shape or the legacy single item/warehouse/quantity shape.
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
// Print: "Micron Product Request Form"
// Builds the exact same paper form as the company template, filled in with
// the details of a request — ALL of its line items, not just one — and
// opens the browser print dialog.
// ---------------------------------------------------------------------------
const esc = (v: unknown) => (v ?? '').toString().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function buildRequestFormHtml(r: StockRequest): string {
  const created = (r as any).createdAt ? new Date((r as any).createdAt) : new Date();
  const dateStr = created.toLocaleDateString();
  const timeStr = created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const lines = linesOf(r);
  const rowCount = Math.max(lines.length, 10); // keep the form's minimum 10-row look, but grow for more items
  const rows = Array.from({ length: rowCount }).map((_, i) => {
    const l = lines[i];
    if (!l) return `<tr><td>${i + 1}</td><td></td><td></td><td></td><td></td></tr>`;
    const warehouseNote = l.warehouse ? `From: ${l.warehouse.warehouseName}` : '';
    const remarks = [l.remarks, warehouseNote].filter(Boolean).join(' — ');
    return `<tr><td>${i + 1}</td><td>${esc(l.item?.itemCode)}</td><td>${esc(l.item?.name)}</td><td>${esc(l.quantity)}</td><td>${esc(remarks)}</td></tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Product Request Form - ${esc((r as any).requestNo)}</title>
<style>
*,
*::before,
*::after{ margin:0; padding:0; box-sizing:border-box; }

body{
    font-family:Arial, Helvetica, sans-serif;
    font-size:11px;
    color:#000000;
    background:#ffffff;
    padding:25px;
}

.header-container{
    border-bottom:3px solid #c41230;
    padding:12px 0;
    margin-bottom:18px;
}

.brand-row{
    display:flex;
    justify-content:space-between;
    align-items:center;
}

.logo-container{
    display:flex;
    align-items:center;
    gap:10px;
}

.logo-container img{
    width:45px;
    height:45px;
    object-fit:contain;
}

.company-name{
    font-size:28px;
    font-weight:bold;
    color:#2d2d2d;
    letter-spacing:1px;
    line-height:1;
}

.company-sub{
    font-size:6px;
    color:#040404;
    margin-top:2px;
    letter-spacing:.4px;
}

.document-title{
    color:#c41230;
    font-size:20px;
    font-weight:bold;
    letter-spacing:1px;
    text-align:right;
}

table{ width:100%; border-collapse:collapse; }

.info-table{ margin-bottom:18px; }

.info-table th{
    color:#000000;
    padding:8px;
    text-align:left;
    font-size:11px;
    width:14%;
}

.info-table td{
    border:1px solid #d9d9d9;
    padding:8px;
    height:32px;
    font-weight:bold;
}

.product-table th{
    color:#000000;
    padding:8px;
    border:1px solid #c41230;
    font-size:11px;
}

.product-table td{
    border:1px solid #d8d8d8;
    padding:8px;
    height:32px;
}

.product-table tr:nth-child(even){ background:#fafafa; }

.logo-container, .company-name, .company-sub { color: black; }

.notes{ margin-top:20px; }
.notes-title{ font-weight:bold; margin-bottom:5px; }
.notes-box{ border:1px solid #d8d8d8; min-height:80px; padding:8px; }

.signature-area{
    margin-top:55px;
    display:flex;
    justify-content:space-between;
}

.signature{ width:30%; text-align:center; }
.signature-line{ border-top:1px solid #000; margin-bottom:6px; }

.print-bar{ text-align:right; margin-bottom:14px; }
.print-bar button{
    font-family:Arial, Helvetica, sans-serif;
    font-size:12px;
    padding:8px 16px;
    background:#c41230;
    color:#fff;
    border:none;
    border-radius:4px;
    cursor:pointer;
}

@media print{
    body{ padding:0; }
    .print-bar{ display:none; }
    .product-table{ page-break-inside:auto; }
    .product-table tr{ page-break-inside:avoid; }
}
</style>
</head>
<body>

<div class="print-bar"><button onclick="window.print()">Print</button></div>

<div class="header-container">
  <div class="brand-row">
    <div class="logo-container">
      <img src="${MicronLogo}" alt="Micron Logo" onerror="this.style.display='none'">
      <div>
        <div class="company-name">MICRON</div>
        <div class="company-sub">TECHNOLOGY HOLDINGS (PVT) LTD</div>
      </div>
    </div>
    <div class="document-title">PRODUCT REQUEST FORM</div>
  </div>
</div>

<table class="info-table">
<tr>
<th>Request No</th><td>${esc((r as any).requestNo)}</td>
<th>Date</th><td>${esc(dateStr)}</td>
<th>Time</th><td>${esc(timeStr)}</td>
</tr>
<tr>
<th>Department</th><td>${esc((r as any).department)}</td>
<th>Requested By</th><td>${esc((r as any).requestedBy)}</td>
<th>Required Date</th><td>${esc(day((r as any).neededDate))}</td>
</tr>
</table>

<table class="product-table">
<tr>
<th style="width:6%;">No :</th>
<th style="width:19%;">Model No</th>
<th>Product Name</th>
<th style="width:10%;">Qty</th>
<th style="width:25%;">Remarks</th>
</tr>
${rows}
</table>

<div class="notes">
<div class="notes-title">Purpose / Notes</div>
<div class="notes-box">${esc((r as any).remarks)}</div>
</div>

<div class="signature-area">
<div class="signature"><div class="signature-line"></div>Requested By</div>
<div class="signature"><div class="signature-line"></div>Store Officer</div>
<div class="signature"><div class="signature-line"></div>Approved By</div>
</div>

<script>
  window.addEventListener('load', function () { window.focus(); window.print(); });
</script>
</body>
</html>`;
}

function printStockRequest(r: StockRequest) {
  const w = window.open('', '_blank', 'width=900,height=1000');
  if (!w) {
    window.alert('Please allow pop-ups to print the request form.');
    return;
  }
  w.document.open();
  w.document.write(buildRequestFormHtml(r));
  w.document.close();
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

export default function EmployeeRequestsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<StockRequest[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [view, setView] = useState<ViewKey>('MINE');
  const [statusFilter, setStatusFilter] = useState('');
  const [details, setDetails] = useState<StockRequest | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [itemLines, setItemLines] = useState<LineDraft[]>([newLine()]);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    // Employee-scoped endpoints — separate from /api/store/**, which stays
    // restricted to store-keeper/admin roles. The backend already returns
    // only this user's own requests, so no client-side ownership filter
    // is needed (or trustworthy) here.
    get<StockRequest[]>('/api/employee/requests').then(setRows).catch(e => setError(e.message));
    get<Item[]>('/api/employee/catalog/items').then(setItems).catch(e => setError(prev => prev || `Items: ${e.message}`));
    get<Warehouse[]>('/api/employee/catalog/warehouses').then(setWarehouses).catch(e => setError(prev => prev || `Warehouses: ${e.message}`));
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const myName = user?.fullName ?? '';

  const setLine = (key: string, patch: Partial<LineDraft>) =>
    setItemLines(prev => prev.map(l => (l.key === key ? { ...l, ...patch } : l)));
  const addLine = () => setItemLines(prev => [...prev, newLine()]);
  const removeLine = (key: string) => setItemLines(prev => (prev.length > 1 ? prev.filter(l => l.key !== key) : prev));

  const startCreate = () => {
    setF({ requestedBy: myName, department: (user as any)?.department ?? '', neededDate: today() });
    setItemLines([newLine()]);
    setEditingId(null); setFormOpen(true); setError(''); setNotice('');
  };
  const startEdit = (r: StockRequest) => {
    if (r.status !== 'PENDING') return; // safety net — edit is only ever offered for PENDING rows
    setF({ requestedBy: (r as any).requestedBy ?? myName, department: (r as any).department, neededDate: (r as any).neededDate, remarks: (r as any).remarks });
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
      requestedBy: myName,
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
      if (editingId) {
        await put(`/api/employee/requests/${editingId}`, payload);
        setNotice('Saved.');
      } else {
        const r = await post<StockRequest>('/api/employee/requests', payload);
        setNotice(`Request ${(r as any).requestNo} submitted.`);
        // Print the Micron Product Request Form — with every requested item — as soon as it's submitted.
        printStockRequest(r);
      }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const cancel = async (r: StockRequest) => {
    if (r.status !== 'PENDING') return; // can only cancel while still pending
    if (!window.confirm(`Cancel ${(r as any).requestNo}?`)) return;
    try { await put(`/api/employee/requests/${r.id}/cancel`, {}); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

  // The backend already scopes /api/employee/requests to the current user.
  const mine = useMemo(() => rows.filter(r => MINE_STATUSES.includes(r.status)), [rows]);
  const accepted = useMemo(() => rows.filter(r => ACCEPTED_STATUSES.includes(r.status)), [rows]);

  const inView = (v: ViewKey) => (v === 'MINE' ? mine : v === 'ACCEPTED' ? accepted : rows);

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return inView(view).filter(r => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (!n) return true;
      const itemNames = linesOf(r).map(l => l.item?.name ?? '');
      return [(r as any).requestNo, (r as any).department, (r as any).remarks, ...itemNames]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, mine, accepted, view, statusFilter, q]);

  /** Only the statuses present in this view, so no option returns nothing. */
  const statuses = useMemo(
    () => Array.from(new Set(inView(view).map(r => r.status))).sort(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, mine, accepted, view],
  );

  const filtersOn = !!q.trim() || !!statusFilter;
  const clearFilters = () => { setQ(''); setStatusFilter(''); };

  const qtyOf = (r: StockRequest) =>
    linesOf(r).reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

  /* One CSV line per requested item, with the request header repeated — that
     is the shape the store picks against, not one row per request. */
  type ExportRow = { r: StockRequest; l: StockRequestLine; n: number };
  const exportRows: ExportRow[] = shown.flatMap(r => {
    const lines = linesOf(r);
    return lines.length
      ? lines.map((l, i) => ({ r, l, n: i + 1 }))
      : [{ r, l: { quantity: 0 } as StockRequestLine, n: 1 }];
  });

  const REQUEST_CSV: CsvColumn<ExportRow>[] = [
    { header: 'Request No', value: x => (x.r as any).requestNo },
    { header: 'Raised On', value: x => csvDateTime((x.r as any).createdAt) },
    { header: 'Requested By', value: x => (x.r as any).requestedBy },
    { header: 'Department', value: x => (x.r as any).department },
    { header: 'Needed Date', value: x => csvDate((x.r as any).neededDate) },
    { header: 'Status', value: x => x.r.status },
    { header: 'Line', value: x => x.n },
    { header: 'Item Code', value: x => x.l.item?.itemCode },
    { header: 'Item', value: x => x.l.item?.name },
    { header: 'Warehouse', value: x => x.l.warehouse?.warehouseName },
    { header: 'Quantity', value: x => x.l.quantity },
    { header: 'Line Remarks', value: x => x.l.remarks },
    { header: 'Purpose / Notes', value: x => (x.r as any).remarks },
  ];

  const detailRows = (r: StockRequest): DetailRow[] => [
    { label: 'Request no', value: <b className="mono">{(r as any).requestNo}</b> },
    { label: 'Status', value: <span className={`state ${tone(r.status)}`}>{r.status.toLowerCase()}</span> },
    { label: 'Requested by', value: (r as any).requestedBy },
    { label: 'Department', value: (r as any).department },
    { label: 'Needed date', value: day((r as any).neededDate) },
    { label: 'Raised on', value: csvDateTime((r as any).createdAt) || '—' },
    { label: 'Items', value: String(linesOf(r).length) },
    { label: 'Total quantity', value: <b>{qtyOf(r)}</b> },
    { label: 'Purpose / notes', value: (r as any).remarks, full: true },
  ];

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Requests</div>
          <div className="v">{shown.length}</div>
          <div className="s">of {rows.length} you have raised</div>
        </div>
        <div className={`fig${rows.filter(r => r.status === 'PENDING').length ? ' amber' : ''}`}>
          <div className="k">Pending</div>
          <div className="v">{rows.filter(r => r.status === 'PENDING').length}</div>
          <div className="s">waiting on the store</div>
        </div>
        <div className="fig green">
          <div className="k">Accepted</div>
          <div className="v">{accepted.length}</div>
          <div className="s">approved or issued</div>
        </div>
        <div className="fig">
          <div className="k">Units requested</div>
          <div className="v">{shown.reduce((n, r) => n + qtyOf(r), 0).toLocaleString()}</div>
          <div className="s">across the filtered requests</div>
        </div>
      </div>

      {formOpen && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setFormOpen(false); }}
        >
        <form className="modal-panel form-modal wide" onSubmit={save} role="dialog" aria-modal="true">
          <div className="modal-head">
            <h3>{editingId ? 'Edit request' : 'New stock request'}</h3>
            <button type="button" className="modal-close" onClick={() => setFormOpen(false)} aria-label="Close">
              &times;
            </button>
          </div>
          <div className="modal-body">
            <div className="subcards one"><SubCard title="Request Details">
              <div className="fgrid">
                <Field label="Requested By"><input value={f.requestedBy ?? myName} disabled /></Field>
                <Field label="Department"><input value={f.department ?? ''} onChange={e => set('department', e.target.value)} placeholder="IT / Sales / Service" /></Field>
                <Field label="Needed Date"><input type="date" value={f.neededDate ?? ''} onChange={e => set('neededDate', e.target.value)} /></Field>
                <Field label="Purpose / Notes" span={3}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} placeholder="Why this stock is needed" /></Field>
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

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save changes' : 'Submit request'}</button>
            </div>
          </div>
        </form>
        </div>
      )}

      <div className="panel">
        <div className="panel-head">
          <h2>{VIEWS.find(v => v.key === view)?.label}</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv(`stock-requests-${view.toLowerCase()}`, REQUEST_CSV, exportRows)}
              disabled={exportRows.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>
              ＋ New request
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="er-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="er-q"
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

          <div className="fb-field fb-report">
            <label htmlFor="er-view">View</label>
            <select id="er-view" className="tbar-select" value={view}
                    onChange={e => { setView(e.target.value as ViewKey); setStatusFilter(''); }}>
              {VIEWS.map(v => (
                <option key={v.key} value={v.key}>
                  {v.label} ({v.key === 'MINE' ? mine.length : v.key === 'ACCEPTED' ? accepted.length : rows.length})
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="er-status">Status</label>
            <select id="er-status" className="tbar-select"
                    value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All statuses ({inView(view).length})</option>
              {statuses.map(st => (
                <option key={st} value={st}>
                  {st.toLowerCase()} ({inView(view).filter(r => r.status === st).length})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 16px 0' }}>
          Double-click a request to see full details.
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Request No</th><th>Items</th><th style={{ textAlign: 'right' }}>Total Qty</th><th>Needed</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(r => {
                const lines = linesOf(r);
                const totalQty = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
                return (
                  <tr key={r.id} className="dbl" onDoubleClick={() => setDetails(r)}>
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
                    <td style={{ textAlign: 'right' }}>{totalQty}</td>
                    <td>{day((r as any).neededDate)}</td>
                    <td><span className={`state ${tone(r.status)}`}>{r.status.toLowerCase()}</span></td>
                    <td><div className="inline-actions">
                      {r.status === 'PENDING' && <>
                        <button className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => cancel(r)}>Cancel</button>
                      </>}
                      <button
                        className="btn btn-sm"
                        style={{ background: '#c41230', color: '#fff', border: 'none' }}
                        onClick={() => printStockRequest(r)}
                      >
                        Print
                      </button>
                    </div></td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty">
                    {rows.length === 0
                      ? 'No requests yet.'
                      : filtersOn ? 'No request matches these filters.' : 'Nothing in this view.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {details && (
        <DetailsModal
          title={`Request ${(details as any).requestNo}`}
          subtitle={[(details as any).department, day((details as any).neededDate)].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <>
              {details.status === 'PENDING' && (
                <button type="button" className="btn btn-ghost"
                        onClick={() => { const r = details; setDetails(null); startEdit(r); }}>
                  Edit request
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => printStockRequest(details)}>
                Print
              </button>
            </>
          }
        >
          {linesOf(details).length > 0 && (
            <>
              <h4 style={{ margin: '16px 0 8px', fontSize: 13 }}>Requested items</h4>
              <table>
                <thead>
                  <tr><th>#</th><th>Item</th><th>Warehouse</th><th>Qty</th><th>Remarks</th></tr>
                </thead>
                <tbody>
                  {linesOf(details).map((l, i) => (
                    <tr key={l.id ?? i}>
                      <td>{i + 1}</td>
                      <td>
                        <b>{l.item?.name ?? '—'}</b>
                        {l.item?.itemCode && (
                          <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{l.item.itemCode}</div>
                        )}
                      </td>
                      <td>{l.warehouse?.warehouseName ?? '—'}</td>
                      <td style={{ fontWeight: 700 }}>{l.quantity}</td>
                      <td>{l.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </DetailsModal>
      )}
    </>
  );
}