import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import JsBarcode from 'jsbarcode';
// npm install jsbarcode
import { get, post, put } from '../../api/client';
import { StockSummary } from '../../api/invTypes';
<<<<<<< HEAD
import { SearchBox, Pill } from '../procrument/ui';
import { exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcDownload } from '../../components/icons';
=======
import { SecHead, SearchBox, Pill } from '../procrument/ui';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

// ===========================================================================
// TYPES
// Mirrors com.micron.backend.entity.Item. The office-sticker fields
// (officeSerialNo, barcodeFormat, stickerSizeKey, stickerWidthMm,
// stickerHeightMm) are new — see BACKEND-CONTRACT.md.
// Move these into ../../api/invTypes.ts once the entity is updated.
// ===========================================================================
export interface WarehouseStockLine {
  warehouseId: number;
  warehouseName: string;
  quantity: number;
}

export interface Item {
  id: number;
  itemCode: string | null;
  category: string | null;
  brand: string | null;
  name: string;
  warrantyYears: number | null;
  warrantyMonths: number | null;
  serial: string | null;
  emi: string | null;
  invoice: string | null;
  modelNo: string | null;
  description: string | null;
  productType: string | null;
  quantity: number | null;
  sourceType: string | null;
  sourceName: string | null;
  reorderLevel: number | null;
  status: string | null;
  createdAt: string | null;
  costPrice: number | null;
  sellingPrice: number | null;
  // --- office asset sticker (new) ---
  officeSerialNo: string | null;
  barcodeFormat: string | null;
  stickerSizeKey: string | null;
  stickerWidthMm: number | null;
  stickerHeightMm: number | null;
}

export type ItemDetail = Item & { byWarehouse: WarehouseStockLine[] };

export interface ItemUpsertRequest {
  itemCode: string;
  category: string;
  brand: string;
  name: string;
  modelNo: string;
  productType: string;
  warrantyYears: number | null;
  warrantyMonths: number | null;
  serial: string;
  invoice: string;
  reorderLevel: number | null;
  costPrice: number | null;
  sellingPrice: number | null;
  description: string;
  sourceType: string;
  sourceName: string;
  status: string;
  officeSerialNo: string;
  barcodeFormat: string;
  stickerSizeKey: string;
  stickerWidthMm: number | null;
  stickerHeightMm: number | null;
}

export interface StockTxnRequest {
  itemId: number;
  warehouseId: number;
  txnType: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  reference?: string;
  remarks?: string;
}

export interface WarehouseOption {
  id: number;
  warehouseName: string;
}

