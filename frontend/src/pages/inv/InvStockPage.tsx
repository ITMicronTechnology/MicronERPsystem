import { Fragment, useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { StockSummary } from '../../api/invTypes';

export default function InvStockPage() {
  const [rows, setRows] = useState<StockSummary[]>([]);
  const [q, setQ] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { get<StockSummary[]>('/api/inv/stock').then(setRows).catch(e => setError(e.message)); }, []);

  const filtered = useMemo(() => rows.filter(r => {
    if (lowOnly && !r.lowStock) return false;
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return r.itemName.toLowerCase().includes(s) || (r.itemCode ?? '').toLowerCase().includes(s)
        || (r.category ?? '').toLowerCase().includes(s) || (r.brand ?? '').toLowerCase().includes(s);
  }), [rows, q, lowOnly]);

  return (
    <>
      <div className="toolbar">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input placeholder="Search item, code, brand…" value={q} onChange={e => setQ(e.target.value)}
                 style={{ padding: '9px 12px', border: '1px solid var(--line)', borderRadius: 8, minWidth: 220 }} />
          <label className="check" style={{ fontSize: 12.5 }}>
            <input type="checkbox" checked={lowOnly} onChange={e => setLowOnly(e.target.checked)} /> Low stock only
          </label>
        </div>
        <span className="chip">{filtered.length} items</span>
      </div>
      {error && <div className="error">{error}</div>}

      <div className="card">
        <table>
          <thead><tr><th>Code</th><th>Item</th><th>Category / Brand</th><th>Total stock</th><th>Reorder</th><th>Warehouses</th><th></th></tr></thead>
          <tbody>
            {filtered.map(r => (
              <Fragment key={r.itemId}>
                <tr>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.itemCode ?? '—'}</td>
                  <td><b>{r.itemName}</b></td>
                  <td>{[r.category, r.brand].filter(Boolean).join(' · ') || '—'}</td>
                  <td style={{ fontWeight: 700, color: r.lowStock ? 'var(--red)' : 'var(--text)' }}>
                    {r.totalQuantity}{r.lowStock && <span className="badge b-red" style={{ marginLeft: 8 }}>LOW</span>}
                  </td>
                  <td>{r.reorderLevel ?? '—'}</td>
                  <td>{r.byWarehouse.length}</td>
                  <td><button className="btn btn-ghost" style={{ padding: '5px 10px' }}
                              onClick={() => setExpanded(expanded === r.itemId ? null : r.itemId)}>
                    {expanded === r.itemId ? 'Hide' : 'By warehouse'}</button></td>
                </tr>
                {expanded === r.itemId && (
                  <tr key={`${r.itemId}-wh`}>
                    <td colSpan={7} style={{ background: '#FAFAFA', padding: 16 }}>
                      {r.byWarehouse.length === 0
                        ? <span style={{ color: 'var(--muted)' }}>No stock in any warehouse.</span>
                        : <table style={{ background: '#fff' }}>
                            <thead><tr><th>Warehouse</th><th>Quantity</th></tr></thead>
                            <tbody>{r.byWarehouse.map(w => (
                              <tr key={w.warehouseId}><td>{w.warehouseName}</td><td style={{ fontWeight: 700 }}>{w.quantity}</td></tr>
                            ))}</tbody>
                          </table>}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {filtered.length === 0 && <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No items match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
