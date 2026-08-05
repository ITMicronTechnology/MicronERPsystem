import { FormEvent, Fragment, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Quotation, QuoteChannel, money, amt, num } from '../../api/commercialTypes';
import { ClientRec } from '../../api/types';
import { IcClose, IcExport, IcFilter } from '../../components/icons';
import {
  Crumbs, SecHead, Tabs, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill, QUOTE_PILL,
} from './ui';

export interface QChannelCfg {
  channel: QuoteChannel;
  apiBase: string;                 // '/api/proc/promises' | '/api/sales/quotations'
  usesChannelParam?: boolean;
  section: string;                 // breadcrumb / titles
  addLabel: string;
  dateMode: 'enter' | 'received';
  showReceivedMode?: boolean;
  showContactNo?: boolean;
  showClosingTime?: boolean;
  showSendingMethod?: boolean;
  showPromiseWorkflow?: boolean;
  showContactPerson?: boolean;
  showValidity?: boolean;
  showUploadedBy?: boolean;
  showCommission?: boolean;
  showComplementary?: boolean;
}

type Line = { item: string; qty: number | null; vendor: string; brand: string; model: string; warranty: string; costPrice: number | null; quotedPrice: number | null; vatPercent: number | null };
const emptyLine = (): Line => ({ item: '', qty: 1, vendor: '', brand: '', model: '', warranty: '', costPrice: null, quotedPrice: null, vatPercent: 18 });
const TABS = ['General', 'Items', 'Pricing', 'Delivery', 'Completion'];

