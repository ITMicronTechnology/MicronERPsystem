import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { AdminDashboard } from '../../api/types';

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<AdminDashboard>('/api/admin/dashboard').then(setData).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  return (
    <>
      <div className="kpis">
        <div className="kpi"><div className="kpi-label">Total jobs</div><div className="kpi-value">{data.totalJobs}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{data.completedJobs} completed</div></div>
        <div className="kpi"><div className="kpi-label">Pending jobs</div><div className="kpi-value">{data.pendingJobs}</div>
          <div className="kpi-delta" style={{ color: 'var(--amber)' }}>{data.inProgressJobs} in progress</div></div>
        <div className="kpi"><div className="kpi-label">Employees</div><div className="kpi-value">{data.employees}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{data.customers} customers</div></div>
        <div className="kpi"><div className="kpi-label">Items in inventory</div><div className="kpi-value">{data.items}</div></div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-head"><h2>Employee performance · this month</h2></div>
          <table>
            <thead><tr><th>Employee</th><th>Designation</th><th>Completed</th><th>Pending</th></tr></thead>
            <tbody>
              {data.employeeStats.map(s => (
                <tr key={s.id}>
                  <td><b>{s.name}</b></td>
                  <td>{s.designation ?? '—'}</td>
                  <td style={{ color: 'var(--green)', fontWeight: 700 }}>{s.completedThisMonth}</td>
                  <td style={{ color: s.pending > 0 ? 'var(--red)' : 'var(--muted)', fontWeight: 700 }}>{s.pending}</td>
                </tr>
              ))}
              {data.employeeStats.length === 0 && <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No employees yet.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-head"><h2>Recent jobs</h2></div>
          <table>
            <thead><tr><th>Job No</th><th>Customer</th><th>Assigned to</th><th>Status</th></tr></thead>
            <tbody>
              {data.recentJobs.map(j => (
                <tr key={j.id}>
                  <td className="mono" style={{ color: 'var(--accent-dark)' }}>{j.jobNo}</td>
                  <td>{j.customerName}</td>
                  <td>{j.assignedToName ?? <span style={{ color: 'var(--muted)' }}>Unassigned</span>}</td>
                  <td><span className={`badge b-${j.status}`}>{j.status.replace('_', ' ').toLowerCase()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
