import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { get } from '../../api/client';
import { exportCsv } from '../../lib/csv';
import {
  CustomerOrder, CustomerProfileResponse, communicationTypeLabel,
  customerPriorityLabel, customerTypeLabel, deliveryBadge, fmtDate, fmtDateTime,
  lineSummary, orderBadge, replacementBadge, returnBadge, statusBadge, totalUnits,
} from '../../api/customerTypes';
import { assignedJobLabel, barPct, parseOrderMeta } from '../../api/customerExtras';
import { IcDownload } from '../../components/icons';

/**
 * Customer Profile — everything the module knows about one customer.
 *
 * Mounted at /admin/customers/:id and driven by GET /{id}/profile, which
 * returns the customer plus their orders, invoices, returns, communications
 * and a merged activity timeline in a single round trip.
 *
 * The order history carries the quotation no, expected delivery date, warranty
 * and assigned job the client asked for; those four have no column on the
 * order table, so they are read back out of the order's `notes` block —
 * see docs/NOTES-customer-orders.md.
 */

/** One product this customer has ordered, rolled up across all their orders. */
interface TopItem {
  productName: string;
  orders: number;
  units: number;
  /** Warranty recorded on the orders that contained this product. */
  warranty: string;
  lastOrdered: string | null;
}

/** Past this many bars the graph stops being readable. */
const GRAPH_ROWS = 8;

function topItemsOf(orders: CustomerOrder[]): TopItem[] {
  const map = new Map<string, TopItem & { warranties: Set<string> }>();
  for (const o of orders) {
    const warranty = parseOrderMeta(o).warranty;
    for (const l of o.lines) {
      const nameRaw = (l.productName ?? '').trim();
      const name = nameRaw || '(unnamed)';
      const cur = map.get(name) ?? {
        productName: name, orders: 0, units: 0, warranty: '',
        lastOrdered: null as string | null, warranties: new Set<string>(),
      };
      cur.orders += 1;
      cur.units += l.quantity || 0;
      if (warranty) cur.warranties.add(warranty);
      if (o.orderDate && (!cur.lastOrdered || o.orderDate > cur.lastOrdered)) cur.lastOrdered = o.orderDate;
      map.set(name, cur);
    }
  }
  return [...map.values()]
    .map(i => ({
      productName: i.productName,
      orders: i.orders,
      units: i.units,
      warranty: [...i.warranties].join(', '),
      lastOrdered: i.lastOrdered,
    }))
    .sort((a, b) => b.units - a.units || b.orders - a.orders);
}

type Tab = 'ORDERS' | 'DELIVERIES' | 'RETURNS' | 'NOTES' | 'TIMELINE';

const TABS: { key: Tab; label: string }[] = [
  { key: 'ORDERS', label: 'Order history' },
  { key: 'DELIVERIES', label: 'Delivery history' },
  { key: 'RETURNS', label: 'Returns' },
  { key: 'NOTES', label: 'Notes' },
  { key: 'TIMELINE', label: 'Activity timeline' },
];

