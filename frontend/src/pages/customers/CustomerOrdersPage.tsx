import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post, put, del } from '../../api/client';
import { Employee } from '../../api/types';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
import {
  Client, CustomerOrder, CustomerOrderLineRequest, CustomerOrderRequest,
  DELIVERY_STATUSES, ORDER_STATUSES, clientLabel, deliveryBadge, fmtDate,
  fmtDateTime, lineSummary, orderBadge, today, totalUnits,
} from '../../api/customerTypes';
import {
  ASSIGNED_JOBS, AssignedJob, OrderMeta, assignedJobLabel, buildOrderNotes,
  monthLabel, monthOf, orderMetaFields, parseOrderMeta, thisMonth,
} from '../../api/customerExtras';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Customer Orders — every order in the module, with a repeatable product line
 * editor. Lines are replaced wholesale on PUT, so the form always posts the
 * complete set the user can see.
 *
 * The client asked the order row to carry order no, quotation no, expected
 * delivery date, warranty and the assigned job (IT / Logistics / Procurement).
 * `customer_order` has real columns for the order no, date, statuses and the
 * assigned employee only, so the other four are written into the order's
 * `notes` column as a tagged, parseable block — see
 * docs/NOTES-customer-orders.md for the convention and the columns the backend
 * would need to store them properly.
 */

type View = 'ALL' | 'MONTH';

const blankLine = (): CustomerOrderLineRequest => ({ productName: '', quantity: 1, remarks: '' });

const blankForm = (): CustomerOrderRequest => ({
  clientId: null,
  orderDate: today(),
  status: 'NEW',
  deliveryStatus: 'PENDING',
  assignedEmployeeId: null,
  notes: '',
  lines: [blankLine()],
});

