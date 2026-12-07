import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IcSearch, IcPlus } from '../../components/icons';

/* ---------- breadcrumb ---------- */
export function Crumbs({ trail }: { trail: string[] }) {
  return (
    <div className="crumbs">
      <Link to="/procurement">Home</Link>
      <span className="sep">/</span>
      <span>Procurement</span>
      {trail.map((t, i) => (
        <span key={t} style={{ display: 'contents' }}>
          <span className="sep">/</span>
          <span className={i === trail.length - 1 ? 'here' : undefined}>{t}</span>
        </span>
      ))}
    </div>
  );
}

/* ---------- section header ---------- */
<<<<<<< HEAD
export function SecHead({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <div className="sec-head">
      {title && <h1>{title}</h1>}
=======
export function SecHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="sec-head">
      <h1>{title}</h1>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      <div className="actions">{children}</div>
    </div>
  );
}

/* ---------- record tabs ---------- */
export function Tabs({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (t: string) => void }) {
  return (
    <div className="rtabs">
      {tabs.map(t => (
        <button key={t} type="button" className={active === t ? 'on' : ''} onClick={() => onChange(t)}>{t}</button>
      ))}
    </div>
  );
}

/* ---------- sub-card ---------- */
export function SubCard({ title, span2, children }: { title: string; span2?: boolean; children: ReactNode }) {
  return (
    <div className={`subcard ${span2 ? 'span2' : ''}`}>
      <h3><span className="dot" />{title}</h3>
      {children}
    </div>
  );
}

/* ---------- labelled field ---------- */
export function Field({ label, required, span, children }: { label: string; required?: boolean; span?: 2 | 3; children: ReactNode }) {
  return (
    <div className={`field ${span === 2 ? 'span2' : span === 3 ? 'span3' : ''}`}>
      <label>{label}{required && <span className="req">*</span>}</label>
      {children}
    </div>
  );
}

/* ---------- money-prefixed input ---------- */
export function MoneyInput({ value, onChange, readOnly }: { value: number | string | null; onChange?: (v: string) => void; readOnly?: boolean }) {
  return (
    <div className="prefixed">
      <span className="pfx">LKR</span>
      <input type="number" step="0.01" value={value ?? ''} readOnly={readOnly}
        className={readOnly ? 'ro' : undefined}
        onChange={onChange ? e => onChange(e.target.value) : undefined} />
    </div>
  );
}

/* ---------- search box ---------- */
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="searchbox">
      <span className="ico"><IcSearch /></span>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder ?? 'Search...'} />
    </div>
  );
}

/* ---------- add button ---------- */
export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="btn btn-primary" onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
      <IcPlus width={16} height={16} />{label}
    </button>
  );
}

/* ---------- status pills ---------- */
export const QUOTE_PILL: Record<string, string> = { Draft: 'pill-amber', Open: 'pill-blue', Sent: 'pill-blue', Won: 'pill-green', Lost: 'pill-red' };
export const OUTCOME_PILL: Record<string, string> = { OPEN: 'pill-blue', SUBMITTED: 'pill-amber', WON: 'pill-green', LOST: 'pill-red', CANCELLED: 'pill-blue' };
export const BOND_PILL: Record<string, string> = { ACTIVE: 'pill-green', RELEASED: 'pill-blue', EXPIRED: 'pill-amber', CLAIMED: 'pill-red', RETURNED: 'pill-blue' };
export const PO_PILL: Record<string, string> = { PENDING: 'pill-amber', PARTIAL: 'pill-blue', DELIVERED: 'pill-green', INVOICED: 'pill-green', CANCELLED: 'pill-red' };

export function Pill({ cls, children }: { cls: string; children: ReactNode }) {
  return <span className={`pill ${cls}`}>{children}</span>;
}
