import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, put } from '../../api/client';
import {
  Client, CustomerOrder, CustomerOrderRequest, DELIVERY_STATUSES, DeliveryStatus,
  ORDER_STATUSES, deliveryBadge, fmtDate, lineSummary, orderBadge, today, totalUnits,
} from '../../api/customerTypes';
import { parseOrderMeta } from '../../api/customerExtras';
import { csvDate, exportCsv } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Delivery Management — a read-mostly view over customer orders.
 *
 * Deliveries are not their own record: an order carries the delivery status,
 * so the only thing editable here is that status, which is written back with
 * a PUT on the order (lines and everything else are sent unchanged).
 */

const TABS: { key: 'ALL' | DeliveryStatus; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'DISPATCHED', label: 'Dispatched' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'RETURNED', label: 'Returned' },
];

export default function CustomerDeliveriesPage() {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [customers, setCustomers] = useState<Client[]>([]);
  const [tab, setTab] = useState<'ALL' | DeliveryStatus>('ALL');
  const [q, setQ] = useState('');
  const [orderFilter, setOrderFilter] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [details, setDetails] = useState<CustomerOrder | null>(null);

  const load = () =>
    get<CustomerOrder[]>('/api/admin/customers/orders')
      .then(setOrders)
      .catch(e => setError((e as Error).message));

  useEffect(() => {
    load();
    get<Client[]>('/api/admin/customers?type=ALL&status=ALL').then(setCustomers).catch(() => undefined);
  }, []);

  const addressOf = useMemo(() => {
    const map = new Map<number, string>();
    customers.forEach(c => map.set(c.id, c.deliveryAddress || c.address || c.billingAddress || ''));
    return map;
  }, [customers]);

  const changeStatus = async (o: CustomerOrder, deliveryStatus: DeliveryStatus) => {
    setError(''); setOk(''); setBusyId(o.id);
    try {
      const body: CustomerOrderRequest = {
        clientId: o.customerId,
        orderDate: o.orderDate ?? today(),
        status: o.status,
        deliveryStatus,
        assignedEmployeeId: o.assignedTo?.id ?? null,
        notes: o.notes ?? '',
        lines: o.lines.map(l => ({
          productName: l.productName,
          quantity: l.quantity,
          remarks: l.remarks ?? '',
        })),
      };
      await put<CustomerOrder>(`/api/admin/customers/orders/${o.id}`, body);
      setOk(`${o.orderNo} marked ${deliveryStatus.toLowerCase()}.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (orders ?? [])
      .filter(o => tab === 'ALL' || o.deliveryStatus === tab)
      .filter(o => !orderFilter || o.status === orderFilter)
      .filter(o => !term || [o.orderNo, o.customerName, o.customerCompany,
        o.assignedTo?.fullName, lineSummary(o.lines)]
        .some(v => (v ?? '').toLowerCase().includes(term)));
  }, [orders, tab, q, orderFilter]);

  const filtersOn = !!q.trim() || tab !== 'ALL' || !!orderFilter;
  const clearFilters = () => { setQ(''); setTab('ALL'); setOrderFilter(''); };

  const addressFor = (o: CustomerOrder) =>
    (o.customerId ? addressOf.get(o.customerId) : '') || '';

  const doExport = () => exportCsv<CustomerOrder>('customer-deliveries', [
    { header: 'Order No', value: o => o.orderNo },
    { header: 'Customer', value: o => o.customerName },
    { header: 'Company', value: o => o.customerCompany },
    { header: 'Delivery Address', value: o => addressFor(o) },
    { header: 'Products', value: o => lineSummary(o.lines) },
    { header: 'Units', value: o => totalUnits(o.lines) },
    { header: 'Warranty', value: o => parseOrderMeta(o).warranty },
    { header: 'Assigned Employee', value: o => o.assignedTo?.fullName },
    { header: 'Order Date', value: o => csvDate(o.orderDate) },
    { header: 'Expected Delivery', value: o => csvDate(parseOrderMeta(o).expectedDeliveryDate) },
    { header: 'Order Status', value: o => o.status },
    { header: 'Delivery Status', value: o => o.deliveryStatus },
  ], rows);

  const detailRows = (o: CustomerOrder): DetailRow[] => {
    const meta = parseOrderMeta(o);
    return [
      { label: 'Order no', value: <span className="mono">{o.orderNo}</span> },
      { label: 'Delivery status', value: <span className={deliveryBadge(o.deliveryStatus)}>{o.deliveryStatus}</span> },
      { label: 'Order status', value: <span className={orderBadge(o.status)}>{o.status}</span> },
      { label: 'Assigned employee', value: o.assignedTo?.fullName },
      { label: 'Customer', value: o.customerName },
      { label: 'Company', value: o.customerCompany },
      { label: 'Order date', value: fmtDate(o.orderDate) },
      { label: 'Expected delivery', value: meta.expectedDeliveryDate ? fmtDate(meta.expectedDeliveryDate) : null },
      { label: 'Quotation no', value: meta.quotationNo },
      { label: 'Warranty', value: meta.warranty },
      { label: 'Units', value: String(totalUnits(o.lines)) },
      { label: 'Delivery address', value: addressFor(o), full: true },
      { label: 'Products', value: lineSummary(o.lines), full: true },
      { label: 'Notes', value: meta.freeNotes, full: true },
    ];
  };

  if (!orders) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const count = (s: DeliveryStatus) => orders.filter(o => o.deliveryStatus === s).length;

  return (
    <>
      <div className="figs figs-4">
        <div className="fig amber">
          <div className="k">Pending dispatch</div>
          <div className="v">{count('PENDING')}</div>
          <div className="s">not left the store yet</div>
        </div>
        <div className="fig">
          <div className="k">Dispatched</div>
          <div className="v">{count('DISPATCHED')}</div>
          <div className="s">on the road</div>
        </div>
        <div className="fig green">
          <div className="k">Delivered</div>
          <div className="v">{count('DELIVERED')}</div>
          <div className="s">signed off</div>
        </div>
        <div className="fig">
          <div className="k">Returned</div>
          <div className="v">{count('RETURNED')}</div>
          <div className="s">came back to us</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Deliveries</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="del-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="del-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search…"
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="del-stage">Delivery status</label>
            <select id="del-stage" className="tbar-select"
                    value={tab} onChange={e => setTab(e.target.value as 'ALL' | DeliveryStatus)}>
              {TABS.map(t => (
                <option key={t.key} value={t.key}>
                  {t.key === 'ALL'
                    ? `All (${orders.length})`
                    : `${t.label} (${count(t.key as DeliveryStatus)})`}
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="del-order">Order status</label>
            <select id="del-order" className="tbar-select"
                    value={orderFilter} onChange={e => setOrderFilter(e.target.value)}>
              <option value="">All order statuses</option>
              {ORDER_STATUSES.map(st => (
                <option key={st} value={st}>{st.toLowerCase()}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a row to see full details.
        </div>

        <table>
          <thead>
            <tr>
              <th>Order no</th><th>Customer</th><th>Delivery address</th><th>Products</th>
              <th>Qty</th><th>Warranty</th><th>Assigned employee</th><th>Order date</th>
              <th>Expected delivery</th>
              <th>Order status</th><th>Delivery status</th><th>Change status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={12} style={{ color: 'var(--muted)' }}>No deliveries match this filter.</td></tr>
            )}
            {rows.map(o => (
              <tr key={o.id} className="dbl" onDoubleClick={() => setDetails(o)}>
                <td className="mono">{o.orderNo}</td>
                <td>
                  {o.customerId
                    ? <Link to={`/admin/customers/${o.customerId}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                        {o.customerName ?? '—'}
                      </Link>
                    : <b>{o.customerName ?? '—'}</b>}
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{o.customerCompany ?? ''}</div>
                </td>
                <td style={{ maxWidth: 220 }}>
                  {(o.customerId && addressOf.get(o.customerId))
                    || <span style={{ color: 'var(--faint)' }}>—</span>}
                </td>
                <td style={{ maxWidth: 220 }}>{lineSummary(o.lines)}</td>
                <td>{totalUnits(o.lines)}</td>
                <td>{parseOrderMeta(o).warranty || <span style={{ color: 'var(--faint)' }}>—</span>}</td>
                <td>{o.assignedTo?.fullName ?? <span style={{ color: 'var(--faint)' }}>—</span>}</td>
                <td className="mono">{fmtDate(o.orderDate)}</td>
                <td className="mono">
                  {parseOrderMeta(o).expectedDeliveryDate
                    ? fmtDate(parseOrderMeta(o).expectedDeliveryDate)
                    : <span style={{ color: 'var(--faint)' }}>—</span>}
                </td>
                <td><span className={orderBadge(o.status)}>{o.status}</span></td>
                <td><span className={deliveryBadge(o.deliveryStatus)}>{o.deliveryStatus}</span></td>
                <td onDoubleClick={e => e.stopPropagation()}>
                  <div className="f-input" style={{ marginBottom: 0 }}>
                    <select
                      value={o.deliveryStatus}
                      disabled={busyId === o.id}
                      onChange={e => changeStatus(o, e.target.value as DeliveryStatus)}
                    >
                      {DELIVERY_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={`Delivery ${details.orderNo}`}
          subtitle={[details.customerName, details.customerCompany].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        />
      )}
    </>
  );
}
