<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { StockSummary, Warehouse } from '../../api/invTypes';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Warehouses — the stores stock can sit in.
 *
 * A warehouse row on its own says almost nothing, so each one is joined to the
 * stock summary: how many distinct items it holds and how many units. That is
 * the question anyone opening this page actually has, and it is the difference
 * between a list of names and a list you can act on.
 */

const EMPTY = { warehouseName: '', location: '', description: '', status: 'Active' };

/** Units and distinct items held, keyed by warehouse id. */
type Held = { units: number; items: number };

export default function InvWarehousesPage() {
  const [rows, setRows] = useState<Warehouse[]>([]);
  const [held, setHeld] = useState<Record<number, Held>>({});

  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [location, setLocation] = useState('');
  const [details, setDetails] = useState<Warehouse | null>(null);

=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Warehouse } from '../../api/invTypes';

const EMPTY = { warehouseName: '', location: '', description: '', status: 'Active' };

export default function InvWarehousesPage() {
  const [rows, setRows] = useState<Warehouse[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Warehouse[]>('/api/inv/warehouses').then(setRows).catch(e => setError(e.message));
<<<<<<< HEAD

  useEffect(() => {
    load();
    /* Stock is a bonus column — never block the page on it. */
    get<StockSummary[]>('/api/inv/stock')
      .then(stock => {
        const map: Record<number, Held> = {};
        for (const s of stock) {
          for (const w of s.byWarehouse ?? []) {
            const cur = map[w.warehouseId] ?? { units: 0, items: 0 };
            cur.units += Number(w.quantity) || 0;
            if ((Number(w.quantity) || 0) > 0) cur.items += 1;
            map[w.warehouseId] = cur;
          }
        }
        setHeld(map);
      })
      .catch(() => {});
  }, []);

  /** Only the locations actually on file, so no option returns nothing. */
  const locations = useMemo(
    () => Array.from(new Set(rows.map(w => (w.location ?? '').trim()).filter(Boolean))).sort(),
    [rows],
  );

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(w => {
      if (status && w.status !== status) return false;
      if (location && (w.location ?? '').trim() !== location) return false;
      if (!term) return true;
      return [w.warehouseName, w.location, w.description]
        .some(v => (v ?? '').toLowerCase().includes(term));
    });
  }, [rows, q, status, location]);

  const filtersOn = !!q.trim() || !!status || !!location;
  const clearFilters = () => { setQ(''); setStatus(''); setLocation(''); };

  const activeCount = rows.filter(w => w.status === 'Active').length;
  const totalUnits = useMemo(
    () => visible.reduce((n, w) => n + (held[w.id]?.units ?? 0), 0),
    [visible, held],
  );

  const CSV: CsvColumn<Warehouse>[] = [
    { header: 'Warehouse', value: w => w.warehouseName },
    { header: 'Location', value: w => w.location },
    { header: 'Description', value: w => w.description },
    { header: 'Status', value: w => w.status },
    { header: 'Items Held', value: w => held[w.id]?.items ?? 0 },
    { header: 'Units Held', value: w => held[w.id]?.units ?? 0 },
  ];

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };

  const startEdit = (w: Warehouse) => {
    setForm({
      warehouseName: w.warehouseName,
      location: w.location ?? '',
      description: w.description ?? '',
      status: w.status,
    });
    setEditingId(w.id);
    setShowForm(true);
  };
