import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get, post } from '../../api/client';
import {
  Item,
  ItemUpsertRequest,
  StockTxnRequest,
  ITEM_CATEGORIES,
  ItemCategory,
  STICKER_SIZE_PRESETS,
  StickerData,
  formatOfficeSerial,
  barcodeSvgMarkup,
  printStickers,
  WarehouseOption,
} from './StockPage';
<<<<<<< HEAD
=======
import './AddStockPage.css';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07



interface SerialRow {
  value: string;
  scanned: boolean;
  officeSerialNo: string;
}

const MAX_UNITS = 200;
const DRAFT_KEY = 'addStockDraft';

function emptyRow(): SerialRow {
  return { value: '', scanned: false, officeSerialNo: '' };
}

// --- office serial / barcode generation -----------------------------------

function twoCharCode(input: string): string {
  const cleaned = (input || '').toString().trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return 'XX';
  return cleaned.padEnd(2, 'X').slice(0, 2);
}

function buildOfficeSerial(params: {
  category: string;
  brand: string;
  model: string;
  status: string;
  supplier: string;
  seq: number;
}): string {
  const { category, brand, model, status, supplier, seq } = params;
  // 2-digit slot only, so sequence numbers wrap 1..99, then repeat.
  const wrapped = ((Math.max(1, Math.floor(seq)) - 1) % 99) + 1;
  const seqStr = String(wrapped).padStart(2, '0');
  return (
    twoCharCode(category) +
    twoCharCode(brand) +
    twoCharCode(model) +
    twoCharCode(status) +
    twoCharCode(supplier) +
    seqStr
  );
}

function BarcodeSvg({ value }: { value: string }) {
  const markup = useMemo(() => barcodeSvgMarkup(value), [value]);
  if (!value) return <span className="as-muted">No office serial yet</span>;
  if (!markup) return <span className="as-error">Cannot encode</span>;
  return <div className="as-barcode-svg" dangerouslySetInnerHTML={{ __html: markup }} />;
}

