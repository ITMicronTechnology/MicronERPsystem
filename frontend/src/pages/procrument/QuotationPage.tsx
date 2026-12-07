<<<<<<< HEAD
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Quotation, QuoteChannel, money, amt, day, num } from '../../api/commercialTypes';
import {
  ENTITY_CODES, QUOTATION_STATUSES, QuotationFull, QuoteCustomerReq,
  emptyCustomerReq, imageSrc, printApiBase, statusPill, statusUrl,
} from '../../api/quoteTypes';
import { ClientRec } from '../../api/types';
import { exportCsv, csvDate } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import QuotationPrint from './QuotationPrint';
import {
  SecHead, Tabs, SubCard, Field, MoneyInput, Pill,
=======
import { FormEvent, Fragment, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { Quotation, QuoteChannel, money, amt, num } from '../../api/commercialTypes';
import { ClientRec } from '../../api/types';
import { IcClose, IcExport, IcFilter } from '../../components/icons';
import {
  Crumbs, SecHead, Tabs, SubCard, Field, MoneyInput, SearchBox, AddButton, Pill, QUOTE_PILL,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
} from './ui';

export interface QChannelCfg {
  channel: QuoteChannel;
  apiBase: string;                 // '/api/proc/promises' | '/api/sales/quotations'
  usesChannelParam?: boolean;
  section: string;                 // breadcrumb / titles
<<<<<<< HEAD
  /** Drop the page heading beside the action buttons (the top bar already names the page). */
  hideHeading?: boolean;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  addLabel: string;
  dateMode: 'enter' | 'received';
  showReceivedMode?: boolean;
  showContactNo?: boolean;
  showClosingTime?: boolean;
  showSendingMethod?: boolean;
  showPromiseWorkflow?: boolean;
  showContactPerson?: boolean;
  showValidity?: boolean;
  showUploadedBy?: boolean;
  showCommission?: boolean;
  showComplementary?: boolean;
<<<<<<< HEAD
  /** Inline "Add customer" form posting to the channel's /customers endpoint. */
  showAddCustomer?: boolean;
  /** Read-only "View details" panel per row. */
  showViewDetails?: boolean;
  /** Customer dropdown lists key customers only; "Add customer" registers a key customer. */
  keyCustomersOnly?: boolean;
}

type Line = {
  item: string; description: string; pageYield: string; imageBase64: string | null;
  qty: number | null; vendor: string; brand: string; model: string; warranty: string;
  costPrice: number | null; quotedPrice: number | null; vatPercent: number | null;
};
const emptyLine = (): Line => ({
  item: '', description: '', pageYield: '', imageBase64: null,
  qty: 1, vendor: '', brand: '', model: '', warranty: '',
  costPrice: null, quotedPrice: null, vatPercent: 18,
});
const TABS = ['General', 'Items', 'Pricing', 'Delivery', 'Completion'];

/** Line images are stored inline on the quotation, so keep them small. */
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Legacy rows carry "Draft"/"Open"; keep the stored value selectable if so. */
const isKnownStatus = (s: string | null | undefined) =>
  QUOTATION_STATUSES.some(v => v === (s ?? '').toUpperCase());

/** Still waiting on the customer — neither won, lost nor cancelled. */
const AWAITING = ['DRAFT', 'SENT', 'PENDING', 'OPEN'];

export default function QuotationPage({ cfg }: { cfg: QChannelCfg }) {
  const [rows, setRows] = useState<QuotationFull[]>([]);
  const [clients, setClients] = useState<ClientRec[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confFilter, setConfFilter] = useState('');
  const [salesFilter, setSalesFilter] = useState('');
  const [doneFilter, setDoneFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
=======
}

type Line = { item: string; qty: number | null; vendor: string; brand: string; model: string; warranty: string; costPrice: number | null; quotedPrice: number | null; vatPercent: number | null };
const emptyLine = (): Line => ({ item: '', qty: 1, vendor: '', brand: '', model: '', warranty: '', costPrice: null, quotedPrice: null, vatPercent: 18 });
const TABS = ['General', 'Items', 'Pricing', 'Delivery', 'Completion'];

export default function QuotationPage({ cfg }: { cfg: QChannelCfg }) {
  const [rows, setRows] = useState<Quotation[]>([]);
  const [clients, setClients] = useState<ClientRec[]>([]);
  const [q, setQ] = useState('');
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [tab, setTab] = useState('General');
  const [f, setF] = useState<Record<string, any>>({});
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
<<<<<<< HEAD
  const [printId, setPrintId] = useState<number | null>(null);
  const [viewRow, setViewRow] = useState<QuotationFull | null>(null);
  const [custOpen, setCustOpen] = useState(false);
  const [cust, setCust] = useState<QuoteCustomerReq>(emptyCustomerReq());
  const [busyId, setBusyId] = useState<number | null>(null);
  const [custErr, setCustErr] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [refPreview, setRefPreview] = useState('');

  const custUrl = `/api/${cfg.apiBase.split('/')[2]}/customers`;

  /* The whole channel is loaded once; search and filters run in the browser so they react as you type. */
  const listUrl = cfg.usesChannelParam ? `${cfg.apiBase}?channel=${cfg.channel}` : cfg.apiBase;

  const load = () => get<QuotationFull[]>(listUrl).then(setRows).catch(e => setError(e.message));
  const loadClients = () => get<ClientRec[]>(custUrl).then(setClients).catch(() => {});

  useEffect(() => { load(); loadClients(); /* eslint-disable-next-line */ }, [cfg.channel]);

  /* Esc closes the top-most pop-up — unless the printed letter is open on top of it. */
  useEffect(() => {
    if (!formOpen && !viewRow && !custOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || printId != null) return;
      if (custOpen) setCustOpen(false);
      else if (formOpen) setFormOpen(false);
      else setViewRow(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [formOpen, viewRow, custOpen, printId]);

  /* Our Reference is issued by the server on save. Until then — or when the entity is
     switched on an existing record — show the reference the save will issue. */
  const entity = f.entityCode ?? 'MTH';
  const refPending = !editingId || !f.ourReference || !String(f.ourReference).startsWith(`${entity}/`);
  useEffect(() => {
    if (!formOpen || !refPending) { setRefPreview(''); return; }
    const p = new URLSearchParams({ entity });
    if (f.letterDate) p.set('date', f.letterDate);
    let live = true;
    get<{ ourReference: string }>(`${cfg.apiBase}/next-reference?${p}`)
      .then(r => { if (live) setRefPreview(r.ourReference); })
      .catch(() => { if (live) setRefPreview(''); });
    return () => { live = false; };
  }, [formOpen, refPending, entity, f.letterDate, cfg.apiBase]);

  const entryDate = (r: QuotationFull) => (cfg.dateMode === 'enter' ? r.enterDate : r.receivedDate);
  const customerOf = (r: QuotationFull) => r.customer?.customerName || r.customerName || '';

  const salesPeople = useMemo(
    () => [...new Set(rows.map(r => r.salesPerson?.trim()).filter((s): s is string => !!s))].sort(),
    [rows],
  );

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter(r => {
      if (statusFilter && (r.quotationStatus ?? '').toUpperCase() !== statusFilter) return false;
      if (entityFilter && (r.entityCode ?? '') !== entityFilter) return false;
      if (confFilter && r.orderConfirmation !== (confFilter === 'yes')) return false;
      if (doneFilter && r.jobComplete !== (doneFilter === 'done')) return false;
      if (salesFilter && (r.salesPerson ?? '').trim() !== salesFilter) return false;
      const d = (entryDate(r) ?? '').slice(0, 10);
      if (fromDate && (!d || d < fromDate)) return false;
      if (toDate && (!d || d > toDate)) return false;
      if (!needle) return true;
      return [r.quotationNo, r.ourReference, customerOf(r), r.subject, r.salesPerson, r.customerReference]
        .some(v => (v ?? '').toLowerCase().includes(needle));
    });
    /* eslint-disable-next-line */
  }, [rows, q, statusFilter, entityFilter, confFilter, doneFilter, salesFilter, fromDate, toDate]);

  const activeFilters = [statusFilter, entityFilter, confFilter, doneFilter, salesFilter, fromDate, toDate].filter(Boolean).length;
  const clearFilters = () => {
    setStatusFilter(''); setEntityFilter(''); setConfFilter(''); setDoneFilter(''); setSalesFilter(''); setFromDate(''); setToDate('');
  };

  const figures = useMemo(() => {
    let awaiting = 0, won = 0, lost = 0, value = 0, margin = 0;
    for (const r of visible) {
      const s = (r.quotationStatus ?? '').toUpperCase();
      if (AWAITING.includes(s)) awaiting++;
      if (s === 'WON') won++;
      if (s === 'LOST') lost++;
      value += r.grandTotal ?? 0; margin += r.profitMargin ?? 0;
    }
    const decided = won + lost;
    return { awaiting, won, value, margin, winRate: decided ? Math.round((won / decided) * 100) : null };
  }, [visible]);

  const doExport = () => {
    const cols: CsvColumn<QuotationFull>[] = [
      { header: 'Quotation No', value: r => r.quotationNo },
      { header: 'Our Reference', value: r => r.ourReference },
      { header: 'Entity', value: r => r.entityCode },
      { header: cfg.dateMode === 'enter' ? 'Enter Date' : 'Received Date', value: r => csvDate(entryDate(r)) },
      { header: 'Closing Date', value: r => csvDate(r.closingDate) },
      { header: 'Customer', value: r => customerOf(r) },
      { header: 'Customer Reference', value: r => r.customerReference },
      { header: 'Sales Person', value: r => r.salesPerson },
      { header: 'Subject', value: r => r.subject },
      { header: 'Status', value: r => (r.quotationStatus ?? '').toUpperCase() },
      { header: 'Sub Total', value: r => amt(r.subTotal ?? r.totalQuoted) },
      { header: 'VAT', value: r => amt(r.totalVat) },
      { header: 'Grand Total', value: r => amt(r.grandTotal) },
      { header: 'Profit Margin', value: r => amt(r.profitMargin) },
      { header: 'Order Confirmation', value: r => (r.orderConfirmation ? 'Confirmed' : 'Not Confirmed') },
      ...(cfg.showPromiseWorkflow ? [{ header: 'Done', value: (r: QuotationFull) => (r.jobComplete ? 'Done' : 'Not Done') }] : []),
      { header: 'Remark', value: r => r.remark },
    ];
    exportCsv(cfg.section.toLowerCase().replace(/[^a-z0-9]+/g, '-'), cols, visible);
  };
=======

  const listUrl = cfg.usesChannelParam ? `${cfg.apiBase}?channel=${cfg.channel}` : cfg.apiBase;
  const custUrl = `/api/${cfg.apiBase.split('/')[2]}/customers`;
  const load = () => {
    get<Quotation[]>(listUrl).then(setRows).catch(e => setError(e.message));
    get<ClientRec[]>(custUrl).then(setClients).catch(() => {});
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [cfg.channel]);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));
  const setLine = (i: number, k: keyof Line, v: any) => setLines(ls => ls.map((l, idx) => idx === i ? { ...l, [k]: v } : l));

  const totals = useMemo(() => {
    let cost = 0, quoted = 0, vat = 0, grand = 0, margin = 0;
    for (const l of lines) {
      const qy = l.qty ?? 0, cp = l.costPrice ?? 0, qp = l.quotedPrice ?? 0, vp = l.vatPercent ?? 0;
      const net = qp * qy, lvat = net * vp / 100;
      cost += cp * qy; quoted += net; vat += lvat; grand += net + lvat; margin += (qp - cp) * qy;
    }
    const marginPct = quoted > 0 ? (margin / quoted) * 100 : 0;
    return { cost, quoted, vat, grand, margin, marginPct };
  }, [lines]);

<<<<<<< HEAD
  const lineTotal = (l: Line) => (l.quotedPrice ?? 0) * (l.qty ?? 0);
  const lineMargin = (l: Line) => ((l.quotedPrice ?? 0) - (l.costPrice ?? 0)) * (l.qty ?? 0);

  const startCreate = () => {
    const t = new Date().toISOString().slice(0, 10);
    setF({
      enterDate: t, receivedDate: t, letterDate: t, entityCode: 'MTH', vatPercent: 18,
      quotationStatus: 'DRAFT', orderConfirmation: false, commission: false, jobComplete: false,
    });
    setLines([emptyLine()]); setEditingId(null); setTab('General'); setFormOpen(true);
    setViewRow(null); setError(''); setNotice('');
  };
  const startEdit = (row: QuotationFull) => {
    setF({ ...row, customerId: row.customer?.id ?? null });
    setLines(row.lines.length ? row.lines.map(l => ({
      item: l.item, description: l.description ?? '', pageYield: l.pageYield ?? '', imageBase64: l.imageBase64 ?? null,
      qty: l.qty, vendor: l.vendor ?? '', brand: l.brand ?? '', model: l.model ?? '', warranty: l.warranty ?? '',
      costPrice: l.costPrice, quotedPrice: l.quotedPrice, vatPercent: l.vatPercent,
    })) : [emptyLine()]);
    setEditingId(row.id); setTab('General'); setFormOpen(true); setViewRow(null); setError(''); setNotice('');
=======
  const startCreate = () => {
    const t = new Date().toISOString().slice(0, 10);
    setF({ enterDate: t, receivedDate: t, quotationStatus: 'Draft', orderConfirmation: false, commission: false, jobComplete: false });
    setLines([emptyLine()]); setEditingId(null); setTab('General'); setFormOpen(true); setError(''); setNotice('');
  };
  const startEdit = (row: Quotation) => {
    setF({ ...row, customerId: row.customer?.id ?? null });
    setLines(row.lines.length ? row.lines.map(l => ({ item: l.item, qty: l.qty, vendor: l.vendor ?? '', brand: l.brand ?? '', model: l.model ?? '', warranty: l.warranty ?? '', costPrice: l.costPrice, quotedPrice: l.quotedPrice, vatPercent: l.vatPercent })) : [emptyLine()]);
    setEditingId(row.id); setTab('General'); setFormOpen(true); setError(''); setNotice('');
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
<<<<<<< HEAD
    const payload = { ...f, channel: cfg.channel, lines: lines.filter(l => l.item.trim() || l.description.trim()) };
=======
    const payload = { ...f, channel: cfg.channel, lines: lines.filter(l => l.item.trim()) };
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    try {
      if (editingId) { await put(`${cfg.apiBase}/${editingId}`, payload); setNotice('Saved.'); }
      else { const r = await post<Quotation>(cfg.apiBase, payload); setNotice(`Created ${r.quotationNo}.`); }
      setFormOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };
<<<<<<< HEAD
  const remove = async (row: QuotationFull) => {
=======
  const remove = async (row: Quotation) => {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    if (!window.confirm(`Delete ${row.quotationNo}?`)) return;
    try { await del(`${cfg.apiBase}/${row.id}`); load(); } catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

<<<<<<< HEAD
  /** Status changes go straight to the dedicated endpoint — no full save needed. */
  const changeStatus = async (row: QuotationFull, status: string) => {
    setError(''); setNotice(''); setBusyId(row.id);
    try {
      await put<Quotation>(statusUrl(cfg.apiBase, row.id), { status });
      setNotice(`${row.quotationNo} is now ${status}.`);
      if (editingId === row.id) set('quotationStatus', status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the status');
    } finally { setBusyId(null); }
  };

  /* ---------- line image upload ---------- */
  const pickImage = (i: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';                                  // allow re-picking the same file
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Only image files can be attached to a quotation line.'); return; }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`"${file.name}" is ${(file.size / 1048576).toFixed(1)} MB. Attach an image under 2 MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { setError(''); setLine(i, 'imageBase64', typeof reader.result === 'string' ? reader.result : null); };
    reader.onerror = () => setError('Could not read that image file.');
    reader.readAsDataURL(file);
  };

  /* ---------- inline add customer ---------- */
  const openCustomer = () => { setCust(emptyCustomerReq()); setCustErr(''); setCustOpen(true); };
  const saveCustomer = async () => {
    setCustErr('');
    if (!cust.customerName.trim() || !cust.contactNo.trim()) { setCustErr('Customer name and contact no are required.'); return; }
    try {
      const c = await post<ClientRec>(custUrl, { ...cust, customerType: cfg.keyCustomersOnly ? 'KEY' : undefined });
      setNotice(`Added ${c.customerName}.`);
      setCust(emptyCustomerReq()); setCustOpen(false);
      await loadClients();
      if (formOpen) pickCustomer(c.id, c);
    } catch (err) { setCustErr(err instanceof Error ? err.message : 'Could not add the customer'); }
  };

  /** Choosing a customer fills the printed address and contact no — only where they are still blank. */
  const pickCustomer = (id: number | null, rec?: ClientRec) => {
    const c = rec ?? clients.find(x => x.id === id);
    setF(p => ({
      ...p,
      customerId: id,
      customerAddress: p.customerAddress || (c ? [c.address, c.city].filter(Boolean).join(',\n') : '') || p.customerAddress,
      contactNo: p.contactNo || c?.contactNo || p.contactNo,
    }));
  };

  return (
    <>
      <SecHead title={cfg.hideHeading ? undefined : cfg.section}>
        <button type="button" className="btn btn-export" onClick={doExport} disabled={!visible.length}>
          Download Excel
        </button>
        <button type="button" className="btn btn-primary" onClick={startCreate}>{cfg.addLabel}</button>
      </SecHead>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">{cfg.section} records</div>
          <div className="v">{visible.length}</div>
          <div className="s">{visible.length === rows.length ? 'All records' : `of ${rows.length} total`}</div>
        </div>
        <div className="fig amber">
          <div className="k">Awaiting decision</div>
          <div className="v">{figures.awaiting}</div>
          <div className="s">Draft, sent or pending</div>
        </div>
        <div className="fig green">
          <div className="k">Won</div>
          <div className="v">{figures.won}</div>
          <div className="s">{figures.winRate == null ? 'Nothing decided yet' : `${figures.winRate}% win rate`}</div>
        </div>
        <div className="fig">
          <div className="k">Quoted value</div>
          <div className="v q-fig-money">{money(figures.value)}</div>
          <div className="s">{money(figures.margin)} margin</div>
        </div>
      </div>

      {error && !formOpen && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {/* ---------- LIST ---------- */}
      <div className="card">
        <div className="card-head">
          <div>
            <h2>{cfg.section} list</h2>
            <p className="q-sub">
              {visible.length === rows.length ? `${rows.length} records` : `Showing ${visible.length} of ${rows.length}`}
            </p>
          </div>
          <div className="head-tools">
            <input
              type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search customer, reference or subject" aria-label="Search"
            />
            <button type="button" className={`btn btn-ghost q-filter-btn${filtersOpen || activeFilters ? ' on' : ''}`}
              onClick={() => setFiltersOpen(o => !o)} aria-expanded={filtersOpen}>
              Filter{activeFilters > 0 && <span className="q-count">{activeFilters}</span>}
            </button>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-bar">
            <div className="fb-field">
              <label htmlFor="qf-status">Status</label>
              <select id="qf-status" className="tbar-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {QUOTATION_STATUSES.map(s => <option key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="qf-entity">Entity</label>
              <select id="qf-entity" className="tbar-select" value={entityFilter} onChange={e => setEntityFilter(e.target.value)}>
                <option value="">MT and MTH</option>
                {ENTITY_CODES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="qf-conf">Confirmation</label>
              <select id="qf-conf" className="tbar-select" value={confFilter} onChange={e => setConfFilter(e.target.value)}>
                <option value="">All</option>
                <option value="yes">Confirmed</option>
                <option value="no">Not confirmed</option>
              </select>
            </div>
            <div className="fb-field">
              <label htmlFor="qf-sales">Sales person</label>
              <select id="qf-sales" className="tbar-select" value={salesFilter} onChange={e => setSalesFilter(e.target.value)}>
                <option value="">Everyone</option>
                {salesPeople.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {cfg.showPromiseWorkflow && (
              <div className="fb-field">
                <label htmlFor="qf-done">Progress</label>
                <select id="qf-done" className="tbar-select" value={doneFilter} onChange={e => setDoneFilter(e.target.value)}>
                  <option value="">All</option>
                  <option value="done">Done</option>
                  <option value="not">Not done</option>
                </select>
              </div>
            )}
            <div className="fb-field">
              <label htmlFor="qf-from">{cfg.dateMode === 'enter' ? 'Entered from' : 'Received from'}</label>
              <input id="qf-from" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="fb-field">
              <label htmlFor="qf-to">To</label>
              <input id="qf-to" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="fb-actions">
              <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</button>
            </div>
          </div>
        )}

        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Quotation</th><th>Customer</th><th>Subject</th><th>Closing</th><th>Status</th>
              <th style={{ textAlign: 'right' }}>Total</th><th style={{ textAlign: 'right' }}>Margin</th>
              <th>Confirmation</th><th />
            </tr></thead>
            <tbody>
              {visible.map(r => (
                <tr key={r.id} className={`row-click ${editingId === r.id ? 'row-sel' : ''}`}>
                  <td onClick={() => startEdit(r)}>
                    <span className="doc">{r.quotationNo}</span>
                    <div className="q-meta mono">{r.ourReference ?? '—'}</div>
                  </td>
                  <td onClick={() => startEdit(r)}>
                    <b>{customerOf(r) || '—'}</b>
                    <div className="q-meta">{r.salesPerson ?? '—'}</div>
                  </td>
                  <td className="q-clip" title={r.subject ?? undefined}>{r.subject ?? '—'}</td>
                  <td className="q-nowrap">{day(r.closingDate)}</td>
                  <td>
                    <select
                      className={`q-status ${statusPill(r.quotationStatus)}`}
                      value={(r.quotationStatus ?? '').toUpperCase()}
                      disabled={busyId === r.id}
                      onChange={e => changeStatus(r, e.target.value)}
                      aria-label={`Status of ${r.quotationNo}`}>
                      {!isKnownStatus(r.quotationStatus) &&
                        <option value={(r.quotationStatus ?? '').toUpperCase()}>{r.quotationStatus ?? '—'}</option>}
                      {QUOTATION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="q-amt">{money(r.grandTotal)}</td>
                  <td className={`q-amt ${r.profitMargin >= 0 ? 'pos' : 'neg'}`}>{money(r.profitMargin)}</td>
                  <td>{r.orderConfirmation ? <Pill cls="pill-green">Confirmed</Pill> : <Pill cls="pill-amber">Not confirmed</Pill>}</td>
                  <td><div className="q-acts">
                    <button type="button" className="pd-textbtn" onClick={() => setPrintId(r.id)}>Print</button>
                    {cfg.showViewDetails && <button type="button" className="pd-textbtn" onClick={() => { setViewRow(r); setFormOpen(false); }}>View details</button>}
                    <button type="button" className="pd-textbtn" onClick={() => startEdit(r)}>Edit</button>
                    <button type="button" className="pd-textbtn danger" onClick={() => remove(r)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr><td colSpan={9} className="empty">
                  {rows.length === 0 ? 'No records yet.' : 'Nothing matches the current search or filters.'}
                </td></tr>
              )}
=======
  const shown = rows.filter(r => {
    const n = q.trim().toLowerCase();
    return !n || [r.quotationNo, r.customer?.customerName, r.customerName, r.salesPerson].some(v => (v ?? '').toLowerCase().includes(n));
  });

  return (
    <>
      <Crumbs trail={[cfg.section]} />
      <SecHead title={cfg.section}>
        <button className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><IcExport width={15} height={15} />Export</button>
        <button className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><IcFilter width={15} height={15} />Filter</button>
        <AddButton label={cfg.addLabel} onClick={startCreate} />
      </SecHead>

      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {/* ---------- LIST ---------- */}
      <div className="panel">
        <div className="panel-head">
          <h2>{cfg.section} List</h2>
          <SearchBox value={q} onChange={setQ} placeholder="Search customer..." />
        </div>
        <div className="panel-body" style={{ overflowX: 'auto' }}>
          <table className="dtable">
            <thead><tr>
              <th>Quotation No</th><th>Customer</th><th>Sales Person</th><th>Status</th>
              <th className="icell" style={{ textAlign: 'right' }}>Total</th><th className="icell" style={{ textAlign: 'right' }}>Margin</th>
              <th>Confirmed</th><th>Action</th>
            </tr></thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.id} className={`row-click ${editingId === r.id ? 'row-sel' : ''}`}>
                  <td className="doc" onClick={() => startEdit(r)}>{r.quotationNo}</td>
                  <td onClick={() => startEdit(r)}><b>{r.customer?.customerName || r.customerName || '—'}</b></td>
                  <td>{r.salesPerson ?? '—'}</td>
                  <td><Pill cls={QUOTE_PILL[r.quotationStatus ?? ''] ?? 'pill-amber'}>{r.quotationStatus ?? '—'}</Pill></td>
                  <td className="icell" style={{ textAlign: 'right' }}>{money(r.grandTotal)}</td>
                  <td className="icell" style={{ textAlign: 'right', color: r.profitMargin >= 0 ? 'var(--green)' : 'var(--red)' }}>{money(r.profitMargin)}</td>
                  <td>{r.orderConfirmation ? <Pill cls="pill-green">Confirmed</Pill> : <Pill cls="pill-amber">Not Confirmed</Pill>}</td>
                  <td><div className="inline-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(r)}>Delete</button>
                  </div></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={8} className="empty">No records yet.</td></tr>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </tbody>
          </table>
        </div>
      </div>

<<<<<<< HEAD
      {/* ---------- VIEW DETAILS (read-only) ---------- */}
      {viewRow && (
        <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setViewRow(null); }}>
        <div className="modal-panel q-view" role="dialog" aria-modal="true" aria-labelledby="q-view-title">
          <div className="modal-head">
            <h3 id="q-view-title">{viewRow.quotationNo} — Details</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPrintId(viewRow.id)}>Print</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => startEdit(viewRow)}>Edit</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setViewRow(null)}>Close</button>
            </div>
          </div>
          <div className="modal-body">
            <div className="info-strip">
              <div><label>Our Reference</label><div className="val mono">{viewRow.ourReference ?? '—'}</div></div>
              <div><label>Entity</label><div className="val">{viewRow.entityCode ?? '—'}</div></div>
              <div><label>Status</label><div className="val"><Pill cls={statusPill(viewRow.quotationStatus)}>{(viewRow.quotationStatus ?? '—').toUpperCase()}</Pill></div></div>
              <div><label>Grand Total</label><div className="val">{money(viewRow.grandTotal)}</div></div>
              <div><label>Sub Total</label><div className="val">{money(viewRow.subTotal ?? viewRow.totalQuoted)}</div></div>
              <div><label>VAT</label><div className="val">{money(viewRow.totalVat)}</div></div>
            </div>
            <div className="fgrid" style={{ marginTop: 16 }}>
              <Field label="Customer"><input className="ro" readOnly value={viewRow.customer?.customerName || viewRow.customerName || '—'} /></Field>
              <Field label="Customer Reference"><input className="ro" readOnly value={viewRow.customerReference ?? '—'} /></Field>
              <Field label="Sales Person"><input className="ro" readOnly value={viewRow.salesPerson ?? '—'} /></Field>
              <Field label="Contact Person"><input className="ro" readOnly value={viewRow.contactPerson ?? '—'} /></Field>
              <Field label="Contact No"><input className="ro" readOnly value={viewRow.contactNo ?? '—'} /></Field>
              <Field label="Closing Date"><input className="ro" readOnly value={day(viewRow.closingDate)} /></Field>
              <Field label="Letter Date"><input className="ro" readOnly value={day(viewRow.letterDate)} /></Field>
              <Field label="Subject" span={2}><input className="ro" readOnly value={viewRow.subject ?? '—'} /></Field>
              <Field label="Address" span={3}><textarea className="ro" readOnly value={viewRow.customerAddress ?? '—'} /></Field>
            </div>
            <div className="section-title">Items</div>
            <table className="dtable">
              <thead><tr><th>Item</th><th>Description</th><th>Qty</th>
                <th style={{ textAlign: 'right' }}>Unit</th><th style={{ textAlign: 'right' }}>Total</th></tr></thead>
              <tbody>
                {viewRow.lines.map((l, i) => (
                  <tr key={l.id ?? i}>
                    <td><b>{l.item}</b></td>
                    <td style={{ whiteSpace: 'pre-line', maxWidth: 320 }}>{l.description || '—'}
                      {l.pageYield && <div><b>{l.pageYield}</b></div>}</td>
                    <td>{l.qty}</td>
                    <td style={{ textAlign: 'right' }}>{money(l.quotedPrice)}</td>
                    <td style={{ textAlign: 'right' }}>{money(l.totalPrice)}</td>
                  </tr>
                ))}
                {viewRow.lines.length === 0 && <tr><td colSpan={5} className="empty">No items.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* ---------- DETAIL FORM ---------- */}
      {formOpen && (
        <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setFormOpen(false); }}>
        <form className="modal-panel q-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="q-modal-title">
          <div className="q-modal-top">
            <div className="modal-head">
              <h3 id="q-modal-title">{editingId ? `${f.quotationNo ?? cfg.section} — Details` : `New ${cfg.section}`}</h3>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {editingId && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPrintId(editingId)}>Print</button>}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)}>Close</button>
              </div>
            </div>
            <div className="q-modal-tabs"><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>
          </div>

          <div className="q-modal-body">
            {error && <div className="error">{error}</div>}
            {tab === 'General' && (
              <div className="q-refbar">
                <div className="field">
                  <label htmlFor="q-entity">Entity<span className="req">*</span></label>
                  <select id="q-entity" value={entity} onChange={e => set('entityCode', e.target.value)}>
                    {ENTITY_CODES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="q-letter-date">Letter Date</label>
                  <input id="q-letter-date" type="date" value={f.letterDate ?? ''} onChange={e => set('letterDate', e.target.value || null)} />
                </div>
                <div className="q-ref">
                  <span className="k">Our Reference</span>
                  <b className="mono">{refPending ? (refPreview || 'Generating…') : f.ourReference}</b>
                  <span className="s">{refPending ? 'Generated automatically — issued when you save' : 'Issued'}</span>
                </div>
              </div>
            )}
=======
      {/* ---------- DETAIL FORM ---------- */}
      {formOpen && (
        <form className="panel" onSubmit={save} style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>{editingId ? `${cfg.section} Details` : `New ${cfg.section}`}</h2>
            <button type="button" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setFormOpen(false)}><IcClose width={14} height={14} />Close</button>
          </div>
          <div style={{ padding: '0 20px' }}><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>

          <div className="panel-body">
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            {tab === 'General' && (
              <div className="subcards">
                <SubCard title="Customer & Basic Details" span2>
                  <div className="fgrid">
                    {cfg.dateMode === 'enter'
                      ? <Field label="Enter Date" required><input type="date" value={f.enterDate ?? ''} onChange={e => set('enterDate', e.target.value || null)} /></Field>
                      : <Field label="Received Date" required><input type="date" value={f.receivedDate ?? ''} onChange={e => set('receivedDate', e.target.value || null)} /></Field>}
                    {cfg.showReceivedMode && <Field label="Received Mode"><input value={f.receivedMode ?? ''} onChange={e => set('receivedMode', e.target.value)} placeholder="Email / Post / Phone" /></Field>}
                    <Field label="Entered By" required><input value={f.enteredBy ?? ''} onChange={e => set('enteredBy', e.target.value)} /></Field>
                    {cfg.showContactNo && <Field label="Contact No"><input value={f.contactNo ?? ''} onChange={e => set('contactNo', e.target.value)} /></Field>}
                    <Field label="Closing Date" required><input type="date" value={f.closingDate ?? ''} onChange={e => set('closingDate', e.target.value || null)} /></Field>
<<<<<<< HEAD
                    {cfg.showClosingTime && <Field label="Closing Time"><input value={f.closingTime ?? ''} onChange={e => set('closingTime', e.target.value)} placeholder="10.00 A.M." /></Field>}
                    {cfg.showSendingMethod && <Field label="Sending Method"><input value={f.sendingMethod ?? ''} onChange={e => set('sendingMethod', e.target.value)} /></Field>}
                    <Field label="Quotation Status" required>
                      <select value={(f.quotationStatus ?? 'DRAFT').toUpperCase()} onChange={e => set('quotationStatus', e.target.value)}>
                        {QUOTATION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select></Field>
                    <Field label="Customer" required>
                      <div className="q-pick">
                        <select value={f.customerId ?? ''} onChange={e => pickCustomer(e.target.value ? Number(e.target.value) : null)}>
                          <option value="">— select / free text —</option>
                          {clients
                            .filter(c => !cfg.keyCustomersOnly || c.customerType === 'KEY' || c.id === f.customerId)
                            .map(c => <option key={c.id} value={c.id}>{c.customerName}</option>)}
                        </select>
                        {cfg.showAddCustomer && <button type="button" className="btn btn-ghost" onClick={openCustomer}>{cfg.keyCustomersOnly ? 'Add key customer' : 'Add customer'}</button>}
                      </div></Field>
                    <Field label="Customer (free text)"><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} /></Field>
                    <Field label="Customer Reference"><input value={f.customerReference ?? ''} onChange={e => set('customerReference', e.target.value)} placeholder="DHQC/PROC/2026/STY/16" /></Field>
=======
                    {cfg.showClosingTime && <Field label="Closing Time"><input value={f.closingTime ?? ''} onChange={e => set('closingTime', e.target.value)} placeholder="17:00" /></Field>}
                    {cfg.showSendingMethod && <Field label="Sending Method"><input value={f.sendingMethod ?? ''} onChange={e => set('sendingMethod', e.target.value)} /></Field>}
                    <Field label="Quotation Status" required>
                      <select value={f.quotationStatus ?? 'Draft'} onChange={e => set('quotationStatus', e.target.value)}>
                        {['Draft', 'Open', 'Sent', 'Won', 'Lost'].map(s => <option key={s}>{s}</option>)}
                      </select></Field>
                    <Field label="Customer" required>
                      <select value={f.customerId ?? ''} onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}>
                        <option value="">— select / free text —</option>
                        {clients.map(c => <option key={c.id} value={c.id}>{c.customerName}</option>)}
                      </select></Field>
                    <Field label="Customer (free text)"><input value={f.customerName ?? ''} onChange={e => set('customerName', e.target.value)} /></Field>
                    <Field label="Customer Reference"><input value={f.customerReference ?? ''} onChange={e => set('customerReference', e.target.value)} placeholder="CEB/IT/2026/045" /></Field>
                    <Field label="Our Reference"><input className="ro" readOnly value={editingId ? (f.quotationNo ?? '') : 'auto-generated'} /></Field>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    <Field label="Sales Person" required><input value={f.salesPerson ?? ''} onChange={e => set('salesPerson', e.target.value)} /></Field>
                    {cfg.showContactPerson && <Field label="Contact Person"><input value={f.contactPerson ?? ''} onChange={e => set('contactPerson', e.target.value)} /></Field>}
                    {cfg.showContactPerson && <Field label="Contact Number"><input value={f.contactNo ?? ''} onChange={e => set('contactNo', e.target.value)} /></Field>}
                  </div>
                </SubCard>

<<<<<<< HEAD
                {/* everything the printed letter needs */}
                <SubCard title="Quotation Letter" span2>
                  <div className="fgrid">
                    <Field label="Subject" span={3}>
                      <input value={f.subject ?? ''} onChange={e => set('subject', e.target.value)} placeholder="Supply and Delivery of Canon 325 Toner" />
                    </Field>
                    <Field label="Customer Address (printed)" span={2}>
                      <textarea value={f.customerAddress ?? ''} onChange={e => set('customerAddress', e.target.value)}
                        placeholder={'Defence Headquarters Complex,\nAkuregoda Road,\nPalawatta,\nBattaramulla'} />
                    </Field>
                    <Field label="VAT %"><input type="number" step="0.01" value={f.vatPercent ?? ''} onChange={e => set('vatPercent', num(e.target.value))} placeholder="18" /></Field>
                    <Field label="VAT No"><input value={f.vatNo ?? ''} onChange={e => set('vatNo', e.target.value)} placeholder="103047234 - 7000" /></Field>
                    <Field label="Payment Terms"><input value={f.paymentTerms ?? ''} onChange={e => set('paymentTerms', e.target.value)} placeholder="30 days credit" /></Field>
                    <Field label="Currency Note" span={3}><input value={f.currencyNote ?? ''} onChange={e => set('currencyNote', e.target.value)} placeholder="**Prices are subjected to foreign currency (USD) appreciation more than 10%**" /></Field>
                    <Field label="Signatory Name"><input value={f.signatoryName ?? ''} onChange={e => set('signatoryName', e.target.value)} /></Field>
                    <Field label="Signatory Title"><input value={f.signatoryTitle ?? ''} onChange={e => set('signatoryTitle', e.target.value)} /></Field>
                    <Field label="Signatory Contact"><input value={f.signatoryContact ?? ''} onChange={e => set('signatoryContact', e.target.value)} /></Field>
                  </div>
                </SubCard>

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                {cfg.showPromiseWorkflow && (
                  <SubCard title="Promise Workflow" span2>
                    <div className="fgrid">
                      <Field label="Type" required><input value={f.type ?? ''} onChange={e => set('type', e.target.value)} placeholder="Sales Promise" /></Field>
                      <Field label="Action"><input value={f.action ?? ''} onChange={e => set('action', e.target.value)} placeholder="Follow Up" /></Field>
                      <Field label="Version"><input value={f.version ?? ''} onChange={e => set('version', e.target.value)} placeholder="1" /></Field>
                      <Field label="Entity" required><input value={f.entity ?? ''} onChange={e => set('entity', e.target.value)} placeholder="Head Office" /></Field>
                      <Field label="Title"><input value={f.title ?? ''} onChange={e => set('title', e.target.value)} /></Field>
                      <Field label="Reference No"><input value={f.referenceNo ?? ''} onChange={e => set('referenceNo', e.target.value)} placeholder="REF-00045" /></Field>
                      <Field label="Column 1"><input value={f.column1 ?? ''} onChange={e => set('column1', e.target.value)} /></Field>
                      <Field label="Column 2"><input value={f.column2 ?? ''} onChange={e => set('column2', e.target.value)} /></Field>
                      <Field label="Location"><input value={f.location ?? ''} onChange={e => set('location', e.target.value)} placeholder="Colombo" /></Field>
                      <Field label="Done / Not Done">
                        <select value={f.jobComplete ? 'done' : 'not'} onChange={e => set('jobComplete', e.target.value === 'done')}>
                          <option value="not">Not Done</option><option value="done">Done</option>
                        </select></Field>
                    </div>
                  </SubCard>
                )}
              </div>
            )}

            {tab === 'Items' && (
<<<<<<< HEAD
              <div className="subcards one">
                {lines.map((l, i) => {
                  const thumb = imageSrc(l.imageBase64);
                  return (
                    <SubCard key={i} title={`Item ${i + 1}${l.item ? ` — ${l.item}` : ''}`}>
                      {/* ----- Items ----- */}
                      <div className="section-title">Items</div>
                      <div className="fgrid">
                        <Field label="Item" span={2}><input value={l.item} onChange={e => setLine(i, 'item', e.target.value)} placeholder="Canon 325 Original Toner Cartridge" /></Field>
                        <Field label="Page Yield"><input value={l.pageYield} onChange={e => setLine(i, 'pageYield', e.target.value)} placeholder="Page yield : 1,600 pages" /></Field>
                        <Field label="Description (printed on the quotation)" span={3}>
                          <textarea value={l.description} onChange={e => setLine(i, 'description', e.target.value)}
                            placeholder={'Item:Canon 325 Original Toner Cartridge\nBrand: Canon\nModel: Canon 325 Original Toner Cartridge'}
                            style={{ minHeight: 88 }} />
                        </Field>
                        <Field label="Vendor"><input value={l.vendor} onChange={e => setLine(i, 'vendor', e.target.value)} /></Field>
                        <Field label="Brand"><input value={l.brand} onChange={e => setLine(i, 'brand', e.target.value)} /></Field>
                        <Field label="Model"><input value={l.model} onChange={e => setLine(i, 'model', e.target.value)} /></Field>
                        <Field label="Warranty"><input value={l.warranty} onChange={e => setLine(i, 'warranty', e.target.value)} /></Field>
                        <Field label="Product Image (max 2 MB)" span={2}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                            <input type="file" accept="image/*" onChange={e => pickImage(i, e)} />
                            {thumb && <img src={thumb} alt="" style={{ width: 68, height: 68, objectFit: 'contain', border: '1px solid var(--line)', borderRadius: 8, background: '#fff' }} />}
                            {thumb && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLine(i, 'imageBase64', null)}>Remove</button>}
                            {!thumb && <span style={{ fontSize: 12, color: 'var(--muted)' }}>No image attached.</span>}
                          </div>
                        </Field>
                      </div>

                      {/* ----- Price ----- */}
                      <div className="section-title">Price</div>
                      <div className="fgrid">
                        <Field label="Cost / Unit"><MoneyInput value={l.costPrice} onChange={v => setLine(i, 'costPrice', num(v))} /></Field>
                        <Field label="Quoted / Unit Price"><MoneyInput value={l.quotedPrice} onChange={v => setLine(i, 'quotedPrice', num(v))} /></Field>
                        <Field label="VAT %"><input type="number" step="0.01" value={l.vatPercent ?? ''} onChange={e => setLine(i, 'vatPercent', num(e.target.value))} /></Field>
                      </div>

                      {/* ----- Money ----- */}
                      <div className="section-title">Money</div>
                      <div className="fgrid">
                        <Field label="Qty"><input type="number" min="1" value={l.qty ?? ''} onChange={e => setLine(i, 'qty', num(e.target.value))} /></Field>
                        <Field label="Total Price (excl. VAT)"><MoneyInput value={amt(lineTotal(l))} readOnly /></Field>
                        <Field label="Line Margin"><MoneyInput value={amt(lineMargin(l))} readOnly /></Field>
                      </div>

                      <div className="form-foot">
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setLines(ls => ls.length > 1 ? ls.filter((_, idx) => idx !== i) : [emptyLine()])}>
                          Remove item
                        </button>
                      </div>
                    </SubCard>
                  );
                })}
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 4, alignSelf: 'flex-start' }} onClick={() => setLines(ls => [...ls, emptyLine()])}>Add item</button>
=======
              <div style={{ padding: '18px 0' }}>
                <table className="items-table">
                  <thead><tr>
                    <th>Item</th><th style={{ width: 60 }}>Qty</th><th>Vendor</th><th>Brand</th><th>Model</th><th>Warranty</th>
                    <th style={{ width: 110 }}>Cost/Unit</th><th style={{ width: 110 }}>Quoted</th><th style={{ width: 70 }}>VAT%</th><th style={{ width: 40 }} />
                  </tr></thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={i}>
                        <td><input value={l.item} onChange={e => setLine(i, 'item', e.target.value)} placeholder="UPS 10KVA" /></td>
                        <td><input type="number" min="1" value={l.qty ?? ''} onChange={e => setLine(i, 'qty', num(e.target.value))} /></td>
                        <td><input value={l.vendor} onChange={e => setLine(i, 'vendor', e.target.value)} /></td>
                        <td><input value={l.brand} onChange={e => setLine(i, 'brand', e.target.value)} /></td>
                        <td><input value={l.model} onChange={e => setLine(i, 'model', e.target.value)} /></td>
                        <td><input value={l.warranty} onChange={e => setLine(i, 'warranty', e.target.value)} /></td>
                        <td><input type="number" step="0.01" value={l.costPrice ?? ''} onChange={e => setLine(i, 'costPrice', num(e.target.value))} /></td>
                        <td><input type="number" step="0.01" value={l.quotedPrice ?? ''} onChange={e => setLine(i, 'quotedPrice', num(e.target.value))} /></td>
                        <td><input type="number" step="0.01" value={l.vatPercent ?? ''} onChange={e => setLine(i, 'vatPercent', num(e.target.value))} /></td>
                        <td><button type="button" className="btn btn-danger btn-sm" onClick={() => setLines(ls => ls.filter((_, idx) => idx !== i))} aria-label="Remove"><IcClose width={13} height={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => setLines(ls => [...ls, emptyLine()])}>Add item</button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              </div>
            )}

            {tab === 'Pricing' && (
              <div className="subcards one">
                <SubCard title="Pricing Summary">
                  <div className="fgrid">
                    <Field label="Total Cost"><MoneyInput value={amt(totals.cost)} readOnly /></Field>
<<<<<<< HEAD
                    <Field label="Sub Total (excl. VAT)"><MoneyInput value={amt(totals.quoted)} readOnly /></Field>
=======
                    <Field label="Total Quoted"><MoneyInput value={amt(totals.quoted)} readOnly /></Field>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    <Field label="Total Price (incl. VAT)"><MoneyInput value={amt(totals.grand)} readOnly /></Field>
                    <Field label="VAT Amount"><MoneyInput value={amt(totals.vat)} readOnly /></Field>
                    <Field label="Profit Margin"><MoneyInput value={amt(totals.margin)} readOnly /></Field>
                    <Field label="Profit Margin (%)"><input className="ro" readOnly value={totals.marginPct.toFixed(2) + '%'} /></Field>
                  </div>
                  <div className="totals">
<<<<<<< HEAD
                    <div className="t"><span>Total Price</span><b style={{ color: 'var(--accent-dark)' }}>{money(totals.grand)}</b></div>
=======
                    <div className="t"><span>Total Price</span><b className="" style={{ color: 'var(--accent-dark)' }}>{money(totals.grand)}</b></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    <div className={`t ${totals.margin >= 0 ? 'pos' : 'neg'}`}><span>Profit Margin</span><b>{money(totals.margin)}</b></div>
                  </div>
                </SubCard>
              </div>
            )}

            {tab === 'Delivery' && (
              <div className="subcards one">
                <SubCard title="Delivery Details">
                  <div className="fgrid">
<<<<<<< HEAD
                    <Field label="Delivery"><input value={f.delivery ?? ''} onChange={e => set('delivery', e.target.value)} placeholder="within 1 week from the date of purchase order" /></Field>
                    {cfg.showValidity && <Field label="Validity"><input value={f.validity ?? ''} onChange={e => set('validity', e.target.value)} placeholder="90 Days" /></Field>}
                    <Field label="Warranty to Customer"><input value={f.warrantyToCustomer ?? ''} onChange={e => set('warrantyToCustomer', e.target.value)} placeholder="1 year warranty for manufacture's defects only" /></Field>
=======
                    <Field label="Delivery"><input value={f.delivery ?? ''} onChange={e => set('delivery', e.target.value)} placeholder="20/05/2026" /></Field>
                    {cfg.showValidity && <Field label="Validity"><input value={f.validity ?? ''} onChange={e => set('validity', e.target.value)} placeholder="30 Days" /></Field>}
                    <Field label="Warranty to Customer"><input value={f.warrantyToCustomer ?? ''} onChange={e => set('warrantyToCustomer', e.target.value)} placeholder="12 Months" /></Field>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                  </div>
                </SubCard>
              </div>
            )}

            {tab === 'Completion' && (
              <div className="subcards one">
                <SubCard title="Completion Details">
                  <div className="fgrid">
                    <Field label="Completed Date"><input type="date" value={f.completedDate ?? ''} onChange={e => set('completedDate', e.target.value || null)} /></Field>
                    <Field label="Completed By"><input value={f.completedBy ?? ''} onChange={e => set('completedBy', e.target.value)} /></Field>
                    {cfg.showUploadedBy && <Field label="Uploaded By"><input value={f.enteredBy ?? ''} onChange={e => set('enteredBy', e.target.value)} /></Field>}
                    <Field label="Order Confirmation">
                      <select value={f.orderConfirmation ? 'yes' : 'no'} onChange={e => set('orderConfirmation', e.target.value === 'yes')}>
                        <option value="no">Not Confirmed</option><option value="yes">Confirmed</option>
                      </select></Field>
                    {cfg.showCommission && <Field label="Commission">
                      <select value={f.commission ? 'yes' : 'no'} onChange={e => set('commission', e.target.value === 'yes')}>
                        <option value="no">No</option><option value="yes">Yes</option>
                      </select></Field>}
                    {cfg.showComplementary && <Field label="Complementary"><input value={f.complementary ?? ''} onChange={e => set('complementary', e.target.value)} /></Field>}
                    <Field label="Remark" span={3}><textarea value={f.remark ?? ''} onChange={e => set('remark', e.target.value)} placeholder="Enter remarks..." /></Field>
                  </div>
                </SubCard>
              </div>
            )}

<<<<<<< HEAD
          </div>

          <div className="q-modal-foot">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
            <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
          </div>
        </form>
        </div>
      )}

      {/* ---------- ADD CUSTOMER (pop-up, opens over the form too) ---------- */}
      {cfg.showAddCustomer && custOpen && (
        <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setCustOpen(false); }}>
          <div className="modal-panel form-modal" role="dialog" aria-modal="true" aria-labelledby="q-cust-title">
            <div className="modal-head">
              <h3 id="q-cust-title">{cfg.keyCustomersOnly ? 'Add key customer' : 'Add customer'}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCustOpen(false)}>Close</button>
            </div>
            <div className="modal-body">
              {custErr && <div className="error" style={{ marginBottom: 14 }}>{custErr}</div>}
              <div className="fgrid">
                <Field label="Customer Name" required><input autoFocus value={cust.customerName} onChange={e => setCust({ ...cust, customerName: e.target.value })} /></Field>
                <Field label="Contact No" required><input value={cust.contactNo} onChange={e => setCust({ ...cust, contactNo: e.target.value })} /></Field>
                <Field label="Company"><input value={cust.company} onChange={e => setCust({ ...cust, company: e.target.value })} /></Field>
                <Field label="Email"><input value={cust.email} onChange={e => setCust({ ...cust, email: e.target.value })} /></Field>
                <Field label="City"><input value={cust.city} onChange={e => setCust({ ...cust, city: e.target.value })} /></Field>
                <Field label="Address" span={3}><textarea value={cust.address} onChange={e => setCust({ ...cust, address: e.target.value })} /></Field>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setCustOpen(false)}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={saveCustomer}>Save customer</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- PRINTED LETTER ---------- */}
      {printId != null && (
        <QuotationPrint id={printId} apiBase={printApiBase(cfg.apiBase)} onClose={() => setPrintId(null)} />
=======
            <div className="form-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button className="btn btn-primary">{editingId ? 'Save & Update' : 'Save & Submit'}</button>
            </div>
          </div>
        </form>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      )}
    </>
  );
}
