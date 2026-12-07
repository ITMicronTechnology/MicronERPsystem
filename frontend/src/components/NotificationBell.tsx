import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { get, put } from '../api/client';
import {
  AppMessage, KIND_LABEL, MESSAGES_CHANGED, MESSAGES_URL, MODULE_LABEL, ago, announceMessagesChanged,
} from '../api/messageTypes';

/**
 * Top-bar notifications, in every portal (rendered by UserMenu, so every
 * employee account has it).
 *
 * Text button with a red dot and the unread count. The panel lists every
 * notification newest first, grouped Today / Yesterday / Earlier; clicking one
 * marks it read and goes straight to the page it is about — the job, the leave
 * page, the stock request, or the chat with whoever wrote.
 */

/** Pages that differ by portal, keyed by the portal's base path. */
const PORTAL_PAGES: Record<string, Record<string, string>> = {
  leaves: { '/admin': '/admin/my-leaves', '': '/leaves' },
  'stock-requests': { '': '/stock-requests' },
};

export function resolveNotificationLink(m: AppMessage, messagesPath: string): string {
  const base = messagesPath.replace(/\/messages$/, '');
  if (m.link?.startsWith('portal:')) {
    const key = m.link.slice('portal:'.length);
    const special = PORTAL_PAGES[key]?.[base];
    if (special) return special;
    if (key === 'leaves') return `${base}/leaves`;
    return `${messagesPath}?id=${m.id}`;        // that page does not exist in this portal
  }
  if (m.link) return m.link;
  if (m.kind === 'MESSAGE' && m.senderId != null) return `${messagesPath}?with=${m.senderId}`;
  return `${messagesPath}?id=${m.id}`;
}

const dayGroup = (iso: string) => {
  const d = new Date(iso); const today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return 'Earlier';
};

export default function NotificationBell({ messagesPath }: { messagesPath: string }) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppMessage[] | null>(null);
  const [show, setShow] = useState<'ALL' | 'UNREAD'>('ALL');
  const wrap = useRef<HTMLDivElement | null>(null);

  const refresh = useCallback(() => {
    get<{ count: number }>(`${MESSAGES_URL}/unread-count`).then(r => setCount(r.count)).catch(() => {});
  }, []);
  const loadItems = useCallback(() => {
    get<AppMessage[]>(MESSAGES_URL).then(setItems).catch(() => setItems([]));
  }, []);

  useEffect(() => { refresh(); }, [pathname, refresh]);
  useEffect(() => {
    const t = window.setInterval(refresh, 60000);
    const changed = () => { refresh(); if (open) loadItems(); };
    window.addEventListener(MESSAGES_CHANGED, changed);
    return () => { window.clearInterval(t); window.removeEventListener(MESSAGES_CHANGED, changed); };
  }, [refresh, loadItems, open]);

  useEffect(() => {
    if (!open) return;
    loadItems();
    const away = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', esc); };
  }, [open, loadItems]);

  /* Newest first, in day groups. */
  const groups = useMemo(() => {
    const list = (items ?? [])
      .filter(m => show === 'ALL' || !m.read)
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      .slice(0, 60);
    const out: { label: string; rows: AppMessage[] }[] = [];
    for (const m of list) {
      const g = dayGroup(m.createdAt);
      const last = out[out.length - 1];
      if (last && last.label === g) last.rows.push(m); else out.push({ label: g, rows: [m] });
    }
    return out;
  }, [items, show]);

  const openNotification = async (m: AppMessage) => {
    setOpen(false);
    if (!m.read) {
      setCount(c => Math.max(0, c - 1));
      try { await put(`${MESSAGES_URL}/${m.id}/read`); } catch { /* still go there */ }
      announceMessagesChanged();
    }
    nav(resolveNotificationLink(m, messagesPath));
  };

  const readAll = async () => {
    try { await put(`${MESSAGES_URL}/read-all`); } catch { return; }
    setItems(list => list?.map(m => ({ ...m, read: true })) ?? null);
    setCount(0);
    announceMessagesChanged();
  };

  return (
    <div className="nb-wrap" ref={wrap}>
      <button type="button" className={`nb-trigger${open ? ' on' : ''}${count ? ' has' : ''}`}
        onClick={() => setOpen(o => !o)} aria-haspopup="dialog" aria-expanded={open}
        aria-label={count ? `${count} unread notifications` : 'Notifications'} title="Notifications">
        <svg className="nb-bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {count > 0 && <span className="nb-badge">{count > 99 ? '99+' : count}</span>}
      </button>

      {open && (
        <div className="nb-panel" role="dialog" aria-label="Notifications">
          <div className="nb-head">
            <div>
              <b>Notifications</b>
              <span>{count ? `${count} unread` : 'All caught up'}</span>
            </div>
            <div className="nb-head-tools">
              <div className="nb-seg">
                <button type="button" className={show === 'ALL' ? 'on' : ''} onClick={() => setShow('ALL')}>All</button>
                <button type="button" className={show === 'UNREAD' ? 'on' : ''} onClick={() => setShow('UNREAD')}>Unread</button>
              </div>
              {count > 0 && <button type="button" className="pd-textbtn" onClick={readAll}>Mark all read</button>}
            </div>
          </div>
          <div className="nb-list">
            {items == null && <div className="nb-empty">Loading…</div>}
            {items != null && groups.length === 0 && (
              <div className="nb-empty">{show === 'UNREAD' ? 'No unread notifications.' : 'Nothing yet. Jobs, approvals and messages for you arrive here.'}</div>
            )}
            {groups.map(g => (
              <div key={g.label}>
                <div className="nb-group">{g.label}</div>
                {g.rows.map(m => (
                  <button type="button" key={m.id} className={`nb-item${m.read ? '' : ' unread'} k-${m.kind.toLowerCase()}`} onClick={() => openNotification(m)}>
                    <span className="nb-row">
                      <span className="nb-tag">{KIND_LABEL[m.kind] ?? m.kind} · {MODULE_LABEL[m.module] ?? m.module}</span>
                      <span className="nb-when">{ago(m.createdAt)}</span>
                    </span>
                    <b>{m.subject}</b>
                    <span className="nb-meta">From {m.senderName}{m.refNo ? ` · ${m.refNo}` : ''}</span>
                    {!m.read && <i className="nb-unread-dot" aria-label="Unread" />}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <button type="button" className="nb-foot" onClick={() => { setOpen(false); nav(messagesPath); }}>Open all messages</button>
        </div>
      )}
    </div>
  );
}
