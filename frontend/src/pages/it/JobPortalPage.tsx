import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get, post } from '../../api/client';
import { JobPortalResponse } from '../../api/types';

export default function JobPortalPage() {
  const [data, setData] = useState<JobPortalResponse | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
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

      <div className="kpis" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div className="kpi"><div className="kpi-label">Total job numbers</div><div className="kpi-value">{data.totalJobs}</div></div>
        <div className="kpi"><div className="kpi-label">Assigned job numbers</div><div className="kpi-value">{data.assignedJobs}</div></div>
        <div className="kpi"><div className="kpi-label">Pending job numbers</div><div className="kpi-value">{data.pendingJobs}</div></div>
      </div>

      {data.availableJobs.length === 0 && (
        <div className="card"><div className="pad" style={{ padding: 20, color: 'var(--muted)' }}>
          No open jobs right now — everything has been accepted. 🎉
        </div></div>
      )}

      <div className="job-grid">
        {data.availableJobs.map(j => (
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
