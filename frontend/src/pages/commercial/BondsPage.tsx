import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { BidBond, money, day, num } from '../../api/commercialTypes';
import { IcClose, IcBond, IcTrendUp } from '../../components/icons';
import { Crumbs, SecHead, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill, BOND_PILL } from './ui';

const TYPES = ['Bid Bond', 'Performance Bond', 'Advance Payment Bond', 'Retention Bond'];
const STATUSES = ['ACTIVE', 'RELEASED', 'EXPIRED', 'CLAIMED', 'RETURNED'];
const ageOf = (d: string | null) => d ? Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000)) + ' days' : '—';

export default function BondsPage() {
  const [rows, setRows] = useState<BidBond[]>([]);
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => get<BidBond[]>('/api/sales/bonds').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const startCreate = () => { setF({ bondDate: new Date().toISOString().slice(0, 10), bondType: 'Bid Bond', status: 'ACTIVE' }); setEditingId(null); setFormOpen(true); setError(''); setNotice(''); };
  const startEdit = (b: BidBond) => { setF({ ...b }); setEditingId(b.id); setFormOpen(true); setError(''); setNotice(''); };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.beneficiary?.trim()) { setError('Beneficiary is required.'); return; }
    try {
      if (editingId) { await put(`/api/sales/bonds/${editingId}`, f); setNotice('Saved.'); }
      else { const b = await post<BidBond>('/api/sales/bonds', f); setNotice(`Created ${b.bondNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
  const setStatus = async (b: BidBond, status: string) => { try { await put(`/api/sales/bonds/${b.id}/status`, { status }); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };
  const remove = async (b: BidBond) => { if (!window.confirm(`Delete ${b.bondNo}?`)) return; try { await del(`/api/sales/bonds/${b.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } };

  const expSoon = (b: BidBond) => b.expiryDate && b.status === 'ACTIVE' && (new Date(b.expiryDate).getTime() - Date.now()) / 86400000 <= 30;
  const activeVal = rows.filter(b => b.status === 'ACTIVE').reduce((s, b) => s + (b.amount ?? 0), 0);
  const shown = rows.filter(b => { const n = q.trim().toLowerCase(); return !n || [b.bondNo, b.beneficiary, b.company, b.bondReference].some(v => (v ?? '').toLowerCase().includes(n)); });

  return (
    <>
      <Crumbs trail={['Bid Bonds']} />
      <SecHead title="Bid Bonds"><AddButton label="New Bond" onClick={startCreate} /></SecHead>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="kpi-row" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Total Bonds</div><div className="val">{rows.length}</div></div><div className="ico"><IcBond /></div></div><div className="delta">{rows.filter(b => b.status === 'ACTIVE').length} active</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Value Held</div><div className="val" style={{ fontSize: 26 }}>{money(activeVal)}</div></div><div className="ico"><IcTrendUp /></div></div><div className="delta">active bonds</div></div>
        <div className="kpi-tile"><div className="top"><div><div className="lbl">Expiring ≤30 days</div><div className="val" style={{ color: rows.some(expSoon) ? 'var(--red)' : undefined }}>{rows.filter(expSoon).length}</div></div><div className="ico"><IcBond /></div></div><div className="delta">need action</div></div>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Bonds List</h2><SearchBox value={q} onChange={setQ} placeholder="Search bond..." /></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Bond No</th><th>Beneficiary</th><th>Type</th><th className="icell" style={{ textAlign: 'right' }}>Amount</th><th>Expiry</th><th>Age</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.map(b => (
                <tr key={b.id} className={editingId === b.id ? 'row-sel' : ''}>
                  <td className="doc" onClick={() => startEdit(b)}>{b.bondNo}{b.bondReference && <div className="muted">{b.bondReference}</div>}</td>
                  <td><b>{b.beneficiary ?? '—'}</b>{b.company && <div className="muted">{b.company}</div>}</td>
                  <td>{b.bondType ?? '—'}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(b.amount)}{b.bondCharges ? <div className="muted">chg {money(b.bondCharges)}</div> : null}</td>
                  <td style={{ color: expSoon(b) ? 'var(--red)' : undefined, fontWeight: expSoon(b) ? 700 : 400 }}>{day(b.expiryDate)}</td>
                  <td>{ageOf(b.bondDate)}</td>
                  <td><Pill cls={BOND_PILL[b.status]}>{b.status}</Pill></td>
                  <td><div className="inline-actions">
                    {b.status === 'ACTIVE' && <><button className="btn btn-primary btn-sm" onClick={() => setStatus(b, 'RELEASED')}>Release</button><button className="btn btn-ghost btn-sm" onClick={() => setStatus(b, 'CLAIMED')}>Claimed</button></>}
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(b)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(b)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={8} className="empty">No bonds yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? 'Bond Details' : 'New Bond'}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div className="panel-body">
            <div className="subcards one"><SubCard title="Bond Details">
              <div className="fgrid">
                <Field label="Customer / Beneficiary" required><input value={f.beneficiary ?? ''} onChange={e => set('beneficiary', e.target.value)} /></Field>
                <Field label="Date"><input type="date" value={f.bondDate ?? ''} onChange={e => set('bondDate', e.target.value || null)} /></Field>
                <Field label="Expiry Date"><input type="date" value={f.expiryDate ?? ''} onChange={e => set('expiryDate', e.target.value || null)} /></Field>
                <Field label="Item"><input value={f.item ?? ''} onChange={e => set('item', e.target.value)} /></Field>
                <Field label="Bond Reference"><input value={f.bondReference ?? ''} onChange={e => set('bondReference', e.target.value)} /></Field>
                <Field label="Company / Bank"><input value={f.company ?? ''} onChange={e => set('company', e.target.value)} /></Field>
                <Field label="Bond Type"><select value={f.bondType ?? ''} onChange={e => set('bondType', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Amount"><MoneyInput value={f.amount} onChange={v => set('amount', num(v))} /></Field>
                <Field label="Bond Charges"><MoneyInput value={f.bondCharges} onChange={v => set('bondCharges', num(v))} /></Field>
                <Field label="Bond Account"><input value={f.bondAccount ?? ''} onChange={e => set('bondAccount', e.target.value)} /></Field>
                <Field label="Status"><select value={f.status ?? 'ACTIVE'} onChange={e => set('status', e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></Field>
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
