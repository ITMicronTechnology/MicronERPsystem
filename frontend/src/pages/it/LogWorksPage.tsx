<<<<<<< HEAD
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api/client';
import { csvDateTime, exportCsv } from '../../lib/csv';
import type { CsvColumn } from '../../lib/csv';
import DetailsModal, { DetailRow } from '../../components/DetailsModal';
import { IcClose, IcDownload, IcSearch } from '../../components/icons';

/**
 * Work logs — six kinds of entry, one screen.
 *
 * The type picker drives both halves of the page: the form asks for that
 * type's fields, and the table below lists that type's entries. The table
 * only has room for the first few fields, so a row opens into a pop-up
 * carrying everything that was written down.
 */
=======
import { FormEvent, useEffect, useState } from 'react';
import { get, post } from '../../api/client';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

type Tab = 'design' | 'social' | 'internal-support' | 'software-job' | 'software-update' | 'hardware-update';

const TABS: { key: Tab; label: string }[] = [
  { key: 'design', label: 'Design creation' },
  { key: 'social', label: 'Social media' },
  { key: 'internal-support', label: 'Internal support' },
  { key: 'software-job', label: 'Software job' },
  { key: 'software-update', label: 'SW update' },
  { key: 'hardware-update', label: 'HW update' }
];

/** Field definitions per work-log type — matches the backend entities. */
const FIELDS: Record<Tab, { name: string; label: string; type?: 'select' | 'textarea'; options?: string[] }[]> = {
  'design': [
    { name: 'designType', label: 'Design type', type: 'select', options: ['Flyer', 'Image', 'Sticker', 'Other'] },
    { name: 'remarks', label: 'Remarks', type: 'textarea' }
  ],
  'social': [
    { name: 'contentCreation', label: 'Content creation' },
    { name: 'designing', label: 'Designing' },
    { name: 'accountHandling', label: 'Account handling' },
    { name: 'remarks', label: 'Remarks', type: 'textarea' }
  ],
  'internal-support': [
    { name: 'departmentAttended', label: 'Department attended' },
    { name: 'productType', label: 'Product type' },
    { name: 'itemName', label: 'Item name' },
    { name: 'serial', label: 'Serial' },
    { name: 'issue', label: 'Issue', type: 'textarea' },
    { name: 'solution', label: 'Solution', type: 'textarea' },
    { name: 'testing', label: 'Testing' },
    { name: 'jobStatus', label: 'Job status', type: 'select', options: ['PENDING', 'IN_PROGRESS', 'COMPLETED'] }
  ],
  'software-job': [
    { name: 'softwareInstallation', label: 'Software installation' },
    { name: 'softwareTesting', label: 'Software testing' },
    { name: 'programming', label: 'Programming' },
    { name: 'usedLanguages', label: 'Used languages' },
    { name: 'createdDetails', label: 'Created details', type: 'textarea' },
    { name: 'remarks', label: 'Remarks' }
  ],
  'software-update': [
    { name: 'softwareName', label: 'Software name' },
    { name: 'version', label: 'Version' },
    { name: 'itemSerial', label: 'Item serial' },
    { name: 'remarks', label: 'Remarks' }
  ],
  'hardware-update': [
    { name: 'hardwareName', label: 'Hardware name' },
    { name: 'updatedParts', label: 'Updated parts' },
    { name: 'itemSerial', label: 'Item serial' },
    { name: 'remarks', label: 'Remarks' }
  ]
};

type Entry = Record<string, unknown> & { id: number; dateTime: string };

<<<<<<< HEAD
const text = (v: unknown) => (v == null ? '' : String(v));

/** yyyy-MM-dd for a date compare that is also a string compare. */
const dayOf = (iso: string) => (iso ?? '').slice(0, 10);

