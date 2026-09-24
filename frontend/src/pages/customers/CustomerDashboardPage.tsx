import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../../api/client';
import { exportCsv } from '../../lib/csv';
import {
  CustomerDashboardResponse, TopCustomer, fmtDate, fmtDateTime,
} from '../../api/customerTypes';
import {
  CustomerAnalyticsResponse, ProductCount, barPct, monthLabel,
} from '../../api/customerExtras';
import { IcDownload } from '../../components/icons';

/**
 * Customer Dashboard — the landing screen of the Customer Management module.
 *
 * Six counters across the top, then everything the spec asks for drawn rather
 * than tabulated: how the register splits, what is selling, who is buying it
 * and what has just happened. Navigation lives in the sidebar, so the page
 * itself is only the figures and the charts.
 */

/** Past this many bars the graph stops being readable. */
const GRAPH_ROWS = 8;

const initials = (name: string) =>
  name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

/**
 * Ranked customers as bars — the same shape the supplier analytics uses, so a
 * "who is biggest" chart reads identically wherever it appears.
 */
function TopCustomerChart({ rows }: { rows: TopCustomer[] }) {
  const graph = rows.slice(0, GRAPH_ROWS);
  const peak = Math.max(0, ...graph.map(t => t.units || 0));

  if (graph.length === 0) {
    return <div className="muted" style={{ fontSize: 12.5 }}>No orders in this period yet.</div>;
  }

  return (
    <div className="sup-chart">
      {graph.map((t, i) => (
        <div className="sup-row" key={t.customerId}>
          <span className={`sup-av${i === 0 ? ' lead' : ''}`}>{initials(t.customerName ?? '?')}</span>
          <div className="sup-who">
            <Link to={`/admin/customers/${t.customerId}`}><b>{t.customerName ?? '—'}</b></Link>
            <span>{t.company ?? `last order ${fmtDate(t.lastOrderDate)}`}</span>
          </div>
          <div className="sup-track" title={`${t.units} units across ${t.orders} orders`}>
            <span
              className={`sup-fill${i === 0 ? ' lead' : ''}`}
              style={{ width: `${barPct(t.units, peak)}%` }}
            />
          </div>
          <div className="sup-num">
            <b>{t.units.toLocaleString()}</b>
            <span>{t.orders} {t.orders === 1 ? 'order' : 'orders'}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerDashboardResponse | null>(null);
  const [insights, setInsights] = useState<CustomerAnalyticsResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<CustomerDashboardResponse>('/api/admin/customers/dashboard')
      .then(setData)
      .catch(e => setError((e as Error).message));
    /* Top items — the current month, so no month parameter is sent. */
    get<CustomerAnalyticsResponse>('/api/admin/insights/customers')
      .then(setInsights)
      .catch(e => setError((e as Error).message));
  }, []);

  /** Two ways of splitting the same register: by trading state, and by tier. */
  const mix = useMemo(() => {
    if (!data) return null;
    const stateTotal = Math.max(1, data.activeCustomers + data.inactiveCustomers);
    const tierTotal = Math.max(1, data.keyCustomers + data.regularCustomers);
    return {
      activePct: (data.activeCustomers / stateTotal) * 100,
      inactivePct: (data.inactiveCustomers / stateTotal) * 100,
      keyPct: (data.keyCustomers / tierTotal) * 100,
      regularPct: (data.regularCustomers / tierTotal) * 100,
      activeShare: Math.round((data.activeCustomers / stateTotal) * 100),
    };
  }, [data]);

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const topItems = insights?.monthProducts ?? [];
  const itemGraph = topItems.slice(0, GRAPH_ROWS);
  const itemPeak = Math.max(0, ...itemGraph.map(p => p.units));

  return (
    <>
      {error && <div className="error">{error}</div>}

      {/* ---- headline figures ---- */}
      <div className="figs">
        <div className="fig">
          <div className="k">Total customers</div>
          <div className="v">{data.totalCustomers}</div>
          <div className="s">on the register</div>
        </div>
        <div className="fig green">
          <div className="k">Active</div>
          <div className="v">{data.activeCustomers}</div>
          <div className="s">{mix?.activeShare ?? 0}% of the register</div>
        </div>
        <div className="fig">
          <div className="k">Inactive</div>
          <div className="v">{data.inactiveCustomers}</div>
          <div className="s">marked inactive</div>
        </div>
        <div className="fig amber">
          <div className="k">New this month</div>
          <div className="v">{data.newCustomers}</div>
          <div className="s">newly registered</div>
        </div>
        <div className="fig">
          <div className="k">Key accounts</div>
          <div className="v">{data.keyCustomers}</div>
          <div className="s">{data.regularCustomers} regular accounts</div>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '360px 1fr' }}>
        {/* ---- how the register splits ---- */}
        <div className="card">
          <div className="card-head"><h2>Customer mix</h2></div>
          <div className="pad">
            <div className="mix">
              <div className="mix-label">Trading state</div>
              <div className="mix-bar">
                <span className="seg a" style={{ width: `${mix?.activePct ?? 0}%` }}
                      title={`${data.activeCustomers} active`} />
                <span className="seg b" style={{ width: `${mix?.inactivePct ?? 0}%` }}
                      title={`${data.inactiveCustomers} inactive`} />
              </div>
              <div className="mix-key">
                <span><i className="a" />Active<b>{data.activeCustomers}</b></span>
                <span><i className="b" />Inactive<b>{data.inactiveCustomers}</b></span>
              </div>
            </div>

            <div className="mix" style={{ marginTop: 22 }}>
              <div className="mix-label">Account tier</div>
              <div className="mix-bar">
                <span className="seg c" style={{ width: `${mix?.keyPct ?? 0}%` }}
                      title={`${data.keyCustomers} key accounts`} />
                <span className="seg d" style={{ width: `${mix?.regularPct ?? 0}%` }}
                      title={`${data.regularCustomers} regular accounts`} />
              </div>
              <div className="mix-key">
                <span><i className="c" />Key<b>{data.keyCustomers}</b></span>
                <span><i className="d" />Regular<b>{data.regularCustomers}</b></span>
              </div>
            </div>
          </div>
        </div>

        {/* ---- what is selling ---- */}
        <div className="card">
          <div className="card-head">
            <h2>Top items{insights ? ` — ${monthLabel(insights.month)}` : ''}</h2>
            <div className="head-tools">
              <button
                className="btn btn-export"
                onClick={() => exportCsv<ProductCount>(
                  `customer-top-items-${insights?.month ?? ''}`, [
                    { header: 'Product', value: p => p.productName },
                    { header: 'Order Lines', value: p => p.orders },
                    { header: 'Units', value: p => p.units },
                  ], topItems)}
                disabled={!topItems.length}
              >
                <IcDownload width={16} height={16} /> Download Excel
              </button>
            </div>
          </div>
          <div className="pad">
            {!insights && <div className="muted" style={{ fontSize: 12.5 }}>Loading top items…</div>}
            {insights && itemGraph.length === 0 && (
              <div className="muted" style={{ fontSize: 12.5 }}>Nothing has been ordered this month yet.</div>
            )}
            {itemGraph.length > 0 && (
              <div className="sup-chart">
                {itemGraph.map((p, i) => (
                  <div className="sup-row" key={p.productName}>
                    <span className={`sup-av${i === 0 ? ' lead' : ''}`}>{i + 1}</span>
                    <div className="sup-who">
                      <b>{p.productName}</b>
                      <span>{p.orders} {p.orders === 1 ? 'order line' : 'order lines'}</span>
                    </div>
                    <div className="sup-track" title={`${p.units} units`}>
                      <span className={`sup-fill${i === 0 ? ' lead' : ''}`}
                            style={{ width: `${barPct(p.units, itemPeak)}%` }} />
                    </div>
                    <div className="sup-num">
                      <b>{p.units.toLocaleString()}</b>
                      <span>units</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---- who is buying ---- */}
      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-head">
            <h2>Top customers</h2>
            <span className="chart-key"><span style={{ color: 'var(--muted)' }}>This month</span></span>
          </div>
          <div className="pad"><TopCustomerChart rows={data.topMonthly} /></div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Top customers</h2>
            <span className="chart-key"><span style={{ color: 'var(--muted)' }}>This year</span></span>
          </div>
          <div className="pad"><TopCustomerChart rows={data.topAnnually} /></div>
        </div>
      </div>

      {/* ---- what has just happened ---- */}
      <div className="card">
        <div className="card-head"><h2>Recent customer activity</h2></div>
        <div className="pad">
          {data.recentActivities.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>No customer activity recorded yet.</div>
          ) : (
            <div className="acts">
              {data.recentActivities.map((a, i) => (
                <div className="act" key={`${a.when}-${i}`}>
                  <span className="kind">{a.kind}</span>
                  <div className="what">
                    <b>{a.customerName ?? '—'}</b>
                    <span>{a.detail ?? ''}</span>
                  </div>
                  <span className="when">{fmtDateTime(a.when)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
