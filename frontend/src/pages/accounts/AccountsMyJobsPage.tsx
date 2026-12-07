import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get, put } from '../../api/client';
import { money, day } from '../../api/commercialTypes';
import { priorityLabel } from '../../api/itTypes';
import {
  ACC_STATUS_LABEL, AccountsJob, MY_ACC_JOBS_URL, accJobTypeLabel, accStatusBadge, isOpenAccJob,
} from '../../api/accountsJobTypes';
import { csvDateTime } from '../../lib/csv';

/**
 * Accounts portal → My Jobs. Jobs an Admin / System Admin gave this officer.
 * Same flow as the procurement My Jobs: open a job, save work as a draft,
 * mark it completed, or send it back with a reason.
 */

type View = 'PENDING' | 'DRAFTS' | 'COMPLETED' | 'REJECTED' | 'ALL';
const VIEWS: { value: View; label: string }[] = [
  { value: 'PENDING', label: 'Pending jobs' },
  { value: 'DRAFTS', label: 'Drafts' },
  { value: 'COMPLETED', label: 'Completed jobs' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ALL', label: 'All jobs' },
];
const inView = (j: AccountsJob, v: View) =>
  v === 'ALL' ? true : v === 'PENDING' ? isOpenAccJob(j) && !j.draft : v === 'DRAFTS' ? isOpenAccJob(j) && j.draft : j.status === v;

export default function AccountsMyJobsPage() {
  const [jobs, setJobs] = useState<AccountsJob[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [params, setParams] = useSearchParams();
  const view = (VIEWS.some(v => v.value === params.get('view')) ? params.get('view') : 'PENDING') as View;
  const setView = (v: View) => setParams(v === 'PENDING' ? {} : { view: v }, { replace: true });
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);

  const load = () => get<AccountsJob[]>(MY_ACC_JOBS_URL).then(setJobs).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const all = jobs ?? [];
  const count = (v: View) => all.filter(j => inView(j, v)).length;
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter(j => inView(j, view))
      .filter(j => !n || [j.jobNo, j.title, j.customerName, j.reference, j.requestedByName].some(v => (v ?? '').toLowerCase().includes(n)))
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
    /* eslint-disable-next-line */
  }, [jobs, view, q]);
  const opened = openId != null ? all.find(j => j.id === openId) ?? null : null;

  return (
    <>
      <div className="figs figs-4">
        <div className="fig amber"><div className="k">Pending jobs</div><div className="v">{count('PENDING')}</div><div className="s">Given to you by Admin</div></div>
        <div className="fig"><div className="k">Drafts</div><div className="v">{count('DRAFTS')}</div><div className="s">Work saved, not finished</div></div>
        <div className="fig green"><div className="k">Completed</div><div className="v">{count('COMPLETED')}</div><div className="s">Done and reported back</div></div>
        <div className={`fig ${all.some(j => j.overdue) ? 'red' : ''}`}><div className="k">Past due date</div><div className="v">{all.filter(j => j.overdue).length}</div><div className="s">Needs attention</div></div>
      </div>

      {error && !opened && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="card">
        <div className="card-head">
          <div><h2>My jobs</h2><p className="q-sub">{jobs == null ? 'Loading…' : `${rows.length} shown`} · Click a job to work on it</p></div>
          <div className="head-tools">
            <select className="tbar-select mj-view" value={view} onChange={e => setView(e.target.value as View)} aria-label="Show">
              {VIEWS.filter(v => v.value !== 'REJECTED' || count('REJECTED') > 0).map(v => <option key={v.value} value={v.value}>{v.label} ({count(v.value)})</option>)}
            </select>
            <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search job, customer or reference" aria-label="Search my jobs" />
          </div>
        </div>
        <div className="q-table">
          <table className="dtable">
            <thead><tr><th>Job</th><th>Type</th><th>Customer / reference</th><th style={{ textAlign: 'right' }}>Amount</th><th>Priority</th><th>Due</th><th>Status</th><th>From</th><th /></tr></thead>
            <tbody>
              {rows.map(j => (
                <tr key={j.id} className="row-click" onClick={() => setOpenId(j.id)}>
                  <td style={{ maxWidth: 260 }}><span className="doc">{j.jobNo}</span><div><b>{j.title}</b></div></td>
                  <td>{accJobTypeLabel(j.jobType)}</td>
                  <td>{j.customerName ?? '—'}{j.reference && <div className="q-meta mono">{j.reference}</div>}</td>
                  <td className="q-amt">{j.amount != null ? money(j.amount) : '—'}</td>
                  <td><span className={`pill pill-${j.priority ?? 'MEDIUM'}`}>{priorityLabel(j.priority)}</span></td>
                  <td className="q-nowrap"><span className={j.overdue ? 'bd-soon' : undefined}>{day(j.dueDate)}</span>{j.overdue && <div className="q-meta bd-soon">Past due</div>}</td>
                  <td><span className={accStatusBadge(j.status)}>{ACC_STATUS_LABEL[j.status]}</span>{j.draft && isOpenAccJob(j) && <div className="q-meta">Draft</div>}</td>
                  <td>{j.requestedByName ?? 'Admin'}<div className="q-meta">{day(j.createdAt)}</div></td>
                  <td><div className="q-acts"><button type="button" className="pd-textbtn" onClick={e => { e.stopPropagation(); setOpenId(j.id); }}>{isOpenAccJob(j) ? (j.draft ? 'Continue' : 'Open') : 'View'}</button></div></td>
                </tr>
              ))}
              {jobs != null && rows.length === 0 && <tr><td colSpan={9} className="empty">{all.length === 0 ? 'No jobs given to you yet. Jobs from Admin appear here and in Messages.' : 'Nothing in this view.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {opened && <WorkModal job={opened} onClose={() => setOpenId(null)} onSaved={async (msg, close) => { setNotice(msg); setError(''); if (close) setOpenId(null); await load(); }} />}
    </>
  );
}

function WorkModal({ job, onClose, onSaved }: { job: AccountsJob; onClose: () => void; onSaved: (msg: string, close: boolean) => Promise<void> }) {
  const [w, setW] = useState({ workNotes: job.workNotes ?? '', completionNotes: job.completionNotes ?? '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const readOnly = !isOpenAccJob(job);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const send = async (extra: Record<string, unknown>, msg: string, close: boolean) => {
    setErr(''); setBusy(true);
    try { await put(`${MY_ACC_JOBS_URL}/${job.id}`, { ...w, ...extra }); await onSaved(msg, close); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };
  const complete = () => {
    if (!w.workNotes.trim() && !w.completionNotes.trim()) { setErr('Add work notes or completion notes before marking the job completed.'); return; }
    if (!window.confirm(`Mark ${job.jobNo} as completed? Admin gets a message.`)) return;
    send({ status: 'COMPLETED' }, `${job.jobNo} marked completed — Admin has been told.`, true);
  };
  const reject = async () => {
    const reason = window.prompt('Why are you sending this job back to Admin?');
    if (reason == null) return;
    if (!reason.trim()) { setErr('A reason is required to reject a job.'); return; }
    setBusy(true);
    try { await put(`${MY_ACC_JOBS_URL}/${job.id}/reject`, { reason }); await onSaved(`${job.jobNo} sent back to Admin.`, true); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel q-modal adm-modal" role="dialog" aria-modal="true" aria-labelledby="acj-title">
        <div className="q-modal-top">
          <div className="modal-head">
            <div>
              <h3 id="acj-title">{job.jobNo} — {job.title}</h3>
              <div className="q-meta">{accJobTypeLabel(job.jobType)} · from {job.requestedByName ?? 'Admin'} · {day(job.createdAt)}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className={accStatusBadge(job.status)}>{ACC_STATUS_LABEL[job.status]}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
            </div>
          </div>
        </div>
        <div className="q-modal-body adm-modal-body">
          {err && <div className="error">{err}</div>}
          {job.status === 'REJECTED' && job.rejectReason && <div className="error">Sent back to Admin: {job.rejectReason}</div>}
          <div className="adm-section">
            <h4>Job from Admin</h4>
            <div className="info-strip kc-info" style={{ marginBottom: 0 }}>
              <div><label>Customer</label><div className="val">{job.customerName ?? '—'}</div></div>
              <div><label>Reference</label><div className="val mono">{job.reference || '—'}</div></div>
              <div><label>Amount</label><div className="val">{job.amount != null ? money(job.amount) : '—'}</div></div>
              <div><label>Due date</label><div className={`val${job.overdue ? ' bd-soon' : ''}`}>{day(job.dueDate)}</div></div>
              <div style={{ gridColumn: '1 / -1' }}><label>Instructions</label><div className="val kc-pre">{job.description || '—'}</div></div>
            </div>
          </div>
          <div className="adm-section">
            <h4>My work</h4>
            <div className="grid-2">
              <div className="f-input full"><label>Work notes</label><textarea rows={4} readOnly={readOnly} value={w.workNotes} onChange={e => setW({ ...w, workNotes: e.target.value })} placeholder="What you did, who you contacted, what is still open…" /></div>
              <div className="f-input full"><label>Completion notes</label><textarea rows={3} readOnly={readOnly} value={w.completionNotes} onChange={e => setW({ ...w, completionNotes: e.target.value })} placeholder="Outcome for Admin when you mark the job completed" /></div>
            </div>
            <div className="mj-times">
              <span>Started: {job.startedAt ? csvDateTime(job.startedAt) : '—'}</span>
              <span>Last saved: {job.updatedAt ? csvDateTime(job.updatedAt) : '—'}</span>
              {job.completedAt && <span>Completed: {csvDateTime(job.completedAt)}</span>}
            </div>
          </div>
        </div>
        <div className="q-modal-foot mj-foot">
          {readOnly ? <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button> : (
            <>
              <button type="button" className="btn btn-ghost mj-reject" onClick={reject} disabled={busy}>Reject job</button>
              <span style={{ flex: 1 }} />
              <button type="button" className="btn btn-ghost" onClick={() => send({ draft: true }, `${job.jobNo} saved as draft.`, false)} disabled={busy}>Save as draft</button>
              {job.status === 'PENDING' && <button type="button" className="btn btn-ghost" onClick={() => send({ status: 'IN_PROGRESS' }, `${job.jobNo} started.`, false)} disabled={busy}>Start job</button>}
              <button type="button" className="btn btn-primary" onClick={complete} disabled={busy}>Mark completed</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
