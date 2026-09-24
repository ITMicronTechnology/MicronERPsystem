import { useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api/client';
import { MileageRec, MileageReq } from '../../api/logisticsTypes';
import { csvDate, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import { IcDownload, IcSearch, IcClose } from '../../components/icons';

/**
 * Daily mileage — start reading, end reading, and the Km that follows from
 * them. One row per officer per day: saving the same date again updates that
 * day's entry, so the start can be logged in the morning and the end at night.
 *
 * The history below filters by date range, vehicle and free text, and exports
 * exactly the rows those filters left — with a total line, since a mileage
 * claim is usually submitted as a sum.
 */

const today = () => new Date().toISOString().slice(0, 10);

const MILEAGE_CSV: CsvColumn<MileageRec>[] = [
  { header: 'Date', value: r => csvDate(r.day) },
  { header: 'Vehicle No', value: r => r.vehicleNo },
  { header: 'Start Km', value: r => r.startKm },
  { header: 'End Km', value: r => r.endKm },
  { header: 'Total Km', value: r => r.totalKm },
  { header: 'Remarks', value: r => r.remarks },
];

export default function LogisticsMileagePage() {
  const [rows, setRows] = useState<MileageRec[]>([]);
  const [day, setDay] = useState(today);
  const [startKm, setStartKm] = useState('');
  const [endKm, setEndKm] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [saving, setSaving] = useState(false);

  /* history filters */
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [q, setQ] = useState('');

  const load = () =>
    get<MileageRec[]>('/api/logistics/mileage').then(setRows).catch(e => setError(e.message));

  useEffect(() => { load(); }, []);

  /* Selecting a date that already has a row loads it, so saving updates it. */
  useEffect(() => {
    const existing = rows.find(r => r.day === day);
    setStartKm(existing?.startKm != null ? String(existing.startKm) : '');
    setEndKm(existing?.endKm != null ? String(existing.endKm) : '');
    setVehicleNo(existing?.vehicleNo ?? '');
    setRemarks(existing?.remarks ?? '');
  }, [day, rows]);

  const preview = useMemo(() => {
    const s = Number(startKm), e = Number(endKm);
    if (!startKm || !endKm || Number.isNaN(s) || Number.isNaN(e)) return null;
    return e - s;
  }, [startKm, endKm]);

  const save = async () => {
    setError(''); setOk('');
    if (!startKm && !endKm) { setError('Enter at least a start or an end reading.'); return; }
    if (preview !== null && preview < 0) { setError('End Km cannot be lower than start Km.'); return; }

    setSaving(true);
    const body: MileageReq = {
      day,
      startKm: startKm ? Number(startKm) : null,
      endKm: endKm ? Number(endKm) : null,
      vehicleNo,
      remarks,
    };
    try {
      await post<MileageRec>('/api/logistics/mileage', body);
      setOk(`Mileage saved for ${day}.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const monthTotal = useMemo(() => {
    const prefix = today().slice(0, 7);
    return rows.filter(r => r.day.startsWith(prefix)).reduce((sum, r) => sum + r.totalKm, 0);
  }, [rows]);

  const allTotal = useMemo(() => rows.reduce((sum, r) => sum + r.totalKm, 0), [rows]);

  /** Vehicles that actually appear in the log, for the dropdown. */
  const vehicles = useMemo(
    () => Array.from(new Set(rows.map(r => (r.vehicleNo ?? '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  /* `day` is yyyy-MM-dd, so a string compare is a date compare. */
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter(r => {
      if (from && r.day < from) return false;
      if (to && r.day > to) return false;
      if (vehicleFilter && (r.vehicleNo ?? '').trim() !== vehicleFilter) return false;
      if (!n) return true;
      return [r.vehicleNo, r.remarks, r.day].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [rows, from, to, vehicleFilter, q]);

  const shownTotal = useMemo(() => shown.reduce((sum, r) => sum + r.totalKm, 0), [shown]);

  const filtersOn = !!from || !!to || !!vehicleFilter || !!q.trim();
  const clearFilters = () => { setFrom(''); setTo(''); setVehicleFilter(''); setQ(''); };

  /** A mileage claim is submitted as a sum, so the file carries one. */
  const doExport = () => {
    const rowsOut: MileageRec[] = [
      ...shown,
      {
        id: -1, day: '', startKm: null, endKm: null,
        vehicleNo: `TOTAL (${shown.length} day${shown.length === 1 ? '' : 's'})`,
        remarks: null, totalKm: shownTotal, createdAt: '',
      },
    ];
    exportCsv('daily-mileage', MILEAGE_CSV, rowsOut);
  };

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Km this month</div>
          <div className="kpi-value">{monthTotal}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Sum of daily runs</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Km all time</div>
          <div className="kpi-value">{allTotal}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{rows.length} day(s) logged</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Today's run</div>
          <div className="kpi-value">{rows.find(r => r.day === today())?.totalKm ?? 0}</div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>Km</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Selected day</div>
          <div className="kpi-value" style={{ color: preview !== null && preview >= 0 ? 'var(--green)' : undefined }}>
            {preview !== null && preview >= 0 ? preview : '—'}
          </div>
          <div className="kpi-delta" style={{ color: 'var(--muted)' }}>End − start</div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}

      <div className="card">
        <div className="card-head"><h2>Log daily mileage</h2></div>
        <div className="pad">
          <div className="grid-2">
            <div className="f-input">
              <label>Date</label>
              <input type="date" value={day} max={today()} onChange={e => setDay(e.target.value)} />
            </div>
            <div className="f-input">
              <label>Vehicle no</label>
              <input value={vehicleNo} onChange={e => setVehicleNo(e.target.value)} placeholder="e.g. WP CAB-1234" />
            </div>
            <div className="f-input">
              <label>Start Km</label>
              <input type="number" min={0} value={startKm} onChange={e => setStartKm(e.target.value)} />
            </div>
            <div className="f-input">
              <label>End Km</label>
              <input type="number" min={0} value={endKm} onChange={e => setEndKm(e.target.value)} />
            </div>
            <div className="f-input full">
              <label>Remarks</label>
              <input value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Route, stops, notes…" />
            </div>
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save mileage'}
            </button>
            {preview !== null && (
              <span className="chip">
                {preview >= 0 ? `${preview} Km for ${day}` : 'End reading is lower than the start'}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Mileage history</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={doExport}
              disabled={shown.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
            <span className="chip">{shownTotal} Km</span>
          </div>
        </div>

        <div className="pad" style={{ paddingBottom: 14 }}>
          <div className="tbar">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">From</span>
              <input type="date" value={from} max={today()} onChange={e => setFrom(e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">To</span>
              <input
                type="date" value={to} min={from || undefined} max={today()}
                onChange={e => setTo(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="tbar-label">Vehicle</span>
              <select value={vehicleFilter} onChange={e => setVehicleFilter(e.target.value)}>
                <option value="">All vehicles</option>
                {vehicles.map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} className="grow">
              <span className="tbar-label">Search</span>
              <div className="searchbox grow clearable">
                <span className="ico"><IcSearch /></span>
                <input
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
          </div>
        </div>

        <table>
          <thead>
            <tr><th>Date</th><th>Vehicle</th><th>Start Km</th><th>End Km</th><th>Total Km</th><th>Remarks</th></tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: 'var(--muted)' }}>
                  {rows.length === 0 ? 'No mileage logged yet.' : 'No days match these filters.'}
                </td>
              </tr>
            )}
            {shown.map(r => (
              <tr key={r.id} className={r.day === day ? 'sel' : undefined}>
                <td className="mono">{r.day}</td>
                <td>{r.vehicleNo ?? '—'}</td>
                <td className="mono">{r.startKm ?? '—'}</td>
                <td className="mono">{r.endKm ?? '—'}</td>
                <td><b>{r.totalKm}</b></td>
                <td>{r.remarks ?? '—'}</td>
              </tr>
            ))}
          </tbody>
          {shown.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={4} style={{ textAlign: 'right', fontWeight: 700 }}>
                  Total · {shown.length} day{shown.length === 1 ? '' : 's'}
                </td>
                <td style={{ fontWeight: 800 }}>{shownTotal}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}