// ===========================================================================
// CATEGORIES
// Fixed list, shared by the Add Stock dropdown and the table tabs so the two
// can never drift. Adding a category = one entry here + one prefix below.
// ===========================================================================
export const ITEM_CATEGORIES = [
  'Laptop',
  'Desktop',
  'Monitor',
  'Printer',
  'TV',
  'Computer Accessories',
  'Printer Accessories',
  'CCTV',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

// Prefix used as the first segment of the auto item code (LAP-DEL-0001).
const CATEGORY_PREFIX: Record<ItemCategory, string> = {
  Laptop: 'LAP',
  Desktop: 'DSK',
  Monitor: 'MON',
  Printer: 'PRN',
  TV: 'TVS',
  'Computer Accessories': 'CAC',
  'Printer Accessories': 'PAC',
  CCTV: 'CCT',
  Other: 'OTH',
};

export const CATEGORY_TABS = ['All', ...ITEM_CATEGORIES] as const;
export type CategoryTab = (typeof CATEGORY_TABS)[number];

// Records created before the dropdown existed hold free text. Map those onto
// the fixed buckets so old rows still appear under a sensible tab instead of
// all collapsing into "Other".
const LEGACY_KEYWORDS: Array<[ItemCategory, string[]]> = [
  ['Laptop', ['laptop', 'notebook', 'ultrabook']],
  ['Desktop', ['desktop', 'pc', 'workstation', 'server', 'all-in-one', 'aio', 'cpu tower']],
  ['Monitor', ['monitor', 'display', 'screen']],
  ['Printer Accessories', ['toner', 'cartridge', 'ink', 'drum', 'printer acc']],
  ['Printer', ['printer', 'scanner', 'mfp', 'copier']],
  ['TV', ['tv', 'television']],
  ['CCTV', ['cctv', 'camera', 'dvr', 'nvr', 'surveillance']],
  ['Computer Accessories', ['accessor', 'cable', 'mouse', 'keyboard', 'adapter', 'charger', 'bag', 'case', 'stand', 'hub', 'dock', 'ram', 'ssd', 'hdd', 'ups', 'router', 'switch']],
];

export function bucketForCategory(raw: string | null | undefined): ItemCategory {
  const value = (raw ?? '').trim();
  if (!value) return 'Other';
  const exact = ITEM_CATEGORIES.find((c) => c.toLowerCase() === value.toLowerCase());
  if (exact) return exact;
  const lower = value.toLowerCase();
  for (const [bucket, keywords] of LEGACY_KEYWORDS) {
    if (keywords.some((kw) => lower.includes(kw))) return bucket;
  }
  return 'Other';
}

// ===========================================================================
// ITEM CODE  —  <CATEGORY>-<BRAND>-<SEQ>   e.g. LAP-DEL-0001
//
// The backend owns the sequence (GET /api/inv/items/next-code) so two people
// adding stock at once can never be handed the same code. Everything here is
// display-only: a local preview shown while the request is in flight, and a
// fallback if the endpoint is unreachable.
// ===========================================================================
function brandSegment(brand: string): string {
  const clean = (brand || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!clean) return 'GEN';
  return clean.slice(0, 3).padEnd(3, 'X');
}

export function itemCodePrefix(category: string, brand: string): string {
  const bucket = bucketForCategory(category);
  return `${CATEGORY_PREFIX[bucket]}-${brandSegment(brand)}`;
}

/** Placeholder shown before the server hands back the real sequence. */
function itemCodePlaceholder(category: string, brand: string): string {
  if (!category) return '';
  return `${itemCodePrefix(category, brand)}-••••`;
}

// ===========================================================================
// OFFICE SERIAL NUMBER
//
// 12 digits: YYMMDD + 6-digit sequence  ->  260730000123
//
// Deliberately digits-only. Code 128 encodes digit *pairs* in Set C, so an
// all-numeric payload needs roughly half the bars of the same length in
// letters — which is the difference between scanning and not scanning on a
// 20x10mm label. Grouping dashes are added for display only and are never
// part of the encoded value.
//
// Uniqueness is enforced by the backend (unique index + sequence). The local
// generator below is only a fallback for when the endpoint is unreachable,
// and the backend re-checks whatever it is given on save.
// ===========================================================================
export function localOfficeSerial(): string {
  const now = new Date();
  const yy = String(now.getFullYear() % 100).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
  return `${yy}${mm}${dd}${rand}`;
}

/** Cosmetic grouping for on-screen / on-sticker text: 260730-000123 */
export function formatOfficeSerial(raw: string | null | undefined): string {
  const v = (raw ?? '').trim();
  if (v.length !== 12) return v;
  return `${v.slice(0, 6)}-${v.slice(6)}`;
}

// Kept under the old names so any other module still importing them keeps
// working after this rewrite.
export const formatSerial = formatOfficeSerial;
export const generateSerial = localOfficeSerial;

// ===========================================================================
// STICKER SIZES
// ===========================================================================
export interface StickerSize {
  key: string;
  label: string;
  w: number; // mm
  h: number; // mm
  hint: string;
}

export const STICKER_SIZE_PRESETS: StickerSize[] = [
  { key: '20x10', label: '20 × 10 mm', w: 20, h: 10, hint: 'RAM, SSD, USB drives, small components' },
  { key: '30x15', label: '30 × 15 mm', w: 30, h: 15, hint: 'Cables, keyboards, mice, routers, switches' },
  { key: '40x20', label: '40 × 20 mm', w: 40, h: 20, hint: 'Monitors, printers, CCTV cameras, UPS' },
  { key: '50x20', label: '50 × 20 mm', w: 50, h: 20, hint: 'Laptops, desktop PCs, servers, all-in-ones' },
  { key: '58x40', label: '58 × 40 mm', w: 58, h: 40, hint: 'General retail label' },
  { key: '75x30', label: '75 × 30 mm', w: 75, h: 30, hint: 'Shipping / asset tags' },
  { key: '75x50', label: '75 × 50 mm', w: 75, h: 50, hint: 'Boxes, cartons, storage bins' },
  { key: '100x100', label: '100 × 100 mm', w: 100, h: 100, hint: 'Pallets, large cartons' },
  { key: 'custom', label: 'Custom size…', w: 0, h: 0, hint: 'Enter your own width × height' },
];

const DEFAULT_SIZE_KEY = '30x15';

function presetByKey(key: string): StickerSize {
  return STICKER_SIZE_PRESETS.find((s) => s.key === key) ?? STICKER_SIZE_PRESETS[1];
}

/** Open the size dropdown on something sensible for the chosen category. */
function suggestedSizeKey(category: string): string {
  switch (bucketForCategory(category)) {
    case 'Laptop':
    case 'Desktop':
      return '50x20';
    case 'Monitor':
    case 'Printer':
    case 'CCTV':
      return '40x20';
    case 'TV':
      return '75x50';
    case 'Computer Accessories':
    case 'Printer Accessories':
      return '30x15';
    default:
      return DEFAULT_SIZE_KEY;
  }
}

// ===========================================================================
// STICKER LAYOUT
//
// One function drives both the on-screen preview and the print job, so what
// staff approve is exactly what comes out of the printer. All values are in
// millimetres; the preview simply multiplies them by a zoom factor.
// ===========================================================================
const clamp = (min: number, value: number, max: number) => Math.min(Math.max(value, min), max);

interface StickerLayout {
  padMm: number;
  gapMm: number;
  showName: boolean;
  showCode: boolean;
  nameMm: number;
  serialMm: number;
  codeMm: number;
  barcodeMm: number;
  innerWMm: number;
}

function stickerLayout(w: number, h: number): StickerLayout {
  const padMm = h >= 20 ? 1.2 : 0.6;
  const gapMm = h >= 20 ? 0.6 : 0.3;
  // Below these dimensions the text would be unreadable and would starve the
  // barcode of height, so the label drops to barcode + serial only.
  const showName = h >= 12 && w >= 25;
  const showCode = h >= 15 && w >= 28;
  const nameMm = clamp(1.6, h * 0.11, 3.4);
  const serialMm = clamp(1.5, h * 0.085, 2.8);
  const codeMm = clamp(1.4, h * 0.08, 2.6);
  const textMm = (showName ? nameMm * 1.25 : 0) + serialMm * 1.3 + (showCode ? codeMm * 1.3 : 0);
  const gapsMm = gapMm * ((showName ? 1 : 0) + (showCode ? 1 : 0) + 1);
  const barcodeMm = Math.max(3, h - padMm * 2 - textMm - gapsMm);
  return { padMm, gapMm, showName, showCode, nameMm, serialMm, codeMm, barcodeMm, innerWMm: Math.max(2, w - padMm * 2) };
}

/**
 * Rough Code 128 module count, used to warn when a label is too narrow to
 * print scannable bars. Set C packs two digits per symbol; anything else is
 * one symbol per character. Plus start, mode, checksum and stop.
 */
function estimateModules(value: string): number {
  if (!value) return 0;
  const symbols = /^\d+$/.test(value) ? Math.ceil(value.length / 2) : value.length;
  return 11 * (symbols + 3) + 2;
}

/** Narrowest bar in mm at the given label width. */
function moduleWidthMm(value: string, innerWMm: number): number {
  const modules = estimateModules(value);
  return modules > 0 ? innerWMm / modules : 0;
}

// A 203dpi thermal head prints one dot per 0.125mm. Anything under ~2 dots
// per module rounds unpredictably and scanners start failing.
const MIN_SAFE_MODULE_MM = 0.25;

// ===========================================================================
// BARCODE RENDERING
//
// Produces CODE128 SVG markup on demand, so the same helper serves the live
// preview and the print document with no refs and no duplicated settings.
// ===========================================================================
export function barcodeSvgMarkup(value: string, displayValue = false): string {
  if (!value) return '';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  try {
    (JsBarcode as unknown as (el: Element, v: string, o: Record<string, unknown>) => void)(svg, value, {
      format: 'CODE128',
      displayValue,
      fontSize: 14,
      textMargin: 0,
      margin: 0,
      height: 100,
      width: 2,
      background: 'transparent',
      lineColor: '#000000',
    });
  } catch {
    // Value contains something the symbology can't encode — hand back an
    // empty string and let the caller show a message rather than crash.
    return '';
  }
  // jsbarcode stamps fixed px width/height on the <svg>. Replace them with a
  // viewBox so the sticker CSS can size the barcode in millimetres.
  //
  // preserveAspectRatio is intentionally "none": stretching a barcode
  // vertically carries no information loss (bar height is not data), and
  // scaling horizontally is uniform across every bar, so the module width
  // ratios Code 128 depends on are preserved exactly. This is what lets the
  // barcode fill the label edge to edge instead of being letterboxed.
  const w = parseFloat(svg.getAttribute('width') ?? '0');
  const h = parseFloat(svg.getAttribute('height') ?? '0');
  if (w > 0 && h > 0) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.removeAttribute('style');
  }
  return new XMLSerializer().serializeToString(svg);
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

// ===========================================================================
// PRINTING
//
// Rendered into a hidden iframe rather than window.open, because popup
// blockers silently kill the window.open route and staff just see nothing
// happen. @page pins the physical size and kills browser margins so a thermal
// label printer receives the exact sticker dimensions with no scaling.
// ===========================================================================
export interface StickerData {
  name: string;
  itemCode: string;
  officeSerialNo: string;
  size: { w: number; h: number };
  copies?: number;
}

function stickerBodyHtml(d: StickerData, L: StickerLayout): string {
  const barcode = barcodeSvgMarkup(d.officeSerialNo);
  return `<div class="lbl">
    ${L.showName ? `<div class="lbl-name">${escapeHtml(d.name || '')}</div>` : ''}
    <div class="lbl-bc">${barcode}</div>
    <div class="lbl-serial">${escapeHtml(formatOfficeSerial(d.officeSerialNo))}</div>
    ${L.showCode ? `<div class="lbl-code">${escapeHtml(d.itemCode || '')}</div>` : ''}
  </div>`;
}

/**
 * Renders a full print document for one or more labels. All labels in a
 * batch share the same physical size (they're printed as one job on one
 * roll), but each <div class="lbl"> carries its own name/code/serial, so a
 * batch of 10 units with 10 distinct office serials prints as 10 distinct
 * pages in a single job.
 */
function stickerBatchPrintHtml(items: StickerData[]): string {
  if (!items.length) return '';
  const { w, h } = items[0].size;
  const L = stickerLayout(w, h);
  const body = items.map((d) => stickerBodyHtml(d, L)).join('\n');
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Stickers</title>
<style>
  @page { size: ${w}mm ${h}mm; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .lbl {
    width: ${w}mm; height: ${h}mm; padding: ${L.padMm}mm;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: ${L.gapMm}mm; overflow: hidden;
    font-family: Arial, Helvetica, sans-serif; color: #000;
    page-break-after: always; break-after: page;
  }
  .lbl:last-child { page-break-after: auto; break-after: auto; }
  .lbl-name { font-size: ${L.nameMm}mm; line-height: 1.1; font-weight: 700; text-align: center;
    max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lbl-bc { width: ${L.innerWMm}mm; height: ${L.barcodeMm}mm; }
  .lbl-bc svg { display: block; width: 100%; height: 100%; }
  .lbl-serial { font-size: ${L.serialMm}mm; line-height: 1.15; font-family: "Courier New", monospace;
    letter-spacing: 0.02em; white-space: nowrap; }
  .lbl-code { font-size: ${L.codeMm}mm; line-height: 1.15; white-space: nowrap; }
</style></head>
<body>${body}</body></html>`;
}

function printIframeHtml(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  // The document is fully inline (SVG bars, no images, no fonts to fetch), so
  // a short tick is enough for layout to settle before handing it to print().
  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => iframe.remove(), 1500);
    }
  }, 250);
}

/** Prints N *identical* copies of one label (e.g. spares of the same unit). */
export function printSticker(d: StickerData): void {
  if (!d.officeSerialNo || !d.size.w || !d.size.h) return;
  const copies = Math.max(1, Math.min(d.copies ?? 1, 50));
  printIframeHtml(stickerBatchPrintHtml(Array.from({ length: copies }, () => d)));
}

/** Prints one label per entry, each with its own serial — for a batch of distinct units. */
export function printStickers(items: StickerData[]): void {
  const valid = items.filter((d) => d.officeSerialNo && d.size.w && d.size.h);
  if (!valid.length) return;
  printIframeHtml(stickerBatchPrintHtml(valid));
}

// ===========================================================================
// SHARED UI  (existing class names only — no new CSS)
// ===========================================================================
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal-panel${wide ? ' wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

// ===========================================================================
// STICKER SIZE SELECT
// ===========================================================================
function StickerSizeSelect({
  sizeKey, customW, customH, onChangeKey, onChangeCustom,
}: {
  sizeKey: string;
  customW: number;
  customH: number;
  onChangeKey: (key: string) => void;
  onChangeCustom: (w: number, h: number) => void;
}) {
  return (
    <div className="sticker-size-select">
      <select value={sizeKey} onChange={(e) => onChangeKey(e.target.value)}>
        {STICKER_SIZE_PRESETS.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}{s.key !== 'custom' ? ` — ${s.hint}` : ''}
          </option>
        ))}
      </select>
      {sizeKey === 'custom' && (
        <div className="custom-dims">
          <input type="number" min={10} max={300} placeholder="Width (mm)" value={customW || ''}
            onChange={(e) => onChangeCustom(Number(e.target.value), customH)} />
          <input type="number" min={5} max={300} placeholder="Height (mm)" value={customH || ''}
            onChange={(e) => onChangeCustom(customW, Number(e.target.value))} />
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// STICKER PREVIEW
//
// The print layout at a zoom factor, so nothing can drift between what is
// approved on screen and what is printed. Zoom shrinks for large labels so a
// 100x100mm sticker still fits inside the modal.
// ===========================================================================
function StickerPreview({
  name, itemCode, officeSerialNo, size,
}: {
  name: string;
  itemCode: string;
  officeSerialNo: string;
  size: { w: number; h: number };
}) {
  const w = clamp(10, size.w || 0, 300);
  const h = clamp(5, size.h || 0, 300);
  const L = useMemo(() => stickerLayout(w, h), [w, h]);
  const zoom = useMemo(() => clamp(2.6, Math.min(6, 380 / w, 260 / h), 6), [w, h]);
  const barcode = useMemo(() => barcodeSvgMarkup(officeSerialNo), [officeSerialNo]);
  const mm = (v: number) => `${v * zoom}px`;

  const moduleMm = moduleWidthMm(officeSerialNo, L.innerWMm);
  const tooDense = Boolean(officeSerialNo) && moduleMm > 0 && moduleMm < MIN_SAFE_MODULE_MM;
  const validSize = Boolean(size.w && size.h);

  return (
    <div>
      <div
        className="sticker-preview-card"
        style={{
          width: mm(w), height: mm(h), padding: mm(L.padMm), gap: mm(L.gapMm),
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden', background: '#fff', color: '#000',
        }}
      >
        {L.showName && (
          <div className="sp-name" style={{ fontSize: mm(L.nameMm), lineHeight: 1.1, fontWeight: 700, textAlign: 'center', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {name || 'Item name'}
          </div>
        )}
        <div style={{ width: mm(L.innerWMm), height: mm(L.barcodeMm), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {officeSerialNo
            ? (barcode
              ? <div className="barcode-wrap" style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: barcode.replace('<svg', '<svg style="display:block;width:100%;height:100%"') }} />
              : <span className="error">Cannot encode</span>)
            : <span className="muted" style={{ fontSize: 11 }}>No office serial yet</span>}
        </div>
        <div className="sp-serial" style={{ fontSize: mm(L.serialMm), lineHeight: 1.15, fontFamily: '"Courier New", monospace', whiteSpace: 'nowrap' }}>
          {officeSerialNo ? formatOfficeSerial(officeSerialNo) : '—'}
        </div>
        {L.showCode && (
          <div className="sp-code" style={{ fontSize: mm(L.codeMm), lineHeight: 1.15, whiteSpace: 'nowrap' }}>
            {itemCode || 'ITEM-CODE'}
          </div>
        )}
      </div>

      <div className="sticker-preview-meta">
        <span className="muted" style={{ fontSize: 12 }}>
          {validSize ? `${size.w} × ${size.h} mm actual print size` : 'Enter a width and height'}
          {!L.showName && validSize ? ' · too small for item name' : ''}
        </span>
        <button
          type="button"
          className="btn-print"
          disabled={!officeSerialNo || !validSize}
          onClick={() => printSticker({ name, itemCode, officeSerialNo, size: { w, h } })}
        >
          Print Barcode
        </button>
      </div>

      {tooDense && (
        <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
          At {size.w} mm wide the narrowest bar is about {moduleMm.toFixed(2)} mm, which is below what a
          203 dpi thermal printer can reproduce reliably. It will print, but scanners may struggle —
          30 × 15 mm or larger is safer for a 12-digit serial.
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// ADD STOCK MODAL
// Two modes, matching the Item module's workflow: create a brand-new item and
// stock it in, or add stock against an item that already exists.
//
// New-item quantity handling:
// Each physical unit needs its own manufacturer serial and its own office
// serial/sticker (one barcode = one physical asset), so "Quantity" here is
// not a single number typed into an Item row — it drives how many serial
// number boxes are shown, and on save it creates one Item row + one IN stock
// transaction (qty 1) per unit, all pointed at the same warehouse.
// ===========================================================================
const EMPTY_FORM = {
  name: '',
  category: '' as ItemCategory | '',
  itemCode: '',
  brand: '',
  modelNo: '',
  warrantyYears: null as number | null,
  warrantyMonths: null as number | null,
  sourceName: '',
  sourceType: '',
  warehouseId: 0,
  description: '',
  remarks: '',
  // retained from the previous Stock form so nothing existing is lost
  productType: '',
  invoice: '',
  quantity: 1,
  reorderLevel: null as number | null,
  costPrice: null as number | null,
  sellingPrice: null as number | null,
  status: 'Active',
};

type AddStockForm = typeof EMPTY_FORM;

const MAX_UNITS_PER_BATCH = 100;

function AddStockModal({
  warehouses, existingItems, onClose, onSaved, initialMode = 'new',
}: {
  warehouses: WarehouseOption[];
  existingItems: Item[];
  onClose: () => void;
  onSaved: () => void;
  initialMode?: 'new' | 'existing';
}) {
  const [mode, setMode] = useState<'new' | 'existing'>(initialMode);
  const [form, setForm] = useState<AddStockForm>({ ...EMPTY_FORM, warehouseId: warehouses[0]?.id ?? 0 });

  // One entry per unit. Index i is unit #(i+1)'s manufacturer serial / office
  // serial. Arrays are resized (never rebuilt) whenever quantity changes, so
  // values already typed/generated survive the user tweaking the count.
  const [unitSerials, setUnitSerials] = useState<string[]>(['']);
  const [officeSerialNos, setOfficeSerialNos] = useState<string[]>(['']);
  const [serialBusyIdx, setSerialBusyIdx] = useState<number | 'all' | null>(null);
  const [serialNote, setSerialNote] = useState('');

  const [codeBusy, setCodeBusy] = useState(false);
  const [sizeKey, setSizeKey] = useState(DEFAULT_SIZE_KEY);
  const [sizeTouched, setSizeTouched] = useState(false);
  const [customW, setCustomW] = useState(40);
  const [customH, setCustomH] = useState(20);

  const [existingItemId, setExistingItemId] = useState<number | ''>('');
  const [existingWarehouseId, setExistingWarehouseId] = useState<number>(warehouses[0]?.id ?? 0);
  const [existingQty, setExistingQty] = useState(1);
  const [existingRemarks, setExistingRemarks] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState('');

  const set = <K extends keyof AddStockForm>(key: K, value: AddStockForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const unitCount = Math.max(1, Math.min(MAX_UNITS_PER_BATCH, form.quantity || 1));

  // Warehouses may arrive after the modal mounts.
  useEffect(() => {
    if (!warehouses.length) return;
    setForm((f) => (f.warehouseId ? f : { ...f, warehouseId: warehouses[0].id }));
    setExistingWarehouseId((id) => id || warehouses[0].id);
  }, [warehouses]);

  const resolvedSize = sizeKey === 'custom' ? { w: customW, h: customH } : presetByKey(sizeKey);

  // Suggest a sticker size from the category until the user picks one.
  useEffect(() => {
    if (!sizeTouched && form.category) setSizeKey(suggestedSizeKey(form.category));
  }, [form.category, sizeTouched]);

  // Resize the per-unit arrays to match quantity, keeping whatever the user
  // already typed/generated for the units that still exist.
  useEffect(() => {
    setUnitSerials((prev) => {
      if (prev.length === unitCount) return prev;
      const next = prev.slice(0, unitCount);
      while (next.length < unitCount) next.push('');
      return next;
    });
    setOfficeSerialNos((prev) => {
      if (prev.length === unitCount) return prev;
      const next = prev.slice(0, unitCount);
      while (next.length < unitCount) next.push('');
      return next;
    });
  }, [unitCount]);

  // --- auto item code -----------------------------------------------------
  // Ask the server for the next code whenever category or brand changes.
  // Debounced so typing a brand doesn't fire a request per keystroke. Each
  // unit gets its own final code assigned by the backend on save (…-0001,
  // …-0002, …) — this is only a preview of the prefix/sequence pattern.
  useEffect(() => {
    if (mode !== 'new' || !form.category) {
      setForm((f) => (f.itemCode ? { ...f, itemCode: '' } : f));
      return;
    }
    let cancelled = false;
    const category = form.category;
    const brand = form.brand;
    setCodeBusy(true);
    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams({ category, brand }).toString();
      get<{ itemCode: string }>(`/api/inv/items/next-code?${qs}`)
        .then((r) => { if (!cancelled && r?.itemCode) set('itemCode', r.itemCode); })
        .catch(() => { if (!cancelled) set('itemCode', itemCodePlaceholder(category, brand)); })
        .finally(() => { if (!cancelled) setCodeBusy(false); });
    }, 350);
    return () => { cancelled = true; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.category, form.brand, mode]);

  // --- office serials (one per unit) --------------------------------------
  const fetchOneOfficeSerial = async (): Promise<{ value: string; local: boolean }> => {
    try {
      const r = await get<{ officeSerialNo: string }>('/api/inv/items/next-office-serial');
      if (!r?.officeSerialNo) throw new Error('empty');
      return { value: r.officeSerialNo, local: false };
    } catch {
      return { value: localOfficeSerial(), local: true };
    }
  };

  const generateOneOfficeSerial = useCallback(async (idx: number) => {
    setSerialBusyIdx(idx);
    setSerialNote('');
    const { value, local } = await fetchOneOfficeSerial();
    setOfficeSerialNos((prev) => { const next = [...prev]; next[idx] = value; return next; });
    if (local) setSerialNote('One or more office serials were generated locally — the server confirms uniqueness on save.');
    setSerialBusyIdx(null);
  }, []);

  const generateAllOfficeSerials = useCallback(async () => {
    setSerialBusyIdx('all');
    setSerialNote('');
    let anyLocal = false;
    const results: string[] = [];
    // Sequential, not Promise.all — concurrent calls to a sequence endpoint
    // can race and hand back the same value.
    for (let i = 0; i < unitCount; i++) {
      const { value, local } = await fetchOneOfficeSerial();
      results.push(value);
      if (local) anyLocal = true;
    }
    setOfficeSerialNos(results);
    if (anyLocal) setSerialNote('One or more office serials were generated locally — the server confirms uniqueness on save.');
    setSerialBusyIdx(null);
  }, [unitCount]);

  const setUnitSerial = (idx: number, value: string) =>
    setUnitSerials((prev) => { const next = [...prev]; next[idx] = value; return next; });

  const allOfficeSerialsReady = officeSerialNos.slice(0, unitCount).every(Boolean);
  const canPrintAll = allOfficeSerialsReady && Boolean(resolvedSize.w && resolvedSize.h);

  const printAllStickers = () => {
    const items: StickerData[] = officeSerialNos.slice(0, unitCount).map((serial) => ({
      name: form.name,
      itemCode: form.itemCode,
      officeSerialNo: serial,
      size: resolvedSize,
    }));
    printStickers(items);
  };

  // --- submit -------------------------------------------------------------
  const submitNew = async () => {
    setError('');
    if (!form.name.trim()) return setError('Item name is required.');
    if (!form.category) return setError('Please choose a category.');
    if (!form.warehouseId) return setError('Please choose a warehouse.');
    if (unitSerials.slice(0, unitCount).some((s) => !s.trim())) {
      return setError(`Please enter a manufacturer serial for all ${unitCount} unit(s).`);
    }
    if (!allOfficeSerialsReady) {
      return setError(`Please generate an office serial number for all ${unitCount} unit(s) before saving.`);
    }
    if (sizeKey === 'custom' && (!customW || !customH)) return setError('Enter a width and height for the custom sticker size.');

    setSaving(true);
    setSaveProgress({ done: 0, total: unitCount });
    try {
      // One Item row + one IN stock transaction per unit, since each unit
      // carries its own manufacturer serial and office serial/sticker.
      for (let i = 0; i < unitCount; i++) {
        const payload: ItemUpsertRequest = {
          // Left blank so the backend assigns each unit its own sequential
          // code (…-0001, …-0002, …) rather than colliding on one value.
          itemCode: '',
          category: form.category,
          brand: form.brand.trim(),
          name: form.name.trim(),
          modelNo: form.modelNo.trim(),
          productType: form.productType.trim(),
          warrantyYears: form.warrantyYears,
          warrantyMonths: form.warrantyMonths,
          serial: unitSerials[i].trim(),
          invoice: form.invoice.trim(),
          reorderLevel: form.reorderLevel,
          costPrice: form.costPrice,
          sellingPrice: form.sellingPrice,
          description: form.description.trim(),
          sourceType: form.sourceType.trim(),
          sourceName: form.sourceName.trim(),
          status: form.status,
          officeSerialNo: officeSerialNos[i],
          barcodeFormat: 'CODE128',
          stickerSizeKey: sizeKey,
          stickerWidthMm: resolvedSize.w || null,
          stickerHeightMm: resolvedSize.h || null,
        };

        const created = await post<Item>('/api/inv/items', payload);

        const txn: StockTxnRequest = {
          itemId: created.id,
          warehouseId: form.warehouseId,
          txnType: 'IN',
          quantity: 1,
          reference: form.invoice.trim() || created.itemCode || undefined,
          remarks: form.remarks.trim() || `Added via Stock page (unit ${i + 1}/${unitCount})`,
        };
        await post('/api/inv/transactions', txn);

        setSaveProgress({ done: i + 1, total: unitCount });
      }

      onSaved();
      onClose();
    } catch (e) {
      setError((e as Error)?.message ?? 'Failed to add stock.');
    } finally {
      setSaving(false);
      setSaveProgress(null);
    }
  };

  const submitExisting = async () => {
    setError('');
    if (!existingItemId) return setError('Please choose an item.');
    if (!existingWarehouseId) return setError('Please choose a warehouse.');
    if (!existingQty || existingQty <= 0) return setError('Quantity must be greater than 0.');
    setSaving(true);
    try {
      const txn: StockTxnRequest = {
        itemId: existingItemId,
        warehouseId: existingWarehouseId,
        txnType: 'IN',
        quantity: existingQty,
        remarks: existingRemarks.trim() || 'Restocked via Stock page',
      };
      await post('/api/inv/transactions', txn);
      onSaved();
      onClose();
    } catch (e) {
      setError((e as Error)?.message ?? 'Failed to add stock.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add Stock" onClose={onClose} wide>
      {error && <div className="error">{error}</div>}

      <div className="mode-toggle" style={{ marginBottom: 12 }}>
        <button type="button" className={mode === 'new' ? 'on' : ''} onClick={() => setMode('new')}>New Item</button>
        <button type="button" className={mode === 'existing' ? 'on' : ''} onClick={() => setMode('existing')}>Existing Item</button>
      </div>

      {mode === 'existing' && (
        <>
          <div className="form-grid-2">
            <Field label="Item *">
              <select value={existingItemId} onChange={(e) => setExistingItemId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">Select an item…</option>
                {existingItems.map((it) => (
                  <option key={it.id} value={it.id}>{it.itemCode ? `${it.itemCode} — ` : ''}{it.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Warehouse *">
              <select value={existingWarehouseId} onChange={(e) => setExistingWarehouseId(Number(e.target.value))}>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </Field>
            <Field label="Quantity *">
              <input type="number" min={1} value={existingQty} onChange={(e) => setExistingQty(Number(e.target.value))} />
            </Field>
          </div>
          <Field label="Remarks">
            <input value={existingRemarks} onChange={(e) => setExistingRemarks(e.target.value)} placeholder="e.g. Restock, GRN-00124" />
          </Field>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="button" className="btn-primary" onClick={submitExisting} disabled={saving}>{saving ? 'Saving…' : 'Add Stock'}</button>
          </div>
        </>
      )}

      {mode === 'new' && (
        <>
          <div className="subpanel">
            <h4>ITEM Information</h4>
            <div className="form-grid-2">
              <Field label="Item Name *">
                <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Latitude 5450 Business Laptop" />
              </Field>
              <Field label="Category *">
                <select value={form.category} onChange={(e) => set('category', e.target.value as ItemCategory)}>
                  <option value="">Select a category…</option>
                  {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Item Code (auto)">
                <input className="mono" value={form.itemCode} readOnly disabled
                  placeholder={codeBusy ? 'Generating…' : 'Choose a category first'} />
              </Field>
              <Field label="Quantity *">
                <input type="number" min={1} max={MAX_UNITS_PER_BATCH} value={form.quantity}
                  onChange={(e) => set('quantity', Math.max(1, Math.min(MAX_UNITS_PER_BATCH, Number(e.target.value) || 1)))} />
              </Field>
              <Field label="Brand">
                <input value={form.brand} onChange={(e) => set('brand', e.target.value)} placeholder="Dell, HP, Canon…" />
              </Field>
              <Field label="Model No.">
                <input value={form.modelNo} onChange={(e) => set('modelNo', e.target.value)} />
              </Field>

               <Field label="Invoice No.">
                <input value={form.invoice} onChange={(e) => set('invoice', e.target.value)} />
              </Field>

              <Field label="Warranty (Years)">
                <input type="number" min={0} value={form.warrantyYears ?? ''}
                  onChange={(e) => set('warrantyYears', e.target.value === '' ? null : Number(e.target.value))} />
              </Field>
              <Field label="Warranty (Months)">
                <input type="number" min={0} max={11} value={form.warrantyMonths ?? ''}
                  onChange={(e) => set('warrantyMonths', e.target.value === '' ? null : Number(e.target.value))} />
              </Field>
              <Field label="Supplier / Source">
                <input value={form.sourceName} onChange={(e) => set('sourceName', e.target.value)} />
              </Field>
              <Field label="Warehouse *">
                <select value={form.warehouseId} onChange={(e) => set('warehouseId', Number(e.target.value))}>
                  {!warehouses.length && <option value={0}>No warehouses found</option>}
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description">
              <textarea value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
            <Field label="Remarks">
              <input value={form.remarks} onChange={(e) => set('remarks', e.target.value)} placeholder="e.g. New purchase, GRN-00123" />
            </Field>
          </div>

          <div className="subpanel">
            <h4>Barcode Generator — {unitCount} unit{unitCount > 1 ? 's' : ''}</h4>

            <div className="form-grid-2" style={{ marginTop: 10 }}>
              <Field label="Sticker Size">
                <StickerSizeSelect
                  sizeKey={sizeKey}
                  customW={customW}
                  customH={customH}
                  onChangeKey={(k) => { setSizeKey(k); setSizeTouched(true); }}
                  onChangeCustom={(w, h) => { setCustomW(w); setCustomH(h); }}
                />
              </Field>
              <Field label=" ">
                <button type="button" onClick={generateAllOfficeSerials} disabled={serialBusyIdx !== null}>
                  {serialBusyIdx === 'all' ? 'Generating…' : `Generate All ${unitCount} Office Serials`}
                </button>
              </Field>
            </div>
            {serialNote && <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>{serialNote}</div>}

            <div className="unit-serial-list" style={{ marginTop: 4, marginBottom: 12 }}>
              {Array.from({ length: unitCount }).map((_, idx) => (
                <div key={idx} className="unit-serial-row" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                  <span className="muted" style={{ width: 30, flexShrink: 0 }}>#{idx + 1}</span>
                  <input
                    className="mono"
                    style={{ flex: 1 }}
                    value={unitSerials[idx] ?? ''}
                    onChange={(e) => setUnitSerial(idx, e.target.value.toUpperCase())}
                    placeholder="Manufacturer serial (as printed on the unit)"
                  />
                  <input
                    className="mono"
                    style={{ flex: 1 }}
                    readOnly
                    disabled
                    value={officeSerialNos[idx] ? formatOfficeSerial(officeSerialNos[idx]) : ''}
                    placeholder="Office serial"
                  />
                  <button type="button" onClick={() => generateOneOfficeSerial(idx)} disabled={serialBusyIdx !== null}>
                    {serialBusyIdx === idx ? '…' : officeSerialNos[idx] ? 'Regenerate' : 'Generate'}
                  </button>
                </div>
              ))}
            </div>

            <StickerPreview
              name={form.name}
              itemCode={form.itemCode}
              officeSerialNo={officeSerialNos[0] ?? ''}
              size={resolvedSize}
            />
            <div style={{ marginTop: 8 }}>
              <button type="button" className="btn-print" disabled={!canPrintAll} onClick={printAllStickers}>
                Print All {unitCount} Sticker{unitCount > 1 ? 's' : ''}
              </button>
              {!allOfficeSerialsReady && (
                <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                  Generate an office serial number for every unit to enable printing.
                </div>
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="button" className="btn-primary" onClick={submitNew} disabled={saving}>
              {saving ? (saveProgress ? `Saving ${saveProgress.done}/${saveProgress.total}…` : 'Saving…') : `Add Stock (${unitCount})`}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

// ===========================================================================
// PRODUCT DETAILS MODAL
// View by default, Edit toggles inputs on. Office serial is read-only once
// assigned — it is printed on a physical sticker, so it must not drift.
// ===========================================================================
function ItemDetailsModal({
<<<<<<< HEAD
  itemId, byWarehouse, onClose, onSaved, readOnly,
=======
  itemId, byWarehouse, onClose, onSaved,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}: {
  itemId: number;
  byWarehouse: WarehouseStockLine[];
  onClose: () => void;
  onSaved: () => void;
<<<<<<< HEAD
  /** Hides every write control — the pop-up becomes a view. */
  readOnly?: boolean;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}) {
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [draft, setDraft] = useState<ItemDetail | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [sizeKey, setSizeKey] = useState(DEFAULT_SIZE_KEY);
  const [customW, setCustomW] = useState(40);
  const [customH, setCustomH] = useState(20);
  const [serialBusy, setSerialBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    // Prefer the single-item endpoint; fall back to filtering the list so this
    // keeps working against a backend that hasn't been updated yet.
    const load = get<Item>(`/api/inv/items/${itemId}`).catch(() =>
      get<Item[]>('/api/inv/items').then((all) => {
        const found = all.find((i) => i.id === itemId);
        if (!found) throw new Error('Item not found.');
        return found;
      }));

    load
      .then((found) => {
        if (cancelled) return;
        const withStock: ItemDetail = { ...found, byWarehouse };
        setItem(withStock);
        setDraft(withStock);
        if (found.stickerSizeKey && STICKER_SIZE_PRESETS.some((s) => s.key === found.stickerSizeKey)) {
          setSizeKey(found.stickerSizeKey);
          if (found.stickerSizeKey === 'custom') {
            setCustomW(found.stickerWidthMm ?? 40);
            setCustomH(found.stickerHeightMm ?? 20);
          }
        } else {
          setSizeKey(suggestedSizeKey(found.category ?? ''));
        }
      })
      .catch((e) => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);

  const set = <K extends keyof ItemDetail>(key: K, value: ItemDetail[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const resolvedSize = sizeKey === 'custom' ? { w: customW, h: customH } : presetByKey(sizeKey);

  const assignOfficeSerial = async () => {
    setSerialBusy(true);
    try {
      const r = await get<{ officeSerialNo: string }>('/api/inv/items/next-office-serial');
      set('officeSerialNo', r?.officeSerialNo ?? localOfficeSerial());
    } catch {
      set('officeSerialNo', localOfficeSerial());
    } finally {
      setSerialBusy(false);
    }
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError('');
    try {
      const payload: ItemUpsertRequest = {
        itemCode: draft.itemCode ?? '',
        category: draft.category ?? '',
        brand: draft.brand ?? '',
        name: draft.name,
        modelNo: draft.modelNo ?? '',
        productType: draft.productType ?? '',
        warrantyYears: draft.warrantyYears,
        warrantyMonths: draft.warrantyMonths,
        serial: draft.serial ?? '',
        invoice: draft.invoice ?? '',
        reorderLevel: draft.reorderLevel,
        costPrice: draft.costPrice,
        sellingPrice: draft.sellingPrice,
        description: draft.description ?? '',
        sourceType: draft.sourceType ?? '',
        sourceName: draft.sourceName ?? '',
        status: draft.status ?? 'Active',
        officeSerialNo: draft.officeSerialNo ?? '',
        barcodeFormat: draft.barcodeFormat ?? 'CODE128',
        stickerSizeKey: sizeKey,
        stickerWidthMm: resolvedSize.w || null,
        stickerHeightMm: resolvedSize.h || null,
      };
      const updated = await put<Item>(`/api/inv/items/${itemId}`, payload);
      const withStock: ItemDetail = { ...updated, byWarehouse: draft.byWarehouse };
      setItem(withStock);
      setDraft(withStock);
      setEditing(false);
      onSaved();
    } catch (e) {
      setError((e as Error)?.message ?? 'Failed to update item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Product Details" onClose={onClose} wide>
      {loading && <div>Loading…</div>}
      {error && <div className="error">{error}</div>}
      {!loading && item && draft && (
        <>
          <div className="subpanel">
            <h4>ITEM Information</h4>
            <div className="form-grid-2">
              <Field label="Item Code">
                <span className="field-static mono"><b>{item.itemCode ?? '—'}</b></span>
              </Field>
              <Field label="Item Name">
                {editing
                  ? <input value={draft.name} onChange={(e) => set('name', e.target.value)} />
                  : <span className="field-static"><b>{item.name}</b></span>}
              </Field>
              <Field label="Category">
                {editing ? (
                  <select value={bucketForCategory(draft.category)} onChange={(e) => set('category', e.target.value)}>
                    {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : <span className="field-static">{item.category ?? '—'}</span>}
              </Field>
              <Field label="Brand">
                {editing
                  ? <input value={draft.brand ?? ''} onChange={(e) => set('brand', e.target.value)} />
                  : <span className="field-static">{item.brand ?? '—'}</span>}
              </Field>
              <Field label="Model No.">
                {editing
                  ? <input value={draft.modelNo ?? ''} onChange={(e) => set('modelNo', e.target.value)} />
                  : <span className="field-static">{item.modelNo ?? '—'}</span>}
              </Field>
              <Field label="Serial (manufacturer)">
                {editing
                  ? <input className="mono" value={draft.serial ?? ''} onChange={(e) => set('serial', e.target.value.toUpperCase())} />
                  : <span className="field-static mono">{item.serial ?? '—'}</span>}
              </Field>
              <Field label="Warranty (Yrs/Mo)">
                {editing ? (
                  <div className="field-row-2">
                    <input type="number" min={0} value={draft.warrantyYears ?? ''} placeholder="Yrs"
                      onChange={(e) => set('warrantyYears', e.target.value === '' ? null : Number(e.target.value))} />
                    <input type="number" min={0} max={11} value={draft.warrantyMonths ?? ''} placeholder="Mo"
                      onChange={(e) => set('warrantyMonths', e.target.value === '' ? null : Number(e.target.value))} />
                  </div>
                ) : <span className="field-static">{`${item.warrantyYears ?? 0}y ${item.warrantyMonths ?? 0}m`}</span>}
              </Field>
              <Field label="Supplier / Source">
                {editing
                  ? <input value={draft.sourceName ?? ''} onChange={(e) => set('sourceName', e.target.value)} />
                  : <span className="field-static">{item.sourceName ?? '—'}</span>}
              </Field>
              
              <Field label="Invoice">
                {editing
                  ? <input value={draft.invoice ?? ''} onChange={(e) => set('invoice', e.target.value)} />
                  : <span className="field-static">{item.invoice ?? '—'}</span>}
              </Field>
             
             
              <Field label="Status">
                {editing ? (
                  <select value={draft.status ?? 'Active'} onChange={(e) => set('status', e.target.value)}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                ) : <Pill cls={item.status === 'Active' ? 'pill-green' : 'pill-red'}>{item.status ?? '—'}</Pill>}
              </Field>
            </div>
            <Field label="Description">
              {editing
                ? <textarea value={draft.description ?? ''} onChange={(e) => set('description', e.target.value)} />
                : <span className="field-static">{item.description ?? '—'}</span>}
            </Field>
          </div>

          <div className="wh-stock-table">
            <h4 style={{ margin: '0 0 8px' }}>Stock by Warehouse</h4>
            {item.byWarehouse.length === 0 ? <span className="muted">No stock recorded.</span> : (
              <table className="dtable">
                <thead><tr><th>Warehouse</th><th style={{ textAlign: 'right' }}>Quantity</th></tr></thead>
                <tbody>
                  {item.byWarehouse.map((w) => (
                    <tr key={w.warehouseId}>
                      <td>{w.warehouseName}</td>
                      <td style={{ textAlign: 'right' }}>{w.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="subpanel">
            <h4>Barcode Generator</h4>
            <div className="form-grid-2">
              <Field label="Office Serial Number">
                {draft.officeSerialNo ? (
                  <span className="field-static mono"><b>{formatOfficeSerial(draft.officeSerialNo)}</b></span>
                ) : editing ? (
                  <div className="serial-input-row">
                    <input className="mono" value="" readOnly disabled placeholder="Not assigned" />
                    <button type="button" onClick={assignOfficeSerial} disabled={serialBusy}>
                      {serialBusy ? '…' : 'Generate'}
                    </button>
                  </div>
                ) : <span className="field-static muted">Not assigned — use Edit to generate one.</span>}
              </Field>
              <Field label="Sticker Size">
                <StickerSizeSelect
                  sizeKey={sizeKey}
                  customW={customW}
                  customH={customH}
                  onChangeKey={setSizeKey}
                  onChangeCustom={(w, h) => { setCustomW(w); setCustomH(h); }}
                />
              </Field>
            </div>
            <StickerPreview
              name={item.name}
              itemCode={item.itemCode ?? ''}
              officeSerialNo={draft.officeSerialNo ?? ''}
              size={resolvedSize}
            />
          </div>

          <div className="modal-actions">
            {editing ? (
              <>
                <button type="button" className="btn-secondary" onClick={() => { setDraft(item); setEditing(false); }} disabled={saving}>Cancel</button>
                <button type="button" className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
              </>
<<<<<<< HEAD
            ) : readOnly ? (
              <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            ) : (
              <>
                <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    // Snap a legacy free-text category onto the fixed list so the
                    // dropdown and what actually gets saved cannot disagree.
                    setDraft((d) => (d ? { ...d, category: bucketForCategory(d.category) } : d));
                    setEditing(true);
                  }}
                >
                  Edit
                </button>
              </>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

// ===========================================================================
// STOCK PAGE
<<<<<<< HEAD
//
// Filters (category / brand / warehouse / status / search) narrow the table,
// and every export writes exactly what those filters left on screen — the
// "All stock" entry is the one deliberate exception.
// ===========================================================================

/** Money for CSV cells: a bare number Excel can sum, blank when unpriced. */
const csvMoney = (v: number | null | undefined): string =>
  v === null || v === undefined || Number.isNaN(Number(v)) ? '' : Number(v).toFixed(2);

/**
 * One flat, already-formatted row per line of the CSV. Building these first
 * means the subtotal / grand-total lines are ordinary rows and the column list
 * stays a plain field pick.
 */
interface StockExportRow {
  no: string;
  itemCode: string;
  itemName: string;
  category: string;
  brand: string;
  modelNo: string;
  productType: string;
  officeSerial: string;
  quantity: number | string;
  reorderLevel: string;
  stockStatus: string;
  costPrice: string;
  sellingPrice: string;
  stockValue: string;
  warehouses: string;
}

const STOCK_CSV_COLUMNS: CsvColumn<StockExportRow>[] = [
  { header: '#', value: (r) => r.no },
  { header: 'Item Code', value: (r) => r.itemCode },
  { header: 'Item', value: (r) => r.itemName },
  { header: 'Category', value: (r) => r.category },
  { header: 'Brand', value: (r) => r.brand },
  { header: 'Model No', value: (r) => r.modelNo },
  { header: 'Product Type', value: (r) => r.productType },
  { header: 'Office Serial', value: (r) => r.officeSerial },
  { header: 'Quantity', value: (r) => r.quantity },
  { header: 'Reorder Level', value: (r) => r.reorderLevel },
  { header: 'Stock Status', value: (r) => r.stockStatus },
  { header: 'Cost Price (LKR)', value: (r) => r.costPrice },
  { header: 'Selling Price (LKR)', value: (r) => r.sellingPrice },
  { header: 'Stock Value (LKR)', value: (r) => r.stockValue },
  { header: 'By Warehouse', value: (r) => r.warehouses },
];

const BLANK_EXPORT_ROW: StockExportRow = {
  no: '', itemCode: '', itemName: '', category: '', brand: '', modelNo: '',
  productType: '', officeSerial: '', quantity: '', reorderLevel: '',
  stockStatus: '', costPrice: '', sellingPrice: '', stockValue: '', warehouses: '',
};

type StockRow = StockSummary & { categoryBucket: ItemCategory };

const stockStatusLabel = (r: StockSummary): string =>
  r.totalQuantity === 0 ? 'Out of Stock' : r.lowStock ? 'Low' : 'In Stock';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** All stock, only what has fallen low, or only what has run out. */
type StatusFilter = 'ALL' | 'LOW' | 'OUT';

export default function StockPage({ readOnly = false }: { readOnly?: boolean } = {}) {
=======
// ===========================================================================
export default function StockPage() {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [rows, setRows] = useState<StockSummary[]>([]);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [q, setQ] = useState('');
<<<<<<< HEAD
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('All');
  const [brandFilter, setBrandFilter] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<number | ''>('');
  const [error, setError] = useState('');
  const [showAddStock, setShowAddStock] = useState(false);
  const [detailsItemId, setDetailsItemId] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
=======
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('All');
  const [error, setError] = useState('');
  const [showAddStock, setShowAddStock] = useState(false);
  const [detailsItemId, setDetailsItemId] = useState<number | null>(null);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const loadRows = useCallback(
    () => get<StockSummary[]>('/api/inv/stock').then(setRows).catch((e) => setError((e as Error).message)),
    [],
  );
  const loadItems = useCallback(
    () => get<Item[]>('/api/inv/items').then(setAllItems).catch(() => {}),
    [],
  );

  useEffect(() => {
    loadRows();
    loadItems();
    get<WarehouseOption[]>('/api/inv/warehouses').then(setWarehouses).catch(() => {});
  }, [loadRows, loadItems]);

  const refreshAll = useCallback(() => { loadRows(); loadItems(); }, [loadRows, loadItems]);

  // Index items by id once instead of scanning the array per table row.
  const itemsById = useMemo(() => {
    const m = new Map<number, Item>();
    for (const it of allItems) m.set(it.id, it);
    return m;
  }, [allItems]);

<<<<<<< HEAD
  const rowsWithCategory = useMemo<StockRow[]>(
=======
  const rowsWithCategory = useMemo(
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    () => rows.map((r) => ({ ...r, categoryBucket: bucketForCategory(r.category) })),
    [rows],
  );

<<<<<<< HEAD
  const brandOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => (r.brand ?? '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [rows],
  );
=======
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: rows.length };
    for (const tab of ITEM_CATEGORIES) counts[tab] = 0;
    for (const r of rowsWithCategory) counts[r.categoryBucket] = (counts[r.categoryBucket] ?? 0) + 1;
    return counts;
  }, [rowsWithCategory, rows.length]);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rowsWithCategory.filter((r) => {
      if (statusFilter === 'LOW' && !r.lowStock) return false;
      if (statusFilter === 'OUT' && r.totalQuantity !== 0) return false;
      if (categoryTab !== 'All' && r.categoryBucket !== categoryTab) return false;
<<<<<<< HEAD
      if (brandFilter && (r.brand ?? '').trim() !== brandFilter) return false;
      if (warehouseFilter !== '' && !r.byWarehouse.some((w) => w.warehouseId === warehouseFilter)) return false;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      if (!n) return true;
      const item = itemsById.get(r.itemId);
      return [r.itemName, r.itemCode, r.category, r.brand, item?.officeSerialNo, item?.serial, item?.modelNo]
        .some((v) => (v ?? '').toLowerCase().includes(n));
    });
<<<<<<< HEAD
  }, [rowsWithCategory, q, statusFilter, categoryTab, brandFilter, warehouseFilter, itemsById]);
=======
  }, [rowsWithCategory, q, statusFilter, categoryTab, itemsById]);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const lowCount = useMemo(() => rows.filter((r) => r.lowStock).length, [rows]);
  const outCount = useMemo(() => rows.filter((r) => r.totalQuantity === 0).length, [rows]);

<<<<<<< HEAD
  const filtersOn =
    !!q.trim() || statusFilter !== 'ALL' || categoryTab !== 'All' || !!brandFilter || warehouseFilter !== '';

  const clearFilters = () => {
    setQ('');
    setStatusFilter('ALL');
    setCategoryTab('All');
    setBrandFilter('');
    setWarehouseFilter('');
  };

  /** Cost price is optional, so an unpriced item contributes nothing to value. */
  const stockValueOf = useCallback((r: StockSummary) => {
    const cost = itemsById.get(r.itemId)?.costPrice;
    return cost == null ? 0 : Number(cost) * r.totalQuantity;
  }, [itemsById]);

  // ---- CSV ----------------------------------------------------------------
  const toExportRow = useCallback((r: StockRow, index: number): StockExportRow => {
    const item = itemsById.get(r.itemId);
    const value = item?.costPrice == null ? null : Number(item.costPrice) * r.totalQuantity;
    return {
      no: String(index + 1),
      itemCode: r.itemCode ?? '',
      itemName: r.itemName,
      category: r.categoryBucket,
      brand: r.brand ?? '',
      modelNo: item?.modelNo ?? '',
      productType: item?.productType ?? '',
      officeSerial: item?.officeSerialNo ? formatOfficeSerial(item.officeSerialNo) : '',
      quantity: r.totalQuantity,
      reorderLevel: r.reorderLevel == null ? '' : String(r.reorderLevel),
      stockStatus: stockStatusLabel(r),
      costPrice: csvMoney(item?.costPrice),
      sellingPrice: csvMoney(item?.sellingPrice),
      stockValue: csvMoney(value),
      warehouses: r.byWarehouse.map((w) => `${w.warehouseName}: ${w.quantity}`).join(' | '),
    };
  }, [itemsById]);

  /** Flat list, one line per item, in the order shown on screen. */
  const flatExport = useCallback(
    (source: StockRow[]) => source.map(toExportRow),
    [toExportRow],
  );

  /**
   * The same rows sorted into category blocks, each closed by a subtotal line,
   * with a grand total at the foot — the shape the store hands to accounts.
   */
  const categoryWiseExport = useCallback((source: StockRow[]): StockExportRow[] => {
    const out: StockExportRow[] = [];
    let runningValue = 0;
    for (const category of ITEM_CATEGORIES) {
      const group = source.filter((r) => r.categoryBucket === category);
      if (group.length === 0) continue;
      group.forEach((r, i) => out.push(toExportRow(r, i)));
      const units = group.reduce((s, r) => s + r.totalQuantity, 0);
      const value = group.reduce((s, r) => s + stockValueOf(r), 0);
      runningValue += value;
      out.push({
        ...BLANK_EXPORT_ROW,
        itemName: `Subtotal — ${category} (${group.length} item${group.length === 1 ? '' : 's'})`,
        category,
        quantity: units,
        stockValue: csvMoney(value),
      });
      out.push({ ...BLANK_EXPORT_ROW });
    }
    out.push({
      ...BLANK_EXPORT_ROW,
      itemName: `GRAND TOTAL (${source.length} item${source.length === 1 ? '' : 's'})`,
      quantity: source.reduce((s, r) => s + r.totalQuantity, 0),
      stockValue: csvMoney(runningValue),
    });
    return out;
  }, [toExportRow, stockValueOf]);

  const runExport = (kind: 'view' | 'category' | 'all') => {
    setExportOpen(false);
    if (kind === 'view') {
      exportCsv(`stock-${categoryTab === 'All' ? 'all' : slug(categoryTab)}`, STOCK_CSV_COLUMNS, flatExport(shown));
    } else if (kind === 'category') {
      exportCsv('stock-category-wise', STOCK_CSV_COLUMNS, categoryWiseExport(shown));
    } else {
      exportCsv('stock-full-category-wise', STOCK_CSV_COLUMNS, categoryWiseExport(rowsWithCategory));
    }
  };

  return (
    <div className="stock-page stock-wide">
      {error && <div className="error">{error}</div>}

      <div className="panel">
        <div className="panel-head stock-toolbar">
          <div className="stock-filters">
            <label className="filter-field">
              <span className="tbar-label">Stock status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              >
                <option value="ALL">All stock ({rows.length})</option>
                <option value="LOW">Low stock ({lowCount})</option>
                <option value="OUT">Out of stock ({outCount})</option>
              </select>
            </label>

            <label className="filter-field">
              <span className="tbar-label">Category</span>
              <select value={categoryTab} onChange={(e) => setCategoryTab(e.target.value as CategoryTab)}>
                {CATEGORY_TABS.map((tab) => (
                  <option key={tab} value={tab}>{tab === 'All' ? 'All categories' : tab}</option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              <span className="tbar-label">Brand</span>
              <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)}>
                <option value="">All brands</option>
                {brandOptions.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>

            <label className="filter-field">
              <span className="tbar-label">Warehouse</span>
              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">All warehouses</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.warehouseName}</option>)}
              </select>
            </label>

            <div className="filter-field grow">
              <span className="tbar-label">Search</span>
              <SearchBox value={q} onChange={setQ} placeholder="Search..." />
            </div>

            <div className="filter-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
                Clear filters
              </button>

              <div className="export-menu">
                <button
                  type="button"
                  className="btn btn-export"
                  onClick={() => setExportOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={exportOpen}
                  disabled={rows.length === 0}
                >
                  <IcDownload width={16} height={16} /> Download Excel <span className="caret">▾</span>
                </button>
                {exportOpen && (
                  <>
                    <div className="export-backdrop" onClick={() => setExportOpen(false)} />
                    <div className="export-pop" role="menu">
                      <button type="button" role="menuitem" onClick={() => runExport('view')} disabled={shown.length === 0}>
                        <b>Current view</b>
                        <small>{shown.length} item{shown.length === 1 ? '' : 's'} — exactly what the filters left</small>
                      </button>
                      <button type="button" role="menuitem" onClick={() => runExport('category')} disabled={shown.length === 0}>
                        <b>Category-wise (filtered)</b>
                        <small>Grouped by category, subtotals + grand total</small>
                      </button>
                      <button type="button" role="menuitem" onClick={() => runExport('all')}>
                        <b>All stock, category-wise</b>
                        <small>{rows.length} item{rows.length === 1 ? '' : 's'} — ignores every filter</small>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="stock-result-line">
          Showing <b>{shown.length}</b> of <b>{rows.length}</b> products
          {categoryTab !== 'All' && <> in <b>{categoryTab}</b></>}
          {brandFilter && <> · brand <b>{brandFilter}</b></>}
          {warehouseFilter !== '' && <> · <b>{warehouses.find((w) => w.id === warehouseFilter)?.warehouseName}</b></>}
          <span className="muted"> · click a row for full product details</span>
        </div>

        <div className="panel-body stock-table-wrap">
          <table className="dtable stock-table">
=======
  return (
    <div className="stock-page">
     
      {error && <div className="error">{error}</div>}

      <div className="panel" style={{ marginBottom: 12 }}>
        <div className="category-tabs">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`chip-tab${categoryTab === tab ? ' on' : ''}`}
              onClick={() => setCategoryTab(tab)}
            >
              {tab} ({categoryCounts[tab] ?? 0})
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div className="seg-filter">
            <button type="button" className={statusFilter === 'ALL' ? 'on' : ''} onClick={() => setStatusFilter('ALL')}>All ({rows.length})</button>
            <button type="button" className={statusFilter === 'LOW' ? 'on' : ''} onClick={() => setStatusFilter('LOW')}>Low ({lowCount})</button>
            <button type="button" className={statusFilter === 'OUT' ? 'on' : ''} onClick={() => setStatusFilter('OUT')}>Out ({outCount})</button>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <SearchBox value={q} onChange={setQ} placeholder="Search..." />
           
          </div>
        </div>

        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <thead>
              <tr>
                <th>Code</th>
                <th>Item</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Office Serial</th>
                <th style={{ textAlign: 'right' }}>Quantity</th>
<<<<<<< HEAD
                <th style={{ textAlign: 'right' }}>Reorder</th>
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                <th>Status</th>
                <th>By Warehouse</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const out = r.totalQuantity === 0;
                const item = itemsById.get(r.itemId);
                return (
                  <tr key={r.itemId} className="row-link" onClick={() => setDetailsItemId(r.itemId)} title="Click to view product details">
                    <td className="doc">{r.itemCode ?? '—'}</td>
                    <td><b>{r.itemName}</b></td>
                    <td>{r.category ?? '—'}</td>
                    <td>{r.brand ?? '—'}</td>
                    <td className="serial-cell">{item?.officeSerialNo ? formatOfficeSerial(item.officeSerialNo) : '—'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: out ? 'var(--red)' : r.lowStock ? 'var(--amber)' : 'var(--green)' }}>{r.totalQuantity}</td>
<<<<<<< HEAD
                    <td style={{ textAlign: 'right' }} className="muted">{r.reorderLevel ?? '—'}</td>
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    <td>{out ? <Pill cls="pill-red">Out of Stock</Pill> : r.lowStock ? <Pill cls="pill-amber">Low</Pill> : <Pill cls="pill-green">In Stock</Pill>}</td>
                    <td>
                      {r.byWarehouse.length === 0 ? <span className="muted">—</span> :
                        r.byWarehouse.map((w) => (
                          <span key={w.warehouseId} className="chip" style={{ marginRight: 6 }}>
                            {w.warehouseName}: <b>{w.quantity}</b>
                          </span>
                        ))}
                    </td>
                  </tr>
                );
              })}
<<<<<<< HEAD
              {shown.length === 0 && (
                <tr>
                  <td colSpan={9} className="empty">
                    No items match{filtersOn ? ' the current filters.' : '.'}
                  </td>
                </tr>
              )}
=======
              {shown.length === 0 && <tr><td colSpan={8} className="empty">No items match.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>

      {showAddStock && (
        <AddStockModal
          warehouses={warehouses}
          existingItems={allItems}
          onClose={() => setShowAddStock(false)}
          onSaved={refreshAll}
          initialMode="existing"
        />
      )}

      {detailsItemId !== null && (
        <ItemDetailsModal
          itemId={detailsItemId}
          byWarehouse={rows.find((r) => r.itemId === detailsItemId)?.byWarehouse ?? []}
          onClose={() => setDetailsItemId(null)}
          onSaved={refreshAll}
<<<<<<< HEAD
          readOnly={readOnly}
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        />
      )}
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
