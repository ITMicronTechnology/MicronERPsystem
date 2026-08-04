import { FormEvent, useEffect, useState } from 'react';
import { get, post } from '../../api/client';
import { Item, Warehouse, StockTransaction } from '../../api/invTypes';
import { day } from '../../api/storeTypes';
import { DeliveryAdvice } from '../../api/storeTypes';
import { SecHead, SubCard, Field, Pill } from '../commercial/ui';

const TXN_PILL: Record<string, string> = {
  IN: 'pill-green', OPENING: 'pill-green', TRANSFER_IN: 'pill-green',
  OUT: 'pill-red', TRANSFER_OUT: 'pill-amber', ADJUSTMENT: 'pill-blue',
};

export default function GoodsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [txns, setTxns] = useState<StockTransaction[]>([]);
  const [mode, setMode] = useState<'IN' | 'OUT' | 'ADJUSTMENT'>('IN');
  const [f, setF] = useState<Record<string, any>>({ quantity: 1 });
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  const load = () => {
    get<Item[]>('/api/inv/items').then(setItems).catch(e => setError(e.message));
    get<Warehouse[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
    get<StockTransaction[]>('/api/inv/transactions').then(setTxns).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));

  // Builds & posts a Delivery Advice from a goods-out transaction
  const createDeliveryAdviceForOut = async (item: Item | undefined, warehouse: Warehouse | undefined) => {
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
      lines: [{
        itemCode: item?.itemCode ?? '',
        description: item?.name ?? '',
        serialNo: '',
        quantity: Number(f.quantity),
        warranty: '',
        remarks: '',
      }],
    };
    return post<DeliveryAdvice>('/api/store/advices', payload);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!f.itemId || !f.warehouseId) { setError('Item and warehouse are required.'); return; }
    if (!f.quantity || Number(f.quantity) === 0) { setError('Quantity is required.'); return; }
    try {
      await post('/api/inv/transactions', {
        itemId: Number(f.itemId), warehouseId: Number(f.warehouseId), txnType: mode,
        quantity: Number(f.quantity), reference: f.reference || '', remarks: f.remarks || '',
        serials: null, warrantyStartDate: f.warrantyStartDate || null, warrantyEndDate: f.warrantyEndDate || null,
      });

      let adviceMsg = '';
      if (mode === 'OUT') {
        try {
          const item = items.find(it => it.id === Number(f.itemId));
          const warehouse = warehouses.find(w => w.id === Number(f.warehouseId));
          const advice = await createDeliveryAdviceForOut(item, warehouse);
          adviceMsg = ` Delivery advice ${advice.adviceNo} created.`;
        } catch (advErr) {
          adviceMsg = ' (Warning: stock was issued but the delivery advice could not be created automatically — please add one manually.)';
        }
      }

      setNotice(`${mode === 'IN' ? 'Goods received' : mode === 'OUT' ? 'Goods issued' : 'Adjustment recorded'}.${adviceMsg}`);
      setF({ quantity: 1 }); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); }
  };

  return (
    <>
      <SecHead title="Goods In / Out" />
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
              <Field label="Item" required>
                <select value={f.itemId ?? ''} onChange={e => set('itemId', e.target.value)}>
                  <option value="">— select item —</option>
                  {items.map(it => <option key={it.id} value={it.id}>{it.itemCode ? it.itemCode + ' · ' : ''}{it.name}</option>)}
                </select>
              </Field>
              <Field label="Warehouse" required>
                <select value={f.warehouseId ?? ''} onChange={e => set('warehouseId', e.target.value)}>
                  <option value="">— select warehouse —</option>
                  {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                </select>
              </Field>
              <Field label={mode === 'ADJUSTMENT' ? 'Quantity (+/-)' : 'Quantity'} required>
                <input type="number" value={f.quantity ?? ''} onChange={e => set('quantity', e.target.value)} />
              </Field>
              <Field label="Reference"><input value={f.reference ?? ''} onChange={e => set('reference', e.target.value)} placeholder="GRN / invoice / DA no" /></Field>
              {mode === 'IN' && <Field label="Warranty Start"><input type="date" value={f.warrantyStartDate ?? ''} onChange={e => set('warrantyStartDate', e.target.value)} /></Field>}
              {mode === 'IN' && <Field label="Warranty End"><input type="date" value={f.warrantyEndDate ?? ''} onChange={e => set('warrantyEndDate', e.target.value)} /></Field>}
              {mode === 'OUT' && <Field label="Customer / Recipient" required><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} placeholder="Who is this going to?" /></Field>}
              {mode === 'OUT' && <Field label="Vehicle No"><input value={f.vehicleNo ?? ''} onChange={e => set('vehicleNo', e.target.value)} /></Field>}
              {mode === 'OUT' && <Field label="Driver Name"><input value={f.driverName ?? ''} onChange={e => set('driverName', e.target.value)} /></Field>}
              <Field label="Remarks" span={2}><input value={f.remarks ?? ''} onChange={e => set('remarks', e.target.value)} /></Field>
            </div>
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