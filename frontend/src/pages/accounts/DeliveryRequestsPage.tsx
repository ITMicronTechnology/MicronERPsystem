import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api/client';
import { AdminDeliveryJob, JOB_PRIORITIES, JobPriority, priorityLabel } from '../../api/itTypes';
import { csvDate, csvDateTime, exportCsv } from '../../lib/csv';

/**
 * Accounts portal → Delivery jobs. An accounts officer gives a delivery job
 * straight to a logistics officer. It lands in that officer's My Jobs, and the
 * officer gets a message with every detail; when they deliver or reject it,
 * this officer gets a message back.
 */

const URL = '/api/accounts/delivery-requests';
type Officer = { id: number; name: string; designation: string };
type Form = {
  assignEmployeeId: string; customerName: string; address: string; productDetails: string; quantity: string;
  invoice: string; priority: JobPriority; expectedDeliveryDate: string; deliveryMode: 'VEHICLE' | 'PICK_ME';
};
const blank = (): Form => ({
  assignEmployeeId: '', customerName: '', address: '', productDetails: '', quantity: '1', invoice: '',
  priority: 'MEDIUM', expectedDeliveryDate: '', deliveryMode: 'VEHICLE',
});
const badge = (s: string) =>
  s === 'COMPLETED' ? 'badge b-COMPLETED' : s === 'REJECTED' ? 'badge b-red' : s === 'IN_PROGRESS' ? 'badge b-IN_PROGRESS' : 'badge b-PENDING';
const STATUS: Record<string, string> = { PENDING: 'Pending', IN_PROGRESS: 'In progress', COMPLETED: 'Delivered', REJECTED: 'Rejected' };

