import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put } from '../../api/client';
import { Item, ItemDetail, SourceType } from '../../api/types';
import { SerialFilter, SerialNumber, StockItemRow, Warehouse } from '../../api/invTypes';
import { csvDateTime, exportCsv } from '../../lib/csv';
import SerialListInput from '../../components/SerialListInput';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Admin > Stocks (mounted at /admin/items).
 *
 * Two things the client asked for live here:
 *
 *  - "Add product — quantity must be add individually and can add serials for
 *    all": the quantity box and the serial list are separate, so five units of
 *    one model are received as one entry carrying five serials. The item is
 *    created first, then the units are received in with their serials (see
 *    `saveItem`), which is the same path the Store's Add-stock page uses.
 *  - "filter option ( quantity, serials, products ) Export as csv": the
 *    toolbar filters by product, quantity range and whether the entry has
 *    serials, and the export writes exactly the rows on screen.
 *
 * The repair-history section the client asked to remove is gone.
 */

const EMPTY_ADD = {
  category: '', brand: '', name: '', warrantyYears: 0, warrantyMonths: 0,
  serial: '', emi: '', invoice: '', modelNo: '', description: '',
  productType: 'New', quantity: 1, sourceType: 'SUPPLIER' as SourceType,
  supplierId: '', sourceName: '', lockInvoice: false
};

type EditForm = {
  category: string; brand: string; name: string;
  warrantyYears: number; warrantyMonths: number;
  serial: string; emi: string; invoice: string; modelNo: string; description: string;
  productType: string; quantity: number;
  sourceType: SourceType; sourceName: string; lockInvoice: boolean;
};

const toEditForm = (i: Item): EditForm => ({
  category: i.category ?? '', brand: i.brand ?? '', name: i.name,
  warrantyYears: i.warrantyYears ?? 0, warrantyMonths: i.warrantyMonths ?? 0,
  serial: i.serial ?? '', emi: i.emi ?? '', invoice: i.invoice ?? '',
  modelNo: i.modelNo ?? '', description: i.description ?? '',
  productType: i.productType ?? 'New', quantity: i.quantity,
  sourceType: (i.sourceType ?? 'SUPPLIER') as SourceType, sourceName: i.sourceName ?? '',
  lockInvoice: i.invoiceLocked
});

const sourceLabel = (s?: SourceType | string) =>
  s === 'SUPPLIER' ? 'Supplier' : s === 'CUSTOMER' ? 'Customer' : s === 'THIRD_PARTY' ? '3rd party' : '—';

const money = (n: number | null | undefined) =>
  n == null ? '' : Number(n).toFixed(2);

// ---- shared inline style fragments (kept local since no new CSS classes
// exist for modals/overlays in the global stylesheet) ----------------------

const overlayStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 1000, padding: 20
};

const modalBaseStyle: React.CSSProperties = {
  background: 'var(--card)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow)',
  borderTop: '4px solid var(--accent)', width: '100%', maxHeight: '88vh', overflowY: 'auto'
};

const modalHeadStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
  gap: 12, padding: '18px 22px 0'
};

const modalCloseStyle: React.CSSProperties = {
  width: 30, height: 30, borderRadius: '50%', background: 'var(--bg)',
  border: '1px solid var(--line)', color: 'var(--text)', fontSize: 13, flexShrink: 0
};

