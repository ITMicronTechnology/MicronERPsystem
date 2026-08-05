import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Commission, money, day, num } from '../../api/commercialTypes';
import { IcClose, IcCommission, IcTrendUp } from '../../components/icons';
import { Crumbs, SecHead, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill } from './ui';

export default function CommissionsPage() {
  const [rows, setRows] = useState<Commission[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'PAID'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => get<Commission[]>('/api/sales/commissions').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const startCreate = () => { setF({ date: new Date().toISOString().slice(0, 10) }); setEditingId(null); setFormOpen(true); setError(''); setNotice(''); };
  const startEdit = (c: Commission) => { setF({ ...c }); setEditingId(c.id); setFormOpen(true); setError(''); setNotice(''); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.salesPerson?.trim()) { setError('Sales person is required.'); return; }
    try {
      if (editingId) { await put(`/api/sales/commissions/${editingId}`, f); setNotice('Saved.'); }
      else { const c = await post<Commission>('/api/sales/commissions', f); setNotice(`Created ${c.commissionNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const pay = async (c: Commission) => { const m = window.prompt('Payment method?', 'Bank Transfer'); if (m === null) return; try { await put(`/api/sales/commissions/${c.id}/pay`, { paidMethod: m }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const remove = async (c: Commission) => { if (!window.confirm(`Delete ${c.commissionNo}?`)) return; try { await del(`/api/sales/commissions/${c.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

  const filtered = rows.filter(c => filter === 'ALL' || (filter === 'PAID' ? !!c.paymentDate : !c.paymentDate));
  const shown = filtered.filter(c => { const n = q.trim().toLowerCase(); return !n || [c.commissionNo, c.salesPerson, c.poNumber, c.invoiceNo].some(v => (v ?? '').toLowerCase().includes(n)); });
  const pending = rows.filter(c => !c.paymentDate).reduce((s, c) => s + (c.commission ?? 0), 0);
  const paid = rows.filter(c => !!c.paymentDate).reduce((s, c) => s + (c.commission ?? 0), 0);

  return (
    <>
      <Crumbs trail={['Sales Commission']} />
      <SecHead title="Sales Commission"><AddButton label="New Commission" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="kpi-row" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Total Records</div><div className="val">{rows.length}</div></div><div className="ico"><IcCommission /></div></div><div className="delta">{rows.filter(c => !c.paymentDate).length} pending</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Pending Payout</div><div className="val" style={{ fontSize: 26, color: pending > 0 ? 'var(--red)' : undefined }}>{money(pending)}</div></div><div className="ico"><IcCommission /></div></div><div className="delta">to pay</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Paid</div><div className="val" style={{ fontSize: 26, color: 'var(--green)' }}>{money(paid)}</div></div><div className="ico"><IcTrendUp /></div></div><div className="delta">settled</div></div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="seg-filter">
            {(['ALL', 'PENDING', 'PAID'] as const).map(x => <button key={x} type="button" className={filter === x ? 'on' : ''} onClick={() => setFilter(x)}>{x[0] + x.slice(1).toLowerCase()}</button>)}
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Search commission..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>No</th><th>Sales Person</th><th>PO / Invoice</th><th>Item</th><th>Qty</th><th className="icell" style={{ textAlign: 'right' }}>Per Unit</th><th className="icell" style={{ textAlign: 'right' }}>Commission</th><th>Payment</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(c => (
                <tr key={c.id} className={editingId === c.id ? 'row-sel' : ''}>
                  <td className="doc" onClick={() => startEdit(c)}>{c.commissionNo}<div className="muted">{day(c.date)}</div></td>
                  <td><b>{c.salesPerson ?? '—'}</b></td>
                  <td className="muted">{c.poNumber ?? '—'}{c.invoiceNo && <div>{c.invoiceNo}</div>}</td>
                  <td>{c.item ?? '—'}</td><td>{c.qty ?? '—'}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(c.commissionPerUnit)}</td>
                  <td className="icell" style={{ textAlign: 'right', fontWeight: 700 }}>{money(c.commission)}</td>
                  <td>{c.paymentDate ? <><Pill cls="pill-green">Paid</Pill><div className="muted">{day(c.paymentDate)} · {c.paidMethod}</div></> : <Pill cls="pill-amber">Pending</Pill>}</td>
                  <td><div className="inline-actions">
                    {!c.paymentDate && <button className="btn btn-primary btn-sm" onClick={() => pay(c)}>Mark Paid</button>}
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(c)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(c)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={9} className="empty">No commissions match.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? 'Commission Details' : 'New Commission'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Commission Details">
              <div className="fgrid">
                <Field label="Sales Person" required><input value={f.salesPerson ?? ''} onChange={e => set('salesPerson', e.target.value)} /></Field>
                <Field label="Date"><input type="date" value={f.date ?? ''} onChange={e => set('date', e.target.value || null)} /></Field>
                <Field label="Beneficiary Date"><input type="date" value={f.beneficiaryDate ?? ''} onChange={e => set('beneficiaryDate', e.target.value || null)} /></Field>
                <Field label="PO Number"><input value={f.poNumber ?? ''} onChange={e => set('poNumber', e.target.value)} /></Field>
                <Field label="Invoice No"><input value={f.invoiceNo ?? ''} onChange={e => set('invoiceNo', e.target.value)} /></Field>
                <Field label="Item"><input value={f.item ?? ''} onChange={e => set('item', e.target.value)} /></Field>
                <Field label="Qty"><input type="number" value={f.qty ?? ''} onChange={e => set('qty', num(e.target.value))} /></Field>
                <Field label="Quoted Price"><MoneyInput value={f.quotedPrice} onChange={v => set('quotedPrice', num(v))} /></Field>
                <Field label="Revised Price"><MoneyInput value={f.revisedPrice} onChange={v => set('revisedPrice', num(v))} /></Field>
                <Field label="Commission Per Unit"><MoneyInput value={f.commissionPerUnit} onChange={v => set('commissionPerUnit', num(v))} /></Field>
                <Field label="Commission"><MoneyInput value={f.commission} onChange={v => set('commission', num(v))} /></Field>
                <Field label="Paid Method"><input value={f.paidMethod ?? ''} onChange={e => set('paidMethod', e.target.value)} /></Field>
                <Field label="Payment Date (blank = pending)"><input type="date" value={f.paymentDate ?? ''} onChange={e => set('paymentDate', e.target.value || null)} /></Field>
                <Field label="Reference"><input value={f.reference ?? ''} onChange={e => set('reference', e.target.value)} /></Field>
              </div>
            </SubCard></div>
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
