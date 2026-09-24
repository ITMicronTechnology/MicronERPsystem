import type { CSSProperties } from 'react';
import { StickerData, day } from '../../api/storeTypes';

/* ================================================================
   Sticker sizes — all dimensions in millimetres.
   These render at true physical size when printed.
   ================================================================ */
export type StickerSize = { id: string; label: string; w: number; h: number; use?: string };

export const STICKER_SIZES: StickerSize[] = [
  { id: '20x10',   label: '20 × 10 mm',   w: 20,  h: 10,  use: 'RAM, SSD, USB drives, adapters, small components' },
  { id: '30x15',   label: '30 × 15 mm',   w: 30,  h: 15,  use: 'Cables, keyboards, mice, routers, switches, IP phones' },
  { id: '40x20',   label: '40 × 20 mm',   w: 40,  h: 20,  use: 'Monitors, printers, docking stations, UPS, external drives' },
  { id: '50x20',   label: '50 × 20 mm',   w: 50,  h: 20,  use: 'Laptops, desktop PCs, servers, all-in-one PCs' },
  { id: '75x50',   label: '75 × 50 mm',   w: 75,  h: 50,  use: 'Boxes, cartons, storage bins, shipping labels' },
  { id: '100x100', label: '100 × 100 mm', w: 100, h: 100, use: 'Pallets, large cartons, mixed-goods labels' },
  { id: '58x40',   label: '58 × 40 mm',   w: 58,  h: 40,  use: 'Thermal receipt-printer labels' },
  { id: '75x30',   label: '75 × 30 mm',   w: 75,  h: 30,  use: 'Shelf-edge and bin labels' },
];

export const DEFAULT_SIZE: StickerSize = STICKER_SIZES[3]; // 50 × 20

/** Suggest a sensible label size from a product's category name. */
export function sizeForCategory(category?: string | null): StickerSize {
  const c = (category ?? '').toLowerCase();
  if (/(ram|ssd|nvme|usb|adapter|memory|module|dongle)/.test(c)) return STICKER_SIZES[0];
  if (/(cable|keyboard|mouse|mice|router|switch|phone|headset)/.test(c)) return STICKER_SIZES[1];
  if (/(monitor|printer|dock|ups|external|scanner|projector)/.test(c)) return STICKER_SIZES[2];
  if (/(laptop|desktop|\bpc\b|server|all.?in.?one|workstation)/.test(c)) return STICKER_SIZES[3];
  if (/(box|carton|bin|ship|pallet)/.test(c)) return STICKER_SIZES[4];
  return DEFAULT_SIZE;
}

/** CSS px per millimetre at 96dpi — used to scale the on-screen preview. */
export const PX_PER_MM = 3.7795;

/* ================================================================
   Code 39 barcode (full alphanumeric: 0-9 A-Z and - . space).
   Serials mix letters + digits, so we need the complete set.
   ================================================================ */
const CODE39: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw', 'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn',
  'F': 'nnwnwwnnn', 'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
  'K': 'wnnnnnnww', 'L': 'nnwnnnnww', 'M': 'wnwnnnnwn', 'N': 'nnnnwnnww', 'O': 'wnnnwnnwn',
  'P': 'nnwnwnnwn', 'Q': 'nnnnnnwww', 'R': 'wnnnnnwwn', 'S': 'nnwnnnwwn', 'T': 'nnnnwnwwn',
  'U': 'wwnnnnnnw', 'V': 'nwwnnnnnw', 'W': 'wwwnnnnnn', 'X': 'nwnnwnnnw', 'Y': 'wwnnwnnnn',
  'Z': 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
};

/**
 * Render a Code 39 barcode as SVG. The SVG fills its container width, so the
 * sticker layout controls the physical size and the bars always stay crisp.
 */
