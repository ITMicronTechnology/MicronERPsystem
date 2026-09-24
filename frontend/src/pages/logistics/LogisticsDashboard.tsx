import { useEffect, useMemo, useState } from 'react';
import { del, get, patch, post } from '../../api/client';
import { DashboardPeriod, TodoItem } from '../../api/types';
import { DeliveryJobRec, LogisticsDashboard as Dash } from '../../api/logisticsTypes';
import { IcTruck, IcPromise, IcWarning, IcTrendUp, IcPlus, IcClose } from '../../components/icons';

/**
 * Logistics dashboard.
 *
 * The figures cover one window — this week, this month, this year or every job
 * ever — chosen from the filter above the tiles. Completed jobs count by when
 * they were closed and open ones by when they were raised, so both sides of
 * the completion rate describe the same stretch of time.
 *
 * Pending delivery cards warm up as they age: latePercent comes from the
 * backend (0 until the warn threshold, 100 at the danger threshold) and is
 * mixed into the card's tint, so a job that is running late reddens gradually
 * rather than flipping colour in one step.
 */

const PERIODS: { key: DashboardPeriod; label: string }[] = [
  { key: 'WEEK', label: 'Week' },
  { key: 'MONTH', label: 'Month' },
  { key: 'YEAR', label: 'Year' },
  { key: 'ALL', label: 'All' },
];

const periodLabel = (p: DashboardPeriod) =>
  p === 'WEEK' ? 'This week' : p === 'MONTH' ? 'This month' : p === 'YEAR' ? 'This year' : 'All time';

