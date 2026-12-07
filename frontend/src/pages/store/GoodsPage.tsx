<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
=======
import { FormEvent, useEffect, useRef, useState } from 'react';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import { get, post } from '../../api/client';
import { Item, Warehouse, StockTransaction } from '../../api/invTypes';
import { day } from '../../api/storeTypes';
import { DeliveryAdvice } from '../../api/storeTypes';
<<<<<<< HEAD
import { SubCard, Field, Pill } from '../procrument/ui';
import { exportCsv, csvDateTime } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
=======
import { SecHead, SubCard, Field, Pill } from '../procrument/ui';
import { IcClose } from '../../components/icons';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

const TXN_PILL: Record<string, string> = {
  IN: 'pill-green', OPENING: 'pill-green', TRANSFER_IN: 'pill-green',
  OUT: 'pill-red', TRANSFER_OUT: 'pill-amber', ADJUSTMENT: 'pill-blue',
};

type OutLine = { itemId: number; itemCode?: string; name: string; quantity: number };

<<<<<<< HEAD
const TXN_TYPES = ['IN', 'OUT', 'ADJUSTMENT', 'OPENING', 'TRANSFER_IN', 'TRANSFER_OUT'];
const txnLabel = (t: string) => { const s = t.replace(/_/g, ' ').toLowerCase(); return s[0].toUpperCase() + s.slice(1); };
/** Units that left the store show as negative whatever sign the row was stored with. */
const signed = (t: StockTransaction) =>
  (t.txnType === 'OUT' || t.txnType === 'TRANSFER_OUT') ? -Math.abs(t.quantity) : t.quantity;
const localDay = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export default function GoodsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [txns, setTxns] = useState<StockTransaction[]>([]);
  const [mode, setMode] = useState<'IN' | 'OUT' | 'ADJUSTMENT'>('IN');
  const [f, setF] = useState<Record<string, any>>({ quantity: 1 });
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