export default function DeliveryRequestsPage() {
  const [rows, setRows] = useState<AdminDeliveryJob[] | null>(null);
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [q, setQ] = useState('');
  const [statusF, setStatusF] = useState('');
  const [officerF, setOfficerF] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [view, setView] = useState<AdminDeliveryJob | null>(null);

  const load = () => get<AdminDeliveryJob[]>(URL).then(setRows).catch(e => setError(e.message));
  useEffect(() => {
    load();
    get<Officer[]>('/api/accounts/logistics-officers').then(setOfficers).catch(() => {});
  }, []);

  const all = rows ?? [];
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter(r => {
      if (statusF && r.status !== statusF) return false;
      if (officerF && (r.deliveryOfficerName ?? '') !== officerF) return false;
      return !n || [r.jobNo, r.customerName, r.invoice, r.productDetails, r.deliveryOfficerName].some(v => (v ?? '').toLowerCase().includes(n));
    });
    /* eslint-disable-next-line */
  }, [rows, q, statusF, officerF]);
  const officerNames = useMemo(() => [...new Set(all.map(r => r.deliveryOfficerName).filter((v): v is string => !!v))].sort(), [rows]);
  const open = all.filter(r => r.status === 'PENDING' || r.status === 'IN_PROGRESS').length;

  const doExport = () => exportCsv<AdminDeliveryJob>('delivery-jobs-from-accounts', [
    { header: 'Job No', value: r => r.jobNo },
    { header: 'Status', value: r => STATUS[r.status] ?? r.status },
    { header: 'Logistics Officer', value: r => r.deliveryOfficerName },
    { header: 'Customer', value: r => r.customerName },
    { header: 'Address', value: r => r.address },
    { header: 'Products', value: r => r.productDetails },
    { header: 'Qty', value: r => r.quantity },
    { header: 'Invoice', value: r => r.invoice },
    { header: 'Priority', value: r => priorityLabel(r.priority) },
    { header: 'Expected Delivery', value: r => csvDate(r.expectedDeliveryDate) },
    { header: 'Reject Reason', value: r => r.rejectReason },
    { header: 'Delivered', value: r => csvDateTime(r.completedAt) },
    { header: 'Sent', value: r => csvDateTime(r.createdAt) },
  ], shown);

  return (
    <>
      <div className="adm-head">
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!shown.length}>Download Excel</button>
        <button type="button" className="btn btn-primary" onClick={() => { setFormOpen(true); setError(''); setNotice(''); }}>Give delivery job</button>
      </div>

      <div className="figs figs-4">
        <div className="fig"><div className="k">Delivery jobs given</div><div className="v">{all.length}</div><div className="s">To logistics officers</div></div>
        <div className="fig amber"><div className="k">Open</div><div className="v">{open}</div><div className="s">Pending or on the way</div></div>
        <div className="fig green"><div className="k">Delivered</div><div className="v">{all.filter(r => r.status === 'COMPLETED').length}</div><div className="s">You were sent a message</div></div>
        <div className={`fig ${all.some(r => r.status === 'REJECTED') ? 'red' : ''}`}><div className="k">Rejected</div><div className="v">{all.filter(r => r.status === 'REJECTED').length}</div><div className="s">Sent back with a reason</div></div>
      </div>

      {error && !formOpen && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div><h2>Delivery jobs you gave</h2><p className="q-sub">{rows == null ? 'Loading…' : `${shown.length} of ${all.length}`} · Each one is also sent to the officer as a message</p></div>
          <div className="head-tools">
            <select className="tbar-select" value={statusF} onChange={e => setStatusF(e.target.value)} aria-label="Status">
              <option value="">All statuses</option>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select className="tbar-select" value={officerF} onChange={e => setOfficerF(e.target.value)} aria-label="Officer">
              <option value="">All officers</option>
              {officerNames.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search job, customer, invoice or product" aria-label="Search" />
          </div>
        </div>
        <div className="q-table">
          <table className="dtable">
            <thead><tr><th>Job</th><th>Customer</th><th>Products</th><th style={{ textAlign: 'right' }}>Qty</th><th>Priority</th><th>Expected</th><th>Logistics officer</th><th>Status</th><th /></tr></thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.id} className="row-click" onDoubleClick={() => setView(r)}>
                  <td className="q-nowrap"><span className="doc">{r.jobNo}</span><div className="q-meta">{csvDateTime(r.createdAt)}</div></td>
                  <td><b>{r.customerName}</b><div className="q-meta adm-clip">{r.address ?? '—'}</div></td>
                  <td className="adm-issue">{r.productDetails ?? '—'}{r.invoice && <div className="q-meta mono">{r.invoice}</div>}</td>
                  <td className="q-amt">{r.quantity ?? '—'}</td>
                  <td><span className={`pill pill-${r.priority ?? 'MEDIUM'}`}>{priorityLabel(r.priority)}</span></td>
                  <td className="q-nowrap">{r.expectedDeliveryDate ? new Date(r.expectedDeliveryDate).toLocaleDateString('en-GB') : '—'}</td>
                  <td>{r.deliveryOfficerName ?? '—'}</td>
                  <td><span className={badge(r.status)}>{STATUS[r.status] ?? r.status}</span>{r.status === 'REJECTED' && r.rejectReason && <div className="q-meta adm-clip" title={r.rejectReason}>{r.rejectReason}</div>}</td>
                  <td><div className="q-acts"><button type="button" className="pd-textbtn" onClick={() => setView(r)}>View</button></div></td>
                </tr>
              ))}
              {rows != null && shown.length === 0 && <tr><td colSpan={9} className="empty">{all.length === 0 ? 'No delivery jobs given yet — use "Give delivery job".' : 'Nothing matches the search or filters.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <GiveJobModal officers={officers} onClose={() => setFormOpen(false)}
          onCreated={j => { setFormOpen(false); setNotice(`${j.jobNo} given to ${j.deliveryOfficerName} — they have it in My Jobs and in Messages.`); load(); }} />
      )}
      {view && <ViewModal r={view} onClose={() => setView(null)} />}
    </>
  );
}

