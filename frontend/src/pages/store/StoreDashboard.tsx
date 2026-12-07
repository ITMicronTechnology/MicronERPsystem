import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import { StoreDashboard as Dash, day } from '../../api/storeTypes';
import { Pill } from '../procrument/ui';

/**
 * Store dashboard — the warehouse at a glance.
 *
 * Text and colour only, no icons: the figure cards carry a coloured edge, the
 * charts are plain SVG / CSS, and every card that has a page behind it is a
 * button that opens that page.
 */

const TXN_PILL: Record<string, string> = {
  IN: 'pill-green', OPENING: 'pill-green', TRANSFER_IN: 'pill-green',
  OUT: 'pill-red', TRANSFER_OUT: 'pill-amber', ADJUSTMENT: 'pill-blue',
};
const txnLabel = (t: string) => { const s = t.replace(/_/g, ' ').toLowerCase(); return s[0].toUpperCase() + s.slice(1); };

export default function StoreDashboard() {
  const nav = useNavigate();
  const [d, setD] = useState<Dash | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { get<Dash>('/api/store/dashboard').then(setD).catch(e => setError(e.message)); }, []);

  const moves = useMemo(() => {
    const g = d?.movementGraph ?? [];
    return {
      received: g.reduce((s, p) => s + p.received, 0),
      issued: g.reduce((s, p) => s + p.issued, 0),
    };
  }, [d]);

  if (error) return <div className="error">{error}</div>;
  if (!d) return <div className="empty">Loading…</div>;

  const net = d.todaysGoodsReceived - d.todaysGoodsIssued;
  const attention = d.pendingRequests + d.pendingTransfers;

  /** A figure card that opens its page when there is one. */
  const Fig = ({ tone, label, value, sub, to }: { tone?: string; label: string; value: string | number; sub: string; to?: string }) => {
    const body = (
      <>
        <div className="k">{label}</div>
        <div className="v">{value}</div>
        <div className="s">{sub}</div>
      </>
    );
    return to
      ? <button type="button" className={`fig fig-pick sd-fig ${tone ?? ''}`} onClick={() => nav(to)}>{body}</button>
      : <div className={`fig ${tone ?? ''}`}>{body}</div>;
  };

  return (
    <>
      {/* ---- stock position ---- */}
      <div className="figs figs-4">
        <Fig label="Products" value={d.totalProducts.toLocaleString()} sub="Items in the catalogue" to="/store/stock" />
        <Fig tone="green" label="Units on hand" value={d.totalStockQuantity.toLocaleString()} sub="Across every warehouse" />
        <Fig tone={d.lowStockItems ? 'amber' : ''} label="Low stock" value={d.lowStockItems} sub="At or below the reorder level" to="/store/stock" />
        <Fig tone={d.outOfStockItems ? 'red' : ''} label="Out of stock" value={d.outOfStockItems} sub="Nothing on hand" to="/store/stock" />
      </div>

      {/* ---- today ---- */}
      <div className="sd-grid">
        <div className="card sd-today">
          <div className="card-head">
            <div>
              <h2>Today</h2>
              <p className="q-sub">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            </div>
            <button type="button" className="pd-textbtn" onClick={() => nav('/store/goods')}>Goods in / out</button>
          </div>
          <div className="pad">
            <div className="sd-flow">
              <div className="in"><span>Received</span><b>+{d.todaysGoodsReceived.toLocaleString()}</b><em>units in</em></div>
              <div className="out"><span>Issued</span><b>−{d.todaysGoodsIssued.toLocaleString()}</b><em>units out</em></div>
              <div className={net < 0 ? 'neg' : 'pos'}><span>Net change</span><b>{net > 0 ? '+' : net < 0 ? '−' : ''}{Math.abs(net).toLocaleString()}</b><em>on hand today</em></div>
            </div>
            <div className="sd-queue">
              <button type="button" className={`sd-q${d.pendingRequests ? ' hot' : ''}`} onClick={() => nav('/store/requests')}>
                <b>{d.pendingRequests}</b><span>Pending requests</span><em>{d.pendingRequests ? 'Awaiting a decision' : 'Nothing waiting'}</em>
              </button>
              <button type="button" className={`sd-q${d.pendingTransfers ? ' hot' : ''}`} onClick={() => nav('/store/transfers')}>
                <b>{d.pendingTransfers}</b><span>Pending transfers</span><em>{d.pendingTransfers ? 'Awaiting completion' : 'Nothing in transit'}</em>
              </button>
            </div>
            {attention > 0 && <div className="sd-note">{attention} item{attention === 1 ? '' : 's'} need action from the store team.</div>}
          </div>
        </div>

      </div>

      <div className="dash-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Stock movement</h2>
              <p className="q-sub">Last 14 days · {moves.received.toLocaleString()} in · {moves.issued.toLocaleString()} out</p>
            </div>
            <div className="chart-key">
              <span><i style={{ background: 'var(--green)' }} />Received</span>
              <span><i style={{ background: 'var(--accent)' }} />Issued</span>
            </div>
          </div>
          <div className="pad"><MovementChart data={d.movementGraph} /></div>
        </div>
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Inventory by category</h2>
              <p className="q-sub">{d.categoryChart.length} categories · units on hand</p>
            </div>
          </div>
          <div className="pad"><CategoryChart data={d.categoryChart} total={d.totalStockQuantity} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Recent transactions</h2>
            <p className="q-sub">Latest stock movements across every warehouse</p>
          </div>
          <button type="button" className="pd-textbtn" onClick={() => nav('/store/goods')}>Goods in / out</button>
        </div>
        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Txn</th><th>Type</th><th>Item</th><th>Warehouse</th>
              <th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Balance</th><th>By</th><th>Date</th>
            </tr></thead>
            <tbody>
              {d.recentTransactions.map(t => (
                <tr key={t.id}>
                  <td><span className="doc">{t.txnNo}</span></td>
                  <td><Pill cls={TXN_PILL[t.txnType] ?? 'pill-blue'}>{txnLabel(t.txnType)}</Pill></td>
                  <td>
                    <b>{t.item?.name ?? '—'}</b>
                    {t.item?.itemCode && <div className="q-meta mono">{t.item.itemCode}</div>}
                  </td>
                  <td>{t.warehouse?.warehouseName ?? '—'}</td>
                  <td className={`q-amt ${t.quantity < 0 ? 'neg' : 'pos'}`}>{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
                  <td className="q-amt">{t.balanceAfter ?? '—'}</td>
                  <td>{t.performedBy ?? '—'}</td>
                  <td className="q-nowrap">{day(t.createdAt)}</td>
                </tr>
              ))}
              {d.recentTransactions.length === 0 && <tr><td colSpan={8} className="empty">No transactions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ---- grouped bar chart: received vs issued ---- */
function MovementChart({ data }: { data: { date: string; received: number; issued: number }[] }) {
  if (data.length === 0) return <div className="empty">No movements in the last 14 days.</div>;
  const W = 560, H = 210, padL = 30, padR = 8, padT = 10, padB = 24;
  const peak = Math.max(1, ...data.map(p => Math.max(p.received, p.issued)));
  const top = Math.max(4, Math.ceil(peak / 4) * 4);
  const n = data.length;
  const slot = (W - padL - padR) / n;
  const bw = Math.max(3, Math.min(14, slot / 3));
  const y = (v: number) => H - padB - (v / top) * (H - padT - padB);
  return (
    <svg className="sd-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Units received and issued per day">
      {[0, 0.25, 0.5, 0.75, 1].map(g => {
        const yy = y(g * top);
        return (
          <g key={g}>
            <line className="grid" x1={padL} y1={yy} x2={W - padR} y2={yy} />
            <text className="axis" x={padL - 6} y={yy + 3} textAnchor="end">{Math.round(g * top)}</text>
          </g>
        );
      })}
      {data.map((p, i) => {
        const cx = padL + i * slot + slot / 2;
        return (
          <g key={p.date}>
            <rect className="in" x={cx - bw - 1} y={y(p.received)} width={bw} height={H - padB - y(p.received)} rx="2">
              <title>{`${p.date}: ${p.received} received`}</title>
            </rect>
            <rect className="out" x={cx + 1} y={y(p.issued)} width={bw} height={H - padB - y(p.issued)} rx="2">
              <title>{`${p.date}: ${p.issued} issued`}</title>
            </rect>
            {(i % 2 === 0 || n <= 8) && <text className="axis" x={cx} y={H - 7} textAnchor="middle">{p.date.slice(5)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/* ---- category bars with share of all units ---- */
function CategoryChart({ data, total }: { data: { category: string; quantity: number }[]; total: number }) {
  if (data.length === 0) return <div className="empty">No stock to chart yet.</div>;
  const sorted = [...data].sort((a, b) => b.quantity - a.quantity);
  const max = Math.max(1, ...sorted.map(c => c.quantity));
  const all = total || sorted.reduce((s, c) => s + c.quantity, 0) || 1;
  const shown = sorted.slice(0, 8);
  const rest = sorted.slice(8).reduce((s, c) => s + c.quantity, 0);
  return (
    <div className="sd-cats">
      {shown.map(c => (
        <div className="sd-cat" key={c.category}>
          <div className="top">
            <span>{c.category}</span>
            <b>{c.quantity.toLocaleString()}<em>{Math.round((c.quantity / all) * 100)}%</em></b>
          </div>
          <div className="track"><span style={{ width: `${(c.quantity / max) * 100}%` }} /></div>
        </div>
      ))}
      {rest > 0 && <div className="q-meta">+ {sorted.length - 8} more categories · {rest.toLocaleString()} units</div>}
    </div>
  );
}
