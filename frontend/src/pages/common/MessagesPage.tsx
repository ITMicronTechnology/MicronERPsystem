import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { del, get, post, put } from '../../api/client';
import {
  AppMessage, KIND_LABEL, MESSAGES_URL, MODULE_LABEL, Person, ago, announceMessagesChanged,
} from '../../api/messageTypes';
import { useAuth } from '../../auth/AuthContext';
import { csvDateTime } from '../../lib/csv';
import { resolveNotificationLink } from '../../components/NotificationBell';

/**
 * Messages — shared by every portal (/admin/messages, /accounts/messages …).
 *
 * Left: every employee, Facebook-style, with a green dot when they are in the
 * ERP right now and a red dot when they are not, plus their unread count.
 * Pick a person to chat with them. "Jobs & notifications" at the top of the
 * list is the inbox of jobs given to you, job updates and other messages.
 */

type Box = 'INBOX' | 'SENT';
type Show = 'ALL' | 'UNREAD' | 'JOB' | 'UPDATE' | 'MESSAGE';

const initials = (n: string) => n.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

/** Job messages are "Label: value" lines — show them as a details grid. */
function parseBody(body: string | null): { pairs: [string, string][]; text: string } {
  if (!body) return { pairs: [], text: '' };
  const pairs: [string, string][] = [];
  const rest: string[] = [];
  for (const l of body.split('\n')) {
    const m = /^([A-Za-z][A-Za-z /]{0,30}):\s(.*)$/.exec(l);
    if (m) pairs.push([m[1], m[2]]); else rest.push(l);
  }
  return pairs.length >= 2 ? { pairs, text: rest.join('\n') } : { pairs: [], text: body };
}

function Avatar({ p, size = 36 }: { p: Pick<Person, 'name' | 'image' | 'online'>; size?: number }) {
  return (
    <span className="mg-av" style={{ width: size, height: size }}>
      {p.image ? <img src={p.image} alt="" /> : <span className="mg-av-i">{initials(p.name)}</span>}
      <i className={`mg-dot ${p.online ? 'on' : 'off'}`} title={p.online ? 'Online' : 'Offline'} />
    </span>
  );
}

