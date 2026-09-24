import { KeyboardEvent, useState } from 'react';

/**
 * Serial-list entry box.
 *
 * Type a serial and press Enter — it drops into a numbered list (1, 2, 3 …).
 * On submit the caller sends the whole list, and the backend creates ONE row
 * per serial, so five units of the same model become five tracked products.
 *
 * Used by the Return sections (IT, IT Admin, Logistics) and by Admin > Stocks
 * "Add product", where quantity and serials are entered separately for the
 * same model.
 *
 * Also accepts a paste of many serials at once, separated by new lines,
 * commas, semicolons or tabs — handy when they arrive in an email.
 */
export default function SerialListInput({
  serials, onChange, max, label = 'Serial numbers', disabled = false, placeholder,
}: {
  serials: string[];
  onChange: (next: string[]) => void;
  /** Usually the quantity — the list cannot grow past it. */
  max?: number | null;
  label?: string;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const room = max == null ? Infinity : Math.max(0, max - serials.length);
  const full = room <= 0;

  const add = () => {
    const parts = draft.split(/[\n,;\t]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length === 0) return;

    const next = [...serials];
    const dupes: string[] = [];
    let skipped = 0;

    for (const p of parts) {
      if (max != null && next.length >= max) { skipped++; continue; }
      if (next.some(s => s.toLowerCase() === p.toLowerCase())) { dupes.push(p); continue; }
      next.push(p);
    }

    onChange(next);
    setDraft('');
    setError(
      dupes.length && skipped ? `Already in the list: ${dupes.join(', ')}. ${skipped} more skipped — the list is full.`
        : dupes.length ? `Already in the list: ${dupes.join(', ')}.`
        : skipped ? `${skipped} serial(s) skipped — the list is full at ${max}.`
        : ''
    );
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); add(); }
    // Backspace on an empty box removes the last serial, like a tag field.
    if (e.key === 'Backspace' && draft === '' && serials.length) {
      onChange(serials.slice(0, -1)); setError('');
    }
  };

  const remove = (i: number) => { onChange(serials.filter((_, idx) => idx !== i)); setError(''); };

  return (
    <div className="sl-box">
      <div className="sl-head">
        <label>{label}</label>
        <span className={`sl-count${max != null && serials.length === max ? ' done' : ''}`}>
          {serials.length}{max != null ? ` / ${max}` : ''} added
        </span>
      </div>

      <div className="sl-input">
        <input
          value={draft}
          disabled={disabled || full}
          placeholder={placeholder ?? (full ? 'All serials entered' : 'Type a serial and press Enter')}
          onChange={e => { setDraft(e.target.value); setError(''); }}
          onKeyDown={onKey}
          onBlur={() => { if (draft.trim()) add(); }}
        />
        <button type="button" className="btn btn-ghost btn-sm"
          disabled={disabled || full || !draft.trim()} onClick={add}>Add</button>
      </div>

      {error && <div className="sl-warn">{error}</div>}

      {serials.length > 0 && (
        <ol className="sl-list">
          {serials.map((s, i) => (
            <li key={`${s}-${i}`}>
              <span className="sl-no">{i + 1}</span>
              <span className="sl-val mono">{s}</span>
              {!disabled && (
                <button type="button" className="sl-del" onClick={() => remove(i)}
                  aria-label={`Remove serial ${s}`}>&times;</button>
              )}
            </li>
          ))}
        </ol>
      )}

      {serials.length === 0 && (
        <div className="sl-hint">
          Each serial becomes its own tracked unit. You can also paste several at
          once, separated by new lines or commas.
        </div>
      )}
    </div>
  );
}
