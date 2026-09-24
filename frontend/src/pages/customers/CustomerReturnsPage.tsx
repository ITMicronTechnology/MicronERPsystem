import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post, put, del } from '../../api/client';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
import DetailsModal from '../../components/DetailsModal';
import {
  Client, CustomerOrder, PRODUCT_CONDITIONS, ProductReturnRequest,
  REPLACEMENT_STATUSES, RETURN_STATUSES, ReturnStatus, clientLabel, fmtDate,
  fmtDateTime, replacementBadge, returnBadge, today,
} from '../../api/customerTypes';
import {
  ReturnRow, repairStageLabel, returnSourceLabel,
} from '../../api/customerExtras';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';
import SerialListInput from '../../components/SerialListInput';

/**
 * Returns — full CRUD over the product-return register, searchable server side,
 * plus the admin approval step the client asked for under Logistics management
 * ("add return — returns approve in admin section").
 *
 * Approving or rejecting is the ordinary update endpoint with a new status, so
 * the row keeps everything else it carries. `ProductReturnRequest` has no field
 * for a rejection reason — `returnReason` is the customer's own reason and is
 * mandatory — so a rejection appends "[REJECTED: …]" to it rather than
 * overwriting what the customer said. See docs/NOTES-customer-orders.md.
 *
 * `repairStage` and `source` are shown so the admin can see which returns
 * Logistics and IT put on the register and how far the repair has got.
 */

type StatusFilter = 'ALL' | ReturnStatus;

const STATUS_TABS: StatusFilter[] = ['ALL', ...RETURN_STATUSES];

const statusLabel = (s: StatusFilter) => (s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase());

/** Only these two stages are still waiting on an admin decision. */
const awaitingDecision = (r: ReturnRow) => r.status === 'RECEIVED' || r.status === 'INSPECTING';

const blankForm = (): ProductReturnRequest => ({
  clientId: null,
  orderId: null,
  productName: '',
  serial: '',
  serials: [],
  quantity: 1,
  returnReason: '',
  returnDate: today(),
  productCondition: 'USED',
  status: 'RECEIVED',
  replacementStatus: 'NOT_REQUIRED',
  relatedJobNo: '',
});

/** The row as the update endpoint wants it back. */
const toRequest = (r: ReturnRow): ProductReturnRequest => ({
  clientId: r.customerId,
  orderId: r.orderId,
  productName: r.productName ?? '',
  serial: r.serial ?? '',
  serials: r.serial ? [r.serial] : [],
  quantity: r.quantity,
  returnReason: r.returnReason ?? '',
  returnDate: r.returnDate ?? today(),
  productCondition: r.productCondition,
  status: r.status,
  replacementStatus: r.replacementStatus,
  relatedJobNo: r.relatedJobNo ?? '',
});