/** Card background + left border for a given lateness, 0-100. */
function lateStyle(latePercent: number): React.CSSProperties {
  if (latePercent <= 0) return {};
  const alpha = 0.06 + (latePercent / 100) * 0.22;      // .06 -> .28
  const border = 2 + Math.round((latePercent / 100) * 3); // 2px -> 5px
  return {
    background: `rgba(192, 20, 44, ${alpha.toFixed(3)})`,
    borderLeft: `${border}px solid var(--accent)`,
  };
}

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export default function LogisticsDashboard() {
  const [data, setData] = useState<Dash | null>(null);
  const [period, setPeriod] = useState<DashboardPeriod>('MONTH');
  const [error, setError] = useState('');
  const [todoText, setTodoText] = useState('');

  const load = (p: DashboardPeriod = period) =>
    get<Dash>(`/api/logistics/dashboard?period=${p}`).then(setData).catch(e => setError(e.message));

  useEffect(() => { load(period); /* eslint-disable-next-line */ }, [period]);

  const addTodo = async () => {
    if (!todoText.trim()) return;
    try {
      await post<TodoItem>('/api/dashboard/todos', { text: todoText.trim() });
      setTodoText('');
      await load();
    } catch (e) { setError((e as Error).message); }
  };

  const toggleTodo = async (id: number) => {
    try { await patch<TodoItem>(`/api/dashboard/todos/${id}/toggle`); await load(); }
    catch (e) { setError((e as Error).message); }
  };

  const removeTodo = async (id: number) => {
    try { await del(`/api/dashboard/todos/${id}`); await load(); }
    catch (e) { setError((e as Error).message); }
  };

  const openTodos = useMemo(() => (data?.todos ?? []).filter(t => !t.done).length, [data]);

  if (!data) return <div>{error ? <div className="error">{error}</div> : 'Loading…'}</div>;

  const peak = Math.max(1, ...data.monthlyGraph.map(m => Math.max(m.completed, m.pending)));
  const shownPeriod = periodLabel(data.period ?? period);

  const handled = data.pendingDeliveries + data.completedDeliveries;
  const rate = handled === 0 ? 0 : Math.round((data.completedDeliveries / handled) * 100);

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="dash-bar">
        <div>
          <h2>Delivery overview</h2>
          <p>{shownPeriod}</p>
        </div>
        <div className="seg-filter">
          {PERIODS.map(p => (
            <button key={p.key} type="button" className={period === p.key ? 'on' : ''}
              onClick={() => setPeriod(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---- KPI tiles ---- */}
      <div className="kpis stat-row">
        <div className={`stat${data.latePendingDeliveries > 0 ? ' warn' : ''}`}>
          <div className="ico"><IcTruck /></div>
          <div className="body">
            <div className="lbl">Pending deliveries</div>
            <div className="val">{data.pendingDeliveries}</div>
            <div className="sub" style={{ color: data.latePendingDeliveries ? 'var(--red)' : 'var(--muted)' }}>
              {data.latePendingDeliveries ? `${data.latePendingDeliveries} running late` : 'All on time'}
            </div>
          </div>
        </div>

        <div className="stat good">
          <div className="ico"><IcPromise /></div>
          <div className="body">
            <div className="lbl">Completed</div>
            <div className="val">{data.completedDeliveries}</div>
            <div className="sub">{shownPeriod}</div>
          </div>
        </div>

        <div className="stat">
          <div className="ico"><IcTrendUp /></div>
          <div className="body">
            <div className="lbl">Completion rate</div>
            <div className="val">{rate}%</div>
            <div className="meter"><span style={{ width: `${rate}%` }} /></div>
          </div>
        </div>

        <div className="stat">
          <div className="ico"><IcWarning /></div>
          <div className="body">
            <div className="lbl">Today</div>
            <div className="val">{data.todayCompleted} / {data.todayPending}</div>
            <div className="sub">Completed / raised today</div>
          </div>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 330px' }}>
        {/* ---- pending deliveries, worst ageing first ---- */}
        <div className="card">
          <div className="card-head">
            <h2>Pending deliveries</h2>
            <span className="chip">{data.pendingList.length}</span>
          </div>
          <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.pendingList.length === 0 && (
              <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                Nothing pending in {shownPeriod.toLowerCase()} — your queue is clear.
              </div>
            )}
            {data.pendingList.map((j: DeliveryJobRec) => (
              <div
                key={j.id}
                className="job-card"
                style={{ borderTop: 'none', ...lateStyle(j.latePercent) }}
              >
                <div className="head">
                  <b>{j.customerName}</b>
                  <span className={`hours h-${j.urgency === 'DONE' ? 'GREEN' : j.urgency}`}>
                    {j.hoursOpen}h open
                  </span>
                </div>
                <dl>
                  <dt>Job no</dt><dd className="mono">{j.jobNo}</dd>
                  <dt>Address</dt><dd>{j.address ?? '—'}</dd>
                  <dt>Product</dt><dd>{j.productDetails ?? '—'}</dd>
                  <dt>Qty</dt><dd>{j.quantity ?? '—'}</dd>
                  <dt>Invoice</dt><dd>{j.invoice ?? '—'}</dd>
                  <dt>Issued</dt><dd>{fmt(j.issueDate)}</dd>
                </dl>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="chip">{j.source === 'IT_DEPARTMENT' ? 'IT DEPARTMENT' : j.source}</span>
                  <span className="chip">{j.deliveryMode === 'PICK_ME' ? 'Pick me' : 'Vehicle'}</span>
                  {j.latePercent > 0 && <span className="badge b-red">Running late</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ---- todo list ---- */}
        <div className="card">
          <div className="card-head">
            <h2>To-do list</h2>
            <span className="chip">{openTodos} open</span>
          </div>
          <div className="pad">
            <div className="todo-add">
              <input
                value={todoText}
                onChange={e => setTodoText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addTodo(); }}
                placeholder="Add a task…"
              />
              <button type="button" className="btn btn-primary" onClick={addTodo} aria-label="Add task">
                <IcPlus width={16} height={16} />
              </button>
            </div>
            {data.todos.length === 0 && (
              <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>Nothing on your list.</div>
            )}
            {data.todos.map(t => (
              <div key={t.id} className={`todo-row${t.done ? ' done' : ''}`}>
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() => toggleTodo(t.id)}
                  style={{ width: 16, height: 16 }}
                />
                <span>{t.text}</span>
                <button
                  type="button"
                  className="todo-del"
                  onClick={() => removeTodo(t.id)}
                  aria-label={`Remove ${t.text}`}
                >
                  <IcClose width={14} height={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ---- monthly completed vs pending ---- */}
      <div className="card">
        <div className="card-head">
          <h2>Completed vs pending — last 6 months</h2>
          <div className="legend" style={{ flexDirection: 'row', gap: 16 }}>
            <span><i className="sw" style={{ background: 'var(--green)' }} />Completed</span>
            <span><i className="sw" style={{ background: 'var(--accent)' }} />Pending</span>
          </div>
        </div>
        <div className="pad">
          <div className="month-chart">
            {data.monthlyGraph.map(m => (
              <div key={m.month} className="mc-col">
                <div className="mc-bars">
                  <div
                    className="mc-bar done"
                    title={`${m.completed} completed`}
                    style={{ height: `${(m.completed / peak) * 100}%`, opacity: m.completed ? 1 : 0.25 }}
                  />
                  <div
                    className="mc-bar open"
                    title={`${m.pending} pending`}
                    style={{ height: `${(m.pending / peak) * 100}%`, opacity: m.pending ? 1 : 0.25 }}
                  />
                </div>
                <div className="mc-month">{m.month}</div>
                <div className="mc-num">{m.completed} / {m.pending}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
