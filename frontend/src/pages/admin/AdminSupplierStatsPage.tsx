import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api/client';
import { exportCsv } from '../../lib/csv';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/** GET /api/admin/supplier-stats */
interface SupplierStat {
  supplierId: number;
  supplierName: string;
  contactPerson: string | null;
  products: number;
  units: number;
  lastSupplied: string | null;
}
interface SupplierStats {
  weekly: SupplierStat[];
  monthly: SupplierStat[];
  annually: SupplierStat[];
}

type StatWindow = 'WEEK' | 'MONTH' | 'YEAR';

const WINDOWS: { key: StatWindow; label: string; slug: string }[] = [
  { key: 'WEEK', label: 'This week', slug: 'this-week' },
  { key: 'MONTH', label: 'This month', slug: 'this-month' },
  { key: 'YEAR', label: 'This year', slug: 'this-year' },
];

/** Only the head of the list is worth drawing — past that the bars are noise. */
const GRAPH_ROWS = 8;

const sum = (rows: SupplierStat[], pick: (s: SupplierStat) => number) =>
  rows.reduce((n, s) => n + (pick(s) || 0), 0);

const initials = (name: string) =>
  name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

/**
 * "Which suppliers produce a lot of products for us" — the ranked list for the
 * admin Suppliers section, over the chosen window.
 *
 * `units` is the total quantity received from that supplier over the window and
 * `products` the number of distinct item records, so both columns are plain
 * totals and are labelled as such. One dropdown drives the figures, the chart
 * and the table together, so nothing on the page can describe a different
 * period from anything else.
 */
export default function AdminSupplierStatsPage() {
  const [data, setData] = useState<SupplierStats | null>(null);
  const [error, setError] = useState('');
  const [win, setWin] = useState<StatWindow>('MONTH');
  const [q, setQ] = useState('');

  useEffect(() => {
    get<SupplierStats>('/api/admin/supplier-stats').then(setData).catch(e => setError(e.message));
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    return win === 'WEEK' ? (data.weekly ?? [])
      : win === 'MONTH' ? (data.monthly ?? [])
        : (data.annually ?? []);
  }, [data, win]);

  const visibleRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(s =>
      [s.supplierName, s.contactPerson].some(v => (v ?? '').toLowerCase().includes(term)));
  }, [rows, q]);

  /* Bar widths are relative to the leading supplier in the filtered list. */
  const graphRows = visibleRows.slice(0, GRAPH_ROWS);
  const peak = Math.max(0, ...graphRows.map(s => s.units || 0));
  const barWidth = (units: number) => (peak > 0 ? Math.round((units / peak) * 100) : 0);

  const current = WINDOWS.find(w => w.key === win)!;

  const doExport = () => exportCsv<SupplierStat>(
    `supplier-analytics-${current.slug}`, [
      { header: 'Supplier', value: s => s.supplierName },
      { header: 'Contact Person', value: s => s.contactPerson },
      { header: 'Products', value: s => s.products },
      { header: 'Units', value: s => s.units },
      { header: 'Last Supplied', value: s => s.lastSupplied },
    ], visibleRows);

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const totalUnits = sum(rows, s => s.units);
  const totalProducts = sum(rows, s => s.products);
  const leader = rows[0];
  const leaderShare = totalUnits > 0 && leader ? Math.round((leader.units / totalUnits) * 100) : 0;

  return (
    <>
      {error && <div className="error">{error}</div>}

      {/* ---- headline figures, all on the selected window ---- */}
      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Suppliers</div>
          <div className="v">{rows.length}</div>
          <div className="s">supplied stock · {current.label.toLowerCase()}</div>
        </div>
        <div className="fig">
          <div className="k">Products</div>
          <div className="v">{totalProducts}</div>
          <div className="s">distinct item records received</div>
        </div>
        <div className="fig green">
          <div className="k">Units</div>
          <div className="v">{totalUnits.toLocaleString()}</div>
          <div className="s">total quantity supplied</div>
        </div>
        <div className="fig amber">
          <div className="k">Top supplier</div>
          <div className="v lead">{leader ? leader.supplierName : '—'}</div>
          <div className="s">{leader ? `${leader.units} units · ${leaderShare}% of the total` : 'nothing received yet'}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Top suppliers</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!visibleRows.length}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="sup-search">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="sup-search"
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
            <label htmlFor="sup-window">Period</label>
            <select
              id="sup-window"
              className="tbar-select"
              value={win}
              onChange={e => setWin(e.target.value as StatWindow)}
            >
              {WINDOWS.map(w => {
                const n = w.key === 'WEEK' ? data.weekly?.length ?? 0
                  : w.key === 'MONTH' ? data.monthly?.length ?? 0
                    : data.annually?.length ?? 0;
                return <option key={w.key} value={w.key}>{w.label} ({n})</option>;
              })}
            </select>
          </div>
        </div>

        {/* ---- ranked bars ---- */}
        <div className="pad">
          {graphRows.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>
              No stock received {current.label.toLowerCase()}.
            </div>
          ) : (
            <div className="sup-chart">
              {graphRows.map((s, i) => (
                <div className="sup-row" key={s.supplierId}>
                  <span className={`sup-av${i === 0 ? ' lead' : ''}`}>{initials(s.supplierName)}</span>
                  <div className="sup-who">
                    <b>{s.supplierName}</b>
                    <span>{s.contactPerson ?? '—'}</span>
                  </div>
                  <div className="sup-track" title={`${s.units} units · ${s.products} products`}>
                    <span
                      className={`sup-fill${i === 0 ? ' lead' : ''}`}
                      style={{ width: `${barWidth(s.units)}%` }}
                    />
                  </div>
                  <div className="sup-num">
                    <b>{s.units.toLocaleString()}</b>
                    <span>{s.products} products</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <table>
          <thead>
            <tr><th>#</th><th>Supplier</th><th>Contact person</th><th>Products supplied</th><th>Units supplied</th><th>Last supplied</th></tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 && (
              <tr><td colSpan={6} className="empty">
                {rows.length === 0
                  ? `No stock received ${current.label.toLowerCase()}.`
                  : 'No suppliers match this search.'}
              </td></tr>
            )}
            {visibleRows.map((s, i) => (
              <tr key={s.supplierId}>
                <td><b style={{ color: i < 3 ? 'var(--accent)' : undefined }}>{i + 1}</b></td>
                <td><b>{s.supplierName}</b></td>
                <td>{s.contactPerson ?? '—'}</td>
                <td>{s.products}</td>
                <td>{s.units}</td>
                <td className="mono">{s.lastSupplied ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
