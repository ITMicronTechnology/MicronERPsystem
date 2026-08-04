import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Warehouse } from '../../api/invTypes';
import { DeliveryAdvice, DeliveryAdviceLine, day, today } from '../../api/storeTypes';
import { SecHead, SubCard, Field, SearchBox, AddButton, Pill } from '../commercial/ui';
import { IcClose, IcPrinter } from '../../components/icons';
import logoRed from '../store/logo_red.png';
import '../store/DeliveryAdvice .css';

const PILL: Record<string, string> = { DRAFT: 'pill-amber', ISSUED: 'pill-blue', DELIVERED: 'pill-green', CANCELLED: 'pill-red' };
const STAMP: Record<string, { bg: string; fg: string; border: string }> = {
  DRAFT: { bg: '#fff8e6', fg: '#92650a', border: '#e8b64a' },
  ISSUED: { bg: '#eaf2ff', fg: '#1d4f9e', border: '#5c8fe0' },
  DELIVERED: { bg: '#eaf8ee', fg: '#1e6b39', border: '#4caf6f' },
  CANCELLED: { bg: '#fdeceb', fg: '#a02c22', border: '#e07268' },
};
const emptyLine = (): DeliveryAdviceLine => ({ itemCode: '', description: '', serialNo: '', quantity: 1, warranty: '', remarks: '' });

