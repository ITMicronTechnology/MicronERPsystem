import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Catalogue — categories, brands and product types on one page.
 *
 * All three are the same record (name, description, status) against three
 * endpoints, and they were three identical screens a click apart. One picker
 * switches between them, so setting up a new product line no longer means
 * navigating three times.
 */

interface Row { id: number; description: string | null; status: string; [k: string]: unknown; }

interface CatalogDef {
  key: string;
  /** Plural, for the page heading and the empty state. */
  label: string;
  /** Singular, for the buttons and the form. */
  noun: string;
  endpoint: string;
  nameField: string;
  file: string;
}

const CATALOGS: CatalogDef[] = [
  { key: 'categories', label: 'Categories', noun: 'Category', endpoint: '/api/inv/categories', nameField: 'categoryName', file: 'categories' },
  { key: 'brands', label: 'Brands', noun: 'Brand', endpoint: '/api/inv/brands', nameField: 'brandName', file: 'brands' },
  { key: 'types', label: 'Product types', noun: 'Product type', endpoint: '/api/inv/types', nameField: 'typeName', file: 'product-types' },
];

const blankForm = () => ({ name: '', description: '', status: 'Active' });

export default function InvCatalogPage() {
  const [catalog, setCatalog] = useState('categories');
  /** Counts for the picker, so it says how big each list is before you open it. */
  const [counts, setCounts] = useState<Record<string, number>>({});

  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const def = CATALOGS.find(c => c.key === catalog) ?? CATALOGS[0];

  const load = () => get<Row[]>(def.endpoint).then(setRows).catch(e => setError(e.message));

  useEffect(() => {
    setShowForm(false);
    setEditingId(null);
    setQ('');
    setStatusFilter('');
    load();
    /* eslint-disable-next-line */
  }, [catalog]);

  /* All three counts once, so switching lists is instant and the picker can
     show how many are in each. */
  useEffect(() => {
    CATALOGS.forEach(c => {
      get<Row[]>(c.endpoint)
        .then(r => setCounts(prev => ({ ...prev, [c.key]: r.length })))
        .catch(() => {});
    });
  }, []);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(r => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (!term) return true;
      return [String(r[def.nameField] ?? ''), r.description ?? '']
        .some(v => v.toLowerCase().includes(term));
    });
  }, [rows, q, statusFilter, def.nameField]);

  const filtersOn = !!q.trim() || !!statusFilter;
  const clearFilters = () => { setQ(''); setStatusFilter(''); };

  const csvColumns = useMemo<CsvColumn<Row>[]>(() => [
    { header: def.noun, value: r => String(r[def.nameField] ?? '') },
    { header: 'Description', value: r => r.description },
    { header: 'Status', value: r => r.status },
  ], [def]);

  const startCreate = () => { setForm(blankForm()); setEditingId(null); setShowForm(true); };

  const startEdit = (r: Row) => {
    setForm({
      name: String(r[def.nameField] ?? ''),
      description: r.description ?? '',
      status: r.status,
    });
    setEditingId(r.id);
    setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body: Record<string, unknown> = {
      [def.nameField]: form.name,
      description: form.description,
      status: form.status,
    };
    try {
      if (editingId) { await put(`${def.endpoint}/${editingId}`, body); setNotice(`${def.noun} updated.`); }
      else { await post(def.endpoint, body); setNotice(`${def.noun} created.`); }
      setShowForm(false);
      load();
      setCounts(prev => ({ ...prev, [def.key]: (prev[def.key] ?? rows.length) + (editingId ? 0 : 1) }));
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (r: Row) => {
    if (!window.confirm(`Delete "${r[def.nameField]}"?`)) return;
    setError(''); setNotice('');
    try {
      await del(`${def.endpoint}/${r.id}`);
      setNotice(`${def.noun} deleted.`);
      load();
      setCounts(prev => ({ ...prev, [def.key]: Math.max(0, (prev[def.key] ?? rows.length) - 1) }));
    } catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  const activeCount = rows.filter(r => r.status === 'Active').length;

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="figs figs-4">
        {CATALOGS.map(c => (
          <button
            type="button"
            key={c.key}
            className={`fig fig-pick${c.key === catalog ? ' on' : ''}`}
            onClick={() => setCatalog(c.key)}
          >
            <div className="k">{c.label}</div>
            <div className="v">{counts[c.key] ?? '—'}</div>
            <div className="s">{c.key === catalog ? 'showing below' : 'click to open'}</div>
          </button>
        ))}
        <div className="fig green">
          <div className="k">Active</div>
          <div className="v">{activeCount}</div>
          <div className="s">of {rows.length} {def.label.toLowerCase()}</div>
        </div>
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <form className="modal-panel form-modal" onSubmit={save} role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>{editingId ? `Edit ${def.noun.toLowerCase()}` : `Add ${def.noun.toLowerCase()}`}</h3>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="f-input">
                  <label>{def.noun} name *</label>
                  <input required value={form.name}
                         onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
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
                <button className="btn btn-primary">
                  {editingId ? 'Save changes' : `Create ${def.noun.toLowerCase()}`}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>{def.label}</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv(`inventory-${def.file}`, csvColumns, visible)}
              disabled={!visible.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={startCreate}>
              ＋ Add {def.noun.toLowerCase()}
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="cat-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="cat-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder={`Search ${def.label.toLowerCase()}…`}
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field">
            <label htmlFor="cat-list">List</label>
            <select id="cat-list" className="tbar-select"
                    value={catalog} onChange={e => setCatalog(e.target.value)}>
              {CATALOGS.map(c => (
                <option key={c.key} value={c.key}>
                  {c.label}{counts[c.key] != null ? ` (${counts[c.key]})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="cat-status">Status</label>
            <select id="cat-status" className="tbar-select"
                    value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <table>
          <thead>
            <tr><th>{def.noun}</th><th>Description</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={4} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0
                    ? `No ${def.label.toLowerCase()} yet.`
                    : `No ${def.label.toLowerCase()} match these filters.`}
                </td>
              </tr>
            )}
            {visible.map(r => (
              <tr key={r.id}>
                <td><b>{String(r[def.nameField])}</b></td>
                <td>{r.description || '—'}</td>
                <td>
                  <span className={`state ${r.status === 'Active' ? 'ok' : 'wait'}`}>
                    {r.status.toLowerCase()}
                  </span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }}
                          onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }}
                          onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
