import { FormEvent, useEffect, useRef, useState } from 'react';
import { get, post } from '../../api/client';
import { Item, Warehouse, StockTransaction } from '../../api/invTypes';
import { day } from '../../api/storeTypes';
import { DeliveryAdvice } from '../../api/storeTypes';
import { SecHead, SubCard, Field, Pill } from '../procrument/ui';
import { IcClose } from '../../components/icons';

const TXN_PILL: Record<string, string> = {
  IN: 'pill-green', OPENING: 'pill-green', TRANSFER_IN: 'pill-green',
  OUT: 'pill-red', TRANSFER_OUT: 'pill-amber', ADJUSTMENT: 'pill-blue',
};

type OutLine = { itemId: number; itemCode?: string; name: string; quantity: number };

export default function GoodsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [txns, setTxns] = useState<StockTransaction[]>([]);
  const [mode, setMode] = useState<'IN' | 'OUT' | 'ADJUSTMENT'>('IN');
  const [f, setF] = useState<Record<string, any>>({ quantity: 1 });
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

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

  return (
    <>
      
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <form className="panel" onSubmit={submit} style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <h2>Record Movement</h2>
          <div className="seg-filter">
            <button type="button" className={mode === 'IN' ? 'on' : ''} onClick={() => setMode('IN')}>Receive</button>
            <button type="button" className={mode === 'OUT' ? 'on' : ''} onClick={() => setMode('OUT')}>Issue</button>
            <button type="button" className={mode === 'ADJUSTMENT' ? 'on' : ''} onClick={() => setMode('ADJUSTMENT')}>Adjust</button>
          </div>
        </div>
        <div className="panel-body">
          <div className="subcards one"><SubCard title={mode === 'IN' ? 'Goods Received' : mode === 'OUT' ? 'Goods Issued' : 'Stock Adjustment'}>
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
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>Items</div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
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
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ width: 110 }}>
                    <Field label="Quantity">
                      <input type="number" min="1" value={pendingQty} onChange={e => setPendingQty(e.target.value === '' ? '' : Number(e.target.value))} />
                    </Field>
                  </div>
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
              </div>
            )}
          </SubCard></div>
          <div className="form-foot">
            <button className="btn btn-primary">{mode === 'IN' ? 'Receive Goods' : mode === 'OUT' ? 'Issue Goods' : 'Post Adjustment'}</button>
          </div>
        </div>
      </form>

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