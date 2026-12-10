// Field helpers for react-hook-form based person forms.
import { useCallback, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import DatePicker from '../ui/DatePicker';
import { isValidDate, dateSortKey } from '../../utils/dates';

export function Field({ label, error, children, className = '', hint }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="block text-[0.7rem] text-muted mt-1">{hint}</span>}
      {error && <span className="field-error" role="alert">{error.message}</span>}
    </label>
  );
}

export const dateRules = {
  validate: (v) => isValidDate(v) || 'Use YYYY, YYYY-MM or YYYY-MM-DD',
};

export const deathRules = (getValues) => ({
  validate: (v) => {
    if (!isValidDate(v)) return 'Use YYYY, YYYY-MM or YYYY-MM-DD';
    const b = getValues('birthDate');
    if (v && b && isValidDate(b) && dateSortKey(v) < dateSortKey(b)) return 'Death date is before birth date';
    return true;
  },
});

/** Text field for full or partial dates, with a calendar button. */
export function DateInput({ register, name, rules, error, placeholder = 'YYYY-MM-DD' }) {
  const { ref, onChange, ...field } = register(name, rules);
  const input = useRef(null);
  const wrap = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  const select = (value) => {
    const el = input.current;
    if (!el) return;
    el.value = value;
    onChange({ target: el, type: 'change' }); // let react-hook-form record and validate the new value
    el.focus();
  };

  return (
    <div ref={wrap} className="relative">
      <input
        className="input tabular-nums !pr-8"
        placeholder={placeholder}
        inputMode="numeric"
        aria-invalid={Boolean(error)}
        {...field}
        onChange={onChange}
        ref={(el) => { ref(el); input.current = el; }}
      />
      <button
        type="button"
        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center rounded-md text-muted hover:text-fg hover:bg-surface-alt"
        onClick={(e) => { e.preventDefault(); setOpen((o) => !o); }}
        aria-label="Open calendar"
        aria-expanded={open}
        title="Pick from calendar"
      >
        <CalendarDays size={15} />
      </button>
      {open && <DatePicker anchor={wrap.current} value={input.current?.value} onSelect={select} onClose={close} />}
    </div>
  );
}
