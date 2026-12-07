import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';
<<<<<<< HEAD
import { IcClose, IcDownload, IcSearch } from '../../components/icons';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { Item, ItemReq, Category, Brand, PType, nn } from '../../api/invTypes';

/** The catalogue as a spreadsheet — pricing and reorder levels included. */
const ITEM_CSV: CsvColumn<Item>[] = [
  { header: 'Item Code', value: i => i.itemCode },
  { header: 'Item', value: i => i.name },
  { header: 'Category', value: i => i.categoryRef?.categoryName ?? i.category },
  { header: 'Brand', value: i => i.brandRef?.brandName ?? i.brand },
  { header: 'Product Type', value: i => i.typeRef?.typeName },
  { header: 'Model No', value: i => i.modelNo },
  { header: 'Cost Price', value: i => i.costPrice },
  { header: 'Selling Price', value: i => i.sellingPrice },
  { header: 'In Stock', value: i => i.quantity },
  { header: 'Reorder Level', value: i => i.reorderLevel },
  { header: 'Warranty (years)', value: i => i.warrantyYears },
  { header: 'Warranty (months)', value: i => i.warrantyMonths },
  { header: 'Status', value: i => i.status },
  { header: 'Description', value: i => i.description },
];

=======
import { Item, ItemReq, Category, Brand, PType, nn } from '../../api/invTypes';

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
const EMPTY: ItemReq = {
  name: '', categoryId: null, brandId: null, typeId: null,
  modelNo: '', description: '', warrantyYears: null, warrantyMonths: null,
  costPrice: null, sellingPrice: null, reorderLevel: null, status: 'Active'
};

export default function InvItemsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [types, setTypes] = useState<PType[]>([]);
  const [form, setForm] = useState<ItemReq>({ ...EMPTY });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