export default function QuotationPage({ cfg }: { cfg: QChannelCfg }) {
  const [rows, setRows] = useState<Quotation[]>([]);
  const [clients, setClients] = useState<ClientRec[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [tab, setTab] = useState('General');
  const [f, setF] = useState<Record<string, any>>({});
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const listUrl = cfg.usesChannelParam ? `${cfg.apiBase}?channel=${cfg.channel}` : cfg.apiBase;
  const custUrl = `/api/${cfg.apiBase.split('/')[2]}/customers`;
  const load = () => {
    get<Quotation[]>(listUrl).then(setRows).catch(e => setError(e.message));
    get<ClientRec[]>(custUrl).then(setClients).catch(() => {});
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [cfg.channel]);

  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));
  const setLine = (i: number, k: keyof Line, v: any) => setLines(ls => ls.map((l, idx) => idx === i ? { ...l, [k]: v } : l));

  const totals = useMemo(() => {
    let cost = 0, quoted = 0, vat = 0, grand = 0, margin = 0;
    for (const l of lines) {
      const qy = l.qty ?? 0, cp = l.costPrice ?? 0, qp = l.quotedPrice ?? 0, vp = l.vatPercent ?? 0;
      const net = qp * qy, lvat = net * vp / 100;
      cost += cp * qy; quoted += net; vat += lvat; grand += net + lvat; margin += (qp - cp) * qy;
    }
    const marginPct = quoted > 0 ? (margin / quoted) * 100 : 0;
    return { cost, quoted, vat, grand, margin, marginPct };
  }, [lines]);

  const startCreate = () => {
    const t = new Date().toISOString().slice(0, 10);
    setF({ enterDate: t, receivedDate: t, quotationStatus: 'Draft', orderConfirmation: false, commission: false, jobComplete: false });
    setLines([emptyLine()]); setEditingId(null); setTab('General'); setFormOpen(true); setError(''); setNotice('');
  };
  const startEdit = (row: Quotation) => {
    setF({ ...row, customerId: row.customer?.id ?? null });
    setLines(row.lines.length ? row.lines.map(l => ({ item: l.item, qty: l.qty, vendor: l.vendor ?? '', brand: l.brand ?? '', model: l.model ?? '', warranty: l.warranty ?? '', costPrice: l.costPrice, quotedPrice: l.quotedPrice, vatPercent: l.vatPercent })) : [emptyLine()]);
    setEditingId(row.id); setTab('General'); setFormOpen(true); setError(''); setNotice('');
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    const payload = { ...f, channel: cfg.channel, lines: lines.filter(l => l.item.trim()) };
    try {
      if (editingId) { await put(`${cfg.apiBase}/${editingId}`, payload); setNotice('Saved.'); }
      else { const r = await post<Quotation>(cfg.apiBase, payload); setNotice(`Created ${r.quotationNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const remove = async (row: Quotation) => {
    if (!window.confirm(`Delete ${row.quotationNo}?`)) return;
    try { await del(`${cfg.apiBase}/${row.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  const shown = rows.filter(r => {
    const n = q.trim().toLowerCase();
    return !n || [r.quotationNo, r.customer?.customerName, r.customerName, r.salesPerson].some(v => (v ?? '').toLowerCase().includes(n));
  });

  return (
    <>
      <Crumbs trail={[cfg.section]} />
      <SecHead title={cfg.section}>
        <button className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><IcExport width={15} height={15} />Export</button>
        <button className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><IcFilter width={15} height={15} />Filter</button>
        <AddButton label={cfg.addLabel} onClick={startCreate} />
      </SecHead>

      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {/* ---------- LIST ---------- */}
      <div className="panel">
        <div className="panel-head">
          <h2>{cfg.section} List</h2>
          <SearchBox value={q} onChange={setQ} placeholder="Search customer..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr>
              <th>Quotation No</th><th>Customer</th><th>Sales Person</th><th>Status</th>
              <th className="icell" style={{ textAlign: 'right' }}>Total</th><th className="icell" style={{ textAlign: 'right' }}>Margin</th>
              <th>Confirmed</th><th>Action</th>
            </tr></thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.id} className={`row-click ${editingId === r.id ? 'row-sel' : ''}`}>
                  <td className="doc" onClick={() => startEdit(r)}>{r.quotationNo}</td>
                  <td onClick={() => startEdit(r)}><b>{r.customer?.customerName || r.customerName || '—'}</b></td>
                  <td>{r.salesPerson ?? '—'}</td>
                  <td><Pill cls={QUOTE_PILL[r.quotationStatus ?? ''] ?? 'pill-amber'}>{r.quotationStatus ?? '—'}</Pill></td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(r.grandTotal)}</td>
                  <td className="icell" style={{ textAlign: 'right', color: r.profitMargin >= 0 ? 'var(--green)' : 'var(--red)' }}>{money(r.profitMargin)}</td>
                  <td>{r.orderConfirmation ? <Pill cls="pill-green">Confirmed</Pill> : <Pill cls="pill-amber">Not Confirmed</Pill>}</td>
                  <td><div className="inline-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(r)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={8} className="empty">No records yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------- DETAIL FORM ---------- */}
      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? `${cfg.section} Details` : `New ${cfg.section}`}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div style={{ padding: '0 20px' }}><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>

          <div className="panel-body">
            {tab === 'General' && (
              <div className="subcards">
                <SubCard title="Customer & Basic Details" span2>
                  <div className="fgrid">
                    {cfg.dateMode === 'enter'
                      ? <Field label="Enter Date" required><input type="date" value={f.enterDate ?? ''} onChange={e => set('enterDate', e.target.value || null)} /></Field>
                      : <Field label="Received Date" required><input type="date" value={f.receivedDate ?? ''} onChange={e => set('receivedDate', e.target.value || null)} /></Field>}
                    {cfg.showReceivedMode && <Field label="Received Mode"><input value={f.receivedMode ?? ''} onChange={e => set('receivedMode', e.target.value)} placeholder="Email / Post / Phone" /></Field>}
                    <Field label="Entered By" required><input value={f.enteredBy ?? ''} onChange={e => set('enteredBy', e.target.value)} /></Field>
                    {cfg.showContactNo && <Field label="Contact No"><input value={f.contactNo ?? ''} onChange={e => set('contactNo', e.target.value)} /></Field>}
                    <Field label="Closing Date" required><input type="date" value={f.closingDate ?? ''} onChange={e => set('closingDate', e.target.value || null)} /></Field>
                    {cfg.showClosingTime && <Field label="Closing Time"><input value={f.closingTime ?? ''} onChange={e => set('closingTime', e.target.value)} placeholder="17:00" /></Field>}
                    {cfg.showSendingMethod && <Field label="Sending Method"><input value={f.sendingMethod ?? ''} onChange={e => set('sendingMethod', e.target.value)} /></Field>}
                    <Field label="Quotation Status" required>
                      <select value={f.quotationStatus ?? 'Draft'} onChange={e => set('quotationStatus', e.target.value)}>
                        {['Draft', 'Open', 'Sent', 'Won', 'Lost'].map(s => <option key={s}>{s}</option>)}
                      </select></Field>
                    <Field label="Customer" required>
                      <select value={f.customerId ?? ''} onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}>
                        <option value="">— select / free text —</option>
                        {clients.map(c => <option key={c.id} value={c.id}>{c.customerName}</option>)}
                      </select></Field>
                    <Field label="Customer (free text)"><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} /></Field>
                    <Field label="Customer Reference"><input value={f.customerReference ?? ''} onChange={e => set('customerReference', e.target.value)} placeholder="CEB/IT/2026/045" /></Field>
                    <Field label="Our Reference"><input className="ro" readOnly value={editingId ? (f.quotationNo ?? '') : 'auto-generated'} /></Field>
                    <Field label="Sales Person" required><input value={f.salesPerson ?? ''} onChange={e => set('salesPerson', e.target.value)} /></Field>
                    {cfg.showContactPerson && <Field label="Contact Person"><input value={f.contactPerson ?? ''} onChange={e => set('contactPerson', e.target.value)} /></Field>}
                    {cfg.showContactPerson && <Field label="Contact Number"><input value={f.contactNo ?? ''} onChange={e => set('contactNo', e.target.value)} /></Field>}
                  </div>
                </SubCard>

                {cfg.showPromiseWorkflow && (
                  <SubCard title="Promise Workflow" span2>
                    <div className="fgrid">
                      <Field label="Type" required><input value={f.type ?? ''} onChange={e => set('type', e.target.value)} placeholder="Sales Promise" /></Field>
                      <Field label="Action"><input value={f.action ?? ''} onChange={e => set('action', e.target.value)} placeholder="Follow Up" /></Field>
                      <Field label="Version"><input value={f.version ?? ''} onChange={e => set('version', e.target.value)} placeholder="1" /></Field>
                      <Field label="Entity" required><input value={f.entity ?? ''} onChange={e => set('entity', e.target.value)} placeholder="Head Office" /></Field>
                      <Field label="Title"><input value={f.title ?? ''} onChange={e => set('title', e.target.value)} /></Field>
                      <Field label="Reference No"><input value={f.referenceNo ?? ''} onChange={e => set('referenceNo', e.target.value)} placeholder="REF-00045" /></Field>
                      <Field label="Column 1"><input value={f.column1 ?? ''} onChange={e => set('column1', e.target.value)} /></Field>
                      <Field label="Column 2"><input value={f.column2 ?? ''} onChange={e => set('column2', e.target.value)} /></Field>
                      <Field label="Location"><input value={f.location ?? ''} onChange={e => set('location', e.target.value)} placeholder="Colombo" /></Field>
                      <Field label="Done / Not Done">
                        <select value={f.jobComplete ? 'done' : 'not'} onChange={e => set('jobComplete', e.target.value === 'done')}>
                          <option value="not">Not Done</option><option value="done">Done</option>
                        </select></Field>
                    </div>
                  </SubCard>
                )}
              </div>
            )}

            {tab === 'Items' && (
              <div style={{ padding: '18px 0' }}>
                <table className="items-table">
                  <thead><tr>
                    <th>Item</th><th style={{ width: 60 }}>Qty</th><th>Vendor</th><th>Brand</th><th>Model</th><th>Warranty</th>
                    <th style={{ width: 110 }}>Cost/Unit</th><th style={{ width: 110 }}>Quoted</th><th style={{ width: 70 }}>VAT%</th><th style={{ width: 40 }} />
                  </tr></thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={i}>
                        <td><input value={l.item} onChange={e => setLine(i, 'item', e.target.value)} placeholder="UPS 10KVA" /></td>
                        <td><input type="number" min="1" value={l.qty ?? ''} onChange={e => setLine(i, 'qty', num(e.target.value))} /></td>
                        <td><input value={l.vendor} onChange={e => setLine(i, 'vendor', e.target.value)} /></td>
                        <td><input value={l.brand} onChange={e => setLine(i, 'brand', e.target.value)} /></td>
                        <td><input value={l.model} onChange={e => setLine(i, 'model', e.target.value)} /></td>
                        <td><input value={l.warranty} onChange={e => setLine(i, 'warranty', e.target.value)} /></td>
                        <td><input type="number" step="0.01" value={l.costPrice ?? ''} onChange={e => setLine(i, 'costPrice', num(e.target.value))} /></td>
                        <td><input type="number" step="0.01" value={l.quotedPrice ?? ''} onChange={e => setLine(i, 'quotedPrice', num(e.target.value))} /></td>
                        <td><input type="number" step="0.01" value={l.vatPercent ?? ''} onChange={e => setLine(i, 'vatPercent', num(e.target.value))} /></td>
                        <td><button type="button" className="btn btn-danger btn-sm" onClick={() => setLines(ls => ls.filter((_, idx) => idx !== i))} aria-label="Remove"><IcClose width={13} height={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => setLines(ls => [...ls, emptyLine()])}>Add item</button>
              </div>
            )}

            {tab === 'Pricing' && (
              <div className="subcards one">
                <SubCard title="Pricing Summary">
                  <div className="fgrid">
                    <Field label="Total Cost"><MoneyInput value={amt(totals.cost)} readOnly /></Field>
                    <Field label="Total Quoted"><MoneyInput value={amt(totals.quoted)} readOnly /></Field>
                    <Field label="Total Price (incl. VAT)"><MoneyInput value={amt(totals.grand)} readOnly /></Field>
                    <Field label="VAT Amount"><MoneyInput value={amt(totals.vat)} readOnly /></Field>
                    <Field label="Profit Margin"><MoneyInput value={amt(totals.margin)} readOnly /></Field>
                    <Field label="Profit Margin (%)"><input className="ro" readOnly value={totals.marginPct.toFixed(2) + '%'} /></Field>
                  </div>
                  <div className="totals">
                    <div className="t"><span>Total Price</span><b className="" style={{ color: 'var(--accent-dark)' }}>{money(totals.grand)}</b></div>
                    <div className={`t ${totals.margin >= 0 ? 'pos' : 'neg'}`}><span>Profit Margin</span><b>{money(totals.margin)}</b></div>
                  </div>
                </SubCard>
              </div>
            )}

            {tab === 'Delivery' && (
              <div className="subcards one">
                <SubCard title="Delivery Details">
                  <div className="fgrid">
                    <Field label="Delivery"><input value={f.delivery ?? ''} onChange={e => set('delivery', e.target.value)} placeholder="20/05/2026" /></Field>
                    {cfg.showValidity && <Field label="Validity"><input value={f.validity ?? ''} onChange={e => set('validity', e.target.value)} placeholder="30 Days" /></Field>}
                    <Field label="Warranty to Customer"><input value={f.warrantyToCustomer ?? ''} onChange={e => set('warrantyToCustomer', e.target.value)} placeholder="12 Months" /></Field>
                  </div>
                </SubCard>
              </div>
            )}

            {tab === 'Completion' && (
              <div className="subcards one">
                <SubCard title="Completion Details">
                  <div className="fgrid">
                    <Field label="Completed Date"><input type="date" value={f.completedDate ?? ''} onChange={e => set('completedDate', e.target.value || null)} /></Field>
                    <Field label="Completed By"><input value={f.completedBy ?? ''} onChange={e => set('completedBy', e.target.value)} /></Field>
                    {cfg.showUploadedBy && <Field label="Uploaded By"><input value={f.enteredBy ?? ''} onChange={e => set('enteredBy', e.target.value)} /></Field>}
                    <Field label="Order Confirmation">
                      <select value={f.orderConfirmation ? 'yes' : 'no'} onChange={e => set('orderConfirmation', e.target.value === 'yes')}>
                        <option value="no">Not Confirmed</option><option value="yes">Confirmed</option>
                      </select></Field>
                    {cfg.showCommission && <Field label="Commission">
                      <select value={f.commission ? 'yes' : 'no'} onChange={e => set('commission', e.target.value === 'yes')}>
                        <option value="no">No</option><option value="yes">Yes</option>
                      </select></Field>}
                    {cfg.showComplementary && <Field label="Complementary"><input value={f.complementary ?? ''} onChange={e => set('complementary', e.target.value)} /></Field>}
                    <Field label="Remark" span={3}><textarea value={f.remark ?? ''} onChange={e => set('remark', e.target.value)} placeholder="Enter remarks..." /></Field>
                  </div>
                </SubCard>
              </div>
            )}

            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
