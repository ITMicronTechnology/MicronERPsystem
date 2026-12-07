/* Sidebar icons for the Admin / System Admin portal. Same stroke style as
 * components/icons (24 × 24, 1.8 stroke, round caps); the shared ones are
 * re-used from there so the portals stay consistent. */
import { SVGProps } from 'react';
import {
  IcBarcode, IcBox, IcChart, IcClipboard, IcDashboard, IcLayers, IcMail,
  IcTransfer, IcTruck,
} from '../components/icons';

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, ...p,
});

const IcMonitor = (p: P) => (<svg {...base(p)}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>);
const IcBriefcase = (p: P) => (<svg {...base(p)}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></svg>);
const IcIdBadge = (p: P) => (<svg {...base(p)}><rect x="4" y="3" width="16" height="18" rx="2" /><circle cx="12" cy="10" r="3" /><path d="M8 17c.8-1.8 2.2-2.6 4-2.6s3.2.8 4 2.6" /></svg>);
const IcBuilding = (p: P) => (<svg {...base(p)}><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /><path d="M16 9h2a2 2 0 0 1 2 2v10M3 21h18" /><path d="M8 7h4M8 11h4M8 15h4" /></svg>);
const IcFactory = (p: P) => (<svg {...base(p)}><path d="M3 21V10l6 3V10l6 3V6l6-3v18H3Z" /><path d="M7 17h2M12 17h2M17 17h2" /></svg>);
const IcWrench = (p: P) => (<svg {...base(p)}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z" /></svg>);
const IcActivity = (p: P) => (<svg {...base(p)}><path d="M3 12h4l3-8 4 16 3-8h4" /></svg>);
const IcCalendar = (p: P) => (<svg {...base(p)}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 11h18" /></svg>);
const IcCalendarCheck = (p: P) => (<svg {...base(p)}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 11h18" /><path d="m9 16 2 2 4-4" /></svg>);
const IcUserList = (p: P) => (<svg {...base(p)}><circle cx="8" cy="8" r="3.5" /><path d="M2 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 7h6M16 11h6M18 15h4" /></svg>);
const IcCartBag = (p: P) => (<svg {...base(p)}><path d="M6 7h12l-1 13H7L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>);
const IcInvoice = (p: P) => (<svg {...base(p)}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></svg>);
const IcReturn = (p: P) => (<svg {...base(p)}><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></svg>);
const IcPie = (p: P) => (<svg {...base(p)}><path d="M21 12a9 9 0 1 1-9-9v9h9Z" /><path d="M15 3.5A9 9 0 0 1 20.5 9H15V3.5Z" /></svg>);
const IcReport = (p: P) => (<svg {...base(p)}><path d="M6 3h9l4 4v14H6z" /><path d="M9 17v-3M12 17v-6M15 17v-4" /></svg>);
const IcInbox = (p: P) => (<svg {...base(p)}><path d="M3 13h5l1 3h6l1-3h5" /><path d="M5 5h14l2 8v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6l2-8Z" /></svg>);
const IcStethoscope = (p: P) => (<svg {...base(p)}><path d="M5 3v6a5 5 0 0 0 10 0V3" /><path d="M10 14v2a5 5 0 0 0 10 0v-2" /><circle cx="20" cy="12" r="2" /></svg>);
const IcHandshake = (p: P) => (<svg {...base(p)}><path d="m11 17 2 2a2 2 0 0 0 3-3" /><path d="m14 14 2.5 2.5a2 2 0 0 0 3-3l-4-4a3 3 0 0 0-4 0l-.9.9a1.5 1.5 0 0 1-2.1-2.1L11 6" /><path d="M3 12l3-3 3 1M21 12l-3-3" /></svg>);
const IcTool = (p: P) => (<svg {...base(p)}><path d="M4 20h16M6 20V9l6-5 6 5v11" /><path d="M10 20v-5h4v5" /></svg>);
const IcGrid = (p: P) => (<svg {...base(p)}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>);
const IcWarehouse = (p: P) => (<svg {...base(p)}><path d="M3 21V9l9-6 9 6v12" /><path d="M7 21v-8h10v8M7 17h10" /></svg>);
const IcHistory = (p: P) => (<svg {...base(p)}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></svg>);
const IcSitemap = (p: P) => (<svg {...base(p)}><rect x="9" y="3" width="6" height="5" rx="1" /><rect x="3" y="16" width="6" height="5" rx="1" /><rect x="15" y="16" width="6" height="5" rx="1" /><path d="M12 8v4M6 16v-4h12v4" /></svg>);
const IcShield = (p: P) => (<svg {...base(p)}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="M9.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z" /></svg>);
const IcUserCog = (p: P) => (<svg {...base(p)}><circle cx="9" cy="8" r="4" /><path d="M2 21c0-3.9 3.1-7 7-7 1.3 0 2.5.3 3.5.9" /><circle cx="18" cy="17" r="2.5" /><path d="M18 13v1.5M18 19.5V21M14 17h1.5M20.5 17H22" /></svg>);
const IcLedger = (p: P) => (<svg {...base(p)}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /><path d="M15.5 16.5l1 1 2-2" /></svg>);
const IcInboxMail = (p: P) => (<svg {...base(p)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>);
const IcUser = (p: P) => (<svg {...base(p)}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>);

/** Admin sidebar route → icon. */
export const ADMIN_NAV_ICON: Record<string, JSX.Element> = {
  /* MAIN */
  '/admin': <IcDashboard />,
  '/admin/jobs': <IcMonitor />,
  '/admin/delivery-jobs': <IcTruck />,
  '/admin/procurement-jobs': <IcBriefcase />,
  '/admin/accounts-jobs': <IcLedger />,
  '/admin/employees': <IcIdBadge />,
  '/admin/clients': <IcBuilding />,
  '/admin/suppliers': <IcFactory />,
  '/admin/supplier-stats': <IcChart />,
  '/admin/items': <IcBox />,
  '/admin/repair-items': <IcWrench />,
  '/admin/audit': <IcActivity />,
  /* LEAVE */
  '/admin/leaves': <IcCalendarCheck />,
  '/admin/my-leaves': <IcCalendar />,
  /* CUSTOMER MANAGEMENT */
  '/admin/customers/dashboard': <IcGrid />,
  '/admin/customers': <IcUserList />,
  '/admin/customers/orders': <IcCartBag />,
  '/admin/customers/invoices': <IcInvoice />,
  '/admin/customers/deliveries': <IcTransfer />,
  '/admin/customers/returns': <IcReturn />,
  '/admin/customers/communication': <IcMail />,
  '/admin/customers/analytics': <IcPie />,
  '/admin/customers/reports': <IcReport />,
  /* FORMS */
  '/admin/cm/intakes': <IcInbox />,
  '/admin/cm/diagnoses': <IcStethoscope />,
  '/admin/cm/deliveries': <IcHandshake />,
  '/admin/cm/installations': <IcTool />,
  /* INVENTORY */
  '/admin/inv': <IcLayers />,
  '/admin/inv/items': <IcBox />,
  '/admin/inv/stock': <IcWarehouse />,
  '/admin/inv/move': <IcTransfer />,
  '/admin/inv/serials': <IcBarcode />,
  '/admin/inv/catalog': <IcClipboard />,
  '/admin/inv/warehouses': <IcWarehouse />,
  '/admin/inv/movements': <IcHistory />,
  /* SYSTEM ADMIN */
  '/admin/sys/departments': <IcSitemap />,
  '/admin/sys/roles': <IcShield />,
  '/admin/sys/users': <IcUserCog />,
  /* MY ACCOUNT */
  '/admin/profile': <IcUser />,
  '/admin/messages': <IcInboxMail />,
};