export default function MessagesPage() {
  const [params, setParams] = useSearchParams();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [inbox, setInbox] = useState<AppMessage[] | null>(null);
  const [pq, setPq] = useState('');
  const [onlyOnline, setOnlyOnline] = useState(false);
  const [error, setError] = useState('');
  const [compose, setCompose] = useState(false);

  /* What the right side shows: the inbox, or a chat with one person. */
  const withId = Number(params.get('with')) || null;
  const openChat = (id: number) => setParams({ with: String(id) }, { replace: true });
  const openInbox = () => setParams({}, { replace: true });

  const loadPeople = useCallback(() => get<Person[]>(`${MESSAGES_URL}/people`).then(setPeople).catch(e => setError(e.message)), []);
  const loadInbox = useCallback(() => get<AppMessage[]>(MESSAGES_URL).then(setInbox).catch(e => setError(e.message)), []);
  useEffect(() => { loadPeople(); loadInbox(); }, [loadPeople, loadInbox]);
  /* Dots and unread counts stay fresh while the page is open. */
  useEffect(() => { const t = window.setInterval(() => { loadPeople(); }, 30000); return () => window.clearInterval(t); }, [loadPeople]);

  const list = people ?? [];
  const onlineCount = list.filter(p => p.online).length;
  const shownPeople = useMemo(() => {
    const n = pq.trim().toLowerCase();
    return list.filter(p => (!onlyOnline || p.online) && (!n || [p.name, p.department, p.designation].some(v => (v ?? '').toLowerCase().includes(n))));
    /* eslint-disable-next-line */
  }, [people, pq, onlyOnline]);
  /* System messages (jobs, updates) — the ones not from a person shown in the chat list. */
  const inboxUnread = (inbox ?? []).filter(m => !m.read).length;
  const chatPerson = withId != null ? list.find(p => p.id === withId) ?? null : null;

  return (
    <>
      <div className="adm-head">
        <button type="button" className="btn btn-ghost" onClick={() => setCompose(true)}>New message with subject</button>
      </div>

      <div className="figs figs-4">
        <div className="fig green"><div className="k">Online now</div><div className="v">{onlineCount}</div><div className="s">of {list.length} colleagues</div></div>
        <button type="button" className={`fig fig-pick ${inboxUnread ? 'red' : ''}`} onClick={openInbox}>
          <div className="k">Unread</div><div className="v">{inboxUnread}</div><div className="s">{inboxUnread ? 'Waiting for you' : 'All caught up'}</div>
        </button>
        <button type="button" className="fig fig-pick amber" onClick={openInbox}>
          <div className="k">Jobs given to you</div><div className="v">{(inbox ?? []).filter(m => m.kind === 'JOB').length}</div><div className="s">With the full job details</div>
        </button>
        <div className="fig"><div className="k">Chats with unread</div><div className="v">{list.filter(p => p.unread > 0).length}</div><div className="s">People waiting on a reply</div></div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card mg-shell">
        {/* ---------------- people ---------------- */}
        <aside className="mg-people">
          <div className="mg-people-head">
            <div><b>People</b><span>{onlineCount} online</span></div>
            <label className="mg-online-only"><input type="checkbox" checked={onlyOnline} onChange={e => setOnlyOnline(e.target.checked)} /> Online only</label>
          </div>
          <input type="search" className="q-search mg-people-search" value={pq} onChange={e => setPq(e.target.value)} placeholder="Search people or department" aria-label="Search people" />

          <button type="button" className={`mg-person mg-inbox-entry${withId == null ? ' on' : ''}`} onClick={openInbox}>
            <span className="mg-av mg-av-sys"><span className="mg-av-i">JN</span></span>
            <span className="mg-person-text"><b>Jobs &amp; notifications</b><span>Jobs given to you, updates, messages</span></span>
            {inboxUnread > 0 && <span className="mg-unread">{inboxUnread}</span>}
          </button>

          <div className="mg-people-list">
            {people == null && <div className="empty">Loading…</div>}
            {shownPeople.map(p => (
              <button type="button" key={p.id} className={`mg-person${withId === p.id ? ' on' : ''}`} onClick={() => openChat(p.id)}>
                <Avatar p={p} />
                <span className="mg-person-text">
                  <span className="mg-person-top">
                    <b>{p.name}</b>
                    {p.lastMessageAt && <em>{ago(p.lastMessageAt)}</em>}
                  </span>
                  {p.lastMessage
                    ? <span className={p.unread > 0 ? 'mg-preview unread' : 'mg-preview'}>{p.lastFromMe ? 'You: ' : ''}{p.lastMessage}</span>
                    : <span>{p.online ? 'Online' : p.lastSeenAt ? `Last seen ${ago(p.lastSeenAt)}` : 'Not signed in'}{p.department ? ` · ${p.department}` : ''}</span>}
                </span>
                {p.unread > 0 && <span className="mg-unread">{p.unread}</span>}
              </button>
            ))}
            {people != null && shownPeople.length === 0 && <div className="empty">{onlyOnline ? 'Nobody else is online right now.' : 'No one matches.'}</div>}
          </div>
        </aside>

        {/* ---------------- right side ---------------- */}
        <section className="mg-main">
          {withId == null
            ? <InboxPane inbox={inbox} reload={loadInbox} onChanged={() => { loadInbox(); loadPeople(); }} />
            : chatPerson
              ? <ChatPane key={chatPerson.id} person={chatPerson} onChanged={() => { loadPeople(); loadInbox(); }} />
              : <div className="mg-empty">{people == null ? 'Loading…' : 'This person is not available.'}</div>}
        </section>
      </div>

      {compose && <ComposeModal people={list} onClose={() => setCompose(false)} onSent={id => { setCompose(false); openChat(id); loadPeople(); }} />}
    </>
  );
}

