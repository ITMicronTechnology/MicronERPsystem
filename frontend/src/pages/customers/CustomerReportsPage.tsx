import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { csvDate, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import {
  Client, CustomerOrder, CustomerReportsResponse, ProductReturn, TopCustomer,
  customerTypeLabel, deliveryBadge, fmtDate, lineSummary, orderBadge,
  replacementBadge, returnBadge, statusBadge, totalUnits,
} from '../../api/customerTypes';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Customer Reports — the eleven reports the Admin spec asks for.
 *
 * One dropdown picks the report; only that one is rendered. Stacking all
 * eleven tables meant scrolling past thousands of rows to reach the last, and
 * an export button per table with no way to search any of them.
 */

type ReportKind = 'CUSTOMERS' | 'TOP' | 'ORDERS' | 'RETURNS';

interface ReportDef {
  key: string;
  label: string;
  kind: ReportKind;
  /** What the rows are, for the empty state and the file name. */
  noun: string;
}

const REPORTS: ReportDef[] = [
  { key: 'customers', label: 'Customer list', kind: 'CUSTOMERS', noun: 'customers' },
  { key: 'new', label: 'New customers', kind: 'CUSTOMERS', noun: 'new customers' },
  { key: 'active', label: 'Active customers', kind: 'CUSTOMERS', noun: 'active customers' },
  { key: 'inactive', label: 'Inactive customers', kind: 'CUSTOMERS', noun: 'inactive customers' },
  { key: 'key', label: 'Key customers', kind: 'CUSTOMERS', noun: 'key customers' },
  { key: 'regular', label: 'Regular customers', kind: 'CUSTOMERS', noun: 'regular customers' },
  { key: 'top-monthly', label: 'Top customers — monthly', kind: 'TOP', noun: 'customers' },
  { key: 'top-annually', label: 'Top customers — annually', kind: 'TOP', noun: 'customers' },
  { key: 'orders', label: 'Customer order history', kind: 'ORDERS', noun: 'orders' },
  { key: 'deliveries', label: 'Customer delivery history', kind: 'ORDERS', noun: 'deliveries' },
  { key: 'returns', label: 'Customer return history', kind: 'RETURNS', noun: 'returns' },
];

/* ---- CSV columns, one set per report shape ------------------------------ */

const CUSTOMER_CSV: CsvColumn<Client>[] = [
  { header: 'Customer ID', value: c => c.customerCode },
  { header: 'Customer', value: c => c.customerName },
  { header: 'Company', value: c => c.company },
  { header: 'Contact Person', value: c => c.contactPerson },
  { header: 'Phone', value: c => c.contactNo },
  { header: 'Email', value: c => c.email },
  { header: 'City', value: c => c.city },
  { header: 'Type', value: c => customerTypeLabel(c.customerType) },
  { header: 'Status', value: c => c.status },
  { header: 'Assigned Officer', value: c => c.assignedOfficer },
  { header: 'Registered', value: c => csvDate(c.registeredDate) },
  { header: 'Last Order', value: c => csvDate(c.lastOrderDate) },
];

const TOP_CSV: CsvColumn<TopCustomer>[] = [
  { header: 'Customer', value: t => t.customerName },
  { header: 'Company', value: t => t.company },
  { header: 'Orders', value: t => t.orders },
  { header: 'Units', value: t => t.units },
  { header: 'Last Order', value: t => csvDate(t.lastOrderDate) },
];

const ORDER_CSV: CsvColumn<CustomerOrder>[] = [
  { header: 'Order No', value: o => o.orderNo },
  { header: 'Order Date', value: o => csvDate(o.orderDate) },
  { header: 'Customer', value: o => o.customerName },
  { header: 'Company', value: o => o.customerCompany },
  { header: 'Products', value: o => lineSummary(o.lines) },
  { header: 'Units', value: o => totalUnits(o.lines) },
  { header: 'Order Status', value: o => o.status },
  { header: 'Delivery Status', value: o => o.deliveryStatus },
  { header: 'Assigned Employee', value: o => o.assignedTo?.fullName },
];

const RETURN_CSV: CsvColumn<ProductReturn>[] = [
  { header: 'Return No', value: r => r.returnNo },
  { header: 'Customer', value: r => r.customerName },
  { header: 'Related Order', value: r => r.orderNo },
  { header: 'Product', value: r => r.productName },
  { header: 'Quantity', value: r => r.quantity },
  { header: 'Reason', value: r => r.returnReason },
  { header: 'Return Date', value: r => csvDate(r.returnDate) },
  { header: 'Condition', value: r => r.productCondition },
  { header: 'Status', value: r => r.status },
  { header: 'Replacement', value: r => r.replacementStatus },
];

/* ---- tables ------------------------------------------------------------- */

function CustomerTable({ rows, empty, onOpen }: {
  rows: Client[]; empty: string; onOpen: (c: Client) => void;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>Customer ID</th><th>Name / company</th><th>Contact person</th>
          <th>Phone</th><th>Email</th><th>City</th><th>Type</th>
          <th>Status</th><th>Assigned officer</th><th>Registered</th><th>Last order</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr><td colSpan={11} style={{ color: 'var(--muted)' }}>{empty}</td></tr>
        )}
        {rows.map(c => (
          <tr key={c.id} className="dbl" onDoubleClick={() => onOpen(c)}>
            <td className="mono">{c.customerCode ?? '—'}</td>
            <td>
              <b>{c.customerName}</b>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.company ?? ''}</div>
            </td>
            <td>{c.contactPerson ?? '—'}</td>
            <td>{c.contactNo || '—'}</td>
            <td>{c.email ?? '—'}</td>
            <td>{c.city ?? '—'}</td>
            <td><span className="chip">{customerTypeLabel(c.customerType)}</span></td>
            <td><span className={statusBadge(c.status)}>{c.status}</span></td>
            <td>{c.assignedOfficer ?? '—'}</td>
            <td className="mono">{fmtDate(c.registeredDate)}</td>
            <td className="mono">{fmtDate(c.lastOrderDate)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TopTable({ rows, empty, onOpen }: {
  rows: TopCustomer[]; empty: string; onOpen: (t: TopCustomer) => void;
}) {
  return (
    <table>
      <thead>
        <tr><th>#</th><th>Customer</th><th>Company</th><th>Orders</th><th>Units</th><th>Last order</th></tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>{empty}</td></tr>
        )}
        {rows.map((t, i) => (
          <tr key={t.customerId} className="dbl" onDoubleClick={() => onOpen(t)}>
            <td><b style={{ color: i < 3 ? 'var(--accent)' : undefined }}>{i + 1}</b></td>
            <td><b>{t.customerName ?? '—'}</b></td>
            <td>{t.company ?? '—'}</td>
            <td>{t.orders}</td>
            <td>{t.units}</td>
            <td className="mono">{fmtDate(t.lastOrderDate)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OrderTable({ rows, empty, onOpen }: {
  rows: CustomerOrder[]; empty: string; onOpen: (o: CustomerOrder) => void;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>Order no</th><th>Date</th><th>Customer</th><th>Products</th><th>Qty</th>
          <th>Order status</th><th>Delivery status</th><th>Assigned employee</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr><td colSpan={8} style={{ color: 'var(--muted)' }}>{empty}</td></tr>
        )}
        {rows.map(o => (
          <tr key={o.id} className="dbl" onDoubleClick={() => onOpen(o)}>
            <td className="mono">{o.orderNo}</td>
            <td className="mono">{fmtDate(o.orderDate)}</td>
            <td>
              <b>{o.customerName ?? '—'}</b>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{o.customerCompany ?? ''}</div>
            </td>
            <td style={{ maxWidth: 240 }}>{lineSummary(o.lines)}</td>
            <td>{totalUnits(o.lines)}</td>
            <td><span className={orderBadge(o.status)}>{o.status}</span></td>
            <td><span className={deliveryBadge(o.deliveryStatus)}>{o.deliveryStatus}</span></td>
            <td>{o.assignedTo?.fullName ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ReturnTable({ rows, empty, onOpen }: {
  rows: ProductReturn[]; empty: string; onOpen: (r: ProductReturn) => void;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>Return no</th><th>Customer</th><th>Related order</th><th>Product</th>
          <th>Qty</th><th>Reason</th><th>Return date</th><th>Condition</th>
          <th>Status</th><th>Replacement</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr><td colSpan={10} style={{ color: 'var(--muted)' }}>{empty}</td></tr>
        )}
        {rows.map(r => (
          <tr key={r.id} className="dbl" onDoubleClick={() => onOpen(r)}>
            <td className="mono">{r.returnNo}</td>
            <td><b>{r.customerName ?? '—'}</b></td>
            <td className="mono">{r.orderNo ?? '—'}</td>
            <td>{r.productName ?? '—'}</td>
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
  );
}

/* ---- detail pop-ups, one shape per report ------------------------------ */

const customerDetail = (c: Client): DetailRow[] => [
  { label: 'Customer ID', value: <span className="mono">{c.customerCode ?? '—'}</span> },
  { label: 'Status', value: <span className={statusBadge(c.status)}>{c.status}</span> },
  { label: 'Customer', value: c.customerName },
  { label: 'Company', value: c.company },
  { label: 'Contact person', value: c.contactPerson },
  { label: 'Phone', value: c.contactNo ? <a href={`tel:${c.contactNo}`}>{c.contactNo}</a> : null },
  { label: 'Mobile', value: c.mobile ? <a href={`tel:${c.mobile}`}>{c.mobile}</a> : null },
  { label: 'Email', value: c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : null },
  { label: 'Account type', value: customerTypeLabel(c.customerType) },
  { label: 'City', value: c.city },
  { label: 'Assigned officer', value: c.assignedOfficer },
  { label: 'Tax / VAT no', value: c.taxVatNo },
  { label: 'Registered', value: fmtDate(c.registeredDate) },
  { label: 'Last order', value: fmtDate(c.lastOrderDate) },
  { label: 'Address', value: c.address || c.billingAddress, full: true },
  { label: 'Notes', value: c.notes, full: true },
];

const topDetail = (t: TopCustomer): DetailRow[] => [
  { label: 'Customer', value: t.customerName },
  { label: 'Company', value: t.company },
  { label: 'Orders', value: String(t.orders) },
  { label: 'Units', value: String(t.units) },
  { label: 'Last order', value: fmtDate(t.lastOrderDate) },
];

const orderDetail = (o: CustomerOrder): DetailRow[] => [
  { label: 'Order no', value: <span className="mono">{o.orderNo}</span> },
  { label: 'Order status', value: <span className={orderBadge(o.status)}>{o.status}</span> },
  { label: 'Delivery status', value: <span className={deliveryBadge(o.deliveryStatus)}>{o.deliveryStatus}</span> },
  { label: 'Order date', value: fmtDate(o.orderDate) },
  { label: 'Customer', value: o.customerName },
  { label: 'Company', value: o.customerCompany },
  { label: 'Assigned employee', value: o.assignedTo?.fullName },
  { label: 'Units', value: String(totalUnits(o.lines)) },
  { label: 'Products', value: lineSummary(o.lines), full: true },
  { label: 'Notes', value: o.notes, full: true },
];

const returnDetail = (r: ProductReturn): DetailRow[] => [
  { label: 'Return no', value: <span className="mono">{r.returnNo}</span> },
  { label: 'Status', value: <span className={returnBadge(r.status)}>{r.status}</span> },
  { label: 'Replacement', value: <span className={replacementBadge(r.replacementStatus)}>{r.replacementStatus}</span> },
  { label: 'Customer', value: r.customerName },
  { label: 'Related order', value: r.orderNo },
  { label: 'Product', value: r.productName },
  { label: 'Serial', value: <span className="mono">{r.serial ?? '—'}</span> },
  { label: 'Quantity', value: String(r.quantity) },
  { label: 'Condition', value: r.productCondition },
  { label: 'Return date', value: fmtDate(r.returnDate) },
  { label: 'Reason', value: r.returnReason, full: true },
];

/** Free text over whatever the row happens to be. */
const matches = (term: string, ...fields: (string | number | null | undefined)[]) =>
  !term || fields.some(f => (f ?? '').toString().toLowerCase().includes(term));

export default function CustomerReportsPage() {
  const [data, setData] = useState<CustomerReportsResponse | null>(null);
  const [report, setReport] = useState('customers');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  /* One slot for whichever row was opened — the report decides its shape. */
  const [open, setOpen] = useState<
    | { kind: 'CUSTOMERS'; row: Client }
    | { kind: 'TOP'; row: TopCustomer }
    | { kind: 'ORDERS'; row: CustomerOrder }
    | { kind: 'RETURNS'; row: ProductReturn }
    | null
  >(null);

  useEffect(() => {
    get<CustomerReportsResponse>('/api/admin/customers/reports')
      .then(setData)
      .catch(e => setError((e as Error).message));
  }, []);

  /** The untouched rows behind each report key. */
  const sourceOf = (key: string) => {
    if (!data) return [];
    switch (key) {
      case 'customers': return data.customers;
      case 'new': return data.newCustomerList;
      case 'active': return data.activeCustomerList;
      case 'inactive': return data.inactiveCustomerList;
      case 'key': return data.keyCustomerList;
      case 'regular': return data.regularCustomerList;
      case 'top-monthly': return data.topMonthly;
      case 'top-annually': return data.topAnnually;
      case 'orders': return data.orderHistory;
      case 'deliveries': return data.deliveryHistory;
      case 'returns': return data.returnHistory;
      default: return [];
    }
  };

  const def = REPORTS.find(r => r.key === report) ?? REPORTS[0];

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const src = sourceOf(def.key);
    if (!term) return src;
    if (def.kind === 'CUSTOMERS') {
      return (src as Client[]).filter(c => matches(term, c.customerCode, c.customerName,
        c.company, c.contactPerson, c.contactNo, c.email, c.city, c.assignedOfficer, c.status));
    }
    if (def.kind === 'TOP') {
      return (src as TopCustomer[]).filter(t => matches(term, t.customerName, t.company));
    }
    if (def.kind === 'ORDERS') {
      return (src as CustomerOrder[]).filter(o => matches(term, o.orderNo, o.customerName,
        o.customerCompany, o.status, o.deliveryStatus, o.assignedTo?.fullName, lineSummary(o.lines)));
    }
    return (src as ProductReturn[]).filter(r => matches(term, r.returnNo, r.customerName,
      r.orderNo, r.productName, r.returnReason, r.status, r.replacementStatus, r.productCondition));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, def, q]);

  const doExport = () => {
    const file = `customer-report-${def.key}`;
    if (def.kind === 'CUSTOMERS') exportCsv(file, CUSTOMER_CSV, rows as Client[]);
    else if (def.kind === 'TOP') exportCsv(file, TOP_CSV, rows as TopCustomer[]);
    else if (def.kind === 'ORDERS') exportCsv(file, ORDER_CSV, rows as CustomerOrder[]);
    else exportCsv(file, RETURN_CSV, rows as ProductReturn[]);
  };

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const empty = q.trim()
    ? `No ${def.noun} match this search.`
    : `Nothing in this report.`;

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="figs">
        <div className="fig">
          <div className="k">Total customers</div>
          <div className="v">{data.totalCustomers}</div>
          <div className="s">{data.newCustomers} new this month</div>
        </div>
        <div className="fig green">
          <div className="k">Active</div>
          <div className="v">{data.activeCustomers}</div>
          <div className="s">{data.inactiveCustomers} inactive</div>
        </div>
        <div className="fig">
          <div className="k">Key accounts</div>
          <div className="v">{data.keyCustomers}</div>
          <div className="s">{data.regularCustomers} regular</div>
        </div>
        <div className="fig amber">
          <div className="k">Orders</div>
          <div className="v">{data.totalOrders}</div>
          <div className="s">{data.deliveredOrders} delivered · {data.cancelledOrders} cancelled</div>
        </div>
        <div className="fig">
          <div className="k">Returns</div>
          <div className="v">{data.totalReturns}</div>
          <div className="s">all time</div>
        </div>
      </div>

      <div className="notice">
        <b>Live snapshot</b>
        <span>Every report was taken when this page loaded — refresh to bring it up to date.</span>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>{def.label}</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={() => setQ('')} disabled={!q}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!rows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="rep-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="rep-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder={`Search within ${def.label.toLowerCase()}…`}
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field fb-report">
            <label htmlFor="rep-pick">Report</label>
            <select
              id="rep-pick"
              className="tbar-select"
              value={report}
              onChange={e => { setReport(e.target.value); setQ(''); }}
            >
              {REPORTS.map(r => (
                <option key={r.key} value={r.key}>
                  {r.label} ({sourceOf(r.key).length})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a row to see full details.
        </div>

        {def.kind === 'CUSTOMERS' && (
          <CustomerTable rows={rows as Client[]} empty={empty}
            onOpen={row => setOpen({ kind: 'CUSTOMERS', row })} />
        )}
        {def.kind === 'TOP' && (
          <TopTable rows={rows as TopCustomer[]} empty={empty}
            onOpen={row => setOpen({ kind: 'TOP', row })} />
        )}
        {def.kind === 'ORDERS' && (
          <OrderTable rows={rows as CustomerOrder[]} empty={empty}
            onOpen={row => setOpen({ kind: 'ORDERS', row })} />
        )}
        {def.kind === 'RETURNS' && (
          <ReturnTable rows={rows as ProductReturn[]} empty={empty}
            onOpen={row => setOpen({ kind: 'RETURNS', row })} />
        )}
      </div>

      {open?.kind === 'CUSTOMERS' && (
        <DetailsModal
          title={open.row.company || open.row.customerName}
          subtitle={[open.row.customerCode, open.row.company ? open.row.customerName : null]
            .filter(Boolean).join(' · ')}
          rows={customerDetail(open.row)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === 'TOP' && (
        <DetailsModal
          title={open.row.customerName ?? 'Customer'}
          subtitle={open.row.company ?? undefined}
          rows={topDetail(open.row)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === 'ORDERS' && (
        <DetailsModal
          title={`Order ${open.row.orderNo}`}
          subtitle={[open.row.customerName, open.row.customerCompany].filter(Boolean).join(' · ')}
          rows={orderDetail(open.row)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === 'RETURNS' && (
        <DetailsModal
          title={`Return ${open.row.returnNo}`}
          subtitle={[open.row.customerName, open.row.productName].filter(Boolean).join(' · ')}
          rows={returnDetail(open.row)}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
