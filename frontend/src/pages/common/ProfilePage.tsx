import { useEffect, useState } from 'react';
import { get } from '../../api/client';
import { ProfileResponse } from '../../api/types';

/**
 * My Profile — shared by every portal (Admin, System Admin, IT, Procurement,
 * Logistics and Store). Same two-card structure the IT portal has always
 * used: avatar card on the left, employee details on the right.
 */
export default function ProfilePage() {
  const [emp, setEmp] = useState<ProfileResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get<ProfileResponse>('/api/me').then(setEmp).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!emp) return <div>Loading…</div>;

  const initials = `${emp.firstName?.[0] ?? ''}${emp.lastName?.[0] ?? ''}`.toUpperCase();

  return (
    <div className="two-col" style={{ gridTemplateColumns: '280px 1fr' }}>
      <div className="card" style={{ textAlign: 'center', padding: '26px 20px' }}>
        {emp.image ? (
          <img
            src={emp.image}
            alt={emp.fullName}
            style={{
              width: 76, height: 76, borderRadius: '50%', objectFit: 'cover',
              margin: '0 auto 12px', display: 'block'
            }}
          />
        ) : (
          <div className="avatar" style={{ width: 76, height: 76, fontSize: 24, margin: '0 auto 12px', background: 'var(--accent)' }}>{initials}</div>
        )}
        <h2 style={{ fontSize: 17 }}>{emp.fullName}</h2>
        <div style={{ color: 'var(--muted)', fontSize: 12.5, margin: '3px 0 14px' }}>{emp.designation ?? '—'}</div>
        <span className="badge b-COMPLETED">{emp.status}</span>
      </div>
      <div className="card">
        <div className="card-head"><h2>Employee details</h2></div>
        <div className="pf-row"><span>Employee ID</span><b className="mono">EMP-{String(emp.employeeId ?? 0).padStart(4, '0')}</b></div>
        <div className="pf-row"><span>NIC</span><b className="mono">{emp.nic ?? '—'}</b></div>
        <div className="pf-row"><span>Phone</span><b>{emp.phone ?? '—'}</b></div>
        <div className="pf-row"><span>Mobile</span><b>{emp.mobile ?? '—'}</b></div>
        <div className="pf-row"><span>Email</span><b>{emp.email ?? '—'}</b></div>
        <div className="pf-row"><span>Department</span><b>{emp.department ?? '—'}</b></div>
        <div className="pf-row"><span>Designation</span><b>{emp.designation ?? '—'}</b></div>
        <div className="pf-row"><span>Joined date</span><b>{emp.joinedDate ?? '—'}</b></div>
        <div className="pf-row"><span>Status</span><b style={{ color: 'var(--green)' }}>{emp.status}</b></div>
      </div>
    </div>
  );
}