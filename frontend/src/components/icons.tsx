/* Clean, professional line icons (stroke-based, no emoji). */
import { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, ...p,
});

export const IcDashboard = (p: P) => (<svg {...base(p)}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>);
export const IcPromise = (p: P) => (<svg {...base(p)}><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2Z" /><path d="M9 13l2 2 4-4" /></svg>);
export const IcCustomers = (p: P) => (<svg {...base(p)}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>);
export const IcMail = (p: P) => (<svg {...base(p)}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 7 10 6 10-6" /></svg>);
export const IcTender = (p: P) => (<svg {...base(p)}><path d="M9 3h6a1 1 0 0 1 1 1v1H8V4a1 1 0 0 1 1-1Z" /><path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><path d="M8 11h8M8 15h5" /></svg>);
export const IcReading = (p: P) => (<svg {...base(p)}><path d="M2 5a2 2 0 0 1 2-2h6v16H4a2 2 0 0 0-2 2V5Z" /><path d="M22 5a2 2 0 0 0-2-2h-6v16h6a2 2 0 0 1 2 2V5Z" /></svg>);
export const IcBond = (p: P) => (<svg {...base(p)}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg>);
export const IcCart = (p: P) => (<svg {...base(p)}><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2 3h2l2.5 13.5a1 1 0 0 0 1 .8h9a1 1 0 0 0 1-.8L20 7H6" /></svg>);
export const IcCommission = (p: P) => (<svg {...base(p)}><path d="M4 3h16a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1Z" /><path d="M9 8h6M9 12h6M9 16h4" /></svg>);
export const IcTrendUp = (p: P) => (<svg {...base(p)}><path d="M3 17l6-6 4 4 8-8" /><path d="M17 7h4v4" /></svg>);
export const IcPlus = (p: P) => (<svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>);
export const IcSearch = (p: P) => (<svg {...base(p)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>);
export const IcClose = (p: P) => (<svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const IcExport = (p: P) => (<svg {...base(p)}><path d="M12 15V3" /><path d="m7 8 5-5 5 5" /><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></svg>);
<<<<<<< HEAD
/* Download: the same tray as IcExport, arrow pointing INTO it — the file comes
   down to the user, which is what every "Download Excel" button does. */
export const IcDownload = (p: P) => (<svg {...base(p)}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></svg>);
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export const IcFilter = (p: P) => (<svg {...base(p)}><path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z" /></svg>);
export const IcSettings = (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.17V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 6.6 19.4l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15H4.5a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 6 9.4l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 12 5.6V4.5a2 2 0 0 1 4 0v.09A1.65 1.65 0 0 0 19.4 6l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 21.4 12h.1a2 2 0 0 1 0 4h-.1Z" /></svg>);

/* ---- store module icons ---- */
export const IcBox = (p: P) => (<svg {...base(p)}><path d="M21 8l-9-5-9 5v8l9 5 9-5V8Z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>);
export const IcLayers = (p: P) => (<svg {...base(p)}><path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="m3 13 9 5 9-5M3 18l9 5 9-5" /></svg>);
export const IcTruck = (p: P) => (<svg {...base(p)}><path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" /><circle cx="7" cy="18" r="1.6" /><circle cx="17.5" cy="18" r="1.6" /></svg>);
export const IcTransfer = (p: P) => (<svg {...base(p)}><path d="M4 8h13l-3-3M20 16H7l3 3" /></svg>);
export const IcClipboard = (p: P) => (<svg {...base(p)}><rect x="8" y="3" width="8" height="4" rx="1" /><path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><path d="M9 12h6M9 16h4" /></svg>);
export const IcBarcode = (p: P) => (<svg {...base(p)}><path d="M4 5v14M7 5v14M10 5v14M13 5v10M13 17v2M16 5v14M20 5v14" /></svg>);
export const IcPrinter = (p: P) => (<svg {...base(p)}><path d="M6 9V3h12v6" /><rect x="6" y="13" width="12" height="8" rx="1" /><path d="M6 17H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2" /></svg>);
export const IcWarning = (p: P) => (<svg {...base(p)}><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v5M12 18h.01" /></svg>);
export const IcPackagePlus = (p: P) => (<svg {...base(p)}><path d="M21 10V8l-9-5-9 5v8l9 5 4-2.2" /><path d="M3 8l9 5 9-5" /><path d="M18 15v6M15 18h6" /></svg>);
export const IcChart = (p: P) => (<svg {...base(p)}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>);
export const IcValue = (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 7v10M9.5 9.5a2.5 2 0 0 1 2.5-1.5c1.4 0 2.5.7 2.5 1.8 0 2.4-5 1.6-5 4 0 1.1 1.1 1.9 2.5 1.9a2.6 2 0 0 0 2.5-1.4" /></svg>);
<<<<<<< HEAD

/* Sidebar: Messages. */
export const IcMessage = (p: P) => (<svg {...base(p)}><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" /><path d="M8 10h8M8 13h5" /></svg>);
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
