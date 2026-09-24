import { ReactNode } from 'react';

/**
 * "See all details as a pop-up window."
 *
 * One modal used everywhere a row needs to open into full detail — Accounts
 * stock, Repair Items, User Activity, Returns. Rows are label/value pairs so
 * every popup in the ERP reads the same way; pass `children` for anything a
 * simple pair cannot express (a table, a serial list, action buttons).
 *
 * Uses the existing `.modal-*` classes from app.css — no new styling.
 */

export type DetailRow = {
  label: string;
  value: ReactNode;
  /** Stretch across both columns — good for addresses, remarks, notes. */
  full?: boolean;
};

export default function DetailsModal({
  title, subtitle, rows, children, footer, wide = true, className, onClose,
}: {
  title: string;
  subtitle?: string;
  rows?: DetailRow[];
  children?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  /** Extra class on the panel, so one caller can restyle itself without
   *  touching every other pop-up in the ERP. */
  className?: string;
  onClose: () => void;
}) {
  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        className={`modal-panel${wide ? ' wide' : ''}${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <div className="muted" style={{ fontSize: 12 }}>{subtitle}</div>}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">&times;</button>
        </div>

        <div className="modal-body">
          {rows && rows.length > 0 && (
            <div className="dm-grid">
              {rows.map((r, i) => (
                <div className={`dm-row${r.full ? ' full' : ''}`} key={`${r.label}-${i}`}>
                  <span className="dm-k">{r.label}</span>
                  <span className="dm-v">{r.value == null || r.value === '' ? '—' : r.value}</span>
                </div>
              ))}
            </div>
          )}

          {children}

          <div className="modal-actions">
            {footer}
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
