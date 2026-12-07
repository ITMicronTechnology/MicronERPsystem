import { FormEvent, ReactNode, useEffect } from 'react';

/**
 * Pop-up shell for the admin "New job" / "Edit job" forms (IT, Logistic and
 * Procurement departments). Same look as the procurement portal pop-ups:
 * header stays put, only the fields scroll, the save bar is always in reach.
 * Esc, the Close button or a click on the backdrop closes it.
 */
export default function AdminFormModal({ title, subtitle, error, onClose, onSubmit, footer, children }: {
  title: string;
  subtitle?: string;
  error?: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay q-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="modal-panel q-modal adm-modal" onSubmit={onSubmit} role="dialog" aria-modal="true" aria-labelledby="adm-modal-title">
        <div className="q-modal-top">
          <div className="modal-head">
            <div>
              <h3 id="adm-modal-title">{title}</h3>
              {subtitle && <div className="q-meta">{subtitle}</div>}
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="q-modal-body adm-modal-body">
          {error && <div className="error">{error}</div>}
          {children}
        </div>
        <div className="q-modal-foot">{footer}</div>
      </form>
    </div>
  );
}