export default function ProductPage() {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<StockItemRow[]>([]);
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [add, setAdd] = useState({ ...EMPTY_ADD });
  const [serials, setSerials] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [addError, setAddError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState<EditForm | null>(null);

  /* Registered serial numbers, so the "Serials" filter and column know which
     entries are serial-tracked even when several units share one item row. */
  const [serialRows, setSerialRows] = useState<SerialNumber[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  /* ---- filters (product / quantity range / serials) ---- */
  const [fProduct, setFProduct] = useState('ALL');
  const [fMin, setFMin] = useState('');
  const [fMax, setFMax] = useState('');
  const [fSerial, setFSerial] = useState<SerialFilter>('ALL');

  const search = (query: string) =>
    get<StockItemRow[]>(`/api/items/search?q=${encodeURIComponent(query)}`)
      .then(setItems).catch(e => setError(e.message));

  const loadSerials = () =>
    get<SerialNumber[]>('/api/inv/serials').then(setSerialRows).catch(() => setSerialRows([]));

  useEffect(() => {
    search('');
    loadSerials();
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => setWarehouses([]));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (detail) closeDetail();
      else if (showAdd) closeAdd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, showAdd]);

  /** itemId -> the serial numbers registered against it. */
  const serialsByItem = useMemo(() => {
    const m = new Map<number, string[]>();
    for (const s of serialRows) {
      const id = s.item?.id;
      if (id == null) continue;
      const list = m.get(id) ?? [];
      list.push(s.serialNo);
      m.set(id, list);
    }
    return m;
  }, [serialRows]);

  /** Every serial known for an entry — registered units plus the legacy field. */
  const serialsOf = (i: StockItemRow): string[] => {
    const list = [...(serialsByItem.get(i.id) ?? [])];
    const legacy = (i.serial ?? '').trim();
    if (legacy && !list.some(s => s.toLowerCase() === legacy.toLowerCase())) list.push(legacy);
    return list;
  };

  const productNames = useMemo(
    () => Array.from(new Set(items.map(i => i.name).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [items]
  );

  const visibleRows = useMemo(() => {
    const min = fMin.trim() === '' ? null : Number(fMin);
    const max = fMax.trim() === '' ? null : Number(fMax);
    return items.filter(i => {
      if (fProduct !== 'ALL' && i.name !== fProduct) return false;
      const qty = i.quantity ?? 0;
      if (min != null && !Number.isNaN(min) && qty < min) return false;
      if (max != null && !Number.isNaN(max) && qty > max) return false;
      if (fSerial !== 'ALL') {
        const has = serialsOf(i).length > 0;
        if (fSerial === 'HAS' && !has) return false;
        if (fSerial === 'NONE' && has) return false;
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, fProduct, fMin, fMax, fSerial, serialsByItem]);

  const clearFilters = () => { setFProduct('ALL'); setFMin(''); setFMax(''); setFSerial('ALL'); };
  const filtered = fProduct !== 'ALL' || fMin !== '' || fMax !== '' || fSerial !== 'ALL';

  const doExport = () => exportCsv<StockItemRow>('stock-items', [
    { header: 'Item Code',      value: i => i.itemCode ?? '' },
    { header: 'Product',        value: i => i.name },
    { header: 'Category',       value: i => i.category ?? '' },
    { header: 'Brand',          value: i => i.brand ?? '' },
    { header: 'Model',          value: i => i.modelNo ?? '' },
    { header: 'Product Type',   value: i => i.productType ?? '' },
    { header: 'Serial',         value: i => serialsOf(i).join(' | ') },
    { header: 'Quantity',       value: i => i.quantity ?? 0 },
    { header: 'Invoice',        value: i => i.invoice ?? '' },
    { header: 'Source',         value: i => sourceLabel(i.sourceType ?? undefined) },
    { header: 'Supplier',       value: i => i.supplier?.supplierName ?? i.sourceName ?? '' },
    { header: 'Cost Price',     value: i => money(i.costPrice) },
    { header: 'Selling Price',  value: i => money(i.sellingPrice) },
    { header: 'Reorder Level',  value: i => i.reorderLevel ?? '' },
    { header: 'Created',        value: i => csvDateTime(i.createdAt) },
  ], visibleRows);

  /* Debounced, so the list follows what is typed instead of waiting for a
     button — the same behaviour as every other search box in the ERP. */
  useEffect(() => {
    const t = window.setTimeout(() => search(q), 250);
    return () => window.clearTimeout(t);
    /* eslint-disable-next-line */
  }, [q]);

  const open = (id: number) => {
    setLoadingDetail(true);
    return get<ItemDetail>(`/api/items/${id}`)
      .then(d => { setDetail(d); setEditing(false); })
      .catch(e => setError(e.message))
      .finally(() => setLoadingDetail(false));
  };

  const closeDetail = () => { setDetail(null); setEditing(false); setEdit(null); };

  const openAdd = () => {
    setAdd({ ...EMPTY_ADD }); setSerials([]); setAddError(''); setShowAdd(true);
  };
  const closeAdd = () => { setShowAdd(false); setAddError(''); };

  /** Head Office is where the Product page has always received stock. */
  const receivingWarehouse = () =>
    warehouses.find(w => (w.warehouseName ?? '').toLowerCase() === 'head office') ?? warehouses[0] ?? null;

  /**
   * Save the entry.
   *
   * No serials: one POST /api/items — the backend receives the quantity in by
   * itself. With serials: the item is created with quantity 0 (so the backend
   * posts no movement of its own) and the units are then received in one
   * POST /api/inv/transactions carrying the quantity and all of the serials,
   * which registers one tracked unit per serial.
   */
  const saveItem = async (e: FormEvent) => {
    e.preventDefault();
    setAddError(''); setError(''); setNotice('');

    const qty = Math.max(1, Number(add.quantity) || 1);
    if (serials.length > 0 && serials.length !== qty) {
      setAddError(
        `${serials.length} serial number(s) entered for a quantity of ${qty}. ` +
        'Enter one serial per unit, or clear the list if these units have no serials.'
      );
      return;
    }

    const supplierId = add.sourceType === 'SUPPLIER' && add.supplierId ? Number(add.supplierId) : null;
    setSaving(true);
    try {
      if (serials.length === 0) {
        // null, not '' — the legacy serial column is unique, so blanks must be null
        await post<Item>('/api/items', { ...add, serial: null, quantity: qty, supplierId });
      } else {
        const created = await post<Item>('/api/items', {
          ...add,
          serial: serials.length === 1 ? serials[0] : null,
          quantity: 0,
          supplierId
        });
        const wh = receivingWarehouse();
        if (!wh) {
          throw new Error(
            `"${add.name}" was created, but no store is set up to receive the units — ` +
            'add a warehouse under Inventory and receive this stock there.'
          );
        }
        await post('/api/inv/transactions', {
          itemId: created.id,
          warehouseId: wh.id,
          txnType: 'IN',
          quantity: qty,
          reference: add.invoice,
          remarks: `Admin Stocks — ${qty} unit(s) with ${serials.length} serial(s)`,
          serials: serials.map(s => ({ serialNo: s, imei: serials.length === 1 ? add.emi : '' })),
          warrantyStartDate: null,
          warrantyEndDate: null
        });
      }

      setNotice(
        serials.length
          ? `Item "${add.name}" added — ${qty} unit(s), ${serials.length} serial(s) registered.`
          : `Item "${add.name}" added — ${qty} unit(s).`
      );
      setAdd({ ...EMPTY_ADD });
      setSerials([]);
      setShowAdd(false);
      await search(q);
      await loadSerials();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const setA = (k: string, v: string | number | boolean) => setAdd(a => ({ ...a, [k]: v }));

  const startEdit = () => {
    if (!detail) return;
    setEdit(toEditForm(detail.item));
    setEditing(true);
  };
  const cancelEdit = () => { setEditing(false); setEdit(null); };
  const setE = (k: keyof EditForm, v: string | number | boolean) => setEdit(f => f ? { ...f, [k]: v } : f);

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail || !edit) return;
    setError(''); setNotice('');
    try {
      await put(`/api/items/${detail.item.id}`, { ...edit });
      setNotice(`"${edit.name}" updated.`);
      setEditing(false);
      await open(detail.item.id);
      await search(q);
    } catch (err) { setError(err instanceof Error ? err.message : 'Update failed'); }
  };

  const qtyForModal = Math.max(1, Number(add.quantity) || 1);

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <h2>Stocks</h2>
          <div className="head-tools">
            {filtered && (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear filters</button>
            )}
            <button type="button" className="btn btn-export"
                    onClick={doExport} disabled={visibleRows.length === 0}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={openAdd}>＋ Add product</button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="prod-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="prod-q"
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
            <label htmlFor="prod-product">Product</label>
            <select id="prod-product" className="tbar-select"
                    value={fProduct} onChange={e => setFProduct(e.target.value)}>
              <option value="ALL">All products</option>
              {productNames.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>

          <div className="fb-field">
            <label htmlFor="prod-serials">Serials</label>
            <select id="prod-serials" className="tbar-select"
                    value={fSerial} onChange={e => setFSerial(e.target.value as SerialFilter)}>
              <option value="ALL">All items</option>
              <option value="HAS">Has serials</option>
              <option value="NONE">No serials</option>
            </select>
          </div>

          <div className="fb-field fb-narrow">
            <label htmlFor="prod-min">Qty from</label>
            <input id="prod-min" type="number" min={0} value={fMin}
                   onChange={e => setFMin(e.target.value)} placeholder="0" />
          </div>
          <div className="fb-field fb-narrow">
            <label htmlFor="prod-max">Qty to</label>
            <input id="prod-max" type="number" min={0} value={fMax}
                   onChange={e => setFMax(e.target.value)} placeholder="Any" />
          </div>
        </div>

        <table>
          <thead><tr>
            <th>Item</th><th>Serial</th><th>Qty</th><th>Invoice</th>
            <th>Warranty</th><th>Type</th><th>Source</th>
          </tr></thead>
          <tbody>
            {visibleRows.map(i => {
              const ser = serialsOf(i);
              return (
                <tr key={i.id} onClick={() => open(i.id)} style={{ cursor: 'pointer' }}>
                  <td>
                    <b>{i.name}</b><br />
                    <span style={{ color: 'var(--muted)', fontSize: 11 }}>
                      {[i.itemCode, i.brand, i.category].filter(Boolean).join(' · ') || '—'}
                    </span>
                  </td>
                  <td className="mono">
                    {ser.length === 0 ? '—' : ser.length === 1 ? ser[0] : `${ser[0]} +${ser.length - 1} more`}
                  </td>
                  <td>{i.quantity ?? 0}</td>
                  <td className="mono">{i.invoice ?? '—'}{i.invoiceLocked ? ' 🔒' : ''}</td>
                  <td>{i.warrantyYears ?? 0}y {i.warrantyMonths ?? 0}m</td>
                  <td><span className="chip">{i.productType ?? '—'}</span></td>
                  <td>{sourceLabel(i.sourceType ?? undefined)}</td>
                </tr>
              );
            })}
            {visibleRows.length === 0 && (
              <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>
                {items.length === 0 ? 'No items found.' : 'No items match these filters.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Add product — popup modal                                        */}
      {/* ---------------------------------------------------------------- */}
      {showAdd && (
        <div style={overlayStyle} onClick={closeAdd}>
          <form className="card" style={{ ...modalBaseStyle, maxWidth: 780 }} onSubmit={saveItem} onClick={e => e.stopPropagation()}>
            <div style={modalHeadStyle}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>Add product</h2>
                <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                  Enter the quantity for this model, then add a serial for each unit
                </p>
              </div>
              <button type="button" style={modalCloseStyle} onClick={closeAdd} aria-label="Close">✕</button>
            </div>

            {addError && <div className="error" style={{ margin: '14px 22px 0' }}>{addError}</div>}

            <div className="grid-2" style={{ padding: '16px 22px 4px' }}>
              <div className="f-input"><label>Item name *</label>
                <input required value={add.name} onChange={e => setA('name', e.target.value)} /></div>
              <div className="f-input"><label>Category</label>
                <input value={add.category} onChange={e => setA('category', e.target.value)} /></div>
              <div className="f-input"><label>Brand</label>
                <input value={add.brand} onChange={e => setA('brand', e.target.value)} /></div>
              <div className="f-input"><label>Model no</label>
                <input value={add.modelNo} onChange={e => setA('modelNo', e.target.value)} /></div>
              <div className="f-input"><label>Quantity</label>
                <input type="number" min={1} value={add.quantity}
                       onChange={e => setA('quantity', Number(e.target.value))} /></div>
              <div className="f-input"><label>Product type</label>
                <select value={add.productType} onChange={e => setA('productType', e.target.value)}>
                  <option>New</option><option>Returned</option>
                </select></div>

              {/* quantity and serials are entered separately for the same model */}
              <div className="f-input full">
                <SerialListInput
                  serials={serials}
                  onChange={setSerials}
                  max={qtyForModal}
                  label="Serial numbers"
                />
                <div className="dbl-hint" style={{ marginTop: 6 }}>
                  {serials.length} of {qtyForModal} serials entered. Leave empty if these units have no serials.
                </div>
              </div>

              <div className="f-input"><label>Warranty years</label>
                <input type="number" min={0} value={add.warrantyYears} onChange={e => setA('warrantyYears', Number(e.target.value))} /></div>
              <div className="f-input"><label>Warranty months</label>
                <input type="number" min={0} max={11} value={add.warrantyMonths} onChange={e => setA('warrantyMonths', Number(e.target.value))} /></div>
              <div className="f-input"><label>Source (from supplier / customer / 3rd party)</label>
                <select value={add.sourceType} onChange={e => setA('sourceType', e.target.value)}>
                  <option value="SUPPLIER">Supplier</option>
                  <option value="CUSTOMER">Customer</option>
                  <option value="THIRD_PARTY">3rd party</option>
                </select></div>
              {add.sourceType === 'SUPPLIER'
                ? <div className="f-input"><label>Supplier ID (optional)</label>
                    <input value={add.supplierId} onChange={e => setA('supplierId', e.target.value)} placeholder="e.g. 1" /></div>
                : <div className="f-input"><label>Source name</label>
                    <input value={add.sourceName} onChange={e => setA('sourceName', e.target.value)} placeholder="Customer or 3rd party name" /></div>}
              <div className="f-input"><label>EMI</label>
                <input value={add.emi} onChange={e => setA('emi', e.target.value)} /></div>
              <div className="f-input"><label>Invoice</label>
                <input className="mono" value={add.invoice} onChange={e => setA('invoice', e.target.value)} /></div>
              <div className="f-input" style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 18 }}>
                <input id="lock" type="checkbox" style={{ width: 'auto' }} checked={add.lockInvoice}
                       onChange={e => setA('lockInvoice', e.target.checked)} />
                <label htmlFor="lock" style={{ margin: 0 }}>Lock invoice section</label>
              </div>
              <div className="f-input full"><label>Description</label>
                <textarea rows={2} value={add.description} onChange={e => setA('description', e.target.value)} /></div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '16px 22px 22px' }}>
              <button type="button" className="btn btn-ghost" onClick={closeAdd}>Cancel</button>
              <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save item'}</button>
            </div>
          </form>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* Item details / edit — popup modal                                 */}
      {/* ---------------------------------------------------------------- */}
      {(detail || loadingDetail) && (
        <div style={overlayStyle} onClick={closeDetail}>
          <div className="card" style={{ ...modalBaseStyle, maxWidth: 760 }} onClick={e => e.stopPropagation()}>

            {loadingDetail && !detail && (
              <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--muted)', fontWeight: 600 }}>
                Loading item…
              </div>
            )}

            {detail && !editing && (
              <>
                <div style={modalHeadStyle}>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 700 }}>{detail.item.name}</h2>
                    <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                      {detail.item.brand || '—'} · {detail.item.category || '—'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <button type="button" className="btn btn-primary" style={{ padding: '7px 14px' }} onClick={startEdit}>✎ Edit</button>
                    <button type="button" style={modalCloseStyle} onClick={closeDetail} aria-label="Close">✕</button>
                  </div>
                </div>

                <div style={{ padding: '18px 22px 24px' }}>
                  <div className="section-title" style={{ padding: '0 0 10px', borderBottom: '2px solid var(--accent)', marginBottom: 8 }}>
                    Item details
                  </div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Warranty details</span><b>{detail.warrantySummary}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Serial</span><b className="mono">{detail.item.serial ?? '—'}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Registered serials</span>
                    <b className="mono">
                      {(serialsByItem.get(detail.item.id) ?? []).length
                        ? (serialsByItem.get(detail.item.id) ?? []).join(', ')
                        : '—'}
                    </b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Model</span><b className="mono">{detail.item.modelNo ?? '—'}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Invoice</span>
                    <b className="mono">{detail.item.invoice ?? '—'} {detail.item.invoiceLocked &&
                      <span className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent-dark)', marginLeft: 6 }}>🔒 locked</span>}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Product type</span><b>{detail.item.productType ?? '—'}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Purchased / source</span>
                    <b>{sourceLabel(detail.item.sourceType ?? undefined)}{detail.item.sourceName ? ` · ${detail.item.sourceName}` : ''}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>EMI</span><b>{detail.item.emi ?? '—'}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Quantity</span><b>{detail.item.quantity}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0' }}><span>Description</span><b>{detail.item.description ?? '—'}</b></div>
                  <div className="pf-row" style={{ padding: '8px 0', border: 'none' }}><span>Added</span><b>{new Date(detail.item.createdAt).toLocaleString()}</b></div>
                </div>
              </>
            )}

            {detail && editing && edit && (
              <form onSubmit={saveEdit}>
                <div style={modalHeadStyle}>
                  <h2 style={{ fontSize: 18, fontWeight: 700 }}>Edit {detail.item.name}</h2>
                  <button type="button" style={modalCloseStyle} onClick={closeDetail} aria-label="Close">✕</button>
                </div>
                <div className="grid-2" style={{ padding: '16px 22px 4px' }}>
                  <div className="f-input"><label>Item name *</label>
                    <input required value={edit.name} onChange={e => setE('name', e.target.value)} /></div>
                  <div className="f-input"><label>Category</label>
                    <input value={edit.category} onChange={e => setE('category', e.target.value)} /></div>
                  <div className="f-input"><label>Brand</label>
                    <input value={edit.brand} onChange={e => setE('brand', e.target.value)} /></div>
                  <div className="f-input"><label>Model no</label>
                    <input value={edit.modelNo} onChange={e => setE('modelNo', e.target.value)} /></div>
                  <div className="f-input"><label>Serial</label>
                    <input className="mono" value={edit.serial} onChange={e => setE('serial', e.target.value)} /></div>
                  <div className="f-input"><label>Quantity</label>
                    <input type="number" min={1} value={edit.quantity} onChange={e => setE('quantity', Number(e.target.value))} /></div>
                  <div className="f-input"><label>Warranty years</label>
                    <input type="number" min={0} value={edit.warrantyYears} onChange={e => setE('warrantyYears', Number(e.target.value))} /></div>
                  <div className="f-input"><label>Warranty months</label>
                    <input type="number" min={0} max={11} value={edit.warrantyMonths} onChange={e => setE('warrantyMonths', Number(e.target.value))} /></div>
                  <div className="f-input"><label>Product type</label>
                    <select value={edit.productType} onChange={e => setE('productType', e.target.value)}>
                      <option>New</option><option>Returned</option>
                    </select></div>
                  <div className="f-input"><label>Source (from supplier / customer / 3rd party)</label>
                    <select value={edit.sourceType} onChange={e => setE('sourceType', e.target.value)}>
                      <option value="SUPPLIER">Supplier</option>
                      <option value="CUSTOMER">Customer</option>
                      <option value="THIRD_PARTY">3rd party</option>
                    </select></div>
                  <div className="f-input"><label>Source name</label>
                    <input value={edit.sourceName} onChange={e => setE('sourceName', e.target.value)} placeholder="Customer or 3rd party name" /></div>
                  <div className="f-input"><label>EMI</label>
                    <input value={edit.emi} onChange={e => setE('emi', e.target.value)} /></div>
                  <div className="f-input"><label>Invoice</label>
                    <input className="mono" value={edit.invoice} disabled={edit.lockInvoice}
                           onChange={e => setE('invoice', e.target.value)} /></div>
                  <div className="f-input" style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 18 }}>
                    <input id="lock-edit" type="checkbox" style={{ width: 'auto' }} checked={edit.lockInvoice}
                           onChange={e => setE('lockInvoice', e.target.checked)} />
                    <label htmlFor="lock-edit" style={{ margin: 0 }}>Lock invoice section</label>
                  </div>
                  <div className="f-input full"><label>Description</label>
                    <textarea rows={2} value={edit.description} onChange={e => setE('description', e.target.value)} /></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '16px 22px 22px' }}>
                  <button type="button" className="btn btn-ghost" onClick={cancelEdit}>Cancel</button>
                  <button className="btn btn-primary">Save changes</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
