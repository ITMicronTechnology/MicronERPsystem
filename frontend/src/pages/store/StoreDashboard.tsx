import { useEffect, useState, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import { StoreDashboard as Dash, money, day } from '../../api/storeTypes';
import { Pill } from '../commercial/ui';
import {
  IcBox, IcLayers, IcWarning, IcValue, IcPackagePlus, IcTruck, IcClipboard, IcTransfer, IcChart,
} from '../../components/icons';

const TXN_PILL: Record<string, string> = {
  IN: 'pill-green', OPENING: 'pill-green', TRANSFER_IN: 'pill-green',
  OUT: 'pill-red', TRANSFER_OUT: 'pill-amber', ADJUSTMENT: 'pill-blue',
};

export default function StoreDashboard() {
  const nav = useNavigate();
  const [d, setD] = useState<Dash | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { get<Dash>('/api/store/dashboard').then(setD).catch(e => setError(e.message)); }, []);

  if (error) return <div className="error">{error}</div>;
  if (!d) return <div className="empty">Loading…</div>;

  const kpi = (label: string, value: ReactNode, sub: string, icon: ReactNode, danger?: boolean, to?: string) => (
    <div className="kpi-tile" style={{ cursor: to ? 'pointer' : undefined }} onClick={to ? () => nav(to) : undefined}>
      <div className="top">
        <div><div className="lbl">{label}</div><div className="val" style={{ color: danger ? 'var(--red)' : undefined, fontSize: 28 }}>{value}</div></div>
        <div className="ico">{icon}</div>
      </div>
      <div className="delta">{sub}</div>
    </div>
  );

  return (
    <>
      <div className="store-kpis">
        {kpi('Total Products', d.totalProducts, 'items in catalog', <IcBox />, false, '/store/stock')}
        {kpi('Total Stock Quantity', d.totalStockQuantity.toLocaleString(), 'units across warehouses', <IcLayers />)}
        {kpi('Low Stock Items', d.lowStockItems, 'at or below reorder level', <IcWarning />, d.lowStockItems > 0, '/store/stock')}
        {kpi('Out of Stock', d.outOfStockItems, 'zero on hand', <IcWarning />, d.outOfStockItems > 0, '/store/stock')}
        {kpi("Today's Goods Received", d.todaysGoodsReceived, 'units in today', <IcPackagePlus />, false, '/store/goods')}
        {kpi("Today's Goods Issued", d.todaysGoodsIssued, 'units out today', <IcTruck />, false, '/store/goods')}
        {kpi('Pending Requests', d.pendingRequests, 'awaiting action', <IcClipboard />, d.pendingRequests > 0, '/store/requests')}
        {kpi('Pending Transfers', d.pendingTransfers, 'awaiting completion', <IcTransfer />, d.pendingTransfers > 0, '/store/transfers')}
      </div>

      <div className="dash-2">
        <div className="panel">
          <div className="panel-head"><h2>Stock Movement (last 14 days)</h2></div>
          <div className="panel-body"><MovementChart data={d.movementGraph} /></div>
        </div>
        <div className="panel">
          <div className="panel-head"><h2>Category-wise Inventory</h2></div>
          <div className="panel-body"><CategoryChart data={d.categoryChart} /></div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Recent Transactions</h2><span className="link" onClick={() => nav('/store/goods')} style={{ cursor: 'pointer' }}>Goods In / Out</span></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Txn No</th><th>Type</th><th>Item</th><th>Warehouse</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Balance</th><th>By</th><th>Date</th></tr></thead>
            <tbody>
              {d.recentTransactions.map(t => (
                <tr key={t.id}>
                  <td className="doc">{t.txnNo}</td>
                  <td><Pill cls={TXN_PILL[t.txnType] ?? 'pill-blue'}>{t.txnType.replace('_', ' ')}</Pill></td>
                  <td><b>{t.item?.name ?? '—'}</b>{t.item?.itemCode && <div className="muted">{t.item.itemCode}</div>}</td>
                  <td>{t.warehouse?.warehouseName ?? '—'}</td>
                  <td style={{ textAlign: 'right', color: t.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
                  <td style={{ textAlign: 'right' }}>{t.balanceAfter ?? '—'}</td>
                  <td>{t.performedBy ?? '—'}</td>
                  <td>{day(t.createdAt)}</td>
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
  const W = 520, H = 200, pad = 28;
  const max = Math.max(1, ...data.map(p => Math.max(p.received, p.issued)));
  const n = data.length || 1;
  const slot = (W - pad * 2) / n;
  const bw = Math.max(3, slot / 3);
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  return (
    <>
      <div className="movechart">
        <svg viewBox={`0 0 ${W} ${H}`}>
          {[0, 0.5, 1].map(g => { const yy = H - pad - g * (H - pad * 2); return <line key={g} x1={pad} y1={yy} x2={W - pad} y2={yy} stroke="#EEE" />; })}
          {data.map((p, i) => {
            const cx = pad + i * slot + slot / 2;
            return (
              <g key={i}>
                <rect x={cx - bw - 1} y={y(p.received)} width={bw} height={H - pad - y(p.received)} fill="#2F7A45" rx="1.5" />
                <rect x={cx + 1} y={y(p.issued)} width={bw} height={H - pad - y(p.issued)} fill="#C0142C" rx="1.5" />
                {i % 2 === 0 && <text x={cx} y={H - 8} fontSize="8" fill="#9B9B9B" textAnchor="middle">{p.date.slice(5)}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="move-legend">
        <span className="li"><span className="sw" style={{ background: '#2F7A45' }} />Received</span>
        <span className="li"><span className="sw" style={{ background: '#C0142C' }} />Issued</span>
      </div>
    </>
  );
}

/* ---- category horizontal bars ---- */
function CategoryChart({ data }: { data: { category: string; quantity: number }[] }) {
  const max = Math.max(1, ...data.map(c => c.quantity));
  if (data.length === 0) return <div className="empty">No stock to chart yet.</div>;
  return (
    <div className="catbars">
      {data.slice(0, 8).map(c => (
        <div className="catbar" key={c.category}>
          <div className="top"><span>{c.category}</span><b>{c.quantity.toLocaleString()}</b></div>
          <div className="track"><div className="fill" style={{ width: `${(c.quantity / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