const startOfWeek = () => {
  const d = new Date();
  /* Monday, matching the rest of the ERP's week windows. */
  const back = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - back);
  return d.toISOString().slice(0, 10);
};

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export default function LogWorksPage() {
  const [tab, setTab] = useState<Tab>('design');
  const [form, setForm] = useState<Record<string, string>>({});
  const [entries, setEntries] = useState<Entry[]>([]);
<<<<<<< HEAD

  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [details, setDetails] = useState<Entry | null>(null);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = (t: Tab) =>
    get<Entry[]>(`/api/worklogs/${t}`).then(setEntries).catch(e => setError(e.message));

  useEffect(() => {
    setForm({}); setNotice(''); setError('');
<<<<<<< HEAD
    setQ(''); setFrom(''); setTo('');
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    load(tab);
  }, [tab]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      await post(`/api/worklogs/${tab}`, form);
      setNotice('Entry saved.');
      setForm({});
      load(tab);
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const fields = FIELDS[tab];
<<<<<<< HEAD
  const label = TABS.find(t => t.key === tab)?.label ?? '';

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return entries.filter(en => {
      const d = dayOf(en.dateTime);
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (!term) return true;
      /* Search every field of this type, not only the columns on show. */
      return fields.some(f => text(en[f.name]).toLowerCase().includes(term));
    });
  }, [entries, q, from, to, fields]);

  const filtersOn = !!q.trim() || !!from || !!to;
  const clearFilters = () => { setQ(''); setFrom(''); setTo(''); };

  const todayStr = new Date().toISOString().slice(0, 10);
  const weekStart = startOfWeek();
  const loggedToday = entries.filter(en => dayOf(en.dateTime) === todayStr).length;
  const loggedWeek = entries.filter(en => dayOf(en.dateTime) >= weekStart).length;

  /** Every field of the current type goes into the file, not just the columns. */
  const csvColumns: CsvColumn<Entry>[] = [
    { header: 'Date & Time', value: en => csvDateTime(en.dateTime) },
    ...fields.map(f => ({ header: f.label, value: (en: Entry) => text(en[f.name]) })),
  ];

  const detailRows = (en: Entry): DetailRow[] => [
    { label: 'Logged', value: csvDateTime(en.dateTime) || '—' },
    ...fields.map(f => ({
      label: f.label,
      value: text(en[f.name]) || null,
      full: f.type === 'textarea',
    })),
  ];

  return (
    <>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      <div className="view-switch">
        <label htmlFor="wl-type">Work type</label>
        <select id="wl-type" className="tbar-select" value={tab}
                onChange={e => setTab(e.target.value as Tab)}>
          {TABS.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </div>

      <div className="figs figs-4">
        <div className="fig">
          <div className="k">Entries shown</div>
          <div className="v">{shown.length}</div>
          <div className="s">of {entries.length} on this log</div>
        </div>
        <div className={`fig${loggedToday ? ' green' : ''}`}>
          <div className="k">Logged today</div>
          <div className="v">{loggedToday}</div>
          <div className="s">{loggedToday ? 'nice work' : 'nothing yet today'}</div>
        </div>
        <div className="fig">
          <div className="k">This week</div>
          <div className="v">{loggedWeek}</div>
          <div className="s">since Monday</div>
        </div>
        <div className="fig">
          <div className="k">Work type</div>
          <div className="v lead">{label}</div>
          <div className="s">{fields.length} fields on the form</div>
        </div>
      </div>

      <form className="card" onSubmit={submit}>
        <div className="card-head"><h2>Log {label.toLowerCase()}</h2></div>
        <div className="grid-2" style={{ padding: '16px 20px' }}>
=======

  return (
    <>
      <div className="tabs">
        {TABS.map(t => (
          <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <form className="card" onSubmit={submit}>
        <div className="card-head"><h2>Log {TABS.find(t => t.key === tab)?.label.toLowerCase()}</h2></div>
        {error && <div className="error" style={{ margin: '0 20px 12px' }}>{error}</div>}
        {notice && <div className="ok" style={{ margin: '0 20px 12px' }}>{notice}</div>}
        <div className="grid-2" style={{ padding: '0 20px 16px' }}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          {fields.map(f => (
            <div key={f.name} className={`f-input ${f.type === 'textarea' ? 'full' : ''}`}>
              <label>{f.label}</label>
              {f.type === 'select' ? (
<<<<<<< HEAD
                <select value={form[f.name] ?? f.options![0]}
                        onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))}>
                  {f.options!.map(o => <option key={o}>{o}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea rows={2} value={form[f.name] ?? ''}
                          onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))} />
              ) : (
                <input value={form[f.name] ?? ''}
                       onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))} />
=======
                <select value={form[f.name] ?? f.options![0]} onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))}>
                  {f.options!.map(o => <option key={o}>{o}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea rows={2} value={form[f.name] ?? ''} onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))} />
              ) : (
                <input value={form[f.name] ?? ''} onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))} />
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
          <button className="btn btn-primary">Save entry</button>
        </div>
      </form>

      <div className="card">
