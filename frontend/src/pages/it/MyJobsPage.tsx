import { useCallback, useEffect, useRef, useState } from 'react';
import { get, put } from '../../api/client';
import { JobCard, JobDetail, ResponseForm } from '../../api/types';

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
  const [search, setSearch] = useState('');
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

  const pendingQueue = queue.filter(j => j.status !== 'COMPLETED');
  const completed = queue.filter(j => j.status === 'COMPLETED');

  /** One box searches job no, customer, company, serial, invoice, product and issue. */
  const q = search.trim().toLowerCase();
  const completedShown = !q ? completed : completed.filter(j =>
    [j.jobNo, j.customerName, j.company, j.contactPerson, j.contactNo,
     j.serial, j.invoice, j.productName, j.productType, j.reportedIssue]
      .some(v => v?.toLowerCase().includes(q))
  );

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
          <div className="card-head">
            <h2>Completed jobs</h2>
            <span className="chip">{q ? `${completedShown.length} / ${completed.length}` : completed.length}</span>
          </div>

          {completed.length > 0 && (
            <div className="search-bar">
              <input
                placeholder="Search job no, customer, serial, invoice…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button className="btn btn-ghost" onClick={() => setSearch('')}>
                  ✕
                </button>
              )}
            </div>
          )}

          {completedShown.map(j => (
            <button key={j.id} className={`req-item ${detail?.job.id === j.id ? 'sel' : ''}`} onClick={() => openJob(j.id)}>
              <div className="r1">
                <span className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</span>
                <span className="badge b-COMPLETED">completed</span>
              </div>
              <div className="r2">{j.customerName} · {j.reportedIssue}</div>
            </button>
          ))}

          {completed.length === 0 && (
            <div style={{ padding: 18, color: 'var(--muted)', fontSize: 12.5 }}>No completed jobs yet.</div>
          )}
          {completed.length > 0 && completedShown.length === 0 && (
            <div style={{ padding: 18, color: 'var(--muted)', fontSize: 12.5 }}>No completed jobs match “{search}”.</div>
          )}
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
            <div><label>Contact person</label><div className="val">{detail.job.contactPerson || '—'}</div></div>
            <div>
              <label>Contact no</label>
              <div className="val mono">
                {detail.job.contactNo
                  ? <a href={`tel:${detail.job.contactNo}`}>{detail.job.contactNo}</a>
                  : '—'}
              </div>
            </div>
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
              <h3>⚠ QC failed — collection item will be created on submit</h3>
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
      ) : (
        <div className="card"><div style={{ padding: 20, color: 'var(--muted)' }}>Select a job from your queue.</div></div>
      )}
    </div>
  );
}