<<<<<<< HEAD
  const [q, setQ] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => {
    get<Item[]>('/api/inv/items').then(setItems).catch(e => setError(e.message));
    get<Category[]>('/api/inv/categories').then(setCats).catch(() => {});
    get<Brand[]>('/api/inv/brands').then(setBrands).catch(() => {});
    get<PType[]>('/api/inv/types').then(setTypes).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const set = <K extends keyof ItemReq>(k: K, v: ItemReq[K]) => setForm(f => ({ ...f, [k]: v }));
  const num = (v: string): number | null => (v === '' ? null : Number(v));

  const startCreate = () => { setForm({ ...EMPTY }); setEditingId(null); setShowForm(true); };
  const startEdit = (i: Item) => {
    setForm({
      name: i.name, categoryId: i.categoryRef?.id ?? null, brandId: i.brandRef?.id ?? null,
      typeId: i.typeRef?.id ?? null, modelNo: i.modelNo ?? '', description: i.description ?? '',
      warrantyYears: i.warrantyYears, warrantyMonths: i.warrantyMonths,
      costPrice: i.costPrice, sellingPrice: i.sellingPrice, reorderLevel: i.reorderLevel, status: i.status
    });
    setEditingId(i.id); setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body = {
      ...form,
      warrantyYears: nn(form.warrantyYears), warrantyMonths: nn(form.warrantyMonths),
      costPrice: nn(form.costPrice), sellingPrice: nn(form.sellingPrice), reorderLevel: nn(form.reorderLevel)
    };
    try {
      if (editingId) { await put(`/api/inv/items/${editingId}`, body); setNotice('Item updated.'); }
      else { const r = await post<Item>('/api/inv/items', body); setNotice(`Item ${r.itemCode} created — receive stock via Goods In.`); }
      setShowForm(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (i: Item) => {
    if (!window.confirm(`Delete ${i.name}?`)) return;
    try { await del(`/api/inv/items/${i.id}`); setNotice('Item deleted.'); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  const term = q.trim().toLowerCase();

  /** An item is low when it has a reorder level and has fallen to it. */
  const isLow = (i: Item) =>
    i.reorderLevel != null && (i.quantity ?? 0) <= i.reorderLevel;

  const visible = items.filter(i => {
    const cat = i.categoryRef?.categoryName ?? i.category ?? '';
    const brand = i.brandRef?.brandName ?? i.brand ?? '';
    if (catFilter && cat !== catFilter) return false;
    if (brandFilter && brand !== brandFilter) return false;
    if (stockFilter === 'OUT' && (i.quantity ?? 0) !== 0) return false;
    if (stockFilter === 'LOW' && !isLow(i)) return false;
    if (!term) return true;
    return [i.name, i.itemCode, i.modelNo, i.category, i.brand,
      i.typeRef?.typeName, i.categoryRef?.categoryName, i.brandRef?.brandName]
      .some(v => (v ?? '').toString().toLowerCase().includes(term));
  });

  const lowCount = items.filter(isLow).length;
  const outCount = items.filter(i => (i.quantity ?? 0) === 0).length;

  const filtersOn = !!q || !!catFilter || !!brandFilter || stockFilter !== 'ALL';
  const clearFilters = () => {
    setQ(''); setCatFilter(''); setBrandFilter(''); setStockFilter('ALL');
  };

  return (
    <>
      <div className="toolbar">
=======
  return (
    <>
      <div className="toolbar">
        <span className="chip">{items.length} items</span>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        <button className="btn btn-primary" onClick={startCreate}>＋ Add item</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? 'Edit item' : 'Add item'}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Item name *</label>
              <input required value={form.name} onChange={e => set('name', e.target.value)} /></div>
            <div className="f-input"><label>Model no</label>
              <input value={form.modelNo} onChange={e => set('modelNo', e.target.value)} /></div>
            <div className="f-input"><label>Category</label>
              <select value={form.categoryId ?? ''} onChange={e => set('categoryId', e.target.value ? Number(e.target.value) : null)}>
                <option value="">— none —</option>
                {cats.map(c => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
              </select></div>
            <div className="f-input"><label>Brand</label>
              <select value={form.brandId ?? ''} onChange={e => set('brandId', e.target.value ? Number(e.target.value) : null)}>
                <option value="">— none —</option>
                {brands.map(b => <option key={b.id} value={b.id}>{b.brandName}</option>)}
              </select></div>
            <div className="f-input"><label>Product type</label>
              <select value={form.typeId ?? ''} onChange={e => set('typeId', e.target.value ? Number(e.target.value) : null)}>
                <option value="">— none —</option>
                {types.map(t => <option key={t.id} value={t.id}>{t.typeName}</option>)}
              </select></div>
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option>Active</option><option>Inactive</option>
              </select></div>
            <div className="f-input"><label>Cost price (Rs.)</label>
              <input type="number" step="0.01" min="0" value={form.costPrice ?? ''} onChange={e => set('costPrice', num(e.target.value))} /></div>
            <div className="f-input"><label>Selling price (Rs.)</label>
              <input type="number" step="0.01" min="0" value={form.sellingPrice ?? ''} onChange={e => set('sellingPrice', num(e.target.value))} /></div>
            <div className="f-input"><label>Warranty years</label>
              <input type="number" min="0" value={form.warrantyYears ?? ''} onChange={e => set('warrantyYears', num(e.target.value))} /></div>
            <div className="f-input"><label>Warranty months</label>
              <input type="number" min="0" value={form.warrantyMonths ?? ''} onChange={e => set('warrantyMonths', num(e.target.value))} /></div>
            <div className="f-input"><label>Reorder level (low-stock alert)</label>
              <input type="number" min="0" value={form.reorderLevel ?? ''} onChange={e => set('reorderLevel', num(e.target.value))} /></div>
            <div className="f-input full"><label>Description</label>
              <input value={form.description} onChange={e => set('description', e.target.value)} /></div>
          </div>
          {!editingId && <div style={{ padding: '0 20px 8px', fontSize: 12, color: 'var(--muted)' }}>
            New items start at zero stock. Add stock afterwards through <b>Goods In</b> (which also registers serials).
          </div>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : 'Create item'}</button>
          </div>
        </form>
      )}

      <div className="card">
<<<<<<< HEAD
        <div className="card-head">
          <h2>Item catalog</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv('inventory-items', ITEM_CSV, visible)}
              disabled={!visible.length}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="inv-item-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="inv-item-q"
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
            <label htmlFor="inv-item-cat">Category</label>
            <select id="inv-item-cat" className="tbar-select"
                    value={catFilter} onChange={e => setCatFilter(e.target.value)}>
              <option value="">All categories</option>
              {cats.map(c => <option key={c.id} value={c.categoryName}>{c.categoryName}</option>)}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-item-brand">Brand</label>
            <select id="inv-item-brand" className="tbar-select"
                    value={brandFilter} onChange={e => setBrandFilter(e.target.value)}>
              <option value="">All brands</option>
              {brands.map(b => <option key={b.id} value={b.brandName}>{b.brandName}</option>)}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="inv-item-stock">Stock level</label>
            <select id="inv-item-stock" className="tbar-select"
                    value={stockFilter}
                    onChange={e => setStockFilter(e.target.value as 'ALL' | 'LOW' | 'OUT')}>
              <option value="ALL">All items ({items.length})</option>
              <option value="LOW">Low stock ({lowCount})</option>
              <option value="OUT">Out of stock ({outCount})</option>
            </select>
          </div>
        </div>

        <table>
          <thead><tr><th>Code</th><th>Item</th><th>Category / Brand</th><th>Cost</th><th>Selling</th><th>In stock</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} style={{ color: 'var(--muted)' }}>
                  {items.length === 0 ? 'No items yet.' : 'No item matches this search.'}
                </td>
              </tr>
            )}
            {visible.map(i => (
=======
        <table>
          <thead><tr><th>Code</th><th>Item</th><th>Category / Brand</th><th>Cost</th><th>Selling</th><th>In stock</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {items.map(i => (
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              <tr key={i.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{i.itemCode ?? '—'}</td>
                <td><b>{i.name}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{i.modelNo || ''}</span></td>
                <td>{[i.category, i.brand].filter(Boolean).join(' · ') || '—'}</td>
                <td>{i.costPrice != null ? `Rs. ${i.costPrice}` : '—'}</td>
                <td>{i.sellingPrice != null ? `Rs. ${i.sellingPrice}` : '—'}</td>
                <td style={{ fontWeight: 700, color: i.reorderLevel != null && (i.quantity ?? 0) <= i.reorderLevel ? 'var(--red)' : 'var(--text)' }}>{i.quantity ?? 0}</td>
                <td><span className={`badge ${i.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{i.status}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(i)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(i)}>Delete</button>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={8} style={{ color: 'var(--muted)' }}>No items yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
