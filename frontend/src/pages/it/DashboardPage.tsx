import { FormEvent, useEffect, useState } from 'react';
import { get, post, patch, del } from '../../api/client';
<<<<<<< HEAD
import { DashboardPeriod, DashboardResponse } from '../../api/types';
import { IcClose } from '../../components/icons';

/* The window the performance figures cover. Completions count by when they
 * were closed, open jobs by when they were raised, so both sides of the
 * percentage describe the same stretch of time. */
const PERIODS: { key: DashboardPeriod; label: string }[] = [
  { key: 'WEEK', label: 'This week' },
  { key: 'MONTH', label: 'This month' },
  { key: 'YEAR', label: 'This year' },
  { key: 'ALL', label: 'All works' },
];

const periodLabel = (p: DashboardPeriod) => PERIODS.find(x => x.key === p)?.label ?? 'All works';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [period, setPeriod] = useState<DashboardPeriod>('ALL');
  const [newTodo, setNewTodo] = useState('');
  const [error, setError] = useState('');

  /* The todo list comes back on the same payload, so a period switch reloads
   * both — cheap, and it keeps the two in step. */
  const load = (p: DashboardPeriod = period) =>
    get<DashboardResponse>(`/api/dashboard?period=${p}`).then(setData).catch(e => setError(e.message));

  useEffect(() => { load(period); }, [period]);
=======
import { DashboardResponse } from '../../api/types';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [newTodo, setNewTodo] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    get<DashboardResponse>('/api/dashboard').then(setData).catch(e => setError(e.message));

  useEffect(() => { load(); }, []);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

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
<<<<<<< HEAD
  const shownPeriod = periodLabel(data.period ?? period);
  const total = pieChart.completed + pieChart.pending;
  const openTodos = data.todos.filter(t => !t.done).length;
=======
  const total = pieChart.completed + pieChart.pending;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const completedPct = total === 0 ? 100 : (pieChart.completed / total) * 100;
  // Pie: completed = green, pending = red (per spec)
  const pieStyle = {
    background: `conic-gradient(var(--green) 0 ${completedPct}%, var(--red) ${completedPct}% 100%)`
  };

  return (
    <>
<<<<<<< HEAD
      <div className="dash-bar">
        <div>
          <h2>My performance</h2>
          <p>{shownPeriod}</p>
        </div>
        <select
          className="tbar-select"
          aria-label="Period"
          value={period}
          onChange={e => setPeriod(e.target.value as DashboardPeriod)}
        >
          {PERIODS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
      </div>

      <div className="figs figs-4">
        <div className="fig green">
          <div className="k">Jobs completed</div>
          <div className="v">{data.jobsCompleted}</div>
          <div className="s">{shownPeriod.toLowerCase()}</div>
        </div>
        <div className={`fig${data.jobsPending ? ' amber' : ''}`}>
          <div className="k">Pending requests</div>
          <div className="v">{data.jobsPending}</div>
          <div className="s">still on your plate</div>
        </div>
        <div className="fig">
          <div className="k">Performance</div>
          <div className="v">{performancePercent}%</div>
          <div className="s">{pieChart.completed} of {total} closed</div>
          <div className="meter"><span style={{ width: `${performancePercent}%` }} /></div>
        </div>
        <div className="fig">
          <div className="k">To-do open</div>
          <div className="v">{openTodos}</div>
          <div className="s">of {data.todos.length} on the list</div>
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
<<<<<<< HEAD
          <div className="card-head">
            <h2>Completed vs pending</h2>
            <span className="muted" style={{ fontSize: 11.5, fontWeight: 600 }}>{shownPeriod}</span>
          </div>
=======
          <div className="card-head"><h2>Performance of the employee</h2><span className="chip">One month</span></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <div className="pie-wrap">
            <div className="pie" style={pieStyle}>
              <div className="pie-center">{performancePercent}%</div>
            </div>
<<<<<<< HEAD
            <div className="chart-key" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
              <span><i style={{ background: 'var(--green)' }} />Completed — {pieChart.completed}</span>
              <span><i style={{ background: 'var(--red)' }} />Pending — {pieChart.pending}</span>
=======
            <div className="legend">
              <div><span className="sw" style={{ background: 'var(--green)' }} />Completed tasks — {pieChart.completed}</div>
              <div><span className="sw" style={{ background: 'var(--red)' }} />Pending tasks — {pieChart.pending}</div>
              <div style={{ color: 'var(--muted)', fontSize: 11.5 }}>Generated from completed + pending jobs of the current month.</div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            </div>
          </div>
        </div>

        <div className="card">
<<<<<<< HEAD
          <div className="card-head">
            <h2>To-do list</h2>
            <span className="muted" style={{ fontSize: 11.5, fontWeight: 600 }}>{openTodos} open</span>
          </div>
          <div className="pad">
            <form onSubmit={addTodo} className="todo-add">
              <input value={newTodo} onChange={e => setNewTodo(e.target.value)} placeholder="Add a task…" />
              <button className="btn btn-primary">Add</button>
            </form>
            {data.todos.length === 0 && (
              <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>Nothing on your list.</div>
            )}
            {data.todos.map(t => (
              <div key={t.id} className={`todo-row${t.done ? ' done' : ''}`}>
                <input
                  type="checkbox"
                  checked={t.done}
                  style={{ width: 16, height: 16 }}
                  onChange={() => patch(`/api/dashboard/todos/${t.id}/toggle`).then(() => load())}
                />
                <span>{t.text}</span>
                <button
                  type="button"
                  className="todo-del"
                  onClick={() => del(`/api/dashboard/todos/${t.id}`).then(() => load())}
                  aria-label={`Remove ${t.text}`}
                >
                  <IcClose width={14} height={14} />
                </button>
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
