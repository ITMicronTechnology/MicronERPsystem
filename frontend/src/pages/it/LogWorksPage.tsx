import { FormEvent, useEffect, useState } from 'react';
import { get, post } from '../../api/client';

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

export default function LogWorksPage() {
  const [tab, setTab] = useState<Tab>('design');
  const [form, setForm] = useState<Record<string, string>>({});
  const [entries, setEntries] = useState<Entry[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = (t: Tab) =>
    get<Entry[]>(`/api/worklogs/${t}`).then(setEntries).catch(e => setError(e.message));

  useEffect(() => {
    setForm({}); setNotice(''); setError('');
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
          {fields.map(f => (
            <div key={f.name} className={`f-input ${f.type === 'textarea' ? 'full' : ''}`}>
              <label>{f.label}</label>
              {f.type === 'select' ? (
                <select value={form[f.name] ?? f.options![0]} onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))}>
                  {f.options!.map(o => <option key={o}>{o}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea rows={2} value={form[f.name] ?? ''} onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))} />
              ) : (
                <input value={form[f.name] ?? ''} onChange={e => setForm(s => ({ ...s, [f.name]: e.target.value }))} />
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
          <button className="btn btn-primary">Save entry</button>
        </div>
      </form>

      <div className="card">
        <div className="card-head"><h2>My entries</h2><span className="chip">{entries.length}</span></div>
        <table>
          <thead>
            <tr>
              <th>Date &amp; time</th>
              {fields.slice(0, 4).map(f => <th key={f.name}>{f.label}</th>)}
            </tr>
          </thead>
          <tbody>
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
    </>
  );
}
