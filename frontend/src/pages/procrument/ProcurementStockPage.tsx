import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { day } from '../../api/commercialTypes';
import { PROC_DASHBOARD_URL, ProcurementDashboardResponse } from '../../api/quoteTypes';
import { IcBox, IcLayers, IcWarning, IcTransfer } from '../../components/icons';
import { Crumbs, SecHead, SearchBox, Pill } from './ui';

/**
 * Procurement's stock window — mounted at /procurement/stock.
 *
 * Deliberately READ-ONLY: procurement needs to see what is on the shelf before
 * quoting, but every add / issue / transfer stays in the Store module. The data
 * is the `stock` and `stockHistory` halves of GET /api/proc/dashboard.
 */

const TXN_PILL: Record<string, string> = {
  OPENING: 'pill-soft', IN: 'pill-green', TRANSFER_IN: 'pill-green',
  OUT: 'pill-red', TRANSFER_OUT: 'pill-red', ADJUSTMENT: 'pill-amber',
};

export default function ProcurementStockPage() {
  const [data, setData] = useState<ProcurementDashboardResponse | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [hq, setHq] = useState('');

  useEffect(() => {
    get<ProcurementDashboardResponse>(PROC_DASHBOARD_URL).then(setData).catch(e => setError(e.message));
  }, []);

  const stock = data?.stock ?? [];
  const history = data?.stockHistory ?? [];

  const totals = useMemo(() => ({
    items: stock.length,
    units: stock.reduce((s, r) => s + (r.totalQuantity ?? 0), 0),
    low: stock.filter(r => r.lowStock).length,
    movements: history.length,
  }), [stock, history]);

  const shownStock = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return stock;
    return stock.filter(r => [r.itemCode, r.itemName, r.category, r.brand]
      .some(v => (v ?? '').toLowerCase().includes(n)));
  }, [stock, q]);

  const shownHistory = useMemo(() => {
    const n = hq.trim().toLowerCase();
    if (!n) return history;
    return history.filter(t => [t.txnNo, t.item?.name, t.item?.itemCode, t.warehouse?.warehouseName, t.reference, t.performedBy]
      .some(v => (v ?? '').toLowerCase().includes(n)));
  }, [history, hq]);

  const kpi = (label: string, value: number | string, note: string, icon: React.ReactNode) => (
    <div className="kpi-tile">
      <div className="top">
        <div><div className="lbl">{label}</div><div className="val">{value}</div></div>
        <div className="ico">{icon}</div>
      </div>
      <div className="delta">{note}</div>
    </div>
  );

  return (
    <>
      <Crumbs trail={['Stock']} />
      <SecHead title="Stock">
        <Pill cls="pill-soft">Read only</Pill>
      </SecHead>

      {error && <div className="error">{error}</div>}

      <div className="kpi-row">
        {kpi('Stocked Items', totals.items, 'Distinct items with a position', <IcBox />)}
        {kpi('Total Units', totals.units.toLocaleString(), 'Across every warehouse', <IcLayers />)}
        {kpi('Low Stock', totals.low, 'At or under the reorder level', <IcWarning />)}
        {kpi('Recent Movements', totals.movements, 'Last stock transactions', <IcTransfer />)}
      </div>

      {/* ---------- stock details ---------- */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <h2>Stock Details</h2>
          <SearchBox value={q} onChange={setQ} placeholder="Search item, code, brand..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr>
              <th>Item Code</th><th>Item</th><th>Category</th><th>Brand</th>
              <th>Warehouses</th>
              <th className="icell" style={{ textAlign: 'right' }}>Reorder Level</th>
              <th className="icell" style={{ textAlign: 'right' }}>Quantity</th>
              <th>Status</th>
            </tr></thead>
            <tbody>
              {shownStock.map(r => (
                <tr key={r.itemId}>
                  <td className="mono">{r.itemCode ?? '—'}</td>
                  <td><b>{r.itemName}</b></td>
                  <td>{r.category ?? '—'}</td>
                  <td>{r.brand ?? '—'}</td>
                  <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {r.byWarehouse.length
                      ? r.byWarehouse.map(w => `${w.warehouseName}: ${w.quantity}`).join(' · ')
                      : '—'}
                  </td>
                  <td className="icell" style={{ textAlign: 'right' }}>{r.reorderLevel ?? '—'}</td>
                  <td className="icell" style={{ textAlign: 'right' }}><b>{r.totalQuantity}</b></td>
                  <td>{r.lowStock ? <Pill cls="pill-red">Low</Pill> : <Pill cls="pill-green">OK</Pill>}</td>
                </tr>
              ))}
              {shownStock.length === 0 && (
                <tr><td colSpan={8} className="empty">{data ? 'No stock matches this search.' : 'Loading stock…'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------- stock history ---------- */}
      <div className="panel">
        <div className="panel-head">
          <h2>Stock History</h2>
          <SearchBox value={hq} onChange={setHq} placeholder="Search txn, item, warehouse..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr>
              <th>Txn No</th><th>Date</th><th>Item</th><th>Warehouse</th><th>Type</th>
              <th className="icell" style={{ textAlign: 'right' }}>Qty</th>
              <th className="icell" style={{ textAlign: 'right' }}>Balance</th>
              <th>Reference</th><th>By</th>
            </tr></thead>
            <tbody>
              {shownHistory.map(t => (
                <tr key={t.id}>
                  <td className="doc mono">{t.txnNo}</td>
                  <td>{day(t.createdAt)}</td>
                  <td>{t.item?.name ?? '—'}
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.item?.itemCode ?? ''}</div></td>
                  <td>{t.warehouse?.warehouseName ?? '—'}</td>
                  <td><Pill cls={TXN_PILL[t.txnType] ?? 'pill-blue'}>{t.txnType.replace('_', ' ')}</Pill></td>
                  <td className="icell" style={{ textAlign: 'right' }}>{t.quantity}</td>
                  <td className="icell" style={{ textAlign: 'right' }}>{t.balanceAfter ?? '—'}</td>
                  <td>{t.reference ?? '—'}</td>
                  <td>{t.performedBy ?? '—'}</td>
                </tr>
              ))}
              {shownHistory.length === 0 && (
                <tr><td colSpan={9} className="empty">{data ? 'No stock movements recorded.' : 'Loading history…'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
