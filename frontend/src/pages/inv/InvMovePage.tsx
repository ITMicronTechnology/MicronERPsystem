import { FormEvent, useEffect, useState } from 'react';
import { get, post } from '../../api/client';
import { Item, Warehouse, SerialEntry, nn } from '../../api/invTypes';

type Mode = 'IN' | 'OUT' | 'ADJUSTMENT' | 'TRANSFER';

export default function InvMovePage() {
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [mode, setMode] = useState<Mode>('IN');
  const [itemId, setItemId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [toWarehouseId, setToWarehouseId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [serials, setSerials] = useState<SerialEntry[]>([]);
  const [warrantyStart, setWarrantyStart] = useState('');
  const [warrantyEnd, setWarrantyEnd] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    get<Item[]>('/api/inv/items').then(setItems).catch(e => setError(e.message));
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  }, []);

  const reset = () => {
    setItemId(''); setWarehouseId(''); setToWarehouseId(''); setQuantity('');
    setReference(''); setRemarks(''); setSerials([]); setWarrantyStart(''); setWarrantyEnd('');
  };

  const setSerial = (i: number, k: keyof SerialEntry, v: string) =>
    setSerials(s => s.map((e, idx) => idx === i ? { ...e, [k]: v } : e));
  const addSerial = () => setSerials(s => [...s, { serialNo: '', imei: '' }]);
  const removeSerial = (i: number) => setSerials(s => s.filter((_, idx) => idx !== i));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      if (mode === 'TRANSFER') {
        await post('/api/inv/transfer', {
          itemId: Number(itemId), fromWarehouseId: Number(warehouseId),
          toWarehouseId: Number(toWarehouseId), quantity: Number(quantity),
          remarks, serialNos: serials.filter(s => s.serialNo.trim()).map(s => s.serialNo.trim())
        });
        setNotice('Transfer completed.');
      } else {
        const cleanSerials = serials.filter(s => s.serialNo.trim());
        await post('/api/inv/transactions', {
          itemId: Number(itemId), warehouseId: Number(warehouseId),
          txnType: mode, quantity: Number(quantity), reference, remarks,
          serials: cleanSerials.length ? cleanSerials : null,
          warrantyStartDate: nn(warrantyStart), warrantyEndDate: nn(warrantyEnd)
        });
        setNotice(`Stock ${mode === 'IN' ? 'received' : mode === 'OUT' ? 'issued' : 'adjusted'} — ${quantity} unit(s).`);
      }
      reset();
    } catch (err) { setError(err instanceof Error ? err.message : 'Movement failed'); }
  };

  const showSerials = mode === 'IN' || mode === 'OUT' || mode === 'TRANSFER';

  return (
    <>
      <div className="toolbar">
        <div className="seg" style={{ flexWrap: 'wrap' }}>
          {(['IN', 'OUT', 'ADJUSTMENT', 'TRANSFER'] as Mode[]).map(m => (
            <button key={m} type="button" className={mode === m ? 'on-yes' : ''}
                    onClick={() => { setMode(m); setError(''); setNotice(''); }}>
              {m === 'IN' ? 'Goods In' : m === 'OUT' ? 'Goods Out' : m === 'ADJUSTMENT' ? 'Adjustment' : 'Transfer'}
            </button>
          ))}
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <form className="card" onSubmit={submit}>
        <div className="card-head">
          <h2>{mode === 'IN' ? 'Goods In — receive stock' : mode === 'OUT' ? 'Goods Out — issue stock'
               : mode === 'ADJUSTMENT' ? 'Stock adjustment' : 'Warehouse transfer'}</h2>
        </div>
        <div className="grid-2" style={{ padding: '0 20px 16px' }}>
          <div className="f-input"><label>Item *</label>
            <select required value={itemId} onChange={e => setItemId(e.target.value)}>
              <option value="">— select item —</option>
              {items.map(i => <option key={i.id} value={i.id}>{i.itemCode} · {i.name}</option>)}
            </select></div>
          <div className="f-input"><label>{mode === 'TRANSFER' ? 'From warehouse *' : 'Warehouse *'}</label>
            <select required value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
              <option value="">— select warehouse —</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
            </select></div>
          {mode === 'TRANSFER' && (
            <div className="f-input"><label>To warehouse *</label>
              <select required value={toWarehouseId} onChange={e => setToWarehouseId(e.target.value)}>
                <option value="">— select warehouse —</option>
                {warehouses.filter(w => String(w.id) !== warehouseId).map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select></div>
          )}
          <div className="f-input"><label>Quantity * {mode === 'ADJUSTMENT' && <span style={{ color: 'var(--muted)' }}>(use −5 to reduce)</span>}</label>
            <input required type="number" value={quantity} onChange={e => setQuantity(e.target.value)} /></div>
          {mode !== 'TRANSFER' && (
            <div className="f-input"><label>Reference</label>
              <input value={reference} onChange={e => setReference(e.target.value)} placeholder="GRN no, invoice, count sheet…" /></div>
          )}
          <div className="f-input full"><label>Remarks</label>
            <input value={remarks} onChange={e => setRemarks(e.target.value)} /></div>
          {mode === 'IN' && (
            <>
              <div className="f-input"><label>Warranty start (for serials)</label>
                <input type="date" value={warrantyStart} onChange={e => setWarrantyStart(e.target.value)} /></div>
              <div className="f-input"><label>Warranty end (for serials)</label>
                <input type="date" value={warrantyEnd} onChange={e => setWarrantyEnd(e.target.value)} /></div>
            </>
          )}
        </div>

        {showSerials && (
          <div className="form-section" style={{ padding: '0 20px 12px' }}>
            <div className="form-section-title" style={{ marginBottom: 10 }}>
              Serial numbers {mode === 'IN' ? '(register received units)' : mode === 'OUT' ? '(units leaving stock)' : '(units to move)'} — optional
            </div>
            {serials.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                <input placeholder="Serial no" value={s.serialNo} onChange={e => setSerial(i, 'serialNo', e.target.value)}
                       style={{ flex: '1 1 160px', padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 6 }} />
                {mode === 'IN' && <input placeholder="IMEI (optional)" value={s.imei} onChange={e => setSerial(i, 'imei', e.target.value)}
                       style={{ flex: '1 1 140px', padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 6 }} />}
                <button type="button" className="btn btn-danger" style={{ padding: '6px 10px' }} onClick={() => removeSerial(i)}>✕</button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost" onClick={addSerial}>＋ Add serial</button>
            {(mode === 'OUT' || mode === 'TRANSFER') && serials.length > 0 &&
              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 6 }}>These serials must currently be in stock in the source warehouse.</div>}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
          <button className="btn btn-primary">
            {mode === 'IN' ? 'Receive stock' : mode === 'OUT' ? 'Issue stock' : mode === 'ADJUSTMENT' ? 'Post adjustment' : 'Transfer stock'}
          </button>
        </div>
      </form>
    </>
  );
}
