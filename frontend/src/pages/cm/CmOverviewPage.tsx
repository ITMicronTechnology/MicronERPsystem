import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import { CmOverview } from '../../api/cmTypes';
import { StageBadge } from './cmWidgets';

export default function CmOverviewPage() {
  const [data, setData] = useState<CmOverview | null>(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    get<CmOverview>('/api/cm/overview').then(setData).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  return (
    <>
      <div className="kpis">
        <div className="kpi"><div className="kpi-label">Total intakes</div><div className="kpi-value">{data.intakesTotal}</div>
          <div className="kpi-delta">{data.stageIntake} at intake stage</div></div>
        <div className="kpi"><div className="kpi-label">Awaiting / in diagnosis</div><div className="kpi-value">{data.stageDiagnosis}</div>
          <div className="kpi-delta">{data.diagnosisRecords} diagnosis records</div></div>
        <div className="kpi"><div className="kpi-label">In repair / QC</div><div className="kpi-value">{data.stageRepair}</div>
          <div className="kpi-delta">{data.stageReady} ready for delivery</div></div>
        <div className="kpi"><div className="kpi-label">Delivered</div><div className="kpi-value">{data.stageDelivered}</div>
          <div className="kpi-delta">{data.deliveryRecords} delivery records · {data.installationSheets} job sheets</div></div>
      </div>

      <div className="card">
        <div className="card-head"><h2>Job pipeline</h2><span className="chip">Stages advance automatically as records are saved</span></div>
        <div className="flow-rail">
          <div className="flow-step done"><div className="flow-node">1</div><small>Product intake</small></div>
          <div className="flow-line done"></div>
          <div className="flow-step done"><div className="flow-node">2</div><small>Technical diagnosis</small></div>
          <div className="flow-line done"></div>
          <div className="flow-step done"><div className="flow-node">3</div><small>Repair &amp; QC</small></div>
          <div className="flow-line"></div>
          <div className="flow-step"><div className="flow-node">4</div><small>Delivery &amp; acceptance</small></div>
        </div>
        <table>
          <thead><tr><th>Job No</th><th>Customer</th><th>Product</th><th>Warranty</th><th>Stage</th><th></th></tr></thead>
          <tbody>
            {data.recentIntakes.map(r => (
              <tr key={r.id}>
                <td className="mono" style={{ color: 'var(--accent-dark)' }}>{r.jobNo}</td>
                <td><b>{r.customerName}</b><br /><span style={{ color: 'var(--muted)', fontSize: 11 }}>{r.company || ''}</span></td>
                <td>{[r.productType, r.brandModel].filter(Boolean).join(' · ') || '—'}</td>
                <td><span className="chip">{r.warranty || '—'}</span></td>
                <td><StageBadge stage={r.stage} /></td>
                <td><button className="btn btn-ghost" style={{ padding: '5px 10px' }} onClick={() => navigate('/admin/cm/intakes')}>Open</button></td>
              </tr>
            ))}
            {data.recentIntakes.length === 0 &&
              <tr><td colSpan={6} style={{ color: 'var(--muted)' }}>No intakes yet — create the first one in Product Intake.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
