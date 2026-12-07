import { useCallback, useEffect, useRef, useState } from 'react';
import { get, put } from '../../api/client';
import { JobCard, JobDetail, ResponseForm } from '../../api/types';
<<<<<<< HEAD
import { csvDateTime, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

type ViewKey = 'QUEUE' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'ALL';

const VIEWS: { key: ViewKey; label: string }[] = [
  { key: 'QUEUE', label: 'My queue' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'COMPLETED', label: 'Completed jobs' },
  { key: 'ALL', label: 'All my jobs' },
];

/** My queue is everything still open; the rest are the plain statuses. */
const inView = (jobs: JobCard[], view: ViewKey) =>
  view === 'ALL' ? jobs
    : view === 'QUEUE' ? jobs.filter(j => j.status !== 'COMPLETED')
    : jobs.filter(j => j.status === view);

/** Completed is settled, in progress is moving, anything else is waiting. */
const tone = (s: JobCard['status']) =>
  s === 'COMPLETED' ? 'ok' : s === 'IN_PROGRESS' ? 'busy' : 'wait';

const statusLabel = (s: string) => s.replace(/_/g, ' ').toLowerCase();

/** What a job needs to carry into a report, whichever view is showing. */
const JOB_CSV: CsvColumn<JobCard>[] = [
  { header: 'Job No', value: j => j.jobNo },
  { header: 'Customer', value: j => j.customerName },
  { header: 'Company', value: j => j.company },
  { header: 'Contact Person', value: j => j.contactPerson },
  { header: 'Contact No', value: j => j.contactNo },
  { header: 'Support Type', value: j => j.supportType },
  { header: 'Product Type', value: j => j.productType },
  { header: 'Product', value: j => j.productName },
  { header: 'Serial', value: j => j.serial },
  { header: 'Quantity', value: j => j.quantity },
  { header: 'Serials', value: j => (j.serials ?? []).join(' | ') },
  { header: 'Invoice', value: j => j.invoice },
  { header: 'Reported Issue', value: j => j.reportedIssue },
  { header: 'Status', value: j => j.status },
  { header: 'Hours Open', value: j => j.hoursOpen },
  { header: 'Assigned To', value: j => j.assignedToName },
  { header: 'Opened', value: j => csvDateTime(j.createdAt) },
];
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

const EMPTY: ResponseForm = {
  problemFound: '', givenSolution: '', updatedParts: '', serialNumbers: '',
  invoice: '', testing: '', qcPass: null, jobCompleted: null,
  fromLocation: '', toLocation: '', collectionRemarks: ''
};

export default function MyJobsPage() {
  const [queue, setQueue] = useState<JobCard[]>([]);
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [form, setForm] = useState<ResponseForm>(EMPTY);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
<<<<<<< HEAD
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewKey>('QUEUE');
  const [productType, setProductType] = useState('');
  const [supportType, setSupportType] = useState('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const dirtyRef = useRef(false);
  const formRef = useRef(form);
  const jobIdRef = useRef<number | null>(null);
  formRef.current = form;

  const loadQueue = useCallback(async (selectFirstPending = false) => {
    const jobs = await get<JobCard[]>('/api/jobs/my');
    setQueue(jobs);
    if (selectFirstPending) {
      // Spec: clicking My Jobs shows details of the first pending job
      const first = jobs.find(j => j.status === 'PENDING') ?? jobs.find(j => j.status === 'IN_PROGRESS') ?? jobs[0];
      if (first) openJob(first.id);
    }
  }, []);

  const openJob = async (id: number) => {
    await autoSaveDraft();               // leaving a filled tab -> auto-save
    const d = await get<JobDetail>(`/api/jobs/${id}`);
    setDetail(d);
    jobIdRef.current = d.job.id;
    const r = d.response;
    setForm(r ? {
      problemFound: r.problemFound ?? '', givenSolution: r.givenSolution ?? '',
      updatedParts: r.updatedParts ?? '', serialNumbers: r.serialNumbers ?? '',
      invoice: r.invoice ?? '', testing: r.testing ?? '',
      qcPass: r.qcPass, jobCompleted: r.jobCompleted,
      fromLocation: '', toLocation: '', collectionRemarks: ''
    } : EMPTY);
    dirtyRef.current = false;
    setNotice('');
  };

  /** Auto-save: if the employee filled any area and leaves, save as draft
   *  and the job shows in the queue as in-progress. */
  const autoSaveDraft = useCallback(async () => {
    if (!dirtyRef.current || jobIdRef.current == null) return;
    try {
      await put(`/api/jobs/${jobIdRef.current}/response/draft`, formRef.current);
      dirtyRef.current = false;
    } catch { /* silent - draft only */ }
  }, []);

  useEffect(() => {
    loadQueue(true);
    const onHide = () => { if (document.visibilityState === 'hidden') autoSaveDraft(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', autoSaveDraft);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', autoSaveDraft);
      autoSaveDraft();                   // leaving the tab/page -> auto-save
    };
  }, [loadQueue, autoSaveDraft]);

  const set = (k: keyof ResponseForm, v: string | boolean | null) => {
    setForm(f => ({ ...f, [k]: v }));
    dirtyRef.current = true;
  };

  const saveDraft = async () => {
    if (!detail) return;
    try {
      await put(`/api/jobs/${detail.job.id}/response/draft`, form);
      dirtyRef.current = false;
      setNotice('Draft saved — job marked in progress.');
      loadQueue();
    } catch (e) { setError(e instanceof Error ? e.message : 'Save failed'); }
  };

  const submit = async () => {
    if (!detail) return;
    setError('');
    try {
      const d = await put<JobDetail>(`/api/jobs/${detail.job.id}/response/submit`, form);
      dirtyRef.current = false;
      setDetail(d);
      setNotice(form.qcPass === false
        ? 'Response submitted — QC failed, a collection item was created.'
        : 'Response submitted.');
      loadQueue();
    } catch (e) { setError(e instanceof Error ? e.message : 'Submit failed'); }
  };

<<<<<<< HEAD
  /* Only the types actually on your jobs, so no option returns an empty list. */
  const uniq = (vals: (string | null | undefined)[]) =>
    Array.from(new Set(vals.map(v => (v ?? '').trim()).filter(Boolean))).sort();
  const productTypes = uniq(queue.map(j => j.productType));
  const supportTypes = uniq(queue.map(j => j.supportType));

  /** One box searches job no, customer, company, serial, invoice, product and issue. */
  const q = search.trim().toLowerCase();
  const shown = inView(queue, view).filter(j => {
    if (productType && (j.productType ?? '').trim() !== productType) return false;
    if (supportType && (j.supportType ?? '').trim() !== supportType) return false;
    if (!q) return true;
    return [j.jobNo, j.customerName, j.company, j.contactPerson, j.contactNo,
      j.serial, j.invoice, j.productName, j.productType, j.reportedIssue]
      .some(v => v?.toLowerCase().includes(q));
  });

  const filtersOn = !!q || !!productType || !!supportType;
  const clearFilters = () => { setSearch(''); setProductType(''); setSupportType(''); };

  /** The export is named after the view, so a completed export says so. */
  const exportName = view === 'COMPLETED' ? 'my-completed-jobs'
    : view === 'ALL' ? 'my-jobs'
    : `my-jobs-${view.toLowerCase().replace('_', '-')}`;

  /* One row for every view: who it is for, then the job number and how long
     it has been open, then the issue itself. The age warms up as the job
     sits, which is the only thing that changes while it waits. */
  const jobRow = (j: JobCard) => (
    <button
      key={j.id}
      type="button"
      className={`mj-item${detail?.job.id === j.id ? ' sel' : ''}`}
      onClick={() => openJob(j.id)}
    >
      <div className="top">
        <span className="who">{j.customerName}</span>
        <span className={`state ${tone(j.status)}`}>{statusLabel(j.status)}</span>
      </div>
      <div className="meta">
        <span className="no">{j.jobNo}</span>
        {j.status !== 'COMPLETED' && (
          <>
            <span>·</span>
            <span className={`age ${j.urgency === 'RED' ? 'hot' : j.urgency === 'AMBER' ? 'warm' : ''}`}>
              {j.hoursOpen < 1 ? 'just opened' : `${j.hoursOpen}h open`}
            </span>
          </>
        )}
        {j.company && <><span>·</span><span>{j.company}</span></>}
      </div>
      <div className="issue">{j.reportedIssue}</div>
    </button>
  );

  return (
    <>
      {/* ---- one toolbar for the whole page, Logistics-style ---- */}
      <div className="card">
        <div className="filter-bar solo">
          <div className="fb-field fb-grow">
            <label htmlFor="mj-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="mj-q"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search..."
              />
              {search && (
                <button type="button" className="clear-search" onClick={() => setSearch('')}
                        aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field fb-report">
            <label htmlFor="mj-view">View</label>
            <select id="mj-view" className="tbar-select" value={view}
                    onChange={e => setView(e.target.value as ViewKey)}>
              {VIEWS.map(v => (
                <option key={v.key} value={v.key}>
                  {v.label} ({inView(queue, v.key).length})
                </option>
              ))}
            </select>
          </div>

          {productTypes.length > 1 && (
            <div className="fb-field">
              <label htmlFor="mj-ptype">Product</label>
              <select id="mj-ptype" className="tbar-select"
                      value={productType} onChange={e => setProductType(e.target.value)}>
                <option value="">All products</option>
                {productTypes.map(t => (
                  <option key={t} value={t}>
                    {t} ({queue.filter(j => (j.productType ?? '').trim() === t).length})
                  </option>
                ))}
              </select>
            </div>
          )}

          {supportTypes.length > 1 && (
            <div className="fb-field">
              <label htmlFor="mj-stype">Support</label>
              <select id="mj-stype" className="tbar-select"
                      value={supportType} onChange={e => setSupportType(e.target.value)}>
                <option value="">All types</option>
                {supportTypes.map(t => (
                  <option key={t} value={t}>
                    {t} ({queue.filter(j => (j.supportType ?? '').trim() === t).length})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="fb-actions">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv(exportName, JOB_CSV, shown)}
              disabled={shown.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>
      </div>

      <div className="two-col">
        {/* ---------- list ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>{VIEWS.find(v => v.key === view)?.label}</h2>
          </div>
          <div className="mj-list">{shown.map(jobRow)}</div>
          {shown.length === 0 && (
            <div style={{ padding: 18, color: 'var(--muted)', fontSize: 12.5 }}>
              {queue.length === 0
                ? 'No jobs yet — accept one from the Job Portal.'
                : filtersOn
                  ? 'No job matches these filters.'
                  : 'Nothing in this view.'}
            </div>
          )}
        </div>

      {detail ? (
        <div className="card">
          <div className="mj-head">
            <div style={{ minWidth: 0 }}>
              <div className="no">{detail.job.jobNo}</div>
              <div className="sub">
                {detail.job.customerName}
                {detail.job.company ? ` · ${detail.job.company}` : ''}
                {' · opened '}
                {new Date(detail.job.createdAt).toLocaleString()}
              </div>
            </div>
            <div className="right">
              {detail.response?.draft && <span className="draft-note">draft auto-saved</span>}
              <span className={`state ${tone(detail.job.status)}`}>{statusLabel(detail.job.status)}</span>
            </div>
          </div>

          <div className="info-strip">
            <div><label>Contact person</label><div className="val">{detail.job.contactPerson || '—'}</div></div>
            <div>
              <label>Contact no</label>
              <div className="val mono">
                {detail.job.contactNo
                  ? <a href={`tel:${detail.job.contactNo}`}>{detail.job.contactNo}</a>
                  : '—'}
              </div>
            </div>
=======
  const pendingQueue = queue.filter(j => j.status !== 'COMPLETED');
  const completed = queue.filter(j => j.status === 'COMPLETED');

  return (
    <div className="two-col">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card">
          <div className="card-head"><h2>My queue</h2><span className="chip">{pendingQueue.length} jobs</span></div>
          {pendingQueue.map(j => (
            <button key={j.id} className={`req-item ${detail?.job.id === j.id ? 'sel' : ''}`} onClick={() => openJob(j.id)}>
              <div className="r1">
                <span className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</span>
                <span className={`badge b-${j.status}`}>{j.status.replace('_', ' ').toLowerCase()}</span>
              </div>
              <div className="r2">{j.customerName} · {j.reportedIssue}</div>
            </button>
          ))}
          {pendingQueue.length === 0 && <div style={{ padding: 18, color: 'var(--muted)', fontSize: 12.5 }}>No open jobs — accept one from the Job Portal.</div>}
        </div>

        <div className="card">
          <div className="card-head"><h2>Completed jobs</h2><span className="chip">{completed.length}</span></div>
          {completed.map(j => (
            <button key={j.id} className={`req-item ${detail?.job.id === j.id ? 'sel' : ''}`} onClick={() => openJob(j.id)}>
              <div className="r1">
                <span className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</span>
                <span className="badge b-COMPLETED">completed</span>
              </div>
              <div className="r2">{j.customerName} · {j.reportedIssue}</div>
            </button>
          ))}
        </div>
      </div>

      {detail ? (
        <div className="card">
          <div className="card-head" style={{ borderBottom: '1px solid var(--line)' }}>
            <div>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="mono" style={{ fontSize: 14, color: 'var(--accent-dark)' }}>{detail.job.jobNo}</span>
                <span className={`badge b-${detail.job.status}`}>{detail.job.status.replace('_', ' ').toLowerCase()}</span>
              </h2>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                Opened {new Date(detail.job.createdAt).toLocaleString()}
              </div>
            </div>
            {detail.response?.draft && <span className="draft-note">draft auto-saved</span>}
          </div>

          <div className="info-strip">
            <div><label>Customer</label><div className="val">{detail.job.customerName} · {detail.job.company}</div></div>
            <div><label>Contact</label><div className="val">{detail.job.contactPerson ?? '—'}</div></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <div><label>Support type</label><div className="val">{detail.job.supportType ?? '—'}</div></div>
            <div><label>Product</label><div className="val">{detail.job.productType} · {detail.job.productName}</div></div>
            <div><label>Serial</label><div className="val mono">{detail.job.serial ?? '—'}</div></div>
            <div><label>Invoice</label><div className="val mono">{detail.job.invoice ?? '—'}</div></div>
            <div style={{ gridColumn: '1/-1' }}><label>Reported issue</label><div className="val" style={{ fontWeight: 500 }}>{detail.job.reportedIssue}</div></div>
          </div>

          <div className="section-title">Technical response</div>
          {error && <div className="error" style={{ margin: '0 20px 12px' }}>{error}</div>}
          {notice && <div className="ok" style={{ margin: '0 20px 12px' }}>{notice}</div>}
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input full"><label>Problem found</label>
              <input value={form.problemFound} onChange={e => set('problemFound', e.target.value)} /></div>
            <div className="f-input full"><label>Given solution</label>
              <textarea rows={3} value={form.givenSolution} onChange={e => set('givenSolution', e.target.value)} /></div>
            <div className="f-input"><label>Updated parts</label>
              <input value={form.updatedParts} onChange={e => set('updatedParts', e.target.value)} /></div>
            <div className="f-input"><label>Testing</label>
              <input value={form.testing} onChange={e => set('testing', e.target.value)} /></div>
            <div className="f-input full"><label>Serial numbers (all serials of item / repaired parts)</label>
              <input className="mono" value={form.serialNumbers} onChange={e => set('serialNumbers', e.target.value)} /></div>
            <div className="f-input"><label>Invoice</label>
              <input className="mono" value={form.invoice} onChange={e => set('invoice', e.target.value)} /></div>
          </div>

          <div style={{ display: 'flex', gap: 24, alignItems: 'center', padding: '0 20px 16px', flexWrap: 'wrap' }}>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>QC pass</label>
              <div className="seg">
                <button type="button" className={form.qcPass === true ? 'on-yes' : ''} onClick={() => set('qcPass', true)}>Yes</button>
                <button type="button" className={form.qcPass === false ? 'on-no' : ''} onClick={() => set('qcPass', false)}>No</button>
              </div>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>Job completed</label>
              <div className="seg">
                <button type="button" className={form.jobCompleted === true ? 'on-yes' : ''} onClick={() => set('jobCompleted', true)}>Yes</button>
                <button type="button" className={form.jobCompleted === false ? 'on-no' : ''} onClick={() => set('jobCompleted', false)}>No</button>
              </div>
            </div>
          </div>

          {form.qcPass === false && (
            <div className="collection-box">
<<<<<<< HEAD
              <h3>QC failed — a collection item will be created on submit</h3>
=======
              <h3>⚠ QC failed — collection item will be created on submit</h3>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              <div className="grid-2">
                <div className="f-input"><label>From location</label>
                  <input value={form.fromLocation} onChange={e => set('fromLocation', e.target.value)} placeholder="Customer site, Kandy" /></div>
                <div className="f-input"><label>To location</label>
                  <input value={form.toLocation} onChange={e => set('toLocation', e.target.value)} placeholder="Head office workshop" /></div>
                <div className="f-input full"><label>Remarks</label>
                  <input value={form.collectionRemarks} onChange={e => set('collectionRemarks', e.target.value)} placeholder="Unit collected for bench repair" /></div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '0 20px 20px' }}>
            <button className="btn btn-ghost" onClick={saveDraft}>Save draft</button>
            <button className="btn btn-primary" onClick={submit} disabled={detail.job.status === 'COMPLETED'}>
              Submit response
            </button>
          </div>
        </div>
<<<<<<< HEAD
        ) : (
          <div className="card">
            <div style={{ padding: 20, color: 'var(--muted)' }}>Select a job from the list.</div>
          </div>
        )}
      </div>
    </>
  );
}
=======
      ) : (
        <div className="card"><div style={{ padding: 20, color: 'var(--muted)' }}>Select a job from your queue.</div></div>
      )}
    </div>
  );
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