export default function AddStockPage({ onBack }: { onBack?: () => void }) {
  const navigate = useNavigate();
  const goBack = onBack ?? (() => navigate('/store/stock'));

  // --- item / purchase / warehouse summary --------------------------------
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ItemCategory | ''>('');
  const [brand, setBrand] = useState('');
  const [modelNo, setModelNo] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [warrantyYears, setWarrantyYears] = useState<number | null>(null);
  const [warrantyMonths, setWarrantyMonths] = useState<number | null>(null);

  const [supplier, setSupplier] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [purchaseCost, setPurchaseCost] = useState<number | null>(null);

  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [warehouseId, setWarehouseId] = useState<number>(0);
  const [location, setLocation] = useState('');
  const [receivedBy, setReceivedBy] = useState('');

  useEffect(() => {
    get<WarehouseOption[]>('/api/inv/warehouses')
      .then((list) => {
        setWarehouses(list);
        setWarehouseId((id) => id || list[0]?.id || 0);
      })
      .catch(() => {});
  }, []);

  // --- stock information ----------------------------------------------------
  const [quantity, setQuantity] = useState(1);
  const [tracked, setTracked] = useState(true);
  const [rows, setRows] = useState<SerialRow[]>([emptyRow()]);
  const [bulkScanMode, setBulkScanMode] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // --- draft (save / restore) ----------------------------------------------
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const draftLoadedRef = useRef(false);

  // Restore a saved draft once, on mount, before anything else touches
  // localStorage.
  useEffect(() => {
    if (draftLoadedRef.current) return;
    draftLoadedRef.current = true;
    const raw = window.localStorage?.getItem(DRAFT_KEY);
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      setName(d.name ?? '');
      setCategory(d.category ?? '');
      setBrand(d.brand ?? '');
      setModelNo(d.modelNo ?? '');
      setStatus(d.status ?? 'Active');
      setWarrantyYears(d.warrantyYears ?? null);
      setWarrantyMonths(d.warrantyMonths ?? null);
      setSupplier(d.supplier ?? '');
      setInvoiceNo(d.invoiceNo ?? '');
      setPurchaseDate(d.purchaseDate ?? new Date().toISOString().slice(0, 10));
      setPurchaseCost(d.purchaseCost ?? null);
      setLocation(d.location ?? '');
      setReceivedBy(d.receivedBy ?? '');
      if (d.warehouseId) setWarehouseId(d.warehouseId);
      if (typeof d.tracked === 'boolean') setTracked(d.tracked);
      if (d.sizeKey) setSizeKey(d.sizeKey);
      if (Array.isArray(d.rows) && d.rows.length) {
        setRows(d.rows);
        setQuantity(d.quantity ?? d.rows.length);
      } else if (d.quantity) {
        setQuantity(d.quantity);
      }
    } catch {
      // Corrupt/old draft shape — ignore rather than crash the page.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-clear the "Draft saved" confirmation after a couple of seconds.
  useEffect(() => {
    if (!draftSavedAt) return;
    const t = setTimeout(() => setDraftSavedAt(null), 2500);
    return () => clearTimeout(t);
  }, [draftSavedAt]);

  // Resize the serial rows to match quantity, keeping what's already typed.
  useEffect(() => {
    const n = Math.max(1, Math.min(MAX_UNITS, quantity || 1));
    setRows((prev) => {
      if (prev.length === n) return prev;
      const next = prev.slice(0, n);
      while (next.length < n) next.push(emptyRow());
      return next;
    });
    setActiveIdx((i) => Math.min(i, n - 1));
  }, [quantity]);

  // Generate/refresh each row's office serial (barcode) from item info +
  // its position in the batch, any time quantity or item info changes.
  // No API round-trip — it's a deterministic local computation.
  useEffect(() => {
    if (!tracked) return;
    setRows((prev) => prev.map((r, i) => ({
      ...r,
      officeSerialNo: buildOfficeSerial({ category, brand, model: modelNo, status, supplier, seq: i + 1 }),
    })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracked, category, brand, modelNo, status, supplier, rows.length]);

  // Office serials for the whole batch when serial tracking is off — one
  // per unit (for label printing), even though there's no per-unit row UI.
  const batchSerials = useMemo(() => {
    const n = Math.max(1, Math.min(MAX_UNITS, quantity || 1));
    return Array.from({ length: n }, (_, i) =>
      buildOfficeSerial({ category, brand, model: modelNo, status, supplier, seq: i + 1 }));
  }, [quantity, category, brand, modelNo, status, supplier]);

  // --- sticker settings ------------------------------------------------------
  const [sizeKey, setSizeKey] = useState('30x15');
  const resolvedSize = STICKER_SIZE_PRESETS.find((s) => s.key === sizeKey) ?? STICKER_SIZE_PRESETS[1];
  const sizeHint = (resolvedSize as { hint?: string }).hint;
  const barcodeFormat = 'CODE128';

  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const setRowValue = (idx: number, value: string) => {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], value, scanned: Boolean(value.trim()) };
      return next;
    });
  };

  const handleRowKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (bulkScanMode) {
      const nextIdx = rows.findIndex((r, i) => i > idx && !r.value.trim());
      const target = nextIdx !== -1 ? nextIdx : Math.min(idx + 1, rows.length - 1);
      setActiveIdx(target);
      inputRefs.current[target]?.focus();
    } else {
      inputRefs.current[idx]?.blur();
    }
  };

  const clearAll = () => {
    setRows((prev) => prev.map((r) => ({ ...emptyRow(), officeSerialNo: r.officeSerialNo })));
    setActiveIdx(0);
  };

  // --- derived summary ---------------------------------------------------
  const scannedCount = rows.filter((r) => r.value.trim()).length;
  const pendingCount = rows.length - scannedCount;
  const duplicateValues = useMemo(() => {
    const seen = new Map<string, number>();
    rows.forEach((r) => {
      const v = r.value.trim().toUpperCase();
      if (!v) return;
      seen.set(v, (seen.get(v) ?? 0) + 1);
    });
    return new Set([...seen.entries()].filter(([, c]) => c > 1).map(([v]) => v));
  }, [rows]);
  const duplicateCount = rows.filter((r) => duplicateValues.has(r.value.trim().toUpperCase())).length;

  const activeRow = rows[activeIdx];
  // What the Barcode Preview card shows: the active row's code when serial
  // tracking is on, otherwise unit #1 of the untracked batch.
  const previewCode = tracked ? activeRow?.officeSerialNo : batchSerials[0];
  const previewLabel = tracked
    ? 'Office Serial Number'
    : `Office Serial Number (Unit 1 of ${Math.max(1, Math.min(MAX_UNITS, quantity || 1))})`;
  const canPrintActive = Boolean(previewCode && resolvedSize.w && resolvedSize.h);

  const printActive = () => {
    if (!previewCode) return;
    // NOTE: StickerData (defined in StockPage.tsx) currently has no field
    // for the scanned manufacturer S/N — only officeSerialNo. The `as any`
    // cast below lets us pass it through today without a build error; once
    // StickerData gains an optional `serialNo?: string` field (and
    // printStickers' label markup places it under the item name, above the
    // office serial), drop the cast.
    const d: StickerData = {
      name,
      itemCode: '',
      officeSerialNo: previewCode,
      size: { w: resolvedSize.w, h: resolvedSize.h },
      ...(tracked && activeRow?.value ? { serialNo: activeRow.value } : {}),
    } as StickerData;
    printStickers([d]);
  };

  const printAllScanned = () => {
    if (!tracked) return;
    const size = { w: resolvedSize.w, h: resolvedSize.h };
    if (!size.w || !size.h) return;
    const data: StickerData[] = rows
      .filter((r) => r.value.trim() && r.officeSerialNo)
      .map((r) => ({
        name,
        itemCode: '',
        officeSerialNo: r.officeSerialNo,
        size,
        serialNo: r.value,
      } as StickerData));
    if (data.length) printStickers(data);
  };

  const printBatch = () => {
    if (tracked) return;
    const size = { w: resolvedSize.w, h: resolvedSize.h };
    if (!size.w || !size.h) return;
    const data: StickerData[] = batchSerials.map((code) => ({
      name,
      itemCode: '',
      officeSerialNo: code,
      size,
    } as StickerData));
    printStickers(data);
  };

  const saveDraft = () => {
    try {
      window.localStorage?.setItem(DRAFT_KEY, JSON.stringify({
        name, category, brand, modelNo, status, warrantyYears, warrantyMonths,
        supplier, invoiceNo, purchaseDate, purchaseCost,
        warehouseId, location, receivedBy, quantity, tracked,
        rows, sizeKey,
      }));
      setDraftSavedAt(Date.now());
      setError('');
    } catch {
      setError('Could not save draft — browser storage is unavailable or full.');
    }
  };

  const validate = (): string => {
    if (!name.trim()) return 'Item name is required.';
    if (!category) return 'Please choose a category.';
    if (!warehouseId) return 'Please choose a warehouse.';
    if (!quantity || quantity <= 0) return 'Quantity must be greater than 0.';
    if (tracked) {
      if (rows.some((r) => !r.value.trim())) return `Please scan or enter all ${rows.length} serial number(s).`;
      if (duplicateCount > 0) return 'Duplicate serial numbers detected — please resolve before saving.';
    }
    return '';
  };

  const submit = async () => {
    const v = validate();
    if (v) { setError(v); return; }
    setError('');
    setSaving(true);

    try {
      if (!tracked) {
        const officeSerialNo = batchSerials[0]
          || buildOfficeSerial({ category, brand, model: modelNo, status, supplier, seq: 1 });
        const payload: ItemUpsertRequest = {
          itemCode: '',
          category: category as string,
          brand: brand.trim(),
          name: name.trim(),
          modelNo: modelNo.trim(),
          productType: '',
          warrantyYears,
          warrantyMonths,
          serial: '',
          invoice: invoiceNo.trim(),
          reorderLevel: null,
          costPrice: purchaseCost,
          sellingPrice: null,
          description: '',
          sourceType: '',
          sourceName: supplier.trim(),
          status,
          officeSerialNo,
          barcodeFormat,
          stickerSizeKey: sizeKey,
          stickerWidthMm: resolvedSize.w || null,
          stickerHeightMm: resolvedSize.h || null,
        };
        const created = await post<Item>('/api/inv/items', payload);
        const txn: StockTxnRequest = {
          itemId: created.id,
          warehouseId,
          txnType: 'IN',
          quantity,
          reference: invoiceNo.trim() || created.itemCode || undefined,
          remarks: `Added via Add Stock page${location ? ` — ${location}` : ''}${receivedBy ? `, received by ${receivedBy}` : ''}`,
        };
        await post('/api/inv/transactions', txn);
      } else {
        // Every row already carries its office serial (generated locally),
        // but fall back inline just in case a row was never touched by the
        // generation effect.
        const filled = rows.map((r, i) => ({
          ...r,
          officeSerialNo: r.officeSerialNo
            || buildOfficeSerial({ category, brand, model: modelNo, status, supplier, seq: i + 1 }),
        }));

        setSaveProgress({ done: 0, total: filled.length });
        for (let i = 0; i < filled.length; i++) {
          const payload: ItemUpsertRequest = {
            itemCode: '',
            category: category as string,
            brand: brand.trim(),
            name: name.trim(),
            modelNo: modelNo.trim(),
            productType: '',
            warrantyYears,
            warrantyMonths,
            serial: filled[i].value.trim(),
            invoice: invoiceNo.trim(),
            reorderLevel: null,
            costPrice: purchaseCost,
            sellingPrice: null,
            description: '',
            sourceType: '',
            sourceName: supplier.trim(),
            status,
            officeSerialNo: filled[i].officeSerialNo,
            barcodeFormat,
            stickerSizeKey: sizeKey,
            stickerWidthMm: resolvedSize.w || null,
            stickerHeightMm: resolvedSize.h || null,
          };
          const created = await post<Item>('/api/inv/items', payload);
          const txn: StockTxnRequest = {
            itemId: created.id,
            warehouseId,
            txnType: 'IN',
            quantity: 1,
            reference: invoiceNo.trim() || created.itemCode || undefined,
            remarks: `Added via Add Stock page (unit ${i + 1}/${filled.length})${location ? ` — ${location}` : ''}${receivedBy ? `, received by ${receivedBy}` : ''}`,
          };
          await post('/api/inv/transactions', txn);
          setSaveProgress({ done: i + 1, total: filled.length });
        }
      }

      window.localStorage?.removeItem(DRAFT_KEY);
      goBack();
    } catch (e) {
      setError((e as Error)?.message ?? 'Failed to add stock.');
    } finally {
      setSaving(false);
      setSaveProgress(null);
    }
  };

  const progressSegments = Math.min(rows.length, 20);

  return (
    <div className="as-page">

      {error && <div className="as-alert">{error}</div>}

      <div className="as-top-grid">
        <section className="as-card">
<<<<<<< HEAD
          <h3 className="as-card-title">Item information</h3>
=======
          <h3 className="as-card-title"><span className="as-icon as-icon-red">▤</span> ITEM INFORMATION</h3>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <div className="as-kv">
            <label>Item Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dell Latitude 5450" />
          </div>
          <div className="as-kv">
            <label>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as ItemCategory)}>
              <option value="">Select…</option>
              {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="as-kv">
            <label>Brand</label>
            <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Dell, HP, Canon…" />
          </div>
          <div className="as-kv">
            <label>Model No</label>
            <input value={modelNo} onChange={(e) => setModelNo(e.target.value)} />
          </div>
          <div className="as-kv">
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="as-kv">
            <label>Warranty</label>
            <div className="as-kv-split">
              <input type="number" min={0} value={warrantyYears ?? ''} placeholder="Yrs"
                onChange={(e) => setWarrantyYears(e.target.value === '' ? null : Number(e.target.value))} />
              <input type="number" min={0} max={11} value={warrantyMonths ?? ''} placeholder="Mo"
                onChange={(e) => setWarrantyMonths(e.target.value === '' ? null : Number(e.target.value))} />
            </div>
          </div>
        </section>

        <section className="as-card">
<<<<<<< HEAD
          <h3 className="as-card-title">Purchase information</h3>
=======
          <h3 className="as-card-title"><span className="as-icon as-icon-red">◫</span> PURCHASE INFORMATION</h3>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <div className="as-kv">
            <label>Supplier</label>
            <input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="e.g. ABC Computers (Pvt) Ltd" list="as-supplier-list" />
            <datalist id="as-supplier-list" />
          </div>
          <div className="as-kv">
            <label>Invoice No</label>
            <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="INV-2026-00125" />
          </div>
          <div className="as-kv">
            <label>Purchase Date</label>
            <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
          </div>
<<<<<<< HEAD

          <h3 className="as-card-title">Warehouse information</h3>
=======
         <br></br>

          <h3 className="as-card-title"><span className="as-icon as-icon-red">⚲</span> WAREHOUSE INFORMATION</h3>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <div className="as-kv">
            <label>Warehouse</label>
            <select value={warehouseId} onChange={(e) => setWarehouseId(Number(e.target.value))}>
              {!warehouses.length && <option value={0}>No warehouses found</option>}
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
            </select>
          </div>
          
          <div className="as-kv">
            <label>Received By</label>
            <input value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} placeholder="Staff name" />
          </div>
        </section>

      </div>

      <div className="as-main-grid">
        <section className="as-card as-stock-card">
