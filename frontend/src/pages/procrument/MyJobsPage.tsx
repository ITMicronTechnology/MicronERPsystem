import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get, put } from '../../api/client';
import { money, day, num } from '../../api/commercialTypes';
import { priorityLabel } from '../../api/itTypes';
import {
  JOB_TYPES, MY_JOBS_URL, ProcurementJob, ProcurementJobWorkReq, STATUS_LABEL,
  isOpenJob, jobTypeOf, jobTypeLabel, statusBadge,
} from '../../api/procurementJobTypes';
import { csvDateTime } from '../../lib/csv';
import { Field, MoneyInput, Pill, SubCard } from './ui';

/**
 * Procurement portal → My Jobs.
 *
 * Jobs an Admin / System Admin assigned to the signed-in officer
 * (Admin → Jobs — Procurement Department). The view dropdown splits them into
 * pending, drafts, completed (and rejected). Opening a job shows the admin's
 * brief and the officer's work form: Save as draft keeps the work without
 * moving the job on, Mark completed closes it. Each job type links to the
 * procurement page where that work is actually done.
 */

type View = 'PENDING' | 'DRAFTS' | 'COMPLETED' | 'REJECTED' | 'ALL';
const VIEWS: { value: View; label: string }[] = [
  { value: 'PENDING', label: 'Pending jobs' },
  { value: 'DRAFTS', label: 'Drafts' },
  { value: 'COMPLETED', label: 'Completed jobs' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ALL', label: 'All jobs' },
];
const inView = (j: ProcurementJob, v: View) =>
  v === 'ALL' ? true
    : v === 'PENDING' ? isOpenJob(j) && !j.draft
    : v === 'DRAFTS' ? isOpenJob(j) && j.draft
    : j.status === v;

const PRIORITY_RANK: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export default function MyJobsPage() {
  const [jobs, setJobs] = useState<ProcurementJob[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [params, setParams] = useSearchParams();
  const view = (VIEWS.some(v => v.value === params.get('view')) ? params.get('view') : 'PENDING') as View;
  const setView = (v: View) => setParams(v === 'PENDING' ? {} : { view: v }, { replace: true });
  const [q, setQ] = useState('');
  const [typeF, setTypeF] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);

  const load = () => get<ProcurementJob[]>(MY_JOBS_URL).then(setJobs).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  /* ?job=<id> (from the dashboard) opens that job straight away. */
  useEffect(() => {
    const id = Number(params.get('job'));
    if (id && jobs?.some(j => j.id === id)) setOpenId(id);
    /* eslint-disable-next-line */
  }, [jobs]);

  const all = jobs ?? [];
  const count = (v: View) => all.filter(j => inView(j, v)).length;
  const fresh = all.filter(j => j.status === 'PENDING' && !j.draft).length;

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all
      .filter(j => inView(j, view))
      .filter(j => !typeF || j.jobType === typeF)
      .filter(j => !n || [j.jobNo, j.title, j.customerName, j.customerReference, j.itemDetails, j.linkedReference, j.requestedByName]
        .some(v => (v ?? '').toLowerCase().includes(n)))
      .sort((a, b) => view === 'COMPLETED'
        ? (b.completedAt ?? '').localeCompare(a.completedAt ?? '')
        // open work: overdue first, then priority, then soonest due date
        : Number(b.overdue) - Number(a.overdue)
          || (PRIORITY_RANK[a.priority ?? 'MEDIUM'] - PRIORITY_RANK[b.priority ?? 'MEDIUM'])
          || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
    /* eslint-disable-next-line */
  }, [jobs, view, q, typeF]);

  const figures = useMemo(() => ({
    pending: count('PENDING'), drafts: count('DRAFTS'), completed: count('COMPLETED'),
    overdue: all.filter(j => j.overdue).length,
    /* eslint-disable-next-line */
  }), [jobs]);

  const opened = openId != null ? all.find(j => j.id === openId) ?? null : null;
  const closeJob = () => {
    setOpenId(null);
    if (params.get('job')) { const p = new URLSearchParams(params); p.delete('job'); setParams(p, { replace: true }); }
  };

  const saved = async (j: ProcurementJob, message: string, close: boolean) => {
    setNotice(message); setError('');
    if (close) closeJob();
    await load();
    return j;
  };

  return (
    <>
      {fresh > 0 && view !== 'PENDING' && (
        <div className="mj-banner">
          <span>You have <b>{fresh}</b> new job{fresh === 1 ? '' : 's'} from Admin waiting to be started.</span>
          <button type="button" className="pd-textbtn" onClick={() => setView('PENDING')}>Show pending jobs</button>
        </div>
      )}

      <div className="figs figs-4">
        <div className="fig amber">
          <div className="k">Pending jobs</div>
          <div className="v">{figures.pending}</div>
          <div className="s">{fresh ? `${fresh} not started yet` : 'Assigned to you'}</div>
        </div>
        <div className="fig">
          <div className="k">Drafts</div>
          <div className="v">{figures.drafts}</div>
          <div className="s">Work saved, not finished</div>
        </div>
        <div className="fig green">
          <div className="k">Completed</div>
          <div className="v">{figures.completed}</div>
          <div className="s">Done and handed back</div>
        </div>
        <div className={`fig ${figures.overdue ? 'red' : ''}`}>
          <div className="k">Past due date</div>
          <div className="v">{figures.overdue}</div>
          <div className="s">{figures.overdue ? 'Needs attention' : 'Nothing overdue'}</div>
        </div>
      </div>

      {error && !opened && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div>
            <h2>My jobs</h2>
            <p className="q-sub">{jobs == null ? 'Loading…' : `${rows.length} ${VIEWS.find(v => v.value === view)?.label.toLowerCase()}`} · Click a job to work on it</p>
          </div>
          <div className="head-tools">
            <select className="tbar-select mj-view" value={view} onChange={e => setView(e.target.value as View)} aria-label="Show">
              {VIEWS.filter(v => v.value !== 'REJECTED' || count('REJECTED') > 0).map(v => (
                <option key={v.value} value={v.value}>{v.label} ({count(v.value)})</option>
              ))}
            </select>
            <select className="tbar-select" value={typeF} onChange={e => setTypeF(e.target.value)} aria-label="Job type">
              <option value="">All job types</option>
              {JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search job, customer or reference" aria-label="Search my jobs" />
          </div>
        </div>

        <div className="q-table">
          <table className="dtable">
            <thead><tr>
              <th>Job</th><th>Type</th><th>Customer</th><th>Priority</th><th>Due</th><th>Status</th><th>From</th><th />
            </tr></thead>
            <tbody>
              {rows.map(j => (
                <tr key={j.id} className="row-click" onClick={() => setOpenId(j.id)}>
                  <td style={{ maxWidth: 280 }}>
                    <span className="doc">{j.jobNo}</span>
                    <div><b>{j.title}</b></div>
                    {j.itemDetails && <div className="q-meta">{j.itemDetails}{j.quantity ? ` × ${j.quantity}` : ''}</div>}
                  </td>
                  <td>{jobTypeLabel(j.jobType)}</td>
                  <td>
                    {j.customerName ?? '—'}
                    {j.customerReference && <div className="q-meta mono">{j.customerReference}</div>}
                  </td>
                  <td><span className={`pill pill-${j.priority ?? 'MEDIUM'}`}>{priorityLabel(j.priority)}</span></td>
                  <td className="q-nowrap">
                    <span className={j.overdue ? 'bd-soon' : undefined}>{day(j.dueDate)}</span>
                    {j.overdue && <div className="q-meta bd-soon">Past due</div>}
                  </td>
                  <td>
                    <span className={statusBadge(j.status)}>{STATUS_LABEL[j.status]}</span>
                    {j.draft && isOpenJob(j) && <div style={{ marginTop: 4 }}><Pill cls="pill-soft">Draft</Pill></div>}
                  </td>
                  <td>
                    {j.requestedByName ?? '—'}
                    <div className="q-meta">{j.source === 'SYSTEM_ADMIN' ? 'System Admin' : 'Admin'} · {day(j.createdAt)}</div>
                  </td>
                  <td><div className="q-acts">
                    <button type="button" className="pd-textbtn" onClick={e => { e.stopPropagation(); setOpenId(j.id); }}>
                      {isOpenJob(j) ? (j.draft ? 'Continue' : 'Open') : 'View'}
                    </button>
                  </div></td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} className="empty">
                  {jobs == null ? 'Loading…'
                    : all.length === 0 ? 'No jobs assigned to you yet. Jobs an admin assigns to you appear here.'
                    : view === 'PENDING' ? 'No pending jobs — you are all caught up.'
                    : 'Nothing here for this view or search.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {opened && <JobWorkModal job={opened} onClose={closeJob} onSaved={saved} />}
    </>
  );
}

/* ---------- work on one job ---------- */
function JobWorkModal({ job, onClose, onSaved }: {
  job: ProcurementJob;
  onClose: () => void;
  onSaved: (j: ProcurementJob, message: string, close: boolean) => Promise<ProcurementJob>;
}) {
  const nav = useNavigate();
  const [w, setW] = useState({
    supplierName: job.supplierName ?? '',
    quotedAmount: job.quotedAmount as number | null,
    linkedReference: job.linkedReference ?? '',
    workNotes: job.workNotes ?? '',
    completionNotes: job.completionNotes ?? '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const readOnly = !isOpenJob(job);
  const type = jobTypeOf(job.jobType);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const send = async (extra: ProcurementJobWorkReq, message: string, close: boolean) => {
    setErr(''); setBusy(true);
    try {
      const j = await put<ProcurementJob>(`${MY_JOBS_URL}/${job.id}`, { ...w, ...extra });
      await onSaved(j, message, close);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not save the job'); }
    finally { setBusy(false); }
  };

  const complete = () => {
    if (!w.workNotes.trim() && !w.completionNotes.trim() && !w.linkedReference.trim()) {
      setErr('Add a reference, work notes or completion notes before marking the job completed.');
      return;
    }
    if (!window.confirm(`Mark ${job.jobNo} as completed? It will move to Completed jobs.`)) return;
    send({ status: 'COMPLETED' }, `${job.jobNo} marked completed.`, true);
  };

  const reject = async () => {
    const reason = window.prompt('Why are you sending this job back to Admin?');
    if (reason == null) return;
    if (!reason.trim()) { setErr('A reason is required to reject a job.'); return; }
    setErr(''); setBusy(true);
    try {
      const j = await put<ProcurementJob>(`${MY_JOBS_URL}/${job.id}/reject`, { reason });
      await onSaved(j, `${job.jobNo} sent back to Admin.`, true);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not reject the job'); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel q-modal" role="dialog" aria-modal="true" aria-labelledby="mj-title">
        <div className="q-modal-top">
          <div className="modal-head">
            <div>
              <h3 id="mj-title">{job.jobNo} — {job.title}</h3>
              <div className="q-meta">
                {jobTypeLabel(job.jobType)} · from {job.requestedByName ?? 'Admin'} · assigned {day(job.createdAt)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className={statusBadge(job.status)}>{STATUS_LABEL[job.status]}</span>
              {job.draft && !readOnly && <Pill cls="pill-soft">Draft</Pill>}
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
            </div>
          </div>
        </div>

        <div className="q-modal-body">
          {err && <div className="error">{err}</div>}
          {job.status === 'REJECTED' && job.rejectReason && (
            <div className="error">Sent back to Admin: {job.rejectReason}</div>
          )}

          <div className="subcards one">
            <SubCard title="Job from Admin">
              <div className="info-strip kc-info mj-brief">
                <div><label>Customer</label><div className="val">{job.customerName ?? '—'}</div></div>
                <div><label>Customer reference</label><div className="val mono">{job.customerReference || '—'}</div></div>
                <div><label>Priority</label><div className="val"><span className={`pill pill-${job.priority ?? 'MEDIUM'}`}>{priorityLabel(job.priority)}</span></div></div>
                <div><label>Due date</label><div className={`val${job.overdue ? ' bd-soon' : ''}`}>{day(job.dueDate)}{job.overdue ? ' · past due' : ''}</div></div>
                <div style={{ gridColumn: 'span 3' }}><label>Items / specification</label><div className="val kc-pre">{job.itemDetails || '—'}</div></div>
                <div><label>Quantity</label><div className="val">{job.quantity ?? '—'}</div></div>
                <div style={{ gridColumn: '1 / -1' }}><label>Instructions</label><div className="val kc-pre">{job.description || '—'}</div></div>
              </div>
              {type?.page && (
                <div className="mj-link">
                  <span>This work is done on the <b>{type.pageLabel}</b> page. Note the number it gives you in "Reference produced" below.</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => nav(type.page!)}>Open {type.pageLabel}</button>
                </div>
              )}
            </SubCard>

            <SubCard title="My work">
              <div className="fgrid">
                <Field label="Reference produced">
                  <input className={readOnly ? 'ro' : undefined} readOnly={readOnly} value={w.linkedReference}
                    onChange={e => setW({ ...w, linkedReference: e.target.value })}
                    placeholder="Quotation / tender / PO number" />
                </Field>
                <Field label="Supplier">
                  <input className={readOnly ? 'ro' : undefined} readOnly={readOnly} value={w.supplierName}
                    onChange={e => setW({ ...w, supplierName: e.target.value })} />
                </Field>
                <Field label="Quoted amount">
                  <MoneyInput value={w.quotedAmount} readOnly={readOnly} onChange={v => setW({ ...w, quotedAmount: num(v) })} />
                </Field>
                <Field label="Work notes" span={3}>
                  <textarea className={readOnly ? 'ro' : undefined} readOnly={readOnly} value={w.workNotes}
                    onChange={e => setW({ ...w, workNotes: e.target.value })}
                    placeholder="Suppliers contacted, prices received, what is still open…" />
                </Field>
                <Field label="Completion notes" span={3}>
                  <textarea className={readOnly ? 'ro' : undefined} readOnly={readOnly} value={w.completionNotes}
                    onChange={e => setW({ ...w, completionNotes: e.target.value })}
                    placeholder="Outcome for Admin when you mark the job completed" />
                </Field>
              </div>
              <div className="mj-times">
                <span>Started: {job.startedAt ? csvDateTime(job.startedAt) : '—'}</span>
                <span>Last saved: {job.updatedAt ? csvDateTime(job.updatedAt) : '—'}</span>
                {job.completedAt && <span>Completed: {csvDateTime(job.completedAt)}</span>}
                {job.quotedAmount != null && readOnly && <span>Quoted: {money(job.quotedAmount)}</span>}
              </div>
            </SubCard>
          </div>
        </div>

        <div className="q-modal-foot mj-foot">
          {readOnly ? (
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          ) : (
            <>
              <button type="button" className="btn btn-ghost mj-reject" onClick={reject} disabled={busy}>Reject job</button>
              <span style={{ flex: 1 }} />
              <button type="button" className="btn btn-ghost" onClick={() => send({ draft: true }, `${job.jobNo} saved as draft.`, false)} disabled={busy}>
                Save as draft
              </button>
              {job.status === 'PENDING' && (
                <button type="button" className="btn btn-ghost" onClick={() => send({ status: 'IN_PROGRESS' }, `${job.jobNo} started.`, false)} disabled={busy}>
                  Start job
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={complete} disabled={busy}>Mark completed</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