=======
  useEffect(() => { load(); }, []);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      if (editingId) { await put(`/api/inv/warehouses/${editingId}`, form); setNotice('Warehouse updated.'); }
      else { await post('/api/inv/warehouses', form); setNotice('Warehouse created.'); }
      setShowForm(false); setForm({ ...EMPTY }); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (w: Warehouse) => {
    if (!window.confirm(`Delete "${w.warehouseName}"?`)) return;
<<<<<<< HEAD
    setError(''); setNotice('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    try { await del(`/api/inv/warehouses/${w.id}`); setNotice('Warehouse deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  const detailRows = (w: Warehouse): DetailRow[] => [
    { label: 'Warehouse', value: <b>{w.warehouseName}</b> },
    {
      label: 'Status',
      value: <span className={`state ${w.status === 'Active' ? 'ok' : 'wait'}`}>{w.status.toLowerCase()}</span>,
    },
    { label: 'Location', value: w.location },
    { label: 'Items held', value: (held[w.id]?.items ?? 0).toLocaleString() },
    { label: 'Units held', value: (held[w.id]?.units ?? 0).toLocaleString() },
    { label: 'Description', value: w.description, full: true },
  ];

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Warehouses</div>
          <div className="v">{visible.length}</div>
          <div className="s">of {rows.length} on file</div>
        </div>
        <div className="fig green">
          <div className="k">Active</div>
          <div className="v">{activeCount}</div>
          <div className="s">taking stock now</div>
        </div>
        <div className="fig">
          <div className="k">Units held</div>
          <div className="v">{totalUnits.toLocaleString()}</div>
          <div className="s">across the filtered stores</div>
        </div>
        <div className={`fig${rows.length - activeCount ? ' amber' : ''}`}>
          <div className="k">Inactive</div>
          <div className="v">{rows.length - activeCount}</div>
          <div className="s">closed or not in use</div>
        </div>
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <form className="modal-panel form-modal" onSubmit={save} role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>{editingId ? 'Edit warehouse' : 'Add warehouse'}</h3>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="f-input">
                  <label>Warehouse name *</label>
                  <input required value={form.warehouseName}
                         onChange={e => setForm(f => ({ ...f, warehouseName: e.target.value }))} />
                </div>
                <div className="f-input">
                  <label>Location</label>
                  <input value={form.location}
                         onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
                </div>
                <div className="f-input">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>
                <div className="f-input full">
                  <label>Description</label>
                  <input value={form.description}
                         onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create warehouse'}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>Warehouses</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv('warehouses', CSV, visible)}
              disabled={!visible.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>
              ＋ Add warehouse
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="inv-wh-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="inv-wh-q"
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
            <label htmlFor="inv-wh-status">Status</label>
            <select id="inv-wh-status" className="tbar-select"
                    value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All statuses ({rows.length})</option>
              <option value="Active">Active ({activeCount})</option>
              <option value="Inactive">Inactive ({rows.length - activeCount})</option>
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-wh-loc">Location</label>
            <select id="inv-wh-loc" className="tbar-select"
                    value={location} onChange={e => setLocation(e.target.value)}>
              <option value="">All locations</option>
              {locations.map(l => (
                <option key={l} value={l}>
                  {l} ({rows.filter(w => (w.location ?? '').trim() === l).length})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click a warehouse to see full details.
        </div>

        <table>
          <thead>
            <tr>
              <th>Warehouse</th><th>Location</th><th>Items</th><th>Units</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0 ? 'No warehouses yet.' : 'No warehouse matches these filters.'}
                </td>
              </tr>
            )}
            {visible.map(w => (
              <tr key={w.id} className="dbl" onDoubleClick={() => setDetails(w)}>
                <td>
                  <b>{w.warehouseName}</b>
                  {w.description && (
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{w.description}</div>
                  )}
                </td>
                <td>{w.location || <span className="muted">—</span>}</td>
                <td>{held[w.id]?.items ?? 0}</td>
                <td style={{ fontWeight: 700 }}>{(held[w.id]?.units ?? 0).toLocaleString()}</td>
                <td>
                  <span className={`state ${w.status === 'Active' ? 'ok' : 'wait'}`}>
                    {w.status.toLowerCase()}
                  </span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => startEdit(w)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }}
                          onClick={() => remove(w)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={details.warehouseName}
          subtitle={details.location ?? undefined}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            <button type="button" className="btn btn-primary"
                    onClick={() => { const w = details; setDetails(null); startEdit(w); }}>
              Edit warehouse
            </button>
          }
        />
      )}
=======
  return (
    <>
      <div className="toolbar">
        <span className="chip">{rows.length} warehouses</span>
        <button className="btn btn-primary" onClick={() => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); }}>＋ Add warehouse</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit warehouse' : 'Add warehouse'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Warehouse name *</label>
              <input required value={form.warehouseName} onChange={e => setForm(f => ({ ...f, warehouseName: e.target.value }))} /></div>
            <div className="f-input"><label>Location</label>
              <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option>Active</option><option>Inactive</option>
              </select></div>
            <div className="f-input full"><label>Description</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create warehouse'}</button>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Warehouse</th><th>Location</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map(w => (
              <tr key={w.id}>
                <td><b>{w.warehouseName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{w.description || ''}</span></td>
                <td>{w.location || '—'}</td>
                <td><span className={`badge ${w.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{w.status}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => { setForm({ warehouseName: w.warehouseName, location: w.location ?? '', description: w.description ?? '', status: w.status }); setEditingId(w.id); setShowForm(true); }}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(w)}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No warehouses yet.</td></tr>}
          </tbody>
        </table>
      </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