export function Barcode({ value, className }: { value: string; className?: string }) {
  const clean = (value || '').toUpperCase().replace(/[^0-9A-Z\-. ]/g, '');
  const chars = ('*' + clean + '*').split('');
  const narrow = 1, wide = 3, quiet = 10, height = 60;
  const bars: { x: number; w: number }[] = [];
  let x = quiet;
  for (const ch of chars) {
    const pat = CODE39[ch];
    if (!pat) continue;
    for (let i = 0; i < 9; i++) {
      const w = pat[i] === 'w' ? wide : narrow;
      if (i % 2 === 0) bars.push({ x, w }); // even element = bar
      x += w;
    }
    x += narrow; // inter-character gap
  }
  const width = x - narrow + quiet;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Barcode ${clean}`}
    >
      <rect x="0" y="0" width={width} height={height} fill="#fff" />
      {bars.map((b, i) => <rect key={i} x={b.x} y="0" width={b.w} height={height} fill="#000" />)}
    </svg>
  );
}

/* ================================================================
   Sticker — adapts its layout to the chosen physical size.
   micro  (h < 14mm): name + barcode + code only
   compact(h < 24mm): brand row + name + serial + barcode
   full   (h ≥ 24mm): brand row + centred details + barcode footer
   ================================================================ */
const cap = (v: number, m: number) => Math.min(v, m);

export function Sticker({ s, size = DEFAULT_SIZE }: { s: StickerData; size?: StickerSize }) {
  const { w, h } = size;
  const tier = h < 14 ? 'micro' : h < 24 ? 'compact' : 'full';

  const f =
    tier === 'micro'
      ? { brand: 0, tag: 0, name: h * 0.24, meta: 0, code: h * 0.18, bc: h * 0.42, pad: h * 0.07, nl: 1, ml: 0 }
      : tier === 'compact'
      ? { brand: h * 0.14, tag: h * 0.11, name: h * 0.17, meta: h * 0.10, code: h * 0.13, bc: h * 0.32, pad: h * 0.07, nl: 1, ml: 1 }
      : { brand: cap(h * 0.085, 4.5), tag: cap(h * 0.055, 3), name: cap(h * 0.08, 7), meta: cap(h * 0.05, 3.4), code: cap(h * 0.058, 3.4), bc: cap(h * 0.22, 20), pad: cap(h * 0.05, 3.2), nl: 2, ml: 4 };

  const vars = {
    '--w': `${w}mm`, '--h': `${h}mm`, '--pad': `${f.pad}mm`,
    '--f-brand': `${f.brand}mm`, '--f-tag': `${f.tag}mm`, '--f-name': `${f.name}mm`,
    '--f-meta': `${f.meta}mm`, '--f-code': `${f.code}mm`, '--f-bc': `${f.bc}mm`,
    '--name-lines': f.nl, '--meta-lines': f.ml,
  } as CSSProperties;

  const status = (s.status ?? '').replace('_', ' ');
  const barcode = (
    <>
      <div className="mss-bc"><Barcode value={s.barcode ?? ''} /></div>
      {s.barcode && <div className="mss-num">{s.barcode}</div>}
    </>
  );

  if (tier === 'micro') {
    return (
      <div className="mss micro" style={vars}>
        <div className="mss-name">{s.itemName ?? '—'}</div>
        <div className="mss-spacer" />
        {barcode}
      </div>
    );
  }

  if (tier === 'compact') {
    return (
      <div className="mss compact" style={vars}>
        <div className="mss-hd">
          <div className="mss-brand"><span className="dot" />MICRON</div>
          <div className="mss-tag">{status}</div>
        </div>
        <div className="mss-name">{s.itemName ?? '—'}</div>
        <div className="mss-meta">
          S/N <b>{s.serialNo}</b>{s.warrantyEndDate ? ` · Wty ${day(s.warrantyEndDate)}` : ''}
        </div>
        <div className="mss-spacer" />
        {barcode}
      </div>
    );
  }

  return (
    <div className="mss full" style={vars}>
      <div className="mss-hd">
        <div className="mss-brand"><span className="dot" />MICRON</div>
        <div className="mss-tag">{status}</div>
      </div>
      <div className="mss-body">
        <div className="mss-name">{s.itemName ?? '—'}</div>
        <div className="mss-meta">
          {s.itemCode && <><b>{s.itemCode}</b><br /></>}
          {(s.brand || s.model) && <>{s.brand}{s.model ? ` · ${s.model}` : ''}<br /></>}
          {s.category && <>{s.category}<br /></>}
          Serial <b>{s.serialNo}</b>
          {s.warrantyEndDate && <><br />Warranty till {day(s.warrantyEndDate)}</>}
        </div>
      </div>
      <div className="mss-foot-zone">{barcode}</div>
    </div>
  );
}

/* ================================================================
   StickerPreview — shows one sticker at true aspect ratio, enlarged
   for readability on screen (small labels scale up, big ones fit).
   ================================================================ */
export function StickerPreview({
  s, size, maxW = 330, maxH = 250,
}: { s: StickerData; size: StickerSize; maxW?: number; maxH?: number }) {
  const wpx = size.w * PX_PER_MM;
  const hpx = size.h * PX_PER_MM;
  const z = Math.min(maxW / wpx, maxH / hpx);
  const zoomLabel = z >= 1 ? `enlarged ×${z.toFixed(1)} for clarity` : `shown at ${Math.round(z * 100)}% to fit`;
  return (
    <div className="msp-stage no-print">
      <div className="msp-reserve" style={{ width: wpx * z, height: hpx * z }}>
        <div className="msp-scaled" style={{ width: wpx, height: hpx, transform: `scale(${z})` }}>
          <Sticker s={s} size={size} />
        </div>
      </div>
      <div className="msp-cap">{size.w} × {size.h} mm</div>
      {size.use && <div className="msp-sub">Recommended for {size.use}</div>}
      <div className="msp-zoom">Preview {zoomLabel} · prints at actual size</div>
    </div>
  );
}

/* ================================================================
   StickerStyles — scoped, self-contained CSS for the sticker,
   label studio, preview stage and detail modal. Render once.
   No generic .btn/.pill/.card rules, so nothing else is affected.
   ================================================================ */
export function StickerStyles() {
  return (
    <style>{`
    /* ---- sticker ---- */
    .mss{background:#fff;color:#0b0b12;width:var(--w);height:var(--h);border:0.25mm solid #d9d9e3;
      border-radius:1mm;overflow:hidden;display:flex;flex-direction:column;padding:var(--pad);
      font-family:ui-sans-serif,system-ui,"Segoe UI",Roboto,sans-serif}
    .mss-hd{display:flex;align-items:center;justify-content:space-between;gap:1mm;line-height:1}
    .mss-brand{font-weight:800;letter-spacing:.02em;color:#4338ca;font-size:var(--f-brand);
      display:flex;align-items:center;gap:.6mm}
    .mss-brand .dot{width:var(--f-brand);height:var(--f-brand);
      background:linear-gradient(135deg,#6366f1,#a855f7);border-radius:50%;display:inline-block;flex:none}
    .mss-tag{font-size:var(--f-tag);color:#6b7280;font-weight:700;text-transform:uppercase;letter-spacing:.03em}
    .mss-name{font-weight:700;font-size:var(--f-name);line-height:1.05;margin-top:.4mm;
      display:-webkit-box;-webkit-line-clamp:var(--name-lines);-webkit-box-orient:vertical;overflow:hidden}
    .mss-meta{font-size:var(--f-meta);color:#374151;line-height:1.25;margin-top:.5mm;
      display:-webkit-box;-webkit-line-clamp:var(--meta-lines);-webkit-box-orient:vertical;overflow:hidden}
    .mss-meta b{color:#111827;font-weight:600}
    .mss-spacer{flex:1 1 auto;min-height:.3mm}
    .mss-bc{width:100%;height:var(--f-bc);display:block}
    .mss-bc svg{display:block;width:100%;height:100%}
    .mss-num{text-align:center;font-family:ui-monospace,"SF Mono",monospace;font-size:var(--f-code);
      letter-spacing:.12em;color:#111827;margin-top:.3mm;font-weight:600;line-height:1;white-space:nowrap}
    .mss.full .mss-body{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;gap:.8mm}
    .mss.full .mss-foot-zone{border-top:0.3mm solid #e5e7eb;padding-top:1.4mm;margin-top:.8mm}
    .mss.full .mss-num{letter-spacing:.18em}

    /* ---- label studio ---- */
    .mst-card{background:#fff;border:1px solid #e6e7f0;border-radius:16px;overflow:hidden;
      box-shadow:0 1px 2px rgba(16,18,40,.04),0 14px 34px -22px rgba(16,18,40,.28)}
    .mst-head{display:flex;align-items:center;justify-content:space-between;gap:12px;
      padding:15px 20px;border-bottom:1px solid #eef0f7}
    .mst-eyebrow{font-size:11px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#4f46e5}
    .mst-head h2{margin:2px 0 0;font-size:15px;font-weight:700;letter-spacing:-.01em}
    .mst-grid{display:grid;grid-template-columns:1fr 384px}
    .mst-controls{padding:20px}
    .mst-lab{font-size:12px;font-weight:600;color:#6b7280;margin:0 0 7px}
    .mst-select{position:relative}
    .mst-select select{width:100%;appearance:none;font:inherit;font-size:14px;font-weight:600;color:#111827;
      padding:11px 38px 11px 13px;border:1.5px solid #e6e7f0;border-radius:11px;background:#fff;cursor:pointer}
    .mst-select select:focus{outline:none;border-color:#4f46e5;box-shadow:0 0 0 4px rgba(79,70,229,.12)}
    .mst-select .chev{position:absolute;right:12px;top:50%;transform:translateY(-50%);pointer-events:none;color:#6b7280}
    .mst-chips{display:grid;grid-template-columns:repeat(2,1fr);gap:9px;margin-top:16px}
    .mst-chip{text-align:left;border:1.5px solid #e6e7f0;background:#fff;border-radius:12px;padding:10px 12px;
      cursor:pointer;transition:border-color .14s,transform .14s,background .14s;font:inherit}
    .mst-chip:hover{border-color:#c7c9e6;transform:translateY(-1px)}
    .mst-chip.on{border-color:#4f46e5;background:linear-gradient(180deg,rgba(79,70,229,.06),rgba(124,58,237,.05))}
    .mst-chip .dim{font-size:13.5px;font-weight:700;font-variant-numeric:tabular-nums;color:#111827}
    .mst-chip.on .dim{color:#4f46e5}
    .mst-chip .use{font-size:11px;color:#6b7280;margin-top:2px;line-height:1.25;
      display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .mst-custom{display:flex;align-items:flex-end;gap:8px;margin-top:16px;padding-top:16px;border-top:1px dashed #e6e7f0}
    .mst-custom .fld{flex:1}
    .mst-custom input{width:100%;font:inherit;font-size:14px;padding:9px 11px;border:1.5px solid #e6e7f0;border-radius:10px}
    .mst-custom input:focus{outline:none;border-color:#4f46e5;box-shadow:0 0 0 4px rgba(79,70,229,.12)}
    .mst-x{color:#9aa0ad;font-weight:700;padding-bottom:9px}

    /* ---- preview stage (used by studio + modal) ---- */
    .msp-stage{background:radial-gradient(120% 120% at 50% 0%,#26234d 0%,#171633 72%);
      padding:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:13px}
    .mst-grid .msp-stage{border-left:1px solid #eef0f7}
    .msp-reserve{position:relative;display:grid;place-items:center;
      filter:drop-shadow(0 20px 30px rgba(0,0,0,.35))}
    .msp-scaled{transform-origin:center center}
    .msp-cap{color:#e7e8ff;font-size:12.5px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}
    .msp-sub{color:#a6a8d8;font-size:11px;text-align:center;max-width:300px;line-height:1.35}
    .msp-zoom{color:#8f92c9;font-size:10.5px;letter-spacing:.05em;text-transform:uppercase}

    /* ---- detail modal ---- */
    .msm-ov{position:fixed;inset:0;background:rgba(17,18,40,.55);backdrop-filter:blur(3px);
      display:grid;place-items:center;padding:24px;z-index:60;animation:msm-fade .12s ease-out}
    @keyframes msm-fade{from{opacity:0}to{opacity:1}}
    .msm{width:min(760px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:18px;
      box-shadow:0 30px 80px -20px rgba(16,18,40,.5);animation:msm-pop .16s ease-out}
    @keyframes msm-pop{from{transform:translateY(8px) scale(.99);opacity:.6}to{transform:none;opacity:1}}
    .msm-hd{display:flex;align-items:center;gap:12px;padding:17px 22px;border-bottom:1px solid #eef0f7}
    .msm-hd .brandmark{width:26px;height:26px;border-radius:8px;flex:none;
      background:linear-gradient(135deg,#6366f1,#a855f7)}
    .msm-hd .sn{font-size:17px;font-weight:800;letter-spacing:-.01em;font-family:ui-monospace,monospace}
    .msm-hd .close{margin-left:auto;border:1px solid #e6e7f0;background:#fff;border-radius:9px;width:32px;height:32px;
      cursor:pointer;color:#6b7280;font-size:17px;line-height:1;display:grid;place-items:center}
    .msm-hd .close:hover{background:#f6f7fb;color:#111827}
    .msm-body{display:grid;grid-template-columns:1fr 300px;gap:22px;padding:22px}
    .msm-dl{display:grid;grid-template-columns:auto 1fr;gap:10px 16px;font-size:13.5px;align-items:baseline;margin:0}
    .msm-dl dt{color:#6b7280;font-weight:500}
    .msm-dl dd{margin:0;font-weight:600;color:#111827}
    .msm-mono{font-family:ui-monospace,monospace;letter-spacing:.03em}
    .msm-side{background:#f4f5fb;border:1px solid #eef0f7;border-radius:14px;padding:16px;
      display:flex;flex-direction:column;align-items:center;gap:12px}
    .msm-side .msp-stage{border-radius:12px;width:100%;padding:16px 12px}
    .msm-foot{display:flex;justify-content:flex-end;gap:10px;padding:16px 22px;border-top:1px solid #eef0f7}

    @media (max-width:820px){
      .mst-grid{grid-template-columns:1fr}
      .mst-grid .msp-stage{border-left:0;border-top:1px solid #eef0f7}
      .msm-body{grid-template-columns:1fr}
    }

    /* ---- printing: only the sticker sheet reaches paper, at true mm ---- */
    .mss-printroot{display:none}
    .mss-sheet{display:flex;flex-wrap:wrap;gap:4mm;align-content:flex-start}
    .mss-sheet .mss{break-inside:avoid;page-break-inside:avoid}
    @media print{
      @page{margin:6mm}
      .no-print{display:none !important}
      .mss-printroot{display:block !important}
    }
    `}</style>
  );
}