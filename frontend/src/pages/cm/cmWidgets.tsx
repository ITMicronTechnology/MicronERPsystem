import { ReactNode } from 'react';
import { IntakeStage } from '../../api/cmTypes';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="form-section">
      <div className="form-section-title">{title}</div>
      {children}
    </div>
  );
}

/** Y/N segmented toggle row (physical condition checks, QC, approvals). */
export function YN({ label, value, onChange }:
  { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="yn-row">
      <span>{label}</span>
      <div className="seg">
        <button type="button" className={value ? 'on-yes' : ''} onClick={() => onChange(true)}>Y</button>
        <button type="button" className={!value ? 'on-no' : ''} onClick={() => onChange(false)}>N</button>
      </div>
    </div>
  );
}

export function Check({ label, checked, onChange }:
  { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

const STAGE_LABEL: Record<IntakeStage, string> = {
  INTAKE: 'Intake', DIAGNOSIS: 'Diagnosis', REPAIR: 'Repair & QC',
  READY: 'Ready', DELIVERED: 'Delivered'
};

export function StageBadge({ stage }: { stage?: IntakeStage }) {
  const s = stage ?? 'INTAKE';
  return <span className={`badge b-${s}`}>{STAGE_LABEL[s]}</span>;
}
