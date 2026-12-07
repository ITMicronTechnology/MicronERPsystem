import { FormEvent, useEffect, useState } from 'react';
import { get, post, put, del } from '../../api/client';

interface Row { id: number; description: string | null; status: string; [k: string]: unknown; }

/** Generic name+description+status CRUD used by Categories, Brands and Types. */
export default function CatalogCrud({ endpoint, nameField, title, itemNoun }:
  { endpoint: string; nameField: string; title: string; itemNoun: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<{ name: string; description: string; status: string }>({ name: '', description: '', status: 'Active' });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => get<Row[]>(endpoint).then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [endpoint]);

  const startCreate = () => { setForm({ name: '', description: '', status: 'Active' }); setEditingId(null); setShowForm(true); };
  const startEdit = (r: Row) => {
    setForm({ name: String(r[nameField] ?? ''), description: r.description ?? '', status: r.status });
    setEditingId(r.id); setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    const body: Record<string, unknown> = { [nameField]: form.name, description: form.description, status: form.status };
    try {
      if (editingId) { await put(`${endpoint}/${editingId}`, body); setNotice(`${itemNoun} updated.`); }
      else { await post(endpoint, body); setNotice(`${itemNoun} created.`); }
      setShowForm(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (r: Row) => {
    if (!window.confirm(`Delete "${r[nameField]}"?`)) return;
    try { await del(`${endpoint}/${r.id}`); setNotice(`${itemNoun} deleted.`); load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Delete failed'); }
  };

  return (
    <>
      <div className="toolbar">
<<<<<<< HEAD
=======
        <span className="chip">{rows.length} {title.toLowerCase()}</span>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        <button className="btn btn-primary" onClick={startCreate}>＋ Add {itemNoun.toLowerCase()}</button>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="ok">{notice}</div>}

      {showForm && (
        <form className="card" onSubmit={save}>
          <div className="card-head">
            <h2>{editingId ? `Edit ${itemNoun.toLowerCase()}` : `Add ${itemNoun.toLowerCase()}`}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <div className="grid-2" style={{ padding: '0 20px 16px' }}>
            <div className="f-input"><label>{itemNoun} name *</label>
              <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="f-input"><label>Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option>Active</option><option>Inactive</option>
              </select></div>
            <div className="f-input full"><label>Description</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 20px' }}>
            <button className="btn btn-primary">{editingId ? 'Save changes' : `Create ${itemNoun.toLowerCase()}`}</button>
          </div>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>{itemNoun}</th><th>Description</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td><b>{String(r[nameField])}</b></td>
                <td>{r.description || '—'}</td>
                <td><span className={`badge ${r.status === 'Active' ? 'b-COMPLETED' : 'b-PENDING'}`}>{r.status}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn btn-ghost" style={{ padding: '5px 10px', marginRight: 6 }} onClick={() => startEdit(r)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No {title.toLowerCase()} yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