export default function CustomerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<CustomerProfileResponse | null>(null);
  const [tab, setTab] = useState<Tab>('ORDERS');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) { setError('No customer selected.'); return; }
    setData(null);
    get<CustomerProfileResponse>(`/api/admin/customers/${id}/profile`)
      .then(setData)
      .catch(e => setError((e as Error).message));
  }, [id]);

  /** Decode the tagged order block once, so every tab agrees on the values. */
  const orderRows = useMemo(
    () => (data?.orders ?? []).map(o => ({ order: o, meta: parseOrderMeta(o) })),
    [data],
  );
  const topItems = useMemo(() => topItemsOf(data?.orders ?? []), [data]);

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const itemGraph = topItems.slice(0, GRAPH_ROWS);
  const itemPeak = Math.max(0, ...itemGraph.map(i => i.units));

  const c = data.customer;
  const initials = (c.customerName || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <>
      <div className="info-strip">
        <Link className="btn btn-ghost" to="/admin/customers">← Back to list</Link>
        <span className="chip mono">{c.customerCode ?? `#${c.id}`}</span>
        <span className={statusBadge(c.status)}>{c.status}</span>
        <span className="chip" style={c.customerType === 'KEY' ? { color: 'var(--accent)' } : undefined}>
          {customerTypeLabel(c.customerType)}
        </span>
        <span className={`pill pill-${c.priority ?? 'MEDIUM'}`}>
          {customerPriorityLabel(c.priority)} priority
        </span>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Orders</div>
          <div className="kpi-value">{data.orders.length}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>All time</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Invoices</div>
          <div className="kpi-value">{data.invoices.length}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Reference only</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Returns</div>
          <div className="kpi-value" style={{ color: 'var(--red)' }}>{data.returns.length}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Logged against this customer</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Last order</div>
          <div className="kpi-value" style={{ fontSize: 20 }}>{fmtDate(c.lastOrderDate)}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Registered {fmtDate(c.registeredDate)}</div>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '280px 1fr' }}>
        <div className="card" style={{ textAlign: 'center', padding: '26px 20px' }}>
          <div
            className="avatar"
            style={{ width: 76, height: 76, fontSize: 24, margin: '0 auto 12px', background: 'var(--accent)' }}
          >
            {initials}
          </div>
          <h2 style={{ fontSize: 17 }}>{c.customerName}</h2>
          <div style={{ color: 'var(--muted)', fontSize: 12.5, margin: '3px 0 14px' }}>{c.company ?? '—'}</div>
          <span className={statusBadge(c.status)}>{c.status}</span>
        </div>

        <div className="card">
          <div className="card-head"><h2>Customer information</h2></div>
          <div className="pf-row"><span>Customer ID</span><b className="mono">{c.customerCode ?? `#${c.id}`}</b></div>
          <div className="pf-row"><span>Company</span><b>{c.company ?? '—'}</b></div>
          <div className="pf-row"><span>Contact person</span><b>{c.contactPerson ?? '—'}</b></div>
          <div className="pf-row"><span>Phone</span><b>{c.contactNo || '—'}</b></div>
          <div className="pf-row"><span>Mobile</span><b>{c.mobile ?? '—'}</b></div>
          <div className="pf-row"><span>Email</span><b>{c.email ?? '—'}</b></div>
          <div className="pf-row"><span>City</span><b>{c.city ?? '—'}</b></div>
          <div className="pf-row"><span>Customer type</span><b>{customerTypeLabel(c.customerType)}</b></div>
          <div className="pf-row">
            <span>Priority</span>
            <b><span className={`pill pill-${c.priority ?? 'MEDIUM'}`}>{customerPriorityLabel(c.priority)}</span></b>
          </div>
          <div className="pf-row"><span>Tax / VAT</span><b className="mono">{c.taxVatNo ?? '—'}</b></div>
          <div className="pf-row"><span>Assigned officer</span><b>{c.assignedOfficer ?? '—'}</b></div>
          <div className="pf-row"><span>Registered</span><b className="mono">{fmtDate(c.registeredDate)}</b></div>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-head"><h2>Billing address</h2></div>
          <div className="pad" style={{ whiteSpace: 'pre-wrap' }}>
            {c.billingAddress || c.address || <span style={{ color: 'var(--muted)' }}>No billing address on file.</span>}
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Delivery address</h2></div>
          <div className="pad" style={{ whiteSpace: 'pre-wrap' }}>
            {c.deliveryAddress || c.address || <span style={{ color: 'var(--muted)' }}>No delivery address on file.</span>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Top items</h2>
          <div className="tbar">
            <span className="dbl-hint">Most-ordered products on this account, biggest first.</span>
            <button
              className="btn btn-export"
              onClick={() => exportCsv<TopItem>(`customer-${c.customerCode ?? c.id}-top-items`, [
                { header: 'Product', value: i => i.productName },
                { header: 'Order Lines', value: i => i.orders },
                { header: 'Units', value: i => i.units },
                { header: 'Warranty', value: i => i.warranty },
                { header: 'Last Ordered', value: i => i.lastOrdered },
              ], topItems)}
              disabled={!topItems.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>
        <div className="pad">
          {topItems.length === 0 && <div className="empty">This customer has not ordered anything yet.</div>}
          {itemGraph.length > 0 && (
            <div className="minibars" style={{ marginBottom: 14 }}>
              {itemGraph.map(i => (
                <div className="minibar" key={i.productName}>
                  <div className="top">
                    <span>{i.productName}</span>
                    <b>{i.units} units · {i.orders} {i.orders === 1 ? 'order line' : 'order lines'}</b>
                  </div>
                  <div className="track">
                    <div className="fill" style={{ width: `${barPct(i.units, itemPeak)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          {topItems.length > 0 && (
            <table className="dtable">
              <thead>
                <tr>
                  <th>Product</th>
                  <th style={{ textAlign: 'right' }}>Order lines</th>
                  <th style={{ textAlign: 'right' }}>Units</th>
                  <th>Warranty</th>
                  <th>Last ordered</th>
                </tr>
              </thead>
              <tbody>
                {topItems.map(i => (
                  <tr key={i.productName}>
                    <td><b>{i.productName}</b></td>
                    <td style={{ textAlign: 'right' }}>{i.orders}</td>
                    <td style={{ textAlign: 'right' }}>{i.units}</td>
                    <td>{i.warranty || '—'}</td>
                    <td className="mono">{fmtDate(i.lastOrdered)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="tabs">
        {TABS.map(t => (
          <button key={t.key} className={`tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'ORDERS' && (
        <div className="card">
          <div className="card-head"><h2>Order history</h2><span className="chip">{data.orders.length}</span></div>
          <table>
            <thead>
              <tr>
                <th>Order no</th><th>Quotation no</th><th>Date</th><th>Expected delivery</th>
                <th>Warranty</th><th>Assigned job</th><th>Products</th><th>Units</th>
                <th>Order status</th><th>Delivery status</th><th>Assigned to</th><th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {orderRows.length === 0 && (
                <tr><td colSpan={12} style={{ color: 'var(--muted)' }}>No orders yet.</td></tr>
              )}
              {orderRows.map(({ order: o, meta: m }) => (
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
                  <td style={{ maxWidth: 260 }}>{lineSummary(o.lines)}</td>
                  <td>{totalUnits(o.lines)}</td>
                  <td><span className={orderBadge(o.status)}>{o.status}</span></td>
                  <td><span className={deliveryBadge(o.deliveryStatus)}>{o.deliveryStatus}</span></td>
                  <td>{o.assignedTo?.fullName ?? '—'}</td>
                  <td style={{ maxWidth: 200 }}>{m.freeNotes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'DELIVERIES' && (
        <div className="card">
          <div className="card-head">
            <h2>Delivery history</h2>
            <span className="chip">{data.orders.length}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Order no</th><th>Order date</th><th>Expected delivery</th><th>Warranty</th>
                <th>Delivery address</th>
                <th>Products</th><th>Qty</th><th>Assigned employee</th><th>Delivery status</th>
              </tr>
            </thead>
            <tbody>
              {orderRows.length === 0 && (
                <tr><td colSpan={9} style={{ color: 'var(--muted)' }}>No deliveries yet.</td></tr>
              )}
              {orderRows.map(({ order: o, meta: m }) => (
                <tr key={o.id}>
                  <td className="mono">{o.orderNo}</td>
                  <td className="mono">{fmtDate(o.orderDate)}</td>
                  <td className="mono">{m.expectedDeliveryDate ? fmtDate(m.expectedDeliveryDate) : '—'}</td>
                  <td>{m.warranty || '—'}</td>
                  <td style={{ maxWidth: 220 }}>{c.deliveryAddress || c.address || '—'}</td>
                  <td style={{ maxWidth: 220 }}>{lineSummary(o.lines)}</td>
                  <td>{totalUnits(o.lines)}</td>
                  <td>{o.assignedTo?.fullName ?? '—'}</td>
                  <td><span className={deliveryBadge(o.deliveryStatus)}>{o.deliveryStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'RETURNS' && (
        <div className="card">
          <div className="card-head"><h2>Returns</h2><span className="chip">{data.returns.length}</span></div>
          <table>
            <thead>
              <tr>
                <th>Return no</th><th>Related order</th><th>Product</th><th>Serial</th>
                <th>Qty</th><th>Reason</th><th>Date</th><th>Condition</th>
                <th>Status</th><th>Replacement</th>
              </tr>
            </thead>
            <tbody>
              {data.returns.length === 0 && (
                <tr><td colSpan={10} style={{ color: 'var(--muted)' }}>No returns logged.</td></tr>
              )}
              {data.returns.map(r => (
                <tr key={r.id}>
                  <td className="mono">{r.returnNo}</td>
                  <td className="mono">{r.orderNo ?? '—'}</td>
                  <td>{r.productName ?? '—'}</td>
                  <td className="mono">{r.serial ?? '—'}</td>
                  <td>{r.quantity}</td>
                  <td style={{ maxWidth: 200 }}>{r.returnReason ?? '—'}</td>
                  <td className="mono">{fmtDate(r.returnDate)}</td>
                  <td><span className="chip">{r.productCondition}</span></td>
                  <td><span className={returnBadge(r.status)}>{r.status}</span></td>
                  <td><span className={replacementBadge(r.replacementStatus)}>{r.replacementStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'NOTES' && (
        <>
          <div className="card">
            <div className="card-head"><h2>Customer notes</h2></div>
            <div className="pad" style={{ whiteSpace: 'pre-wrap' }}>
              {c.notes || <span style={{ color: 'var(--muted)' }}>No notes recorded for this customer.</span>}
            </div>
          </div>
          <div className="card">
            <div className="card-head">
              <h2>Communication log</h2>
              <Link className="btn btn-ghost" to="/admin/customers/communication">Log a communication</Link>
            </div>
            <table>
              <thead>
                <tr><th>Type</th><th>Subject</th><th>Details</th><th>When</th><th>Handled by</th><th>Follow-up</th></tr>
              </thead>
              <tbody>
                {data.communications.length === 0 && (
                  <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>Nothing logged yet.</td></tr>
                )}
                {data.communications.map(m => (
                  <tr key={m.id}>
                    <td><span className="chip">{communicationTypeLabel(m.type)}</span></td>
                    <td><b>{m.subject ?? '—'}</b></td>
                    <td style={{ maxWidth: 280 }}>{m.details ?? '—'}</td>
                    <td className="mono">{fmtDateTime(m.communicatedOn ?? m.createdAt)}</td>
                    <td>{m.handledBy ?? '—'}</td>
                    <td className="mono">{fmtDate(m.followUpDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'TIMELINE' && (
        <div className="card">
          <div className="card-head"><h2>Activity timeline</h2><span className="chip">{data.timeline.length}</span></div>
          <div className="pad">
            {data.timeline.length === 0 && (
              <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>Nothing has happened on this account yet.</div>
            )}
            {data.timeline.map((a, i) => (
              <div key={`${a.when}-${i}`} className="pf-row">
                <span>
                  <b style={{ color: 'var(--accent)' }}>{a.kind}</b>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{fmtDateTime(a.when)}</div>
                </span>
                <b style={{ fontWeight: 400, textAlign: 'right' }}>{a.detail ?? '—'}</b>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