<<<<<<< HEAD
        <div className="card-head">
          <h2>My entries</h2>
          <div className="head-tools">
            <button type="button" className="btn btn-ghost" onClick={clearFilters} disabled={!filtersOn}>
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => exportCsv(`worklog-${tab}`, csvColumns, shown)}
              disabled={shown.length === 0}
            >
              <IcDownload width={16} height={16} /> Download Excel
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <div className="fb-field fb-grow">
            <label htmlFor="wl-q">Search</label>
            <div className="searchbox clearable">
              <span className="ico"><IcSearch /></span>
              <input
                id="wl-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder={`Search...`}
              />
              {q && (
                <button type="button" className="clear-search" onClick={() => setQ('')} aria-label="Clear search">
                  <IcClose width={14} height={14} />
                </button>
              )}
            </div>
          </div>

          <div className="fb-field fb-narrow">
            <label htmlFor="wl-from">From</label>
            <input id="wl-from" type="date" value={from} max={todayStr}
                   onChange={e => setFrom(e.target.value)} />
          </div>

          <div className="fb-field fb-narrow">
            <label htmlFor="wl-to">To</label>
            <input id="wl-to" type="date" value={to} min={from || undefined} max={todayStr}
                   onChange={e => setTo(e.target.value)} />
          </div>
        </div>

        <div className="dbl-hint" style={{ padding: '10px 20px 0' }}>
          Double-click an entry to see everything you wrote down.
        </div>

=======
        <div className="card-head"><h2>My entries</h2><span className="chip">{entries.length}</span></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        <table>
          <thead>
            <tr>
              <th>Date &amp; time</th>
              {fields.slice(0, 4).map(f => <th key={f.name}>{f.label}</th>)}
            </tr>
          </thead>
          <tbody>
<<<<<<< HEAD
            {shown.length === 0 && (
              <tr>
                <td colSpan={fields.slice(0, 4).length + 1} style={{ color: 'var(--muted)' }}>
                  {entries.length === 0
                    ? 'No entries yet — log your first one above.'
                    : 'No entry matches these filters.'}
                </td>
              </tr>
            )}
            {shown.map(en => (
              <tr key={en.id} className="dbl" onDoubleClick={() => setDetails(en)}>
                <td style={{ whiteSpace: 'nowrap' }}>{new Date(en.dateTime).toLocaleString()}</td>
                {fields.slice(0, 4).map(f => (
                  <td key={f.name}>{text(en[f.name]) || <span className="muted">—</span>}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {details && (
        <DetailsModal
          title={label}
          subtitle={new Date(details.dateTime).toLocaleString()}
          rows={detailRows(details)}
          onClose={() => setDetails(null)}
        />
      )}
=======
            {entries.map(en => (
              <tr key={en.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{new Date(en.dateTime).toLocaleString()}</td>
                {fields.slice(0, 4).map(f => <td key={f.name}>{String(en[f.name] ?? '—')}</td>)}
              </tr>
            ))}
            {entries.length === 0 && <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No entries yet.</td></tr>}
          </tbody>
        </table>
      </div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    </>
  );
}