<<<<<<< HEAD
          <h3 className="as-card-title as-card-title-plain">Stock information</h3>
=======
          <h3 className="as-card-title as-card-title-plain">STOCK INFORMATION</h3>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <div className="as-stock-row">
            <div className="as-field">
              <label>Quantity (Units) <span className="as-req">*</span></label>
              <input type="number" min={1} max={MAX_UNITS} value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(MAX_UNITS, Number(e.target.value) || 1)))} />
            </div>
            <div className="as-field as-checkbox-field">
              <label>Serial Number Tracking <span className="as-req">*</span></label>
              <label className="as-checkbox">
                <input type="checkbox" checked={tracked} onChange={(e) => setTracked(e.target.checked)} />
                <span>This item has individual serial numbers</span>
              </label>
            </div>
          </div>

          {tracked && (
            <>
              <div className="as-serial-head">
                <div>
<<<<<<< HEAD
                  <h4>Serial numbers</h4>
=======
                  <h4>SERIAL NUMBERS</h4>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                  <p className="as-muted">Scan barcode or type each serial number. Rows track quantity automatically.</p>
                </div>
                <div className="as-serial-head-actions">
                  <label className="as-toggle">
                    <input type="checkbox" checked={bulkScanMode} onChange={(e) => setBulkScanMode(e.target.checked)} />
                    <span className="as-toggle-track"><span className="as-toggle-thumb" /></span>
                    Bulk Scan Mode
                  </label>
<<<<<<< HEAD
                  <button type="button" className="as-btn as-btn-ghost" onClick={clearAll}>Clear all</button>
=======
                  <button type="button" className="as-btn as-btn-ghost" onClick={clearAll}>🗑 Clear All</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                </div>
              </div>

              <div className="as-serial-table">
                <div className="as-serial-table-head">
                  <span>#</span>
                  <span>Scan / Type Serial Number</span>
                  <span>Office Serial (Barcode)</span>
                  <span>Status</span>
                </div>
                <div className="as-serial-table-body">
                  {rows.map((row, idx) => {
                    const isDup = row.value.trim() && duplicateValues.has(row.value.trim().toUpperCase());
                    return (
                      <div key={idx} className={`as-serial-row${idx === activeIdx ? ' as-row-active' : ''}`} onClick={() => setActiveIdx(idx)}>
                        <span className="as-row-num">{idx + 1}</span>
                        <span className={`as-row-check${row.scanned ? ' as-row-check-on' : ''}`}>{row.scanned ? '✓' : ''}</span>
                        <input
                          ref={(el) => { inputRefs.current[idx] = el; }}
                          className={`as-mono${isDup ? ' as-input-error' : ''}`}
                          value={row.value}
                          placeholder="Scan or type serial number"
                          onFocus={() => setActiveIdx(idx)}
                          onChange={(e) => setRowValue(idx, e.target.value.toUpperCase())}
                          onKeyDown={(e) => handleRowKeyDown(idx, e)}
                        />
                        <span className="as-mono as-muted">{row.officeSerialNo ? formatOfficeSerial(row.officeSerialNo) : '—'}</span>
                        {row.scanned
<<<<<<< HEAD
                          ? <span className={`as-status${isDup ? ' as-status-error' : ' as-status-ok'}`}>{isDup ? 'Duplicate' : 'Scanned'}</span>
                          : <span className="as-status as-status-pending">Pending</span>}
=======
                          ? <span className={`as-status${isDup ? ' as-status-error' : ' as-status-ok'}`}>{isDup ? '⚠ Duplicate' : '✓ Scanned'}</span>
                          : <span className="as-status as-status-pending">⏱ Pending</span>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="as-progress">
                <div className="as-progress-segments">
                  {Array.from({ length: progressSegments }).map((_, i) => (
                    <span key={i} className={i < Math.round((scannedCount / rows.length) * progressSegments) ? 'on' : ''} />
                  ))}
                </div>
                <span className="as-progress-label">{scannedCount} / {rows.length} Scanned</span>
              </div>
            </>
          )}

          {!tracked && (
            <p className="as-muted" style={{ marginTop: 12 }}>
              Serial tracking is off — {quantity} office-serial barcode{quantity === 1 ? '' : 's'} will still be
              generated for labels (see Barcode Preview).
            </p>
          )}
        </section>

        <aside className="as-side">
          <section className="as-card">
<<<<<<< HEAD
            <h3 className="as-card-title">Barcode preview</h3>
=======
            <h3 className="as-card-title"><span className="as-icon as-icon-red">▥</span> BARCODE PREVIEW</h3>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <div className="as-barcode-block">
              <div className="as-barcode-label">{previewLabel}</div>
              <div className="as-barcode-value">{previewCode ? formatOfficeSerial(previewCode) : '—'}</div>
              <div className="as-barcode-canvas">
                <BarcodeSvg value={previewCode ?? ''} />
              </div>
              {previewCode && <div className="as-barcode-caption">{formatOfficeSerial(previewCode)}</div>}
            </div>

            <div className="as-kv">
              <label>Sticker Size</label>
              <select value={sizeKey} onChange={(e) => setSizeKey(e.target.value)}>
                {STICKER_SIZE_PRESETS.filter((s) => s.key !== 'custom').map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
              {sizeHint && <p className="as-muted" style={{ marginTop: 4 }}>{sizeHint}</p>}
            </div>
            <div className="as-kv">
              <label>Barcode Format</label>
              <select value={barcodeFormat} disabled>
                <option value="CODE128">CODE128</option>
              </select>
            </div>

            <button type="button" className="as-btn as-btn-outline as-btn-block" disabled={!canPrintActive} onClick={() => setPreviewOpen(true)}>
<<<<<<< HEAD
              Preview label
            </button>
            <button type="button" className="as-btn as-btn-primary as-btn-block" disabled={!canPrintActive} onClick={printActive}>
              Print barcode
            </button>
            {tracked && scannedCount > 0 && (
              <button type="button" className="as-btn as-btn-outline as-btn-block" onClick={printAllScanned}>
                Print all scanned ({scannedCount})
=======
              👁 Preview Label
            </button>
            <button type="button" className="as-btn as-btn-primary as-btn-block" disabled={!canPrintActive} onClick={printActive}>
              🖶 Print Barcode
            </button>
            {tracked && scannedCount > 0 && (
              <button type="button" className="as-btn as-btn-outline as-btn-block" onClick={printAllScanned}>
                Print All Scanned ({scannedCount})
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              </button>
            )}
            {!tracked && (
              <button type="button" className="as-btn as-btn-outline as-btn-block" onClick={printBatch}>
<<<<<<< HEAD
                Print all ({Math.max(1, Math.min(MAX_UNITS, quantity || 1))})
=======
                Print All ({Math.max(1, Math.min(MAX_UNITS, quantity || 1))})
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              </button>
            )}
          </section>

          
        </aside>
      </div>

      <div className="as-actions">
        <span className="as-footer-draft">
<<<<<<< HEAD
          <button type="button" className="as-btn as-btn-outline" onClick={saveDraft} disabled={saving}>Save as draft</button>
          {draftSavedAt && <span className="as-draft-saved">Draft saved</span>}
        </span>
        <button type="button" className="as-btn as-btn-primary" onClick={submit} disabled={saving}>
          {saving ? (saveProgress ? `Saving ${saveProgress.done}/${saveProgress.total}…` : 'Saving…') : 'Add stock'}
=======
          <button type="button" className="as-btn as-btn-outline" onClick={saveDraft} disabled={saving}>Save as Draft</button>
          {draftSavedAt && <span className="as-draft-saved">✓ Draft saved</span>}
        </span>
        <button type="button" className="as-btn as-btn-primary" onClick={submit} disabled={saving}>
          {saving ? (saveProgress ? `Saving ${saveProgress.done}/${saveProgress.total}…` : 'Saving…') : 'Add Stock'}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        </button>
      </div>

      {previewOpen && previewCode && (
        <div className="as-modal-overlay" onClick={() => setPreviewOpen(false)}>
          <div className="as-modal" onClick={(e) => e.stopPropagation()}>
            <div className="as-modal-head">
              <h3>Label Preview</h3>
<<<<<<< HEAD
              <button type="button" className="as-btn as-btn-outline" onClick={() => setPreviewOpen(false)}>Close</button>
=======
              <button type="button" className="as-modal-close" onClick={() => setPreviewOpen(false)}>✕</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </div>
            <div className="as-modal-body">
              <div className="as-preview-card" style={{ width: resolvedSize.w * 6, height: resolvedSize.h * 6 }}>
                <div className="as-preview-barcode"><BarcodeSvg value={previewCode} /></div>
                {name && <div className="as-preview-name">{name}</div>}
                <div className="as-preview-meta">
                  {tracked && activeRow?.value && (
                    <div className="as-preview-sn"><span>S/N</span>{activeRow.value}</div>
                  )}
                  <div className="as-preview-serial">{formatOfficeSerial(previewCode)}</div>
                </div>
              </div>
              <p className="as-muted" style={{ textAlign: 'center', marginTop: 10 }}>{resolvedSize.w} × {resolvedSize.h} mm actual print size</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}