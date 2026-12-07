import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get, post } from '../../api/client';
import { JobPortalResponse } from '../../api/types';
import { IcClose, IcSearch } from '../../components/icons';

/**
 * Job Portal — the open jobs anyone in IT can take.
 *
 * The queue is first-come, so the only decisions here are "which job" and
 * "how long has it been sitting". Search and the urgency filter narrow the
 * grid; the cards themselves already warm up as a job ages.
 */

const URGENCIES: { key: string; label: string }[] = [
  { key: 'RED', label: 'Urgent' },
  { key: 'AMBER', label: 'Waiting a while' },
  { key: 'GREEN', label: 'Just opened' },
];

export default function JobPortalPage() {
  const [data, setData] = useState<JobPortalResponse | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [urgency, setUrgency] = useState('');
  const navigate = useNavigate();

  const load = () =>
    get<JobPortalResponse>('/api/jobs/portal').then(setData).catch(e => setError(e.message));

  useEffect(() => { load(); }, []);

  const accept = async (id: number, jobNo: string) => {
    try {
      await post(`/api/jobs/${id}/accept`);
      setMsg(`${jobNo} accepted — it is now in My Jobs.`);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Accept failed');
    }
  };

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.availableJobs ?? []).filter(j => {
      if (urgency && j.urgency !== urgency) return false;
      if (!term) return true;
      return [j.jobNo, j.company, j.contactPerson, j.customerName, j.contactNo,
        j.reportedIssue, j.productType, j.productName, j.serial, j.invoice]
        .some(v => (v ?? '').toString().toLowerCase().includes(term));
    });
  }, [data, q, urgency]);

  const filtersOn = !!q.trim() || !!urgency;
  const clearFilters = () => { setQ(''); setUrgency(''); };

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  return (
    <>
      {msg && (
        <div className="ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {msg}
          <button className="btn btn-primary" style={{ padding: '5px 12px' }} onClick={() => navigate('/my-jobs')}>
            Open My Jobs →
          </button>
        </div>
      )}

      <div className="figs figs-3">
        <div className="fig">
          <div className="k">Total jobs</div>
          <div className="v">{data.totalJobs}</div>
          <div className="s">raised across the department</div>
        </div>
        <div className="fig green">
          <div className="k">Assigned</div>
          <div className="v">{data.assignedJobs}</div>
          <div className="s">picked up by someone</div>
        </div>
        <div className={`fig${data.pendingJobs ? ' amber' : ''}`}>
          <div className="k">Pending</div>
          <div className="v">{data.pendingJobs}</div>
          <div className="s">still waiting for an officer</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Open jobs</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
          </div>
        </div>

        <div className="filter-bar solo">
          <div className="fb-field fb-grow">
            <label htmlFor="jp-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="jp-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search..."
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field fb-report">
            <label htmlFor="jp-urgency">Waiting time</label>
            <select id="jp-urgency" className="tbar-select"
                    value={urgency} onChange={e => setUrgency(e.target.value)}>
              <option value="">Any waiting time ({data.availableJobs.length})</option>
              {URGENCIES.map(u => (
                <option key={u.key} value={u.key}>
                  {u.label} ({data.availableJobs.filter(j => j.urgency === u.key).length})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {shown.length === 0 && (
        <div className="card">
          <div className="pad" style={{ padding: 20, color: 'var(--muted)' }}>
            {data.availableJobs.length === 0
              ? 'No open jobs right now — everything has been accepted.'
              : 'No open job matches these filters.'}
          </div>
        </div>
      )}

      <div className="job-grid">
        {shown.map(j => (
          <div key={j.id} className={`job-card u-${j.urgency}`}>
            <div className="head">
              <span className="mono" style={{ color: 'var(--accent-dark)', fontSize: 13 }}>{j.jobNo}</span>
              <span className={`hours h-${j.urgency}`}>
                {j.hoursOpen < 1 ? 'Just opened' : `${j.hoursOpen}h waiting`}
              </span>
            </div>
            <dl>
              <dt>Company</dt><dd>{j.company ?? '—'}</dd>
              <dt>Contact person</dt><dd>{j.contactPerson ?? j.customerName}</dd>
              <dt>Contact no</dt>
              <dd className="mono">{j.contactNo ? <a href={`tel:${j.contactNo}`}>{j.contactNo}</a> : '—'}</dd>
              <dt>Reported issue</dt><dd>{j.reportedIssue}</dd>
              <dt>Product</dt><dd>{j.productType} · {j.productName}</dd>
              <dt>Serial</dt><dd className="mono">{j.serial ?? '—'}</dd>
              <dt>Invoice</dt><dd className="mono">{j.invoice ?? '—'}</dd>
              <dt>Date &amp; time</dt><dd>{new Date(j.createdAt).toLocaleString()}</dd>
            </dl>
            <button className="btn btn-primary" style={{ justifyContent: 'center' }}
                    onClick={() => accept(j.id, j.jobNo)}>
              Accept
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
