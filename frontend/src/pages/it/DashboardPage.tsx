import { FormEvent, useEffect, useState } from 'react';
import { get, post, patch, del } from '../../api/client';
import { DashboardResponse } from '../../api/types';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [newTodo, setNewTodo] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    get<DashboardResponse>('/api/dashboard').then(setData).catch(e => setError(e.message));

  useEffect(() => { load(); }, []);

  const addTodo = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    await post('/api/dashboard/todos', { text: newTodo.trim() });
    setNewTodo('');
    load();
  };

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div>Loading…</div>;

  const { pieChart, performancePercent } = data;
  const total = pieChart.completed + pieChart.pending;
  const completedPct = total === 0 ? 100 : (pieChart.completed / total) * 100;
  // Pie: completed = green, pending = red (per spec)
  const pieStyle = {
    background: `conic-gradient(var(--green) 0 ${completedPct}%, var(--red) ${completedPct}% 100%)`
  };

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Jobs completed · this month</div>
          <div className="kpi-value">{data.jobsCompletedThisMonth}</div>
          <div className="kpi-delta" style={{ color: 'var(--green)' }}>Counts toward performance</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Pending support requests</div>
          <div className="kpi-value">{data.jobsPending}</div>
          <div className="kpi-delta" style={{ color: 'var(--amber)' }}>Assigned to you, not completed</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Performance · this month</div>
          <div className="kpi-value">{performancePercent}%</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Completed vs pending tasks</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Todo items open</div>
          <div className="kpi-value">{data.todos.filter(t => !t.done).length}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{data.todos.length} total</div>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-head"><h2>Performance of the employee</h2><span className="chip">One month</span></div>
          <div className="pie-wrap">
            <div className="pie" style={pieStyle}>
              <div className="pie-center">{performancePercent}%</div>
            </div>
            <div className="legend">
              <div><span className="sw" style={{ background: 'var(--green)' }} />Completed tasks — {pieChart.completed}</div>
              <div><span className="sw" style={{ background: 'var(--red)' }} />Pending tasks — {pieChart.pending}</div>
              <div style={{ color: 'var(--muted)', fontSize: 11.5 }}>Generated from completed + pending jobs of the current month.</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h2>Todo list</h2></div>
          <div className="pad">
            <form onSubmit={addTodo} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <div className="f-input" style={{ flex: 1 }}>
                <input value={newTodo} onChange={e => setNewTodo(e.target.value)} placeholder="Add a todo…" />
              </div>
              <button className="btn btn-primary">Add</button>
            </form>
            {data.todos.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>Nothing yet — add your first todo.</div>}
            {data.todos.map(t => (
              <div key={t.id} className={`todo-row ${t.done ? 'done' : ''}`}>
                <input type="checkbox" checked={t.done}
                       onChange={() => patch(`/api/dashboard/todos/${t.id}/toggle`).then(load)} />
                <span>{t.text}</span>
                <button className="btn btn-danger" style={{ padding: '4px 10px' }}
                        onClick={() => del(`/api/dashboard/todos/${t.id}`).then(load)}>✕</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