export default function DeliveryAdvicePage() {
  const [rows, setRows] = useState<DeliveryAdvice[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [lines, setLines] = useState<DeliveryAdviceLine[]>([emptyLine()]);
  const [printDoc, setPrintDoc] = useState<DeliveryAdvice | null>(null);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    get<DeliveryAdvice[]>('/api/store/advices').then(setRows).catch(e => setError(e.message));
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));
  const setLine = (i: number, k: keyof DeliveryAdviceLine, v: any) => setLines(ls => ls.map((l, idx) => idx === i ? { ...l, [k]: v } : l));

  const startCreate = () => { setF({ deliveryDate: today(), status: 'DRAFT' }); setLines([emptyLine()]); setEditingId(null); setFormOpen(true); setError(''); setNotice(''); };
  const startEdit = (a: DeliveryAdvice) => {
    setF({ ...a, warehouseId: a.warehouse?.id ?? null });
    setLines(a.lines.length ? a.lines.map(l => ({ ...l })) : [emptyLine()]);
    setEditingId(a.id); setFormOpen(true); setError(''); setNotice('');
  };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.customerName?.trim()) { setError('Customer name is required.'); return; }
    const payload = {
      deliveryDate: f.deliveryDate || null, customerName: f.customerName, address: f.address, contactNo: f.contactNo,
      reference: f.reference, vehicleNo: f.vehicleNo, driverName: f.driverName, preparedBy: f.preparedBy,
      warehouseId: f.warehouseId ? Number(f.warehouseId) : null, status: f.status || 'DRAFT', remarks: f.remarks,
      lines: lines.filter(l => l.description.trim()).map(l => ({ ...l, quantity: Number(l.quantity) || 1 })),
    };
    try {
      if (editingId) { await put(`/api/store/advices/${editingId}`, payload); setNotice('Saved.'); }
      else { const a = await post<DeliveryAdvice>('/api/store/advices', payload); setNotice(`Created ${a.adviceNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const remove = async (a: DeliveryAdvice) => { if (!window.confirm(`Delete ${a.adviceNo}?`)) return; try { await del(`/api/store/advices/${a.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

  const doPrint = (a: DeliveryAdvice) => setPrintDoc(a);
  useEffect(() => { if (!printDoc) return; const t = setTimeout(() => window.print(), 120); return () => clearTimeout(t); }, [printDoc]);

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(a => !n || [a.adviceNo, a.customerName, a.reference, a.vehicleNo].some(v => (v ?? '').toLowerCase().includes(n)));
  }, [rows, q]);

  const totalQty = printDoc ? printDoc.lines.reduce((s, l) => s + (Number(l.quantity) || 0), 0) : 0;
  const stamp = printDoc ? (STAMP[printDoc.status] ?? STAMP.DRAFT) : STAMP.DRAFT;

  return (
    <>
      <SecHead title="Delivery Advice"><AddButton label="New Delivery Advice" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {formOpen && (
        <form className="panel no-print" onSubmit={save} style={{ marginBottom: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? 'Edit Delivery Advice' : 'New Delivery Advice'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Delivery Details">
              <div className="fgrid">
                <Field label="Customer Name" required><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} /></Field>
                <Field label="Contact No"><input value={f.contactNo ?? ''} onChange={e => set('contactNo', e.target.value)} /></Field>
                <Field label="Delivery Date"><input type="date" value={f.deliveryDate ?? ''} onChange={e => set('deliveryDate', e.target.value)} /></Field>
                <Field label="Reference (order / invoice)"><input value={f.reference ?? ''} onChange={e => set('reference', e.target.value)} /></Field>
                <Field label="Vehicle No"><input value={f.vehicleNo ?? ''} onChange={e => set('vehicleNo', e.target.value)} /></Field>
                <Field label="Driver Name"><input value={f.driverName ?? ''} onChange={e => set('driverName', e.target.value)} /></Field>
                <Field label="Prepared By"><input value={f.preparedBy ?? ''} onChange={e => set('preparedBy', e.target.value)} /></Field>
                <Field label="From Warehouse">
                  <select value={f.warehouseId ?? ''} onChange={e => set('warehouseId', e.target.value)}>
                    <option value="">— none —</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                  </select>
                </Field>
                <Field label="Status">
                  <select value={f.status ?? 'DRAFT'} onChange={e => set('status', e.target.value)}>
                    {['DRAFT', 'ISSUED', 'DELIVERED', 'CANCELLED'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Address" span={3}><textarea value={f.address ?? ''} onChange={e => set('address', e.target.value)} /></Field>
                <Field label="Remarks" span={3}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
              </div>
            </SubCard></div>

            <div style={{ padding: '4px 0 12px' }}>
              <table className="items-table">
                <thead><tr><th>Item Code</th><th>Description</th><th>Serial No</th><th style={{ width: 60 }}>Qty</th><th>Warranty</th><th>Remarks</th><th style={{ width: 40 }} /></tr></thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i}>
                      <td><input value={l.itemCode ?? ''} onChange={e => setLine(i, 'itemCode', e.target.value)} /></td>
                      <td><input value={l.description} onChange={e => setLine(i, 'description', e.target.value)} placeholder="Item description" /></td>
                      <td><input value={l.serialNo ?? ''} onChange={e => setLine(i, 'serialNo', e.target.value)} /></td>
                      <td><input type="number" min="1" value={l.quantity} onChange={e => setLine(i, 'quantity', Number(e.target.value))} /></td>
                      <td><input value={l.warranty ?? ''} onChange={e => setLine(i, 'warranty', e.target.value)} /></td>
                      <td><input value={l.remarks ?? ''} onChange={e => setLine(i, 'remarks', e.target.value)} /></td>
                      <td><button type="button" className="btn btn-danger btn-sm" onClick={() => setLines(ls => ls.filter((_, idx) => idx !== i))} aria-label="Remove"><IcClose width={13} height={13} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 10 }} onClick={() => setLines(ls => [...ls, emptyLine()])}>Add line</button>
            </div>

            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save' : 'Create Advice'}</button>
            </div>
          </div>
        </form>
      )}

      <div className="panel no-print">
        <div className="panel-head"><h2>Delivery Advices</h2><SearchBox value={q} onChange={setQ} placeholder="Search advice / customer..." /></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Advice No</th><th>Customer</th><th>Delivery Date</th><th>Vehicle</th><th>Lines</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(a => (
                <tr key={a.id}>
                  <td className="doc">{a.adviceNo}</td>
                  <td><b>{a.customerName ?? '—'}</b>{a.reference && <div className="muted">{a.reference}</div>}</td>
                  <td>{day(a.deliveryDate)}</td>
                  <td>{a.vehicleNo ?? '—'}</td>
                  <td>{a.lines.length}</td>
                  <td><Pill cls={PILL[a.status]}>{a.status}</Pill></td>
                  <td><div className="inline-actions">
                    <button className="btn btn-primary btn-sm" onClick={() => doPrint(a)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><IcPrinter width={14} height={14} />Print</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(a)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(a)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={7} className="empty">No delivery advices.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* print document */}
      {printDoc && (
        <div className="print-area">
          <div className="da-doc">
            <div className="da-letterhead">
              <div className="da-brand">
                <img src={logoRed} alt="Micron" />
                <div className="da-brand-text">
                  <div className="name">MICRON</div>
                  <div className="sub">Technology Holdings (Pvt) Ltd</div>
                </div>
              </div>
              <div className="da-title-block">
                <div className="title">DELIVERY ADVICE</div>
                <div className="no">{printDoc.adviceNo}</div>
                <div className="date">{day(printDoc.deliveryDate)}</div>
                <div className="da-stamp" style={{ background: stamp.bg, color: stamp.fg, borderColor: stamp.border }}>{printDoc.status}</div>
              </div>
            </div>

            <div className="da-meta">
              <div className="da-meta-col">
                <div className="row"><span className="k">Customer</span><span className="v">{printDoc.customerName ?? '—'}</span></div>
                <div className="row"><span className="k">Address</span><span className="v">{printDoc.address ?? '—'}</span></div>
                <div className="row"><span className="k">Contact No</span><span className="v">{printDoc.contactNo ?? '—'}</span></div>
              </div>
              <div className="da-meta-col">
                <div className="row"><span className="k">Reference</span><span className="v">{printDoc.reference ?? '—'}</span></div>
                <div className="row"><span className="k">Vehicle No</span><span className="v">{printDoc.vehicleNo ?? '—'}</span></div>
                <div className="row"><span className="k">Driver</span><span className="v">{printDoc.driverName ?? '—'}</span></div>
              </div>
            </div>

            <table className="items">
              <thead>
                <tr><th style={{ width: 34 }}>#</th><th>Item Code</th><th>Description</th><th>Serial No</th><th className="num" style={{ width: 50 }}>Qty</th><th>Warranty</th></tr>
              </thead>
              <tbody>
                {printDoc.lines.map((l, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{l.itemCode ?? ''}</td>
                    <td>{l.description}</td>
                    <td>{l.serialNo ?? ''}</td>
                    <td className="num">{l.quantity}</td>
                    <td>{l.warranty ?? ''}</td>
                  </tr>
                ))}
                {printDoc.lines.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: '#999' }}>No items</td></tr>}
              </tbody>
              {printDoc.lines.length > 0 && (
                <tfoot>
                  <tr><td colSpan={4} style={{ textAlign: 'right' }}>Total Quantity</td><td className="num">{totalQty}</td><td /></tr>
                </tfoot>
              )}
            </table>

            {printDoc.remarks && <div className="da-remarks"><b>Remarks: </b>{printDoc.remarks}</div>}

            <div className="da-sign">
              <div className="box">Prepared by{printDoc.preparedBy ? `: ${printDoc.preparedBy}` : ''}</div>
              <div className="box">Driver / Carrier</div>
              <div className="box">Received by (Name, Signature &amp; Date)</div>
            </div>

            <div className="da-footnote">This is a computer-generated document issued by Micron Technology Holdings (Pvt) Ltd.</div>
          </div>
        </div>
      )}
    </>
  );
}