const blankMeta = (): OrderMeta => ({
  quotationNo: '', expectedDeliveryDate: '', warranty: '', assignedJob: '', freeNotes: '',
});

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [customers, setCustomers] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [q, setQ] = useState('');
  const [view, setView] = useState<View>('ALL');
  const [month, setMonth] = useState(thisMonth);
  const [statusFilter, setStatusFilter] = useState('');
  const [deliveryFilter, setDeliveryFilter] = useState('');

  const [form, setForm] = useState<CustomerOrderRequest>(blankForm);
  /** The four fields that live inside `notes`, edited as real form fields. */
  const [meta, setMeta] = useState<OrderMeta>(blankMeta);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const load = () =>
    get<CustomerOrder[]>('/api/admin/customers/orders')
      .then(setOrders)
      .catch(e => setError((e as Error).message));

  useEffect(() => {
    load();
    get<Client[]>('/api/admin/customers?type=ALL&status=ALL').then(setCustomers).catch(() => undefined);
    get<Employee[]>('/api/admin/employees').then(setEmployees).catch(() => undefined);
  }, []);

  const set = <K extends keyof CustomerOrderRequest>(k: K, v: CustomerOrderRequest[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const setMetaField = <K extends keyof OrderMeta>(k: K, v: OrderMeta[K]) =>
    setMeta(m => ({ ...m, [k]: v }));

  const setLine = <K extends keyof CustomerOrderLineRequest>(
    i: number, k: K, v: CustomerOrderLineRequest[K],
  ) => setForm(f => ({ ...f, lines: f.lines.map((l, n) => (n === i ? { ...l, [k]: v } : l)) }));

  const addLine = () => setForm(f => ({ ...f, lines: [...f.lines, blankLine()] }));
  const removeLine = (i: number) =>
    setForm(f => ({ ...f, lines: f.lines.length === 1 ? [blankLine()] : f.lines.filter((_, n) => n !== i) }));

  const startCreate = () => {
    setForm(blankForm()); setMeta(blankMeta());
    setEditingId(null); setShowForm(true); setError(''); setOk('');
  };

  const startEdit = (o: CustomerOrder) => {
    setForm({
      clientId: o.customerId,
      orderDate: o.orderDate ?? today(),
      status: o.status,
      deliveryStatus: o.deliveryStatus,
      assignedEmployeeId: o.assignedTo?.id ?? null,
      notes: o.notes ?? '',
      lines: o.lines.length
        ? o.lines.map(l => ({ productName: l.productName, quantity: l.quantity, remarks: l.remarks ?? '' }))
        : [blankLine()],
    });
    setMeta(parseOrderMeta(o));
    setEditingId(o.id); setShowForm(true); setError(''); setOk('');
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setOk('');
    if (!form.clientId) { setError('Please pick a customer for this order.'); return; }
    const lines = form.lines.filter(l => l.productName.trim());
    if (lines.length === 0) { setError('Add at least one product line.'); return; }
    setSaving(true);
    try {
      // The four extras are real columns now, sent alongside the plain notes.
      const body: CustomerOrderRequest = {
        ...form, lines, ...orderMetaFields(meta), notes: buildOrderNotes(meta),
      };
      if (editingId) {
        await put<CustomerOrder>(`/api/admin/customers/orders/${editingId}`, body);
        setOk('Order updated.');
      } else {
        await post<CustomerOrder>('/api/admin/customers/orders', body);
        setOk('Order created.');
      }
      setShowForm(false); setEditingId(null); setForm(blankForm()); setMeta(blankMeta());
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (o: CustomerOrder) => {
    if (!window.confirm(`Delete order ${o.orderNo}?`)) return;
    setError(''); setOk('');
    try {
      await del(`/api/admin/customers/orders/${o.id}`);
      setOk(`Order ${o.orderNo} deleted.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  /** Decode the tagged block once per row so the table and CSV agree. */
  const decorated = useMemo(
    () => (orders ?? []).map(o => ({ order: o, meta: parseOrderMeta(o) })),
    [orders],
  );

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return decorated.filter(({ order: o, meta: m }) => {
      if (view === 'MONTH' && monthOf(o.orderDate) !== month) return false;
      if (statusFilter && o.status !== statusFilter) return false;
      if (deliveryFilter && o.deliveryStatus !== deliveryFilter) return false;
      if (!term) return true;
      return [o.orderNo, o.customerName, o.customerCompany, o.status, o.deliveryStatus,
        o.assignedTo?.fullName, m.freeNotes, m.quotationNo, m.warranty,
        assignedJobLabel(m.assignedJob), lineSummary(o.lines)]
        .some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [decorated, q, view, month, statusFilter, deliveryFilter]);

  const filtersOn = !!q.trim() || view !== 'ALL' || !!statusFilter || !!deliveryFilter;
  const clearFilters = () => {
    setQ(''); setView('ALL'); setStatusFilter(''); setDeliveryFilter('');
  };

  type Row = { order: CustomerOrder; meta: OrderMeta };

  const doExport = () => exportCsv<Row>(
    view === 'MONTH' ? `customer-orders-${month}` : 'customer-orders', [
      { header: 'Order No', value: r => r.order.orderNo },
      { header: 'Quotation No', value: r => r.meta.quotationNo },
      { header: 'Order Date', value: r => csvDate(r.order.orderDate) },
      { header: 'Expected Delivery Date', value: r => csvDate(r.meta.expectedDeliveryDate) },
      { header: 'Warranty', value: r => r.meta.warranty },
      { header: 'Assigned Job', value: r => (r.meta.assignedJob ? assignedJobLabel(r.meta.assignedJob) : '') },
      { header: 'Customer', value: r => r.order.customerName },
      { header: 'Company', value: r => r.order.customerCompany },
      { header: 'Products', value: r => lineSummary(r.order.lines) },
      { header: 'Units', value: r => totalUnits(r.order.lines) },
      { header: 'Order Status', value: r => r.order.status },
      { header: 'Delivery Status', value: r => r.order.deliveryStatus },
      { header: 'Assigned Employee', value: r => r.order.assignedTo?.fullName },
      { header: 'Notes', value: r => r.meta.freeNotes },
      { header: 'Created', value: r => csvDateTime(r.order.createdAt) },
    ], rows);

  if (!orders) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  return (
    <>
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Total orders</div>
          <div className="v">{orders.length}</div>
          <div className="s">across every customer</div>
        </div>
        <div className="fig amber">
          <div className="k">Open</div>
          <div className="v">
            {orders.filter(o => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').length}
          </div>
          <div className="s">not delivered or cancelled</div>
        </div>
        <div className="fig green">
          <div className="k">Delivered</div>
          <div className="v">{orders.filter(o => o.status === 'DELIVERED').length}</div>
          <div className="s">completed orders</div>
        </div>
        <div className="fig">
          <div className="k">Cancelled</div>
          <div className="v">{orders.filter(o => o.status === 'CANCELLED').length}</div>
          <div className="s">all time</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Customer orders</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>＋ New order</button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="ord-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="ord-q"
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
            <label htmlFor="ord-period">Period</label>
            <select id="ord-period" className="tbar-select"
                    value={view} onChange={e => setView(e.target.value as View)}>
              <option value="ALL">All orders ({orders.length})</option>
              <option value="MONTH">Selected month</option>
            </select>
          </div>

          {view === 'MONTH' && (
            <div className="fb-field">
              <label htmlFor="ord-month">Order month</label>
              <input
                id="ord-month"
                type="month"
                value={month}
                onChange={e => setMonth(e.target.value || thisMonth())}
              />
            </div>
          )}

          <div className="fb-field">
            <label htmlFor="ord-status">Order status</label>
            <select id="ord-status" className="tbar-select"
                    value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {ORDER_STATUSES.map(st => (
                <option key={st} value={st}>{st.toLowerCase()}</option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="ord-delivery">Delivery</label>
            <select id="ord-delivery" className="tbar-select"
                    value={deliveryFilter} onChange={e => setDeliveryFilter(e.target.value)}>
              <option value="">All deliveries</option>
              {DELIVERY_STATUSES.map(st => (
                <option key={st} value={st}>{st.toLowerCase()}</option>
              ))}
            </select>
          </div>
        </div>

        {view === 'MONTH' && (
          <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
            Showing orders placed in {monthLabel(month)}.
          </div>
        )}
      </div>

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit order' : 'New order'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="pad">
            <div className="grid-2">
              <div className="f-input">
                <label>Customer *</label>
                <select
                  value={form.clientId ?? ''}
                  onChange={e => set('clientId', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">— Select a customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{clientLabel(c)}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Order date</label>
                <input type="date" value={form.orderDate} onChange={e => set('orderDate', e.target.value)} />
              </div>
              <div className="f-input">
                <label>Quotation no</label>
                <input
                  className="mono"
                  value={meta.quotationNo}
                  onChange={e => setMetaField('quotationNo', e.target.value)}
                  placeholder="e.g. QTN-0042"
                />
              </div>
              <div className="f-input">
                <label>Expected delivery date</label>
                <input
                  type="date"
                  value={meta.expectedDeliveryDate}
                  onChange={e => setMetaField('expectedDeliveryDate', e.target.value)}
                />
              </div>
              <div className="f-input">
                <label>Warranty</label>
                <input
                  value={meta.warranty}
                  onChange={e => setMetaField('warranty', e.target.value)}
                  placeholder="e.g. 12 months, 3 years, none"
                />
              </div>
              <div className="f-input">
                <label>Assigned job</label>
                <select
                  value={meta.assignedJob}
                  onChange={e => setMetaField('assignedJob', e.target.value as AssignedJob)}
                >
                  {ASSIGNED_JOBS.map(j => <option key={j.value} value={j.value}>{j.label}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Order status</label>
                <select value={form.status} onChange={e => set('status', e.target.value)}>
                  {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Delivery status</label>
                <select value={form.deliveryStatus} onChange={e => set('deliveryStatus', e.target.value)}>
                  {DELIVERY_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="f-input">
                <label>Assigned employee</label>
                <select
                  value={form.assignedEmployeeId ?? ''}
                  onChange={e => set('assignedEmployeeId', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">— Unassigned —</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName}{emp.designation ? ` — ${emp.designation}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="f-input full">
                <label>Order details / notes</label>
                <textarea
                  rows={2}
                  value={meta.freeNotes}
                  onChange={e => setMetaField('freeNotes', e.target.value)}
                />
                <div className="dbl-hint">
                  Quotation no, expected delivery date, warranty and the assigned job are saved with
                  this note as a tagged block, because the order table has no columns of its own for them.
                </div>
              </div>
            </div>

            <div className="section-title">Products</div>
            {form.lines.map((l, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 8 }}>
                <div className="f-input" style={{ flex: '2 1 220px', marginBottom: 0 }}>
                  <label>Product</label>
                  <input value={l.productName} onChange={e => setLine(i, 'productName', e.target.value)} />
                </div>
                <div className="f-input" style={{ flex: '0 0 110px', marginBottom: 0 }}>
                  <label>Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={l.quantity}
                    onChange={e => setLine(i, 'quantity', Number(e.target.value) || 0)}
                  />
                </div>
                <div className="f-input" style={{ flex: '2 1 220px', marginBottom: 0 }}>
                  <label>Remarks / item warranty</label>
                  <input value={l.remarks} onChange={e => setLine(i, 'remarks', e.target.value)} />
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ padding: '8px 12px' }}
                  onClick={() => removeLine(i)}
                >
                  ✕
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost" onClick={addLine}>＋ Add product line</button>

            <div style={{ marginTop: 16, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create order'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Order no</th><th>Quotation no</th><th>Order date</th><th>Expected delivery</th>
              <th>Warranty</th><th>Assigned job</th><th>Customer</th><th>Products</th><th>Qty</th>
              <th>Order status</th><th>Delivery status</th><th>Assigned employee</th>
              <th>Notes</th><th>Created</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={15} style={{ color: 'var(--muted)' }}>
                {view === 'MONTH'
                  ? `No orders dated in ${monthLabel(month)}.`
                  : 'No orders match this search.'}
              </td></tr>
            )}
            {rows.map(({ order: o, meta: m }) => (
              <tr key={o.id}>
                <td className="mono">{o.orderNo}</td>
                <td className="mono">{m.quotationNo || '—'}</td>
                <td className="mono">{fmtDate(o.orderDate)}</td>
                <td className="mono">{m.expectedDeliveryDate ? fmtDate(m.expectedDeliveryDate) : '—'}</td>
                <td>{m.warranty || '—'}</td>
                <td>
                  {m.assignedJob
                    ? <span className="pill pill-soft">{assignedJobLabel(m.assignedJob)}</span>
                    : <span style={{ color: 'var(--faint)' }}>—</span>}
                </td>
                <td>
                  {o.customerId
                    ? <Link to={`/admin/customers/${o.customerId}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                        {o.customerName ?? '—'}
                      </Link>
                    : <b>{o.customerName ?? '—'}</b>}
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{o.customerCompany ?? ''}</div>
                </td>
                <td style={{ maxWidth: 240 }}>{lineSummary(o.lines)}</td>
                <td>{totalUnits(o.lines)}</td>
                <td><span className={orderBadge(o.status)}>{o.status}</span></td>
                <td><span className={deliveryBadge(o.deliveryStatus)}>{o.deliveryStatus}</span></td>
                <td>
                  {o.assignedTo?.fullName ?? <span style={{ color: 'var(--faint)' }}>—</span>}
                  {o.assignedTo?.designation
                    ? <div style={{ fontSize: 11, color: 'var(--muted)' }}>{o.assignedTo.designation}</div>
                    : null}
                </td>
                <td style={{ maxWidth: 200 }}>{m.freeNotes || '—'}</td>
                <td className="mono">{fmtDateTime(o.createdAt)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(o)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(o)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
