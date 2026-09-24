import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { exportCsv } from '../../lib/csv';
import DetailsModal from '../../components/DetailsModal';
import { fmtDate } from '../../api/customerTypes';
import {
  CustomerAnalyticsResponse, CustomerCount, ProductCount,
  barPct, monthLabel, thisMonth,
} from '../../api/customerExtras';
import { IcDownload } from '../../components/icons';

const initials = (name: string) =>
  name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

/**
 * Customer Analytics — "months products, fast moving / lowest products, top
 * customers with a graph, customer insight (high / low interactive)".
 *
 * One month picker drives the whole screen: the endpoint aggregates per month,
 * so picking a previous month re-reads everything for that month and every
 * Download Excel on the page is stamped with the month that produced it.
 */

/** Past this many bars the graph stops being readable. */
const GRAPH_ROWS = 8;

/**
 * Ranked rows — the same shape supplier analytics and the customer dashboard
 * use, so a "who is biggest" chart reads identically wherever it appears.
 * `alt` greys the bars, for the list where being at the top is bad news.
 */
function ProductChart({ rows, alt, empty }: { rows: ProductCount[]; alt?: boolean; empty: string }) {
  const peak = Math.max(0, ...rows.map(p => p.units || 0));
  if (rows.length === 0) return <div className="muted" style={{ fontSize: 12.5 }}>{empty}</div>;
  return (
    <div className="sup-chart">
      {rows.map((p, i) => (
        <div className="sup-row" key={p.productName}>
          <span className={`sup-av${i === 0 && !alt ? ' lead' : ''}`}>{i + 1}</span>
          <div className="sup-who">
            <b>{p.productName}</b>
            <span>{p.orders} {p.orders === 1 ? 'order line' : 'order lines'}</span>
          </div>
          <div className="sup-track" title={`${p.units} units`}>
            <span
              className={`sup-fill${i === 0 && !alt ? ' lead' : ''}`}
              style={{ width: `${barPct(p.units, peak)}%` }}
            />
          </div>
          <div className="sup-num">
            <b>{p.units.toLocaleString()}</b>
            <span>units</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Customers ranked by interactions — used by both insight panels. */
function InsightChart({ rows, empty, onOpen }: {
  rows: CustomerCount[];
  empty: string;
  onOpen: (c: CustomerCount) => void;
}) {
  const peak = Math.max(0, ...rows.map(c => c.interactions || 0));
  if (rows.length === 0) return <div className="muted" style={{ fontSize: 12.5 }}>{empty}</div>;
  return (
    <div className="sup-chart">
      {rows.map(c => (
        <button type="button" className="sup-row as-row" key={c.customerId} onClick={() => onOpen(c)}>
          <span className="sup-av">{initials(c.customerName ?? '?')}</span>
          <div className="sup-who">
            <b>{c.customerName ?? '—'}</b>
            <span>{c.company ?? '—'}</span>
          </div>
          <div className="sup-track" title={`${c.interactions} interactions · ${c.orders} orders`}>
            <span className="sup-fill" style={{ width: `${barPct(c.interactions, peak)}%` }} />
          </div>
          <div className="sup-num">
            <b>{c.interactions}</b>
            <span>{c.orders} {c.orders === 1 ? 'order' : 'orders'}</span>
          </div>
        </button>
      ))}
    </div>
  );
}

const productColumns = [
  { header: 'Product', value: (p: ProductCount) => p.productName },
  { header: 'Order Lines', value: (p: ProductCount) => p.orders },
  { header: 'Units', value: (p: ProductCount) => p.units },
];

const customerColumns = [
  { header: 'Customer', value: (c: CustomerCount) => c.customerName },
  { header: 'Company', value: (c: CustomerCount) => c.company },
  { header: 'Orders', value: (c: CustomerCount) => c.orders },
  { header: 'Units', value: (c: CustomerCount) => c.units },
  { header: 'Interactions', value: (c: CustomerCount) => c.interactions },
  { header: 'Last Order', value: (c: CustomerCount) => c.lastOrderDate },
];

export default function CustomerAnalyticsPage() {
  const [month, setMonth] = useState(thisMonth);
  const [data, setData] = useState<CustomerAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<CustomerCount | null>(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    get<CustomerAnalyticsResponse>(`/api/admin/insights/customers${qs}`)
      .then(setData)
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [month]);

  /** Every CSV off this page is stamped with the month that produced it. */
  const stamp = data?.month ?? month;
  const name = (section: string) => `customer-analytics-${stamp}-${section}`;

  const topPeak = useMemo(
    () => Math.max(0, ...(data?.topCustomers ?? []).map(c => c.orders || 0)),
    [data],
  );

  if (!data && loading) return <div>Loading…</div>;
  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const graphTop = data.topCustomers.slice(0, GRAPH_ROWS);
  const heading = monthLabel(data.month);

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="view-switch">
        <input
          type="month"
          className="tbar-select"
          aria-label="Month"
          value={month}
          max={thisMonth()}
          onChange={e => setMonth(e.target.value || thisMonth())}
        />
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setMonth(thisMonth())}
          disabled={month === thisMonth()}
        >
          This month
        </button>
        <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
          {loading ? 'Loading…' : `Showing ${heading}`}
        </span>
      </div>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Orders</div>
          <div className="v">{data.ordersInMonth}</div>
          <div className="s">placed in {heading.toLowerCase()}</div>
        </div>
        <div className="fig amber">
          <div className="k">New customers</div>
          <div className="v">{data.newCustomersInMonth}</div>
          <div className="s">registered during the month</div>
        </div>
        <div className="fig green">
          <div className="k">Active customers</div>
          <div className="v">{data.activeCustomersInMonth}</div>
          <div className="s">placed at least one order</div>
        </div>
        <div className="fig">
          <div className="k">Units</div>
          <div className="v">{data.unitsInMonth.toLocaleString()}</div>
          <div className="s">total quantity ordered</div>
        </div>
      </div>

      {/* ---------- what was ordered this month ---------- */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-head">
          <h2>Products ordered — {heading}</h2>
          <div className="head-tools">
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv(name('products'), productColumns, data.monthProducts)}
              disabled={!data.monthProducts.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>
        <div className="pad">
          <ProductChart
            rows={data.monthProducts.slice(0, GRAPH_ROWS)}
            empty={`Nothing was ordered in ${heading}.`}
          />
        </div>
      </div>

      {/* ---------- fast moving / lowest moving ---------- */}
      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 18 }}>
        <div className="card">
          <div className="card-head">
            <h2>Fast moving</h2>
            <div className="head-tools">
              <button
                type="button"
                className="btn btn-export"
                onClick={() => exportCsv(name('fast-moving'), productColumns, data.fastMoving)}
                disabled={!data.fastMoving.length}
              >
                <IcDownload width={16} height={16} /> Download Excel
              </button>
            </div>
          </div>
          <div className="pad">
            <ProductChart rows={data.fastMoving} empty="Nothing moved in this month." />
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Lowest moving</h2>
            <div className="head-tools">
              <button
                type="button"
                className="btn btn-export"
                onClick={() => exportCsv(name('lowest-moving'), productColumns, data.lowestMoving)}
                disabled={!data.lowestMoving.length}
              >
                <IcDownload width={16} height={16} /> Download Excel
              </button>
            </div>
          </div>
          <div className="pad">
            <ProductChart rows={data.lowestMoving} alt empty="Nothing moved in this month." />
          </div>
        </div>
      </div>

      {/* ---------- top customers, with the graph ---------- */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-head">
          <h2>Top customers — {heading}</h2>
          <div className="head-tools">
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv(name('top-customers'), customerColumns, data.topCustomers)}
              disabled={!data.topCustomers.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>
        <div className="pad">
          {graphTop.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>No customer ordered in {heading}.</div>
          ) : (
            <div className="sup-chart">
              {graphTop.map((c, i) => (
                <button type="button" className="sup-row as-row" key={c.customerId} onClick={() => setOpen(c)}>
                  <span className={`sup-av${i === 0 ? ' lead' : ''}`}>{initials(c.customerName ?? '?')}</span>
                  <div className="sup-who">
                    <b>{c.customerName ?? '—'}</b>
                    <span>{c.company ?? `last order ${fmtDate(c.lastOrderDate)}`}</span>
                  </div>
                  <div className="sup-track" title={`${c.orders} orders · ${c.units} units`}>
                    <span
                      className={`sup-fill${i === 0 ? ' lead' : ''}`}
                      style={{ width: `${barPct(c.orders, topPeak)}%` }}
                    />
                  </div>
                  <div className="sup-num">
                    <b>{c.orders}</b>
                    <span>{c.units} units</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ---------- customer insight ---------- */}
      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 18 }}>
        <div className="card">
          <div className="card-head">
            <h2>Most engaged</h2>
            <div className="head-tools">
              <button
                type="button"
                className="btn btn-export"
                onClick={() => exportCsv(name('high-interactive'), customerColumns, data.highInteractive)}
                disabled={!data.highInteractive.length}
              >
                <IcDownload width={16} height={16} /> Download Excel
              </button>
            </div>
          </div>
          <div className="pad">
            <p className="chart-note">
              Above the average number of interactions — orders, invoices, returns and logged
              communications added together.
            </p>
            <InsightChart
              rows={data.highInteractive}
              empty="No customer is above the average yet."
              onOpen={setOpen}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Worth a call</h2>
            <div className="head-tools">
              <button
                type="button"
                className="btn btn-export"
                onClick={() => exportCsv(name('low-interactive'), customerColumns, data.lowInteractive)}
                disabled={!data.lowInteractive.length}
              >
                <IcDownload width={16} height={16} /> Download Excel
              </button>
            </div>
          </div>
          <div className="pad">
            <p className="chart-note">
              At or below that same average — the accounts that have gone quiet.
            </p>
            <InsightChart
              rows={data.lowInteractive}
              empty="Every customer is above the average."
              onOpen={setOpen}
            />
          </div>
        </div>
      </div>

      {open && (
        <DetailsModal
          title={open.customerName ?? 'Customer'}
          subtitle={`${open.company ?? 'No company on file'} · ${heading}`}
          rows={[
            { label: 'Customer', value: open.customerName },
            { label: 'Company', value: open.company },
            { label: `Orders in ${heading}`, value: open.orders },
            { label: `Units in ${heading}`, value: open.units },
            { label: 'Interactions (all time)', value: open.interactions },
            { label: 'Last order', value: fmtDate(open.lastOrderDate) },
            {
              label: 'How interactions are counted',
              value: 'Orders + invoices + returns + logged communications on this account.',
              full: true,
            },
          ]}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