<<<<<<< HEAD
  // --- movement list: search, filters, export ---
  const [q, setQ] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [typeF, setTypeF] = useState('');
  const [whF, setWhF] = useState('');
  const [byF, setByF] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [limit, setLimit] = useState(50);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  // --- Issue mode: type-to-search item picker + multi-item list ---
  const [outLines, setOutLines] = useState<OutLine[]>([]);
  const [itemQuery, setItemQuery] = useState('');
  const [pickedItem, setPickedItem] = useState<Item | null>(null);
  const [pendingQty, setPendingQty] = useState<number | ''>(1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = () => {
    get<Item[]>('/api/inv/items').then(setItems).catch(e => setError(e.message));
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
    get<StockTransaction[]>('/api/inv/transactions').then(setTxns).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  const suggestions = (() => {
    const q = itemQuery.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter(it => it.name?.toLowerCase().includes(q) || it.itemCode?.toLowerCase().includes(q))
      .slice(0, 8);
  })();

  const pickItem = (it: Item) => {
    setPickedItem(it);
    setItemQuery(it.itemCode ? `${it.itemCode} · ${it.name}` : it.name);
    setShowSuggestions(false);
  };

  const addOutLine = () => {
    if (!pickedItem) { setError('Type a product name and pick it from the suggestions.'); return; }
    const qty = Number(pendingQty);
    if (!qty || qty <= 0) { setError('Enter a quantity greater than 0 for the item.'); return; }
    setError('');
    setOutLines(ls => {
      const existing = ls.findIndex(l => l.itemId === pickedItem.id);
      if (existing >= 0) {
        const copy = [...ls];
        copy[existing] = { ...copy[existing], quantity: copy[existing].quantity + qty };
        return copy;
      }
      return [...ls, { itemId: pickedItem.id, itemCode: pickedItem.itemCode ?? undefined, name: pickedItem.name, quantity: qty }];
    });
    setPickedItem(null); setItemQuery(''); setPendingQty(1);
  };

  const removeOutLine = (itemId: number) => setOutLines(ls => ls.filter(l => l.itemId !== itemId));

  // Builds & posts a single Delivery Advice covering every issued line
  const createDeliveryAdviceForOut = async (lines: OutLine[], warehouse: Warehouse | undefined) => {
    const payload = {
      deliveryDate: new Date().toISOString().slice(0, 10),
      customerName: f.customerName || 'Walk-in / Unspecified',
      address: f.address || '',
      contactNo: f.contactNo || '',
      reference: f.reference || '',
      vehicleNo: f.vehicleNo || '',
      driverName: f.driverName || '',
      preparedBy: f.preparedBy || '',
      warehouseId: warehouse?.id ?? null,
      status: 'ISSUED',
      remarks: f.remarks || '',
      lines: lines.map(l => ({
        itemCode: l.itemCode ?? '',
        description: l.name,
        serialNo: '',
        quantity: l.quantity,
        warranty: '',
        remarks: '',
      })),
    };
    return post<DeliveryAdvice>('/api/store/advices', payload);
  };

  const submitOut = async () => {
    if (!f.warehouseId) { setError('Warehouse is required.'); return; }
    if (outLines.length === 0) { setError('Add at least one item to issue.'); return; }
    if (!f.customerName?.trim()) { setError('Customer / recipient is required for goods issue.'); return; }
    try {
      for (const line of outLines) {
        await post('/api/inv/transactions', {
          itemId: line.itemId, warehouseId: Number(f.warehouseId), txnType: 'OUT',
          quantity: line.quantity, reference: f.reference || '', remarks: f.remarks || '',
          serials: null, warrantyStartDate: null, warrantyEndDate: null,
        });
      }
      let adviceMsg = '';
      try {
        const warehouse = warehouses.find(w => w.id === Number(f.warehouseId));
        const advice = await createDeliveryAdviceForOut(outLines, warehouse);
        adviceMsg = ` Delivery advice ${advice.adviceNo} created with ${outLines.length} item${outLines.length > 1 ? 's' : ''}.`;
      } catch (advErr) {
        adviceMsg = ' (Warning: stock was issued but the delivery advice could not be created automatically — please add one manually.)';
      }
      setNotice(`Goods issued.${adviceMsg}`);
      setOutLines([]); setPickedItem(null); setItemQuery(''); setPendingQty(1);
      setF({ quantity: 1 }); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');

    if (mode === 'OUT') { await submitOut(); return; }

    if (!f.itemId || !f.warehouseId) { setError('Item and warehouse are required.'); return; }
    if (!f.quantity || Number(f.quantity) === 0) { setError('Quantity is required.'); return; }
    try {
      await post('/api/inv/transactions', {
        itemId: Number(f.itemId), warehouseId: Number(f.warehouseId), txnType: mode,
        quantity: Number(f.quantity), reference: f.reference || '', remarks: f.remarks || '',
        serials: null, warrantyStartDate: f.warrantyStartDate || null, warrantyEndDate: f.warrantyEndDate || null,
      });
      setNotice(mode === 'IN' ? 'Goods received.' : 'Adjustment recorded.');
      setF({ quantity: 1 }); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

<<<<<<< HEAD
  /* ---------------- movement list ---------------- */
  const people = useMemo(
    () => [...new Set(txns.map(t => t.performedBy?.trim()).filter((v): v is string => !!v))].sort(),
    [txns],
  );

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return txns.filter(t => {
      if (typeF && t.txnType !== typeF) return false;
      if (whF && String(t.warehouse?.id ?? '') !== whF) return false;
      if (byF && (t.performedBy ?? '').trim() !== byF) return false;
      const d = t.createdAt ? localDay(t.createdAt) : '';
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      return !n || [t.txnNo, t.item?.name, t.item?.itemCode, t.warehouse?.warehouseName, t.reference, t.remarks, t.performedBy]
        .some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [txns, q, typeF, whF, byF, fromDate, toDate]);

  const activeFilters = [typeF, whF, byF, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => { setTypeF(''); setWhF(''); setByF(''); setFromDate(''); setToDate(''); };

  const figures = useMemo(() => {
    const today = localDay(new Date().toISOString());
    let inToday = 0, outToday = 0, adjToday = 0, moved = 0;
    for (const t of txns) {
      if (!t.createdAt || localDay(t.createdAt) !== today) continue;
      moved++;
      const v = signed(t);
      if (t.txnType === 'ADJUSTMENT') adjToday++;
      else if (v > 0) inToday += v;
      else outToday += -v;
    }
    let inShown = 0, outShown = 0;
    for (const t of shown) { const v = signed(t); if (t.txnType === 'ADJUSTMENT') continue; if (v > 0) inShown += v; else outShown += -v; }
    return { inToday, outToday, adjToday, moved, inShown, outShown };
  }, [txns, shown]);

  const doExport = () => {
    const cols: CsvColumn<StockTransaction>[] = [
      { header: 'Txn No', value: t => t.txnNo },
      { header: 'Date', value: t => csvDateTime(t.createdAt) },
      { header: 'Type', value: t => txnLabel(t.txnType) },
      { header: 'Item Code', value: t => t.item?.itemCode },
      { header: 'Item', value: t => t.item?.name },
      { header: 'Warehouse', value: t => t.warehouse?.warehouseName },
      { header: 'Quantity', value: t => signed(t) },
      { header: 'Balance After', value: t => t.balanceAfter },
      { header: 'Reference', value: t => t.reference },
      { header: 'Remarks', value: t => t.remarks },
      { header: 'By', value: t => t.performedBy },
    ];
    exportCsv('goods-in-out', cols, shown);
  };

  const modeTitle = mode === 'IN' ? 'Goods received' : mode === 'OUT' ? 'Goods issued' : 'Stock adjustment';
  const modeHint = mode === 'IN'
    ? 'Stock arriving into a warehouse — from a supplier, a return or a GRN.'
    : mode === 'OUT'
      ? 'Stock leaving the store. A delivery advice is created for the recipient automatically.'
      : 'Correct a count: a positive quantity adds stock, a negative one removes it.';

  return (
    <>
      <div className="figs figs-4">
        <div className="fig green">
          <div className="k">Received today</div>
          <div className="v">+{figures.inToday.toLocaleString()}</div>
          <div className="s">Units into the store</div>
        </div>
        <div className="fig">
          <div className="k">Issued today</div>
          <div className="v">−{figures.outToday.toLocaleString()}</div>
          <div className="s">Units out of the store</div>
        </div>
        <div className="fig amber">
          <div className="k">Adjustments today</div>
          <div className="v">{figures.adjToday}</div>
          <div className="s">Count corrections</div>
        </div>
        <div className="fig">
          <div className="k">Movements today</div>
          <div className="v">{figures.moved}</div>
          <div className="s">{txns.length.toLocaleString()} on record</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <form className="card gd-form" onSubmit={submit}>
        <div className="card-head">
          <div>
            <h2>Record a movement</h2>
            <p className="q-sub">{modeHint}</p>
          </div>
=======
  return (
    <>
      
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <form className="panel" onSubmit={submit} style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <h2>Record Movement</h2>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <div className="seg-filter">
            <button type="button" className={mode === 'IN' ? 'on' : ''} onClick={() => setMode('IN')}>Receive</button>
            <button type="button" className={mode === 'OUT' ? 'on' : ''} onClick={() => setMode('OUT')}>Issue</button>
            <button type="button" className={mode === 'ADJUSTMENT' ? 'on' : ''} onClick={() => setMode('ADJUSTMENT')}>Adjust</button>
          </div>
        </div>
<<<<<<< HEAD
        <div className="pad">
          <div className="subcards one"><SubCard title={modeTitle}>
=======
        <div className="panel-body">
          <div className="subcards one"><SubCard title={mode === 'IN' ? 'Goods Received' : mode === 'OUT' ? 'Goods Issued' : 'Stock Adjustment'}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <div className="fgrid">
              {mode !== 'OUT' && (
                <Field label="Item" required>
                  <select value={f.itemId ?? ''} onChange={e => set('itemId', e.target.value)}>
                    <option value="">— select item —</option>
                    {items.map(it => <option key={it.id} value={it.id}>{it.itemCode ? it.itemCode + ' · ' : ''}{it.name}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Warehouse" required>
                <select value={f.warehouseId ?? ''} onChange={e => set('warehouseId', e.target.value)}>
                  <option value="">— select warehouse —</option>
                  {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                </select>
              </Field>
              {mode !== 'OUT' && (
                <Field label={mode === 'ADJUSTMENT' ? 'Quantity (+/-)' : 'Quantity'} required>
                  <input type="number" value={f.quantity ?? ''} onChange={e => set('quantity', e.target.value)} />
                </Field>
              )}
              <Field label="Reference"><input value={f.reference ?? ''} onChange={e => set('reference', e.target.value)} placeholder="GRN / invoice / DA no" /></Field>
              {mode === 'IN' && <Field label="Warranty Start"><input type="date" value={f.warrantyStartDate ?? ''} onChange={e => set('warrantyStartDate', e.target.value)} /></Field>}
              {mode === 'IN' && <Field label="Warranty End"><input type="date" value={f.warrantyEndDate ?? ''} onChange={e => set('warrantyEndDate', e.target.value)} /></Field>}
              {mode === 'OUT' && <Field label="Customer / Recipient" required><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} placeholder="Who is this going to?" /></Field>}
              {mode === 'OUT' && <Field label="Contact No"><input value={f.contactNo ?? ''} onChange={e => set('contactNo', e.target.value)} placeholder="Recipient phone number" /></Field>}
              {mode === 'OUT' && <Field label="Address" span={2}><input value={f.address ?? ''} onChange={e => set('address', e.target.value)} placeholder="Delivery address" /></Field>}
              {mode === 'OUT' && <Field label="Vehicle No"><input value={f.vehicleNo ?? ''} onChange={e => set('vehicleNo', e.target.value)} /></Field>}
              {mode === 'OUT' && <Field label="Driver Name"><input value={f.driverName ?? ''} onChange={e => set('driverName', e.target.value)} /></Field>}
              {mode === 'OUT' && <Field label="Prepared By"><input value={f.preparedBy ?? ''} onChange={e => set('preparedBy', e.target.value)} placeholder="Issued by" /></Field>}
              <Field label="Remarks" span={2}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
            </div>

            {mode === 'OUT' && (
<<<<<<< HEAD
              <div className="gd-lines">
                <div className="section-title">Items to issue</div>
                <div className="gd-add">
=======
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>Items</div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                  <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 220 }}>
                    <Field label="Product">
                      <input
                        value={itemQuery}
                        placeholder="Type a product name or code…"
                        onChange={e => { setItemQuery(e.target.value); setPickedItem(null); setShowSuggestions(true); }}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => { blurTimer.current = setTimeout(() => setShowSuggestions(false), 150); }}
                      />
                    </Field>
                    {showSuggestions && itemQuery.trim() && (
<<<<<<< HEAD
                      <div className="gd-suggest">
                        {suggestions.length === 0 && <div className="q-meta" style={{ padding: '8px 10px' }}>No matching products.</div>}
                        {suggestions.map(it => (
                          <button
                            type="button"
                            key={it.id}
                            onMouseDown={() => { if (blurTimer.current) clearTimeout(blurTimer.current); pickItem(it); }}
                          >
                            <b>{it.name}</b>{it.itemCode ? <span> · {it.itemCode}</span> : null}
                          </button>
=======
                      <div className="panel" style={{
                        position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20,
                        marginTop: 2, maxHeight: 220, overflowY: 'auto', padding: 4,
                      }}>
                        {suggestions.length === 0 && (
                          <div className="muted" style={{ padding: '8px 10px', fontSize: 13 }}>No matching products.</div>
                        )}
                        {suggestions.map(it => (
                          <div
                            key={it.id}
                            onMouseDown={() => { if (blurTimer.current) clearTimeout(blurTimer.current); pickItem(it); }}
                            style={{ padding: '8px 10px', cursor: 'pointer', borderRadius: 6, fontSize: 13 }}
                            onMouseEnter={e => (e.currentTarget.style.background = 'var(--hover, #f2f4f7)')}
                            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                          >
                            <b>{it.name}</b>{it.itemCode ? <span className="muted"> · {it.itemCode}</span> : null}
                          </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ width: 110 }}>
                    <Field label="Quantity">
                      <input type="number" min="1" value={pendingQty} onChange={e => setPendingQty(e.target.value === '' ? '' : Number(e.target.value))} />
                    </Field>
                  </div>
<<<<<<< HEAD
                  <button type="button" className="btn btn-ghost" onClick={addOutLine}>Add item</button>
                </div>

                {outLines.length > 0 ? (
                  <div className="q-table" style={{ marginTop: 12 }}>
                    <table className="dtable">
                      <thead><tr><th>Item code</th><th>Product</th><th style={{ textAlign: 'right' }}>Qty</th><th /></tr></thead>
                      <tbody>
                        {outLines.map(l => (
                          <tr key={l.itemId}>
                            <td className="mono">{l.itemCode ?? '—'}</td>
                            <td><b>{l.name}</b></td>
                            <td className="q-amt">{l.quantity}</td>
                            <td><div className="q-acts"><button type="button" className="pd-textbtn danger" onClick={() => removeOutLine(l.itemId)}>Remove</button></div></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="q-meta" style={{ marginTop: 8 }}>No items added yet — search above and click Add item.</div>
                )}
=======
                  <button type="button" className="btn btn-ghost" style={{ marginBottom: 2 }} onClick={addOutLine}>Add Item</button>
                </div>

                {outLines.length > 0 && (
                  <table className="items-table" style={{ marginTop: 12 }}>
                    <thead><tr><th>Item Code</th><th>Product</th><th style={{ width: 80 }}>Qty</th><th style={{ width: 40 }} /></tr></thead>
                    <tbody>
                      {outLines.map(l => (
                        <tr key={l.itemId}>
                          <td>{l.itemCode ?? '—'}</td>
                          <td>{l.name}</td>
                          <td>{l.quantity}</td>
                          <td><button type="button" className="btn btn-danger btn-sm" onClick={() => removeOutLine(l.itemId)} aria-label="Remove"><IcClose width={13} height={13} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {outLines.length === 0 && <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>No items added yet — search above and click Add Item.</div>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              </div>
            )}
          </SubCard></div>
          <div className="form-foot">
<<<<<<< HEAD
            {mode === 'OUT' && outLines.length > 0 && <span className="q-sub" style={{ marginRight: 'auto' }}>{outLines.length} item{outLines.length === 1 ? '' : 's'} · {outLines.reduce((s, l) => s + l.quantity, 0)} units</span>}
            <button className="btn btn-primary">{mode === 'IN' ? 'Receive goods' : mode === 'OUT' ? 'Issue goods' : 'Post adjustment'}</button>
=======
            <button className="btn btn-primary">{mode === 'IN' ? 'Receive Goods' : mode === 'OUT' ? 'Issue Goods' : 'Post Adjustment'}</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </div>
        </div>
      </form>

<<<<<<< HEAD
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Movements</h2>
            <p className="q-sub">
              {shown.length === txns.length ? `${txns.length.toLocaleString()} movements` : `Showing ${shown.length.toLocaleString()} of ${txns.length.toLocaleString()}`}
              {' · '}{figures.inShown.toLocaleString()} in · {figures.outShown.toLocaleString()} out
            </p>
          </div>
          <div className="head-tools">
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search txn, item, warehouse, reference or person" aria-label="Search movements" />
            <button type="button" className="btn btn-export" onClick={doExport} disabled={!shown.length}>Download Excel</button>
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="gf-type">Type</label>
              <select id="gf-type" className="tbar-select" value={typeF} onChange={e => setTypeF(e.target.value)}>
                <option value="">All types</option>
                {TXN_TYPES.map(t => <option key={t} value={t}>{txnLabel(t)}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="gf-wh">Warehouse</label>
              <select id="gf-wh" className="tbar-select" value={whF} onChange={e => setWhF(e.target.value)}>
                <option value="">All warehouses</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="gf-by">Recorded by</label>
              <select id="gf-by" className="tbar-select" value={byF} onChange={e => setByF(e.target.value)}>
                <option value="">Everyone</option>
                {people.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="gf-from">From</label>
              <input id="gf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="gf-to">To</label>
              <input id="gf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Txn</th><th>Type</th><th>Item</th><th>Warehouse</th>
              <th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Balance</th>
              <th>Reference</th><th>By</th><th>Date</th>
            </tr></thead>
            <tbody>
              {shown.slice(0, limit).map(t => {
                const v = signed(t);
                return (
                  <tr key={t.id}>
                    <td><span className="doc">{t.txnNo}</span></td>
                    <td><Pill cls={TXN_PILL[t.txnType] ?? 'pill-blue'}>{txnLabel(t.txnType)}</Pill></td>
                    <td>
                      <b>{t.item?.name ?? '—'}</b>
                      {t.item?.itemCode && <div className="q-meta mono">{t.item.itemCode}</div>}
                    </td>
                    <td>{t.warehouse?.warehouseName ?? '—'}</td>
                    <td className={`q-amt ${v < 0 ? 'neg' : 'pos'}`}>{v > 0 ? '+' : v < 0 ? '−' : ''}{Math.abs(v)}</td>
                    <td className="q-amt">{t.balanceAfter ?? '—'}</td>
                    <td className="q-clip" title={t.remarks ?? undefined}>
                      {t.reference || '—'}
                      {t.remarks && <div className="q-meta">{t.remarks}</div>}
                    </td>
                    <td>{t.performedBy ?? '—'}</td>
                    <td className="q-nowrap">{day(t.createdAt)}</td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr><td colSpan={9} className="empty">
                  {txns.length === 0 ? 'No movements yet.' : 'Nothing matches the current search or filters.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        {shown.length > limit && (
          <div className="gd-more">
            <span className="q-sub">Showing the latest {limit} of {shown.length.toLocaleString()} — Download Excel includes them all</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLimit(l => l + 50)}>Show 50 more</button>
          </div>
        )}
      </div>
    </>
  );
}
=======
      <div className="panel">
        <div className="panel-head"><h2>Recent Movements</h2></div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr><th>Txn No</th><th>Type</th><th>Item</th><th>Warehouse</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Balance</th><th>Ref</th><th>Date</th></tr></thead>
            <tbody>
              {txns.slice(0, 25).map(t => (
                <tr key={t.id}>
                  <td className="doc">{t.txnNo}</td>
                  <td><Pill cls={TXN_PILL[t.txnType] ?? 'pill-blue'}>{t.txnType.replace('_', ' ')}</Pill></td>
                  <td><b>{t.item?.name ?? '—'}</b></td>
                  <td>{t.warehouse?.warehouseName ?? '—'}</td>
                  <td style={{ textAlign: 'right', color: t.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
                  <td style={{ textAlign: 'right' }}>{t.balanceAfter ?? '—'}</td>
                  <td className="muted">{t.reference ?? '—'}</td>
                  <td>{day(t.createdAt)}</td>
                </tr>
              ))}
              {txns.length === 0 && <tr><td colSpan={8} className="empty">No movements yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