/* ====================================================================== */
/* Chat with one colleague                                                */
/* ====================================================================== */
function ChatPane({ person, onChanged }: { person: Person; onChanged: () => void }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [msgs, setMsgs] = useState<AppMessage[] | null>(null);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  /** How many messages the thread had last time — a rise means someone wrote. */
  const countRef = useRef<number | null>(null);
  const myId = user?.employeeId ?? null;

  const load = useCallback(async (first = false) => {
    try {
      const m = await get<AppMessage[]>(`${MESSAGES_URL}/with/${person.id}`);
      const grew = !first && countRef.current != null && m.length > countRef.current;
      countRef.current = m.length;
      setMsgs(prev => (!first && prev && prev.length === m.length ? prev : m));
      if (grew) onChanged();
      if (first) { announceMessagesChanged(); onChanged(); }
    } catch (e) { setErr((e as Error).message); }
    /* eslint-disable-next-line */
  }, [person.id]);

  useEffect(() => { load(true); }, [load]);
  /* New replies show up while the chat is open. */
  useEffect(() => { const t = window.setInterval(() => load(false), 8000); return () => window.clearInterval(t); }, [load]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true); setErr('');
    try {
      await post(MESSAGES_URL, { recipientEmployeeId: person.id, subject: '', body });
      setText('');
      await load(false);
      onChanged();   // move this chat to the top of the people list
    } catch (ex) { setErr((ex as Error).message); }
    finally { setBusy(false); }
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  /* Day separators like a chat app. */
  const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="mg-chat">
      <div className="mg-chat-head">
        <Avatar p={person} size={40} />
        <div>
          <b>{person.name}</b>
          <span className={person.online ? 'mg-on' : 'mg-off'}>
            {person.online ? 'Online now' : person.lastSeenAt ? `Offline · last seen ${ago(person.lastSeenAt)}` : 'Offline · not signed in yet'}
          </span>
          <span className="q-meta">{[person.designation, person.department].filter(Boolean).join(' · ')}</span>
        </div>
      </div>

      <div className="mg-thread">
        {msgs == null && <div className="mg-empty">Loading…</div>}
        {msgs?.length === 0 && <div className="mg-empty">No messages yet. Say hello to {person.name.split(' ')[0]}.</div>}
        {msgs?.map((m, i) => {
          const mine = myId != null ? m.senderId === myId : m.recipientId === person.id;
          const newDay = i === 0 || dayOf(msgs[i - 1].createdAt) !== dayOf(m.createdAt);
          const { pairs, text: body } = parseBody(m.body);
          return (
            <div key={m.id}>
              {newDay && <div className="mg-day"><span>{dayOf(m.createdAt)}</span></div>}
              <div className={`mg-bubble-row ${mine ? 'mine' : 'theirs'}`}>
                <div className={`mg-bubble${m.kind !== 'MESSAGE' ? ' sys' : ''}`}>
                  {m.kind !== 'MESSAGE' && <div className="mg-bubble-tag">{KIND_LABEL[m.kind]} · {MODULE_LABEL[m.module] ?? m.module}</div>}
                  {(m.kind !== 'MESSAGE' || (m.subject && m.body && !m.body.startsWith(m.subject.replace(/…$/, '')))) && <b className="mg-bubble-subj">{m.subject}</b>}
                  {pairs.length > 0
                    ? <div className="mg-bubble-pairs">{pairs.map(([k, v], j) => <div key={j}><i>{k}</i>{v}</div>)}</div>
                    : null}
                  {(body || (!pairs.length && m.body)) && <div className="mg-bubble-text">{pairs.length ? body : m.body}</div>}
                  {m.link && m.kind !== 'MESSAGE' && <button type="button" className="mg-bubble-link" onClick={() => nav(resolveNotificationLink(m, window.location.pathname.replace(/\/messages.*$/, '') + '/messages'))}>{m.kind === 'JOB' ? 'Open job' : 'Open page'}</button>}
                  <span className="mg-bubble-time">{new Date(m.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}{mine ? (m.read ? ' · Seen' : ' · Sent') : ''}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {err && <div className="error" style={{ margin: '0 16px 8px' }}>{err}</div>}
      <form className="mg-compose-bar" onSubmit={send}>
        <textarea rows={2} value={text} onChange={e => setText(e.target.value)} onKeyDown={onKey}
          placeholder={`Message ${person.name.split(' ')[0]} — Enter to send, Shift+Enter for a new line`} aria-label="Write a message" />
        <button className="btn btn-primary" disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    </div>
  );
}

/* ====================================================================== */
/* Jobs & notifications inbox                                             */
/* ====================================================================== */
function InboxPane({ inbox, reload, onChanged }: { inbox: AppMessage[] | null; reload: () => void; onChanged: () => void }) {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [box, setBox] = useState<Box>('INBOX');
  const [sent, setSent] = useState<AppMessage[] | null>(null);
  const [show, setShow] = useState<Show>('ALL');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(Number(params.get('id')) || null);
  const [err, setErr] = useState('');

  useEffect(() => { get<AppMessage[]>(`${MESSAGES_URL}/sent`).then(setSent).catch(() => setSent([])); }, []);
  useEffect(() => { const id = Number(params.get('id')); if (id) { setBox('INBOX'); setSelectedId(id); } }, [params]);

  const list = box === 'INBOX' ? inbox : sent;
  const unread = (inbox ?? []).filter(m => !m.read).length;
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (list ?? []).filter(m => {
      if (show === 'UNREAD' && m.read) return false;
      if (show !== 'ALL' && show !== 'UNREAD' && m.kind !== show) return false;
      return !n || [m.subject, m.body, m.senderName, m.recipientName, m.refNo].some(v => (v ?? '').toLowerCase().includes(n));
    });
  }, [list, show, q]);
  const selected = (list ?? []).find(m => m.id === selectedId) ?? null;

  const open = async (m: AppMessage) => {
    setSelectedId(m.id);
    if (params.get('id')) setParams({}, { replace: true });
    if (box === 'INBOX' && !m.read) {
      try { await put(`${MESSAGES_URL}/${m.id}/read`); } catch { /* shown as read anyway */ }
      announceMessagesChanged(); onChanged();
    }
  };
  const readAll = async () => {
    try { await put(`${MESSAGES_URL}/read-all`); } catch (e) { setErr((e as Error).message); return; }
    announceMessagesChanged(); onChanged();
  };
  const remove = async (m: AppMessage) => {
    if (!window.confirm('Delete this message?')) return;
    try { await del(`${MESSAGES_URL}/${m.id}`); setSelectedId(null); reload(); announceMessagesChanged(); }
    catch (e) { setErr((e as Error).message); }
  };

  const { pairs, text } = parseBody(selected?.body ?? null);

  return (
    <div className="mg-inbox">
      <div className="mg-inbox-head">
        <div>
          <h2>{box === 'INBOX' ? 'Jobs & notifications' : 'Sent'}</h2>
          <p className="q-sub">{list == null ? 'Loading…' : `${shown.length} of ${list.length}`}</p>
        </div>
        <div className="head-tools">
          <div className="seg-filter">
            <button type="button" className={box === 'INBOX' ? 'on' : ''} onClick={() => { setBox('INBOX'); setSelectedId(null); }}>Inbox{unread ? ` (${unread})` : ''}</button>
            <button type="button" className={box === 'SENT' ? 'on' : ''} onClick={() => { setBox('SENT'); setSelectedId(null); setShow('ALL'); }}>Sent</button>
          </div>
          <select className="tbar-select" value={show} onChange={e => setShow(e.target.value as Show)} aria-label="Show">
            <option value="ALL">All</option>
            {box === 'INBOX' && <option value="UNREAD">Unread</option>}
            <option value="JOB">Jobs</option>
            <option value="UPDATE">Job updates</option>
            <option value="MESSAGE">Messages</option>
          </select>
          <input type="search" className="q-search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search subject, person or job no" aria-label="Search messages" />
          {box === 'INBOX' && unread > 0 && <button type="button" className="btn btn-ghost" onClick={readAll}>Mark all read</button>}
        </div>
      </div>
      {err && <div className="error" style={{ margin: '0 16px 8px' }}>{err}</div>}

      <div className="mg-body">
        <div className="mg-list">
          {shown.map(m => (
            <button type="button" key={m.id} onClick={() => open(m)}
              className={`mg-item${selectedId === m.id ? ' on' : ''}${box === 'INBOX' && !m.read ? ' unread' : ''} k-${m.kind.toLowerCase()}`}>
              <span className="mg-top">
                <span className="mg-tag">{KIND_LABEL[m.kind] ?? m.kind} · {MODULE_LABEL[m.module] ?? m.module}</span>
                <span className="mg-when">{ago(m.createdAt)}</span>
              </span>
              <b>{m.subject}</b>
              <span className="mg-from">{box === 'INBOX' ? `From ${m.senderName}` : `To ${m.recipientName ?? '—'}`}</span>
            </button>
          ))}
          {list != null && shown.length === 0 && (
            <div className="empty">{list.length === 0 ? (box === 'INBOX' ? 'Nothing yet. Jobs given to you arrive here.' : 'Nothing sent yet.') : 'Nothing matches this view.'}</div>
          )}
        </div>

        <div className="mg-read">
          {!selected ? <div className="mg-empty">Select a message to read it.</div> : (
            <>
              <div className="mg-read-head">
                <span className={`mg-tag k-${selected.kind.toLowerCase()}`}>{KIND_LABEL[selected.kind] ?? selected.kind} · {MODULE_LABEL[selected.module] ?? selected.module}</span>
                <h3>{selected.subject}</h3>
                <div className="q-meta">
                  {box === 'INBOX' ? <>From <b>{selected.senderName}</b></> : <>To <b>{selected.recipientName}</b></>}
                  {' · '}{csvDateTime(selected.createdAt)}
                  {selected.refNo ? <> · <span className="mono">{selected.refNo}</span></> : null}
                </div>
              </div>
              {pairs.length > 0 && (
                <div className="info-strip mg-pairs">
                  {pairs.map(([k, v], i) => (
                    <div key={i} style={/instructions|reported issue|products|reason|notes|items/i.test(k) ? { gridColumn: '1 / -1' } : undefined}>
                      <label>{k}</label><div className="val kc-pre">{v}</div>
                    </div>
                  ))}
                </div>
              )}
              {text && <div className="mg-text">{text}</div>}
              <div className="mg-actions">
                {selected.link && <button type="button" className="btn btn-primary" onClick={() => nav(resolveNotificationLink(selected, window.location.pathname.replace(/\/messages.*$/, '') + '/messages'))}>{selected.kind === 'JOB' ? 'Open job' : 'Open page'}</button>}
                {selected.senderId != null && box === 'INBOX' && (
                  <button type="button" className="btn btn-ghost" onClick={() => setParams({ with: String(selected.senderId) }, { replace: true })}>
                    Chat with {selected.senderName.split(' ')[0]}
                  </button>
                )}
                {box === 'INBOX' && <button type="button" className="pd-textbtn danger" onClick={() => remove(selected)}>Delete</button>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ====================================================================== */
/* A message with a subject                                               */
/* ====================================================================== */
function ComposeModal({ people, onClose, onSent }: { people: Person[]; onClose: () => void; onSent: (to: number) => void }) {
  const [f, setF] = useState({ to: '', subject: '', body: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const send = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    if (!f.to) { setErr('Choose who the message is for.'); return; }
    if (!f.subject.trim()) { setErr('Write a subject.'); return; }
    setBusy(true);
    try { await post(MESSAGES_URL, { recipientEmployeeId: Number(f.to), subject: f.subject.trim(), body: f.body }); onSent(Number(f.to)); }
    catch (ex) { setErr((ex as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="modal-panel q-modal mg-compose" onSubmit={send} role="dialog" aria-modal="true" aria-labelledby="mg-c-title">
        <div className="q-modal-top">
          <div className="modal-head">
            <h3 id="mg-c-title">New message</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="q-modal-body">
          {err && <div className="error">{err}</div>}
          <div className="adm-section">
            <div className="grid-2">
              <div className="f-input full">
                <label>To</label>
                <select value={f.to} onChange={e => setF({ ...f, to: e.target.value })}>
                  <option value="">— choose a person —</option>
                  {people.map(p => <option key={p.id} value={p.id}>{p.online ? '● ' : ''}{p.name}{p.department ? ` — ${p.department}` : ''}</option>)}
                </select>
              </div>
              <div className="f-input full"><label>Subject</label><input value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} /></div>
              <div className="f-input full"><label>Message</label><textarea rows={7} value={f.body} onChange={e => setF({ ...f, body: e.target.value })} /></div>
            </div>
          </div>
        </div>
        <div className="q-modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
        </div>
      </form>
    </div>
  );
}
