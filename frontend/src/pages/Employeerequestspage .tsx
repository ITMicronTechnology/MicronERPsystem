import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put } from '../api/client';
import { Item, Warehouse } from '../api/invTypes';
import { StockRequest, day, today } from '../api/storeTypes';
import { SecHead, SubCard, Field, SearchBox, AddButton, Pill } from '../pages/commercial/ui';
import { IcClose } from '../components/icons';
import { useAuth } from '../auth/AuthContext';
import MicronLogo from './MicronLogo.png';

const PILL: Record<string, string> = { PENDING: 'pill-amber', APPROVED: 'pill-blue', ISSUED: 'pill-green', REJECTED: 'pill-red', CANCELLED: 'pill-blue' };

// Statuses that still belong to the employee's own working list.
const MINE_STATUSES = ['PENDING', 'REJECTED', 'CANCELLED'];
// Statuses that have moved to the "other side" — approved/issued, view only.
const ACCEPTED_STATUSES = ['APPROVED', 'ISSUED'];

// ---------------------------------------------------------------------------
// Print: "Micron Product Request Form"
// Builds the exact same paper form as the company template, filled in with
// the details of a single stock request, and opens the browser print dialog.
// ---------------------------------------------------------------------------
const esc = (v: unknown) => (v ?? '').toString().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function buildRequestFormHtml(r: StockRequest): string {
  const created = r.createdAt ? new Date(r.createdAt) : new Date();
  const dateStr = created.toLocaleDateString();
  const timeStr = created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const remarksText = [r.remarks, r.warehouse ? `Issue from: ${r.warehouse.warehouseName}` : null].filter(Boolean).join(' — ');

  const blankRows = Array.from({ length: 9 })
    .map((_, i) => `<tr><td>${i + 2}</td><td></td><td></td><td></td><td></td></tr>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Product Request Form - ${esc(r.requestNo)}</title>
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
.notes-box{ border:1px solid #d8d8d8; height:80px; padding:8px; }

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
<th>Request No</th><td>${esc(r.requestNo)}</td>
<th>Date</th><td>${esc(dateStr)}</td>
<th>Time</th><td>${esc(timeStr)}</td>
</tr>
<tr>
<th>Department</th><td>${esc(r.department)}</td>
<th>Requested By</th><td>${esc(r.requestedBy)}</td>
<th>Required Date</th><td>${esc(day(r.neededDate))}</td>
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
<tr><td>1</td><td>${esc(r.item?.itemCode)}</td><td>${esc(r.item?.name)}</td><td>${esc(r.quantity)}</td><td>${esc(r.remarks)}</td></tr>
${blankRows}
</table>

<div class="notes">
<div class="notes-title">Purpose / Notes</div>
<div class="notes-box">${esc(remarksText)}</div>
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

export default function EmployeeRequestsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<StockRequest[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'MINE' | 'ACCEPTED'>('MINE');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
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

  const startCreate = () => {
    setF({ requestedBy: myName, department: (user as any)?.department ?? '', neededDate: today(), quantity: 1 });
    setEditingId(null); setFormOpen(true); setError(''); setNotice('');
  };
  const startEdit = (r: StockRequest) => {
    if (r.status !== 'PENDING') return; // safety net — edit is only ever offered for PENDING rows
    setF({ requestedBy: r.requestedBy ?? myName, department: r.department, itemId: r.item?.id, warehouseId: r.warehouse?.id, quantity: r.quantity, neededDate: r.neededDate, remarks: r.remarks });
    setEditingId(r.id); setFormOpen(true); setError(''); setNotice('');
  };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.itemId) { setError('Choose an item.'); return; }
    const payload = { requestedBy: myName, department: f.department, itemId: Number(f.itemId), warehouseId: f.warehouseId ? Number(f.warehouseId) : null, quantity: Number(f.quantity), neededDate: f.neededDate || null, remarks: f.remarks };
    try {
      if (editingId) {
        await put(`/api/employee/requests/${editingId}`, payload);
        setNotice('Saved.');
      } else {
        const r = await post<StockRequest>('/api/employee/requests', payload);
        setNotice(`Request ${r.requestNo} submitted.`);
        // Print the Micron Product Request Form as soon as a new request goes in.
        printStockRequest(r);
      }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const cancel = async (r: StockRequest) => {
    if (r.status !== 'PENDING') return; // can only cancel while still pending
    if (!window.confirm(`Cancel ${r.requestNo}?`)) return;
    try { await put(`/api/employee/requests/${r.id}/cancel`, {}); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

  // The backend already scopes /api/employee/requests to the current user.
  const mine = useMemo(() => rows.filter(r => MINE_STATUSES.includes(r.status)), [rows]);
  const accepted = useMemo(() => rows.filter(r => ACCEPTED_STATUSES.includes(r.status)), [rows]);

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    const base = tab === 'MINE' ? mine : accepted;
    return base.filter(r => !n || [r.requestNo, r.item?.name, r.department].some(v => (v ?? '').toLowerCase().includes(n)));
  }, [mine, accepted, tab, q]);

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
                <Field label="Requested By"><input value={f.requestedBy ?? myName} disabled /></Field>
                <Field label="Department"><input value={f.department ?? ''} onChange={e => set('department', e.target.value)} placeholder="IT / Sales / Service" /></Field>
                <Field label="Item" required>
                  <select value={f.itemId ?? ''} onChange={e => set('itemId', e.target.value)}>
                    <option value="">— select item —</option>
                    {items.map(it => <option key={it.id} value={it.id}>{it.itemCode ? it.itemCode + ' · ' : ''}{it.name}</option>)}
                  </select>
                </Field>
                <Field label="Warehouse (to issue from)">
                  <select value={f.warehouseId ?? ''} onChange={e => set('warehouseId', e.target.value)}>
                    <option value="">— none —</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                  </select>
                </Field>
                <Field label="Quantity" required><input type="number" min="1" value={f.quantity ?? 1} onChange={e => set('quantity', e.target.value)} /></Field>
                <Field label="Needed Date"><input type="date" value={f.neededDate ?? ''} onChange={e => set('neededDate', e.target.value)} /></Field>
                <Field label="Remarks" span={3}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
              </div>
            </SubCard></div>
            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save' : 'Submit Request'}</button>
            </div>
          </div>
        </form>
      )}

      <div className="panel">
        <div className="panel-head">
          <div className="seg-filter">
            <button type="button" className={tab === 'MINE' ? 'on' : ''} onClick={() => setTab('MINE')}>My Requests</button>
            <button type="button" className={tab === 'ACCEPTED' ? 'on' : ''} onClick={() => setTab('ACCEPTED')}>Accepted</button>
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Search request..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Request No</th><th>Item</th><th style={{ textAlign: 'right' }}>Qty</th><th>Needed</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.id}>
                  <td className="doc">{r.requestNo}<div className="muted">{day(r.createdAt)}</div></td>
                  <td><b>{r.item?.name ?? '—'}</b>{r.warehouse && <div className="muted">{r.warehouse.warehouseName}</div>}</td>
                  <td style={{ textAlign: 'right' }}>{r.quantity}</td>
                  <td>{day(r.neededDate)}</td>
                  <td><Pill cls={PILL[r.status]}>{r.status}</Pill></td>
                  <td><div className="inline-actions">
                    {tab === 'MINE' && r.status === 'PENDING' && <>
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
              ))}
              {shown.length === 0 && <tr><td colSpan={6} className="empty">{tab === 'MINE' ? 'No requests.' : 'Nothing accepted yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}