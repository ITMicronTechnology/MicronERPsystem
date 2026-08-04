import { FormEvent, useEffect, useState } from 'react';
import { get, post, put } from '../api/client';
import { Item, ItemDetail, SourceType } from '../api/types';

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

export default function ProductPage() {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [add, setAdd] = useState({ ...EMPTY_ADD });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState<EditForm | null>(null);

  const search = (query: string) =>
    get<Item[]>(`/api/items/search?q=${encodeURIComponent(query)}`)
      .then(setItems).catch(e => setError(e.message));

  useEffect(() => { search(''); }, []);

  const submitSearch = (e: FormEvent) => { e.preventDefault(); setDetail(null); setEditing(false); search(q); };

  const open = (id: number) =>
    get<ItemDetail>(`/api/items/${id}`).then(d => { setDetail(d); setEditing(false); }).catch(e => setError(e.message));

  const saveItem = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      await post('/api/items', {
        ...add,
        supplierId: add.sourceType === 'SUPPLIER' && add.supplierId ? Number(add.supplierId) : null
      });
      setNotice(`Item "${add.name}" added.`);
      setAdd({ ...EMPTY_ADD });
      setShowAdd(false);
      search(q);
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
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
      search(q);
    } catch (err) { setError(err instanceof Error ? err.message : 'Update failed'); }
  };

  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <form onSubmit={submitSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 320 }}>
          <div className="f-input" style={{ flex: 1 }}>
            <label>Product details search bar</label>
            <input value={q} onChange={e => setQ(e.target.value)}
                   placeholder="Search by serial, customer / company name, invoice, brand, model…" />
          </div>
          <button className="btn btn-primary" style={{ height: 38, alignSelf: 'flex-end' }}>Search</button>
        </form>
        <button className="btn btn-ghost" onClick={() => setShowAdd(s => !s)}>
          {showAdd ? 'Close' : '＋ Add product'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showAdd && (
        <form className="card" onSubmit={saveItem}>
          <div className="card-head"><h2>Add products, serials, qty and details</h2></div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>Item name *</label>
              <input required value={add.name} onChange={e => setA('name', e.target.value)} /></div>
            <div className="f-input"><label>Category</label>
              <input value={add.category} onChange={e => setA('category', e.target.value)} /></div>
            <div className="f-input"><label>Brand</label>
              <input value={add.brand} onChange={e => setA('brand', e.target.value)} /></div>
            <div className="f-input"><label>Model no</label>
              <input value={add.modelNo} onChange={e => setA('modelNo', e.target.value)} /></div>
            <div className="f-input"><label>Serial</label>
              <input className="mono" value={add.serial} onChange={e => setA('serial', e.target.value)} /></div>
            <div className="f-input"><label>Quantity</label>
              <input type="number" min={1} value={add.quantity} onChange={e => setA('quantity', Number(e.target.value))} /></div>
            <div className="f-input"><label>Warranty years</label>
              <input type="number" min={0} value={add.warrantyYears} onChange={e => setA('warrantyYears', Number(e.target.value))} /></div>
            <div className="f-input"><label>Warranty months</label>
              <input type="number" min={0} max={11} value={add.warrantyMonths} onChange={e => setA('warrantyMonths', Number(e.target.value))} /></div>
            <div className="f-input"><label>Product type</label>
              <select value={add.productType} onChange={e => setA('productType', e.target.value)}>
                <option>New</option><option>Returned</option>
              </select></div>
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
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">Save item</button>
          </div>
        </form>
      )}

      <div className="two-col" style={{ gridTemplateColumns: detail ? '1fr 420px' : '1fr' }}>
        <div className="card">
          <div className="card-head"><h2>Items</h2><span className="chip">{items.length} results</span></div>
          <table>
            <thead><tr><th>Item</th><th>Serial</th><th>Invoice</th><th>Warranty</th><th>Type</th><th>Source</th></tr></thead>
            <tbody>
              {items.map(i => (
                <tr key={i.id} className={detail?.item.id === i.id ? 'sel' : ''}
                    onClick={() => open(i.id)} style={{ cursor: 'pointer' }}>
                  <td><b>{i.name}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{i.brand} · {i.category}</span></td>
                  <td className="mono">{i.serial ?? '—'}</td>
                  <td className="mono">{i.invoice ?? '—'}{i.invoiceLocked ? ' 🔒' : ''}</td>
                  <td>{i.warrantyYears ?? 0}y {i.warrantyMonths ?? 0}m</td>
                  <td><span className="chip">{i.productType ?? '—'}</span></td>
                  <td>{i.sourceType === 'SUPPLIER' ? 'Supplier' : i.sourceType === 'CUSTOMER' ? 'Customer' : i.sourceType === 'THIRD_PARTY' ? '3rd party' : '—'}</td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>No items found.</td></tr>}
            </tbody>
          </table>
        </div>

        {detail && !editing && (
          <div className="card">
            <div className="card-head"><h2>{detail.item.name}</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-ghost" style={{ padding: '5px 10px' }} onClick={startEdit}>Edit</button>
                <button className="btn btn-ghost" style={{ padding: '5px 10px' }} onClick={() => setDetail(null)}>✕</button>
              </div>
            </div>
            <div className="pf-row"><span>Warranty details</span><b>{detail.warrantySummary}</b></div>
            <div className="pf-row"><span>Serial</span><b className="mono">{detail.item.serial ?? '—'}</b></div>
            <div className="pf-row"><span>Model</span><b className="mono">{detail.item.modelNo ?? '—'}</b></div>
            <div className="pf-row"><span>Invoice</span><b className="mono">{detail.item.invoice ?? '—'} {detail.item.invoiceLocked && '🔒 locked'}</b></div>
            <div className="pf-row"><span>Purchased / source</span>
              <b>{detail.item.sourceType === 'SUPPLIER' ? 'From supplier' : detail.item.sourceType === 'CUSTOMER' ? 'From customer' : detail.item.sourceType === 'THIRD_PARTY' ? 'From 3rd party' : '—'}
                 {detail.item.sourceName ? ` · ${detail.item.sourceName}` : ''}</b></div>
            <div className="pf-row"><span>Quantity</span><b>{detail.item.quantity}</b></div>
            <div className="pf-row"><span>Added</span><b>{new Date(detail.item.createdAt).toLocaleString()}</b></div>

            <div className="section-title">Repair history (completed jobs)</div>
            <div className="pad">
              {detail.repairHistory.length === 0 &&
                <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>No completed repairs for this item.</div>}
              {detail.repairHistory.map(h => (
                <div key={h.jobNo} style={{ borderBottom: '1px solid #F0F2F5', padding: '10px 0', fontSize: 12.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="mono" style={{ color: 'var(--accent-dark)' }}>{h.jobNo}</span>
                    <span style={{ color: 'var(--muted)' }}>{h.completedAt ? new Date(h.completedAt).toLocaleDateString() : ''}</span>
                  </div>
                  <div style={{ margin: '4px 0' }}>{h.problemFound ?? h.reportedIssue}</div>
                  <div style={{ color: 'var(--muted)' }}>Completed by officer: <b style={{ color: 'var(--text)' }}>{h.completedByOfficer ?? '—'}</b></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {detail && editing && edit && (
          <form className="card" onSubmit={saveEdit}>
            <div className="card-head"><h2>Edit {detail.item.name}</h2>
              <button type="button" className="btn btn-ghost" style={{ padding: '5px 10px' }} onClick={cancelEdit}>Cancel</button>
            </div>
            <div className="grid-2" style={{ padding: '0 20px 16px' }}>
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
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '0 20px 20px' }}>
              <button type="button" className="btn btn-ghost" onClick={cancelEdit}>Cancel</button>
              <button className="btn btn-primary">Save changes</button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}