function GiveJobModal({ officers, onClose, onCreated }: { officers: Officer[]; onClose: () => void; onCreated: (j: AdminDeliveryJob) => void }) {
  const [f, setF] = useState<Form>(blank());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const save = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    if (!f.assignEmployeeId) { setErr('Choose the logistics officer.'); return; }
    if (!f.customerName.trim()) { setErr('Customer is required.'); return; }
    setBusy(true);
    try {
      const j = await post<AdminDeliveryJob>(URL, {
        assignEmployeeId: Number(f.assignEmployeeId), customerName: f.customerName.trim(), address: f.address,
        productDetails: f.productDetails, quantity: f.quantity ? Number(f.quantity) : 1, invoice: f.invoice,
        priority: f.priority, expectedDeliveryDate: f.expectedDeliveryDate || null, deliveryMode: f.deliveryMode,
      });
      onCreated(j);
    } catch (ex) { setErr((ex as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="modal-panel q-modal adm-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="dr-title">
        <div className="q-modal-top">
          <div className="modal-head">
            <div><h3 id="dr-title">Give a delivery job</h3><div className="q-meta">The logistics officer gets it in My Jobs and as a message with these details</div></div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="q-modal-body adm-modal-body">
          {err && <div className="error">{err}</div>}
          <div className="adm-section">
            <h4>Logistics officer</h4>
            <div className="grid-2">
              <div className="f-input full">
                <label>Give this job to *</label>
                <select value={f.assignEmployeeId} onChange={e => set('assignEmployeeId', e.target.value)} autoFocus>
                  <option value="">— choose a logistics officer —</option>
                  {officers.map(o => <option key={o.id} value={o.id}>{o.name}{o.designation ? ` — ${o.designation}` : ''}</option>)}
                </select>
                {officers.length === 0 && <span className="dbl-hint">No logistics officers found — ask Admin to set up the logistics department or role.</span>}
              </div>
            </div>
          </div>
          <div className="adm-section">
            <h4>Customer &amp; delivery</h4>
            <div className="grid-2">
              <div className="f-input"><label>Customer *</label><input value={f.customerName} onChange={e => set('customerName', e.target.value)} /></div>
              <div className="f-input"><label>Invoice</label><input className="mono" value={f.invoice} onChange={e => set('invoice', e.target.value)} /></div>
              <div className="f-input full"><label>Address</label><input value={f.address} onChange={e => set('address', e.target.value)} /></div>
              <div className="f-input full"><label>Products</label><textarea rows={2} value={f.productDetails} onChange={e => set('productDetails', e.target.value)} /></div>
              <div className="f-input"><label>Quantity</label><input type="number" min={1} value={f.quantity} onChange={e => set('quantity', e.target.value)} /></div>
              <div className="f-input"><label>Priority</label>
                <select value={f.priority} onChange={e => set('priority', e.target.value as JobPriority)}>{JOB_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}</select></div>
              <div className="f-input"><label>Expected delivery date</label><input type="date" value={f.expectedDeliveryDate} onChange={e => set('expectedDeliveryDate', e.target.value)} /></div>
              <div className="f-input"><label>Delivery mode</label>
                <select value={f.deliveryMode} onChange={e => set('deliveryMode', e.target.value as Form['deliveryMode'])}><option value="VEHICLE">Vehicle</option><option value="PICK_ME">Pick me</option></select></div>
            </div>
          </div>
        </div>
        <div className="q-modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Give job & send message'}</button>
        </div>
      </form>
    </div>
  );
}

function ViewModal({ r, onClose }: { r: AdminDeliveryJob; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel q-view" role="dialog" aria-modal="true" aria-labelledby="dr-v-title">
        <div className="modal-head">
          <div><h3 id="dr-v-title">{r.jobNo} — {r.customerName}</h3><div className="q-meta">Sent {csvDateTime(r.createdAt)}</div></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className={badge(r.status)}>{STATUS[r.status] ?? r.status}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="modal-body">
          <div className="info-strip kc-info">
            <div><label>Logistics officer</label><div className="val">{r.deliveryOfficerName ?? '—'}</div></div>
            <div><label>Priority</label><div className="val">{priorityLabel(r.priority)}</div></div>
            <div><label>Expected</label><div className="val">{r.expectedDeliveryDate ? new Date(r.expectedDeliveryDate).toLocaleDateString('en-GB') : '—'}</div></div>
            <div><label>Delivered</label><div className="val">{r.completedAt ? csvDateTime(r.completedAt) : '—'}</div></div>
            <div><label>Invoice</label><div className="val mono">{r.invoice || '—'}</div></div>
            <div><label>Quantity</label><div className="val">{r.quantity ?? '—'}</div></div>
            <div><label>Mode</label><div className="val">{r.deliveryMode === 'PICK_ME' ? 'Pick me' : 'Vehicle'}</div></div>
            <div><label>Status</label><div className="val">{STATUS[r.status] ?? r.status}</div></div>
            <div style={{ gridColumn: '1 / -1' }}><label>Address</label><div className="val">{r.address || '—'}</div></div>
            <div style={{ gridColumn: '1 / -1' }}><label>Products</label><div className="val kc-pre">{r.productDetails || '—'}</div></div>
            {r.rejectReason && <div style={{ gridColumn: '1 / -1' }}><label>Reject reason</label><div className="val bd-soon">{r.rejectReason}</div></div>}
          </div>
        </div>
      </div>
    </div>
  );
}