export default function CustomerReturnsPage() {
  const [returns, setReturns] = useState<ReturnRow[] | null>(null);
  const [customers, setCustomers] = useState<Client[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [replacementFilter, setReplacementFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');

  const [form, setForm] = useState<ProductReturnRequest>(blankForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const [open, setOpen] = useState<ReturnRow | null>(null);
  /** The return being rejected, plus the reason being typed for it. */
  const [rejecting, setRejecting] = useState<ReturnRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deciding, setDeciding] = useState(false);

  const load = (search = q) => {
    const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
    return get<ReturnRow[]>(`/api/admin/customers/returns${qs}`)
      .then(setReturns)
      .catch(e => setError((e as Error).message));
  };

  useEffect(() => {
    get<Client[]>('/api/admin/customers?type=ALL&status=ALL').then(setCustomers).catch(() => undefined);
    get<CustomerOrder[]>('/api/admin/customers/orders').then(setOrders).catch(() => undefined);
  }, []);

  /* The register is searched server side; debounced so the list follows the
     box instead of waiting for a button. */
  useEffect(() => {
    const t = window.setTimeout(() => load(q), 250);
    return () => window.clearTimeout(t);
    /* eslint-disable-next-line */
  }, [q]);

  const set = <K extends keyof ProductReturnRequest>(k: K, v: ProductReturnRequest[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const selectableOrders = useMemo(
    () => orders.filter(o => !form.clientId || o.customerId === form.clientId),
    [orders, form.clientId],
  );

  const startCreate = () => {
    setForm(blankForm()); setEditingId(null); setShowForm(true); setError(''); setOk('');
  };

  const startEdit = (r: ReturnRow) => {
    setForm(toRequest(r));
    setEditingId(r.id); setShowForm(true); setError(''); setOk('');
  };

  /* Escape closes the form, matching the details pop-ups. Not while saving —
     a half-written return should not vanish mid-request. */
  useEffect(() => {
    if (!showForm) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) setShowForm(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showForm, saving]);

  /** At least one, so the list always has room for the first unit. */
  const returnQty = Math.max(1, Number(form.quantity) || 1);

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setOk('');
    if (!form.clientId) { setError('Please pick the customer returning the product.'); return; }
    if (!form.productName.trim()) { setError('Product name is required.'); return; }
    setSaving(true);
    try {
      if (editingId) {
        await put<ReturnRow>(`/api/admin/customers/returns/${editingId}`, form);
        setOk('Return updated.');
      } else {
        /* The endpoint answers with one row per serial, so the message can say
           how many units actually went on the register. */
        const created = await post<ReturnRow[]>('/api/admin/customers/returns', form);
        const n = Array.isArray(created) ? created.length : 1;
        setOk(n > 1 ? `${n} units logged — one per serial.` : 'Return logged.');
      }
      setShowForm(false); setEditingId(null); setForm(blankForm());
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (r: ReturnRow) => {
    if (!window.confirm(`Delete return ${r.returnNo}?`)) return;
    setError(''); setOk('');
    try {
      await del(`/api/admin/customers/returns/${r.id}`);
      setOk(`Return ${r.returnNo} deleted.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  /** Approve — the update endpoint with status APPROVED, everything else kept. */
  const approve = async (r: ReturnRow) => {
    setError(''); setOk('');
    setDeciding(true);
    try {
      await put<ReturnRow>(`/api/admin/customers/returns/${r.id}`, { ...toRequest(r), status: 'APPROVED' });
      setOk(`Return ${r.returnNo} approved.`);
      setOpen(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeciding(false);
    }
  };

  /**
   * Reject. The reason is appended to returnReason, which is the only text
   * field the DTO has, so the customer's original wording survives.
   */
  const reject = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!rejecting) return;
    setError(''); setOk('');
    setDeciding(true);
    try {
      const base = (rejecting.returnReason ?? '').trim();
      const reason = rejectReason.trim();
      const returnReason = reason ? [base, `[REJECTED: ${reason}]`].filter(Boolean).join(' ') : base;
      await put<ReturnRow>(`/api/admin/customers/returns/${rejecting.id}`, {
        ...toRequest(rejecting),
        returnReason: returnReason || 'Rejected',
        status: 'REJECTED',
      });
      setOk(`Return ${rejecting.returnNo} rejected.`);
      setRejecting(null); setRejectReason(''); setOpen(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeciding(false);
    }
  };

  const all = returns ?? [];

  const rows = useMemo(() => all.filter(r => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (replacementFilter && r.replacementStatus !== replacementFilter) return false;
    if (conditionFilter && r.productCondition !== conditionFilter) return false;
    return true;
  }), [all, statusFilter, replacementFilter, conditionFilter]);

  const filtersOn = !!q.trim() || statusFilter !== 'ALL' || !!replacementFilter || !!conditionFilter;
  const clearFilters = () => {
    setQ(''); setStatusFilter('ALL'); setReplacementFilter(''); setConditionFilter('');
  };

  const countOf = (s: StatusFilter) => (s === 'ALL' ? all.length : all.filter(r => r.status === s).length);

  const doExport = () => exportCsv<ReturnRow>(
    statusFilter === 'ALL' ? 'customer-returns' : `customer-returns-${statusFilter.toLowerCase()}`, [
      { header: 'Return No', value: r => r.returnNo },
      { header: 'Customer', value: r => r.customerName },
      { header: 'Related Order', value: r => r.orderNo },
      { header: 'Product', value: r => r.productName },
      { header: 'Serial', value: r => r.serial },
      { header: 'Quantity', value: r => r.quantity },
      { header: 'Reason', value: r => r.returnReason },
      { header: 'Return Date', value: r => csvDate(r.returnDate) },
      { header: 'Condition', value: r => r.productCondition },
      { header: 'Status', value: r => r.status },
      { header: 'Repair Stage', value: r => repairStageLabel(r.repairStage) },
      { header: 'Logged By', value: r => returnSourceLabel(r.source) },
      { header: 'Replacement', value: r => r.replacementStatus },
      { header: 'Job No', value: r => r.relatedJobNo },
      { header: 'Assigned To', value: r => r.assignedToName },
      { header: 'Logged', value: r => csvDateTime(r.createdAt) },
    ], rows);

  if (!returns) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const pending = all.filter(awaitingDecision).length;

  return (
    <>
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Total returns</div>
          <div className="v">{all.length}</div>
          <div className="s">on the register</div>
        </div>
        <div className="fig amber">
          <div className="k">Awaiting approval</div>
          <div className="v">{pending}</div>
          <div className="s">received or under inspection</div>
        </div>
        <div className="fig green">
          <div className="k">Approved</div>
          <div className="v">{all.filter(r => r.status === 'APPROVED').length}</div>
          <div className="s">signed off by admin</div>
        </div>
        <div className="fig">
          <div className="k">Replacements owed</div>
          <div className="v">{all.filter(r => r.replacementStatus === 'PENDING').length}</div>
          <div className="s">pending to customers</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Product returns</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>＋ Log a return</button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="ret-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="ret-q"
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

          <div className="fb-field">
            <label htmlFor="ret-status">Status</label>
            <select id="ret-status" className="tbar-select"
                    value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
              {STATUS_TABS.map(st => (
                <option key={st} value={st}>{statusLabel(st)} ({countOf(st)})</option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="ret-replacement">Replacement</label>
            <select id="ret-replacement" className="tbar-select"
                    value={replacementFilter} onChange={e => setReplacementFilter(e.target.value)}>
              <option value="">All replacements</option>
              {REPLACEMENT_STATUSES.map(st => (
                <option key={st} value={st}>{st.replace(/_/g, ' ').toLowerCase()}</option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="ret-condition">Condition</label>
            <select id="ret-condition" className="tbar-select"
                    value={conditionFilter} onChange={e => setConditionFilter(e.target.value)}>
              <option value="">All conditions</option>
              {PRODUCT_CONDITIONS.map(c => (
                <option key={c} value={c}>{c.replace(/_/g, ' ').toLowerCase()}</option>
              ))}
            </select>
          </div>
        </div>

      
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget && !saving) setShowForm(false); }}
        >
          <form
            className="modal-panel wide form-modal"
            onSubmit={save}
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? 'Edit return' : 'Log a return'}
          >
            <div className="modal-head">
              <h3>{editingId ? 'Edit return' : 'Log a return'}</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close"
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
            <div className="grid-2">
              <div className="f-input">
                <label>Customer *</label>
                <select
                  value={form.clientId ?? ''}
                  onChange={e => setForm(f => ({
                    ...f,
                    clientId: e.target.value ? Number(e.target.value) : null,
                    orderId: null,
                  }))}
                >
                  <option value="">— Select a customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{clientLabel(c)}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Related order</label>
                <select
                  value={form.orderId ?? ''}
                  onChange={e => set('orderId', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">— None —</option>
                  {selectableOrders.map(o => (
                    <option key={o.id} value={o.id}>{o.orderNo} · {fmtDate(o.orderDate)}</option>
                  ))}
                </select>
              </div>
              <div className="f-input">
                <label>Product *</label>
                <input required value={form.productName} onChange={e => set('productName', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={form.quantity}
                  onChange={e => set('quantity', Number(e.target.value) || 0)}
                />
              </div>
              <div className="f-input full">
                <SerialListInput
                  serials={form.serials}
                  onChange={next => set('serials', next)}
                  max={returnQty}
                  label={`Serial numbers (${form.serials.length} of ${returnQty})`}
                  placeholder=""
                />
              
              </div>
              <div className="f-input">
                <label>Return date</label>
                <input type="date" value={form.returnDate} onChange={e => set('returnDate', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Product condition</label>
                <select value={form.productCondition} onChange={e => set('productCondition', e.target.value)}>
                  {PRODUCT_CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Return status</label>
                <select value={form.status} onChange={e => set('status', e.target.value)}>
                  {RETURN_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Replacement status</label>
                <select value={form.replacementStatus} onChange={e => set('replacementStatus', e.target.value)}>
                  {REPLACEMENT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Related job no</label>
                <input className="mono" value={form.relatedJobNo} onChange={e => set('relatedJobNo', e.target.value)} />
              </div>
              <div className="f-input full">
                <label>Return reason</label>
                <textarea rows={3} value={form.returnReason} onChange={e => set('returnReason', e.target.value)} />
              </div>
            </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)} disabled={saving}>
                  Cancel
                </button>
                <button className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Log return'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Return no</th><th>Customer</th><th>Related order</th><th>Product</th>
              <th>Serial</th><th>Qty</th><th>Reason</th><th>Return date</th>
              <th>Condition</th><th>Status</th><th>Repair stage</th><th>Logged by</th>
              <th>Replacement</th><th>Job no</th><th>Logged</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={16} style={{ color: 'var(--muted)' }}>
                {all.length === 0 ? 'No returns match this search.' : 'No returns in this status.'}
              </td></tr>
            )}
            {rows.map(r => (
              <tr key={r.id} className="dbl" style={{ cursor: 'pointer' }} onDoubleClick={() => setOpen(r)}>
                <td className="mono">{r.returnNo}</td>
                <td>
                  {r.customerId
                    ? <Link to={`/admin/customers/${r.customerId}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                        {r.customerName ?? '—'}
                      </Link>
                    : <b>{r.customerName ?? '—'}</b>}
                </td>
                <td className="mono">{r.orderNo ?? '—'}</td>
                <td>{r.productName ?? '—'}</td>
                <td className="mono">{r.serial ?? '—'}</td>
                <td>{r.quantity}</td>
                <td style={{ maxWidth: 200 }}>{r.returnReason ?? '—'}</td>
                <td className="mono">{fmtDate(r.returnDate)}</td>
                <td><span className="chip">{r.productCondition}</span></td>
                <td><span className={returnBadge(r.status)}>{r.status}</span></td>
                <td>
                  {r.repairStage
                    ? <span className={`pill pill-${r.repairStage}`}>{repairStageLabel(r.repairStage)}</span>
                    : <span style={{ color: 'var(--faint)' }}>—</span>}
                </td>
                <td><span className="chip">{returnSourceLabel(r.source)}</span></td>
                <td><span className={replacementBadge(r.replacementStatus)}>{r.replacementStatus}</span></td>
                <td className="mono">{r.relatedJobNo ?? '—'}</td>
                <td className="mono">{fmtDateTime(r.createdAt)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {awaitingDecision(r) && (
                    <>
                      <button
                        className="btn btn-primary"
                        style={{ padding: '5px 10px', marginRight: 6 }}
                        disabled={deciding}
                        onClick={() => approve(r)}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '5px 10px', marginRight: 6 }}
                        disabled={deciding}
                        onClick={() => { setRejecting(r); setRejectReason(''); }}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(r)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(r)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rejecting && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setRejecting(null); }}
        >
          <form className="modal-panel" onSubmit={reject}>
            <div className="modal-head">
              <div>
                <h3>Reject return {rejecting.returnNo}</h3>
                <div className="muted" style={{ fontSize: 12 }}>
                  {rejecting.productName ?? '—'} · {rejecting.customerName ?? '—'}
                </div>
              </div>
              <button type="button" className="modal-close" onClick={() => setRejecting(null)} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="field">
                <label>Reason for rejecting</label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="e.g. Outside warranty period — physical damage"
                />
                <div className="dbl-hint">
                  Saved onto the return's reason as “[REJECTED: …]”, so the customer's own
                  wording is kept. The return table has no separate decision column.
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setRejecting(null)}>Cancel</button>
                <button className="btn btn-danger" disabled={deciding}>
                  {deciding ? 'Saving…' : 'Reject return'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {open && (
        <DetailsModal
          title={`Return ${open.returnNo}`}
          subtitle={`${open.productName ?? '—'} · ${open.customerName ?? 'No customer linked'}`}
          rows={[
            { label: 'Return no', value: open.returnNo },
            { label: 'Status', value: open.status },
            { label: 'Customer', value: open.customerName },
            { label: 'Related order', value: open.orderNo },
            { label: 'Product', value: open.productName },
            { label: 'Serial', value: open.serial },
            { label: 'Brand / model', value: [open.brand, open.model].filter(Boolean).join(' ') },
            { label: 'Item code', value: open.itemCode },
            { label: 'Quantity', value: open.quantity },
            { label: 'Condition', value: open.productCondition },
            { label: 'Return date', value: fmtDate(open.returnDate) },
            { label: 'Repair stage', value: repairStageLabel(open.repairStage) },
            { label: 'Logged by', value: returnSourceLabel(open.source) },
            { label: 'Assigned technician', value: open.assignedToName },
            { label: 'Replacement', value: open.replacementStatus },
            { label: 'Related job no', value: open.relatedJobNo },
            { label: 'Batch no', value: open.batchNo },
            { label: 'Repair started', value: fmtDateTime(open.repairStartedAt) },
            { label: 'Repair completed', value: fmtDateTime(open.repairCompletedAt) },
            { label: 'Completed by', value: open.completedByName },
            { label: 'Logged', value: fmtDateTime(open.createdAt) },
            { label: 'Return reason', value: open.returnReason, full: true },
            { label: 'Diagnosis', value: open.diagnosis, full: true },
            { label: 'Repair notes', value: open.repairNotes, full: true },
            { label: 'Parts used', value: open.partsUsed, full: true },
          ]}
          footer={awaitingDecision(open) ? (
            <>
              <button className="btn btn-primary" disabled={deciding} onClick={() => approve(open)}>
                Approve
              </button>
              <button
                className="btn btn-danger"
                disabled={deciding}
                onClick={() => { setRejecting(open); setRejectReason(''); }}
              >
                Reject
              </button>
            </>
          ) : undefined}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
