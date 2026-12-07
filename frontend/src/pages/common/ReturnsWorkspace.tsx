import { useCallback, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../../api/client';
import { CustomerRec } from '../../api/types';
import {
  PRODUCT_CONDITIONS, ProductCondition, ProductReturn, RepairStage, RepairWork,
  RETURN_CSV_COLUMNS, ReturnRequest, ReturnSummary, STAGE_LABEL, STAGE_PILL, Technician,
} from '../../api/returnTypes';
import { exportCsv, csvDate, csvDateTime } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import SerialListInput from '../../components/SerialListInput';
import { IcDownload, IcSearch, IcClose } from '../../components/icons';

/**
 * Returns & repairs — one workspace, three doors.
 *
 * IT, IT Admin and Logistics all work the SAME register (/api/returns): the
 * stage filter (Repair Pending / In Progress / Completed / All), the search,
 * the CSV export and the details pop-up are identical everywhere. Only the
 * permissions differ — Logistics logs and watches, IT repairs, IT Admin also
 * assigns work to its technicians. `source` is stamped on creation so the desk
 * that logged an item is recorded, but it is deliberately NOT sent on the GET:
 * every section must see every row.
 *
 * Adding an item takes a quantity plus a list of serials (type one, press
 * Enter, the list numbers itself 1, 2, 3 …). The backend then creates one row
 * per serial, so five returned units become five individually tracked
 * products sharing a batch number.
 */

type StageTab = RepairStage | 'ALL';

const STAGE_TABS: { key: StageTab; label: string }[] = [
  { key: 'REPAIR_PENDING', label: 'Repair Pending' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'ALL', label: 'All' },
];

const today = () => new Date().toISOString().slice(0, 10);

type FormState = Omit<ReturnRequest, 'source'>;

const blankForm = (): FormState => ({
  productName: '', brand: '', model: '', itemCode: '',
  quantity: 1, serials: [], returnReason: '', returnDate: today(),
  productCondition: 'FAULTY', customerId: null, customerText: '',
  orderId: null, relatedJobNo: '', assignedToId: null,
});

const formFrom = (r: ProductReturn): FormState => ({
  productName: r.productName ?? '',
  brand: r.brand ?? '',
  model: r.model ?? '',
  itemCode: r.itemCode ?? '',
  quantity: r.quantity ?? 1,
  serials: r.serial ? [r.serial] : [],
  returnReason: r.returnReason ?? '',
  returnDate: r.returnDate ?? today(),
  productCondition: r.productCondition ?? 'FAULTY',
  customerId: r.customerId,
  customerText: r.customerId == null ? (r.customerName ?? '') : '',
  orderId: r.orderId,
  relatedJobNo: r.relatedJobNo ?? '',
  assignedToId: r.assignedToId,
});

export default function ReturnsWorkspace({
  source, canRepair, canAssign, canEdit, title,
}: {
  source: 'IT' | 'IT_ADMIN' | 'LOGISTICS';
  canRepair: boolean;
  canAssign: boolean;
  canEdit: boolean;
  title: string;
}) {
  const [rows, setRows] = useState<ProductReturn[] | null>(null);
  const [summary, setSummary] = useState<ReturnSummary | null>(null);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [customers, setCustomers] = useState<CustomerRec[]>([]);
  const [customersBlocked, setCustomersBlocked] = useState(false);

  const [tab, setTab] = useState<StageTab>('REPAIR_PENDING');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(blankForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [details, setDetails] = useState<ProductReturn | null>(null);
  const [work, setWork] = useState<{ row: ProductReturn; body: RepairWork } | null>(null);
  const [workSaving, setWorkSaving] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  /* ---------- search debounce (~250ms) ---------- */
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q]);

  /* ---------- list + summary ---------- */
  const loadSummary = useCallback(() => {
    get<ReturnSummary>('/api/returns/summary').then(setSummary).catch(() => undefined);
  }, []);

  const loadRows = useCallback(() => {
    const params = new URLSearchParams();
    if (tab !== 'ALL') params.set('stage', tab);
    if (debouncedQ) params.set('q', debouncedQ);
    const qs = params.toString();
    setLoading(true);
    // NOTE: no `source=` — all three sections share one register.
    return get<ProductReturn[]>(`/api/returns${qs ? `?${qs}` : ''}`)
      .then(setRows)
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [tab, debouncedQ]);

  useEffect(() => { loadRows(); }, [loadRows]);
  useEffect(() => { loadSummary(); }, [loadSummary]);

  useEffect(() => {
    if (canAssign) {
      get<Technician[]>('/api/returns/technicians').then(setTechnicians).catch(() => undefined);
    }
    // The customer console is admin-only for a plain IT officer — fall back to
    // the free-text customer box instead of breaking the form.
    get<CustomerRec[]>('/api/admin/customers')
      .then(setCustomers)
      .catch(() => setCustomersBlocked(true));
  }, [canAssign]);

  const reload = useCallback(async () => {
    await loadRows();
    loadSummary();
  }, [loadRows, loadSummary]);

  const customerOptions = useMemo(
    () => customers
      .map(c => ({ id: c.id, name: c.company ? `${c.customerName} — ${c.company}` : c.customerName }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    [customers]
  );

  const visible = rows ?? [];

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  const tabCount = (key: StageTab) => {
    if (!summary) return null;
    switch (key) {
      case 'REPAIR_PENDING': return summary.repairPending;
      case 'IN_PROGRESS': return summary.inProgress;
      case 'COMPLETED': return summary.completed;
      default: return summary.total;
    }
  };

  /* ---------- add / edit ---------- */
  const openAdd = () => {
    setShowForm(true); setEditingId(null); setForm(blankForm());
    setError(''); setOk('');
  };

  const openEdit = (r: ProductReturn) => {
    setShowForm(true); setEditingId(r.id); setForm(formFrom(r));
    setError(''); setOk('');
  };

  const closeForm = () => {
    setShowForm(false); setEditingId(null); setForm(blankForm()); setError('');
  };

  const qty = Number(form.quantity) || 0;
  const rowsToCreate = form.serials.length > 0 ? form.serials.length : 1;

  const submitForm = async () => {
    if (!form.productName.trim()) { setError('Product name is required.'); return; }
    if (!form.returnReason.trim()) { setError('A return reason is required.'); return; }
    if (form.serials.length > 0 && form.serials.length !== qty) {
      setError(`Serial count does not match the quantity — ${form.serials.length} serial(s) entered for a quantity of ${qty}. Fix one or the other.`);
      return;
    }

    const body: ReturnRequest = {
      ...form,
      productName: form.productName.trim(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      itemCode: form.itemCode.trim(),
      relatedJobNo: form.relatedJobNo.trim(),
      returnReason: form.returnReason.trim(),
      customerText: form.customerText.trim(),
      quantity: qty || 1,
      returnDate: form.returnDate || null,
      source,
    };

    setError(''); setOk(''); setSaving(true);
    try {
      if (editingId != null) {
        const saved = await put<ProductReturn>(`/api/returns/${editingId}`, body);
        setOk(`Return ${saved.returnNo ?? ''} updated.`);
      } else {
        const created = await post<ProductReturn[]>('/api/returns', body);
        const nos = created.map(c => c.returnNo).filter(Boolean);
        setOk(
          `Logged ${created.length} return(s)${nos.length ? `: ${nos.join(' · ')}` : ''}.`
        );
      }
      closeForm();
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  /* ---------- lifecycle actions ---------- */
  const runAction = async (fn: () => Promise<unknown>, message: string) => {
    setError(''); setOk('');
    try {
      await fn();
      setOk(message);
      await reload();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  const startRepair = (r: ProductReturn) =>
    runAction(() => put<ProductReturn>(`/api/returns/${r.id}/start`),
      `${r.returnNo ?? 'Return'} moved to In Progress.`);

  const remove = (r: ProductReturn) => {
    if (!window.confirm(`Delete return ${r.returnNo ?? r.id}? This cannot be undone.`)) return;
    runAction(() => del(`/api/returns/${r.id}`), `${r.returnNo ?? 'Return'} deleted.`);
  };

  const assign = (r: ProductReturn, employeeId: string) => {
    if (!employeeId) return;
    runAction(() => put<ProductReturn>(`/api/returns/${r.id}/assign/${employeeId}`),
      `${r.returnNo ?? 'Return'} assigned.`);
  };

  const openWork = (r: ProductReturn) => {
    setWork({
      row: r,
      body: {
        diagnosis: r.diagnosis ?? '',
        repairNotes: r.repairNotes ?? '',
        partsUsed: r.partsUsed ?? '',
      },
    });
    setError(''); setOk('');
  };

  const saveWork = async (complete: boolean) => {
    if (!work) return;
    if (complete && !work.body.diagnosis.trim()) {
      setError('A diagnosis is required before a repair can be completed.');
      return;
    }
    const body: RepairWork = {
      diagnosis: work.body.diagnosis.trim(),
      repairNotes: work.body.repairNotes.trim(),
      partsUsed: work.body.partsUsed.trim(),
    };
    setWorkSaving(true);
    const path = complete ? 'complete' : 'draft';
    const done = await runAction(
      () => put<ProductReturn>(`/api/returns/${work.row.id}/${path}`, body),
      complete
        ? `${work.row.returnNo ?? 'Return'} completed.`
        : `Draft saved for ${work.row.returnNo ?? 'return'}.`
    );
    setWorkSaving(false);
    if (done) setWork(null);
  };

  /** Back to the default view: pending stage, empty search. */
  const clearFilters = () => {
    setTab('REPAIR_PENDING');
    setQ('');
  };

  const doExport = () => {
    const stage = tab.toLowerCase().replace(/_/g, '-');
    exportCsv(`returns-${stage}`, RETURN_CSV_COLUMNS, visible);
  };

  /* ---------- details rows ---------- */
  const detailRows = (r: ProductReturn): DetailRow[] => [
    { label: 'Return No', value: <span className="mono">{r.returnNo ?? '—'}</span> },
    { label: 'Batch No', value: <span className="mono">{r.batchNo ?? '—'}</span> },
    { label: 'Product', value: r.productName },
    { label: 'Brand', value: r.brand },
    { label: 'Model', value: r.model },
    { label: 'Item Code', value: r.itemCode },
    { label: 'Serial', value: <span className="mono">{r.serial ?? '—'}</span> },
    { label: 'Quantity', value: r.quantity },
    { label: 'Customer', value: r.customerName },
    { label: 'Order No', value: r.orderNo },
    { label: 'Condition', value: r.productCondition },
    {
      label: 'Stage',
      value: (
        <>
          <span className={`pill ${STAGE_PILL[r.repairStage]}`}>{STAGE_LABEL[r.repairStage]}</span>
          {r.draft && <span className="pill pill-DRAFT" style={{ marginLeft: 6 }}>Draft</span>}
        </>
      ),
    },
    { label: 'Logged By Section', value: r.source },
    { label: 'Assigned Technician', value: r.assignedToName },
    { label: 'Related Job No', value: r.relatedJobNo },
    { label: 'Return Date', value: csvDate(r.returnDate) },
    { label: 'Logged', value: csvDate(r.createdAt) },
    { label: 'Repair Started', value: csvDateTime(r.repairStartedAt) },
    { label: 'Repair Completed', value: csvDateTime(r.repairCompletedAt) },
    { label: 'Completed By', value: r.completedByName },
    { label: 'Return Reason', value: r.returnReason, full: true },
    { label: 'Diagnosis', value: r.diagnosis, full: true },
    { label: 'Repair Notes', value: r.repairNotes, full: true },
    { label: 'Parts Used', value: r.partsUsed, full: true },
  ];

  return (
    <>
      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
      {ok && <div className="ok" style={{ marginBottom: 12 }}>{ok}</div>}

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Returns logged</div>
          <div className="v">{summary?.total ?? '—'}</div>
          <div className="s">{visible.length} shown by the filters</div>
        </div>
        <div className={`fig${summary?.repairPending ? ' amber' : ''}`}>
          <div className="k">Repair pending</div>
          <div className="v">{summary?.repairPending ?? '—'}</div>
          <div className="s">waiting for the bench</div>
        </div>
        <div className="fig">
          <div className="k">In progress</div>
          <div className="v">{summary?.inProgress ?? '—'}</div>
          <div className="s">being worked on now</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{summary?.completed ?? '—'}</div>
          <div className="s">repaired and closed</div>
        </div>
      </div>

      {/* ---------------- add / edit return, as a pop-up ---------------- */}
      {showForm && (
        <div
          className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) closeForm(); }}
        >
          <div className="modal-panel form-modal wide" role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>{editingId != null ? 'Edit return item' : 'Log a return item'}</h3>
              <button type="button" className="modal-close" onClick={closeForm} aria-label="Close">
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="fgrid">
                <div className="field">
                  <label>Product name<span className="req">*</span></label>
                  <input value={form.productName} onChange={e => set('productName', e.target.value)}
                    placeholder="e.g. Dell Latitude 5420" />
                </div>
                <div className="field">
                  <label>Brand</label>
                  <input value={form.brand} onChange={e => set('brand', e.target.value)} />
                </div>
                <div className="field">
                  <label>Model</label>
                  <input value={form.model} onChange={e => set('model', e.target.value)} />
                </div>
                <div className="field">
                  <label>Item code</label>
                  <input className="mono" value={form.itemCode} onChange={e => set('itemCode', e.target.value)} />
                </div>
                <div className="field">
                  <label>Customer</label>
                  {customersBlocked || customerOptions.length === 0 ? (
                    <input value={form.customerText} onChange={e => set('customerText', e.target.value)}
                      placeholder="Customer name" />
                  ) : (
                    <select value={form.customerId ?? ''}
                      onChange={e => set('customerId', e.target.value ? Number(e.target.value) : null)}>
                      <option value="">— not linked to a customer —</option>
                      {customerOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                </div>
                {!customersBlocked && customerOptions.length > 0 && (
                  <div className="field">
                    <label>Customer name (if not on the register)</label>
                    <input value={form.customerText} onChange={e => set('customerText', e.target.value)}
                      placeholder="Free-text customer name" />
                  </div>
                )}
                <div className="field">
                  <label>Return date</label>
                  <input type="date" value={form.returnDate ?? ''}
                    onChange={e => set('returnDate', e.target.value || null)} />
                </div>
                <div className="field">
                  <label>Condition</label>
                  <select value={form.productCondition}
                    onChange={e => set('productCondition', e.target.value as ProductCondition)}>
                    {PRODUCT_CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Quantity</label>
                  <input type="number" min={1} value={form.quantity}
                    onChange={e => set('quantity', Number(e.target.value) || 1)} />
                </div>
                <div className="field">
                  <label>Related job no</label>
                  <input className="mono" value={form.relatedJobNo}
                    onChange={e => set('relatedJobNo', e.target.value)} placeholder="JOB-00001" />
                </div>
                {canAssign && (
                  <div className="field">
                    <label>Assign to</label>
                    <select value={form.assignedToId ?? ''}
                      onChange={e => set('assignedToId', e.target.value ? Number(e.target.value) : null)}>
                      <option value="">— unassigned —</option>
                      {technicians.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.designation ? `${t.fullName} — ${t.designation}` : t.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="field span3">
                  <label>Return reason<span className="req">*</span></label>
                  <textarea rows={2} value={form.returnReason}
                    onChange={e => set('returnReason', e.target.value)}
                    placeholder="Why was it sent back?" />
                </div>
                <div className="field span3">
                  <SerialListInput serials={form.serials} onChange={next => set('serials', next)}
                    max={qty || null} />
                  <div className="dbl-hint">
                    {form.serials.length > 0
                      ? `${form.serials.length} unit(s) will be created — one row per serial.`
                      : `1 row will be created with quantity ${qty || 1}.`}
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={closeForm} disabled={saving}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={submitForm} disabled={saving}>
                  {saving ? 'Saving…' : editingId != null ? 'Save changes' : 'Submit details'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- register ---------------- */}
      <div className="panel">
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <h2>{title}</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters}
              disabled={tab === 'REPAIR_PENDING' && !q}>
              Clear filters
            </button>
            <button type="button" className="btn btn-export"
              onClick={doExport} disabled={visible.length === 0}>
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <button type="button" className="btn btn-primary" onClick={openAdd}>
              ＋ Add return item
            </button>
          </div>
        </div>

        <div className="panel-body">
          <div className="filter-bar" style={{ margin: '0 -20px 12px', borderRadius: 0 }}>
            <div className="fb-field fb-grow">
              <label htmlFor="rw-q">Search</label>
              <div className="searchbox clearable">
                <span className="ico"><IcSearch /></span>
                <input id="rw-q" value={q} onChange={e => setQ(e.target.value)} placeholder="Search…" />
                {q && (
                  <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                    <IcClose width={14} height={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="fb-field fb-report">
              <label htmlFor="rw-stage">Stage</label>
              <select id="rw-stage" className="tbar-select" value={tab}
                onChange={e => setTab(e.target.value as StageTab)}>
                {STAGE_TABS.map(t => {
                  const c = tabCount(t.key);
                  return (
                    <option key={t.key} value={t.key}>
                      {t.key === 'ALL' ? 'All stages' : t.label}{c !== null ? ` (${c})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

        

          <div style={{ overflowX: 'auto' }}>
            <table className="dtable">
              <thead>
                <tr>
                  <th>Return No</th>
                  <th>Product</th>
                  <th>Serial</th>
                  <th>Customer</th>
                  <th>Reason</th>
                  <th>Condition</th>
                  <th>Assigned To</th>
                  <th>Stage</th>
                  <th>Logged</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(r => (
                  <tr key={r.id} className="dbl" onDoubleClick={() => setDetails(r)}>
                    <td className="mono" style={{ color: 'var(--accent)', fontWeight: 700 }}>
                      {r.returnNo ?? '—'}
                    </td>
                    <td>
                      <b>{r.productName || '—'}</b>
                      {(r.brand || r.model) && (
                        <div className="muted" style={{ fontSize: 12 }}>
                          {[r.brand, r.model].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="mono">{r.serial ?? '—'}</td>
                    <td>{r.customerName ?? '—'}</td>
                    <td>{r.returnReason ?? '—'}</td>
                    <td>{r.productCondition ?? '—'}</td>
                    <td>
                      {canAssign ? (
                        <select value={r.assignedToId ?? ''}
                          onClick={e => e.stopPropagation()}
                          onChange={e => assign(r, e.target.value)}
                          disabled={r.repairStage === 'COMPLETED'}>
                          <option value="">— unassigned —</option>
                          {technicians.map(t => <option key={t.id} value={t.id}>{t.fullName}</option>)}
                          {r.assignedToId != null && !technicians.some(t => t.id === r.assignedToId) && (
                            <option value={r.assignedToId}>{r.assignedToName ?? `#${r.assignedToId}`}</option>
                          )}
                        </select>
                      ) : (r.assignedToName ?? '—')}
                    </td>
                    <td>
                      <span className={`pill ${STAGE_PILL[r.repairStage]}`}>{STAGE_LABEL[r.repairStage]}</span>
                      {r.draft && <span className="pill pill-DRAFT" style={{ marginLeft: 6 }}>Draft</span>}
                    </td>
                    <td className="muted">{csvDate(r.createdAt ?? r.returnDate)}</td>
                    <td>
                      <div className="inline-actions">
                        {r.repairStage === 'REPAIR_PENDING' && canRepair && (
                          <button type="button" className="btn btn-primary btn-sm"
                            onClick={() => startRepair(r)}>Start Repair</button>
                        )}
                        {r.repairStage === 'REPAIR_PENDING' && canEdit && (
                          <>
                            <button type="button" className="btn btn-ghost btn-sm"
                              onClick={() => openEdit(r)}>Edit</button>
                            <button type="button" className="btn btn-danger btn-sm"
                              onClick={() => remove(r)}>Delete</button>
                          </>
                        )}
                        {r.repairStage === 'IN_PROGRESS' && canRepair && (
                          <button type="button" className="btn btn-primary btn-sm"
                            onClick={() => openWork(r)}>Work on it</button>
                        )}
                        {r.repairStage === 'IN_PROGRESS' && canEdit && (
                          <button type="button" className="btn btn-ghost btn-sm"
                            onClick={() => openEdit(r)}>Edit</button>
                        )}
                        {(r.repairStage === 'COMPLETED' || (!canRepair && !canEdit)) && (
                          <button type="button" className="btn btn-ghost btn-sm"
                            onClick={() => setDetails(r)}>Details</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && visible.length === 0 && (
                  <tr>
                    <td colSpan={10} className="empty">
                      {debouncedQ ? 'No returns match this search.' : 'No returns in this stage yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {loading && <div className="muted" style={{ padding: 12, textAlign: 'center' }}>Loading…</div>}
        </div>
      </div>

      {/* ---------------- details pop-up ---------------- */}
      {details && (
        <DetailsModal
          title={`Return ${details.returnNo ?? details.id}`}
          subtitle={[details.productName, details.serial].filter(Boolean).join(' · ')}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
          footer={
            canRepair && details.repairStage === 'IN_PROGRESS' ? (
              <button type="button" className="btn btn-primary"
                onClick={() => { const r = details; setDetails(null); openWork(r); }}>
                Work on it
              </button>
            ) : canRepair && details.repairStage === 'REPAIR_PENDING' ? (
              <button type="button" className="btn btn-primary"
                onClick={() => { const r = details; setDetails(null); startRepair(r); }}>
                Start Repair
              </button>
            ) : undefined
          }
        />
      )}

      {/* ---------------- repair work pop-up ---------------- */}
      {work && (
        <DetailsModal
          title={`Repair ${work.row.returnNo ?? work.row.id}`}
          subtitle={[work.row.productName, work.row.serial].filter(Boolean).join(' · ')}
          onClose={() => setWork(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => saveWork(false)} disabled={workSaving}>
                {workSaving ? 'Saving…' : 'Save as Draft'}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => saveWork(true)} disabled={workSaving}>
                Complete Repair
              </button>
            </>
          }
        >
          <div className="fgrid c1">
            <div className="field">
              <label>Diagnosis<span className="req">*</span></label>
              <textarea rows={3} value={work.body.diagnosis}
                onChange={e => setWork({ ...work, body: { ...work.body, diagnosis: e.target.value } })}
                placeholder="What was found wrong with the unit?" />
            </div>
            <div className="field">
              <label>Repair notes</label>
              <textarea rows={3} value={work.body.repairNotes}
                onChange={e => setWork({ ...work, body: { ...work.body, repairNotes: e.target.value } })}
                placeholder="What was done to fix it?" />
            </div>
            <div className="field">
              <label>Parts used</label>
              <textarea rows={2} value={work.body.partsUsed}
                onChange={e => setWork({ ...work, body: { ...work.body, partsUsed: e.target.value } })}
                placeholder="Parts and quantities consumed" />
            </div>
          </div>
          <div className="dbl-hint" style={{ marginTop: 8 }}>
            Save as Draft keeps it In Progress. A diagnosis is required to complete the repair.
          </div>
        </DetailsModal>
      )}
    </>
  );
}
