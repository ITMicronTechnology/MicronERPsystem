import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import logo from '../assests/logo_red.png';
import NotificationBell from './NotificationBell';
import { post } from '../api/client';

/**
 * Top-bar user menu, shared by every portal layout.
 *
 * The avatar is a button: it opens a small menu with the user's name, their
 * profile page and Log out. Log out never signs out straight away — it opens a
 * branded "Are you sure?" dialog with Yes / No. The sidebar's own Log out
 * button calls `requestLogout()` so both paths use the same dialog.
 */

const LOGOUT_EVENT = 'micron:logout-request';

/** Ask the mounted UserMenu to show the logout confirmation. */
export const requestLogout = () => window.dispatchEvent(new Event(LOGOUT_EVENT));

export default function UserMenu({ profilePath, subtitle }: { profilePath: string; subtitle?: string }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const wrap = useRef<HTMLDivElement | null>(null);
  const yesBtn = useRef<HTMLButtonElement | null>(null);

  const img = (user as { image?: string | null } | null)?.image;
  const initials = (user?.fullName ?? 'U').split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  const role = subtitle ?? (user?.role ? user.role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : '');

  /* Close the menu on an outside click or Esc. */
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', esc); };
  }, [open]);

  /* The sidebar's Log out button asks through this event. */
  useEffect(() => {
    const ask = () => { setOpen(false); setConfirming(true); };
    window.addEventListener(LOGOUT_EVENT, ask);
    return () => window.removeEventListener(LOGOUT_EVENT, ask);
  }, []);

  useEffect(() => {
    if (!confirming) return;
    yesBtn.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setConfirming(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [confirming]);

  const avatar = img
    ? <img src={img} alt="" className="avatar" style={{ objectFit: 'cover' }} />
    : <span className="avatar" style={{ background: 'var(--accent)' }}>{initials}</span>;

  /* Every portal keeps Messages next to My Profile: /x/profile -> /x/messages. */
  const messagesPath = profilePath.replace(/profile$/, 'messages');

  return (
    <>
    <NotificationBell messagesPath={messagesPath} />
    <div className="um-wrap" ref={wrap}>
      <button type="button" className={`um-trigger${open ? ' on' : ''}`} onClick={() => setOpen(o => !o)}
        aria-haspopup="menu" aria-expanded={open} aria-label="Account menu">
        {avatar}
        <span className="um-caret" aria-hidden>▾</span>
      </button>

      {open && (
        <div className="um-menu" role="menu">
          <div className="um-who">
            {avatar}
            <div>
              <b>{user?.fullName ?? 'Signed in'}</b>
              {role && <span>{role}</span>}
            </div>
          </div>
          <button type="button" role="menuitem" className="um-item" onClick={() => { setOpen(false); nav(profilePath); }}>
            My profile
          </button>
          <button type="button" role="menuitem" className="um-item" onClick={() => { setOpen(false); nav(messagesPath); }}>
            Messages
          </button>
          <button type="button" role="menuitem" className="um-item danger" onClick={() => { setOpen(false); setConfirming(true); }}>
            Log out
          </button>
        </div>
      )}

      {confirming && createPortal(
        <div className="modal-overlay um-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setConfirming(false); }}>
          <div className="modal-panel um-confirm" role="alertdialog" aria-modal="true" aria-labelledby="um-title" aria-describedby="um-desc">
            <img src={logo} alt="Micron" className="um-logo" />
            <div className="um-brand">MICRON ERP</div>
            <h3 id="um-title">Log out?</h3>
            <p id="um-desc">Are you sure you want to log out{user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}?</p>
            <div className="um-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>No</button>
              <button type="button" className="btn btn-primary" ref={yesBtn} onClick={async () => { setConfirming(false); try { await post('/api/messages/offline'); } catch { /* still log out */ } logout(); }}>Yes, log out</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
    </>
  );
}
