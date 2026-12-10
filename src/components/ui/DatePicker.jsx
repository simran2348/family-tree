import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { parseDate } from '../../utils/dates';
import { useSettingsStore } from '../../store/settingsStore';

const pad = (n) => String(n).padStart(2, '0');
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2000, i, 1)).toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' }));
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const WIDTH = 280;

/**
 * Calendar panel for picking a date. Floats next to `anchor` (a DOM element).
 * Returns full dates (YYYY-MM-DD) or, through the footer buttons, partial ones (YYYY-MM, YYYY),
 * since family records often only know the month or year.
 */
export default function DatePicker({ anchor, value, onSelect, onClose }) {
  const weekStart = useSettingsStore((s) => s.general.weekStart) ?? 1;
  const today = new Date();
  const parsed = parseDate(value);
  const [view, setView] = useState({
    year: parsed?.year ?? today.getFullYear(),
    month: (parsed?.month ?? today.getMonth() + 1) - 1, // 0-based
  });
  const [yearText, setYearText] = useState(String(view.year));
  const [pos, setPos] = useState(null);
  const panel = useRef(null);

  useEffect(() => setYearText(String(view.year)), [view.year]);

  // Place below the field, or above it when there is no room; keep it on screen.
  useLayoutEffect(() => {
    const place = () => {
      if (!anchor || !panel.current) return;
      const r = anchor.getBoundingClientRect();
      const h = panel.current.offsetHeight;
      const below = r.bottom + 6 + h <= window.innerHeight - 8;
      const top = below ? r.bottom + 6 : Math.max(8, r.top - 6 - h);
      const left = Math.min(Math.max(8, r.right - WIDTH), window.innerWidth - WIDTH - 8);
      setPos({ top, left });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor]);

  // Close on outside click or Escape.
  useEffect(() => {
    const onDown = (e) => {
      if (panel.current?.contains(e.target) || anchor?.contains(e.target)) return;
      onClose();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [anchor, onClose]);

  const cells = useMemo(() => {
    const first = new Date(view.year, view.month, 1);
    first.setFullYear(view.year); // years below 100 would otherwise map to 19xx
    const offset = (7 + first.getDay() - weekStart) % 7;
    const count = view.month === 1 ? (isLeap(view.year) ? 29 : 28) : new Date(2001, view.month + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  }, [view, weekStart]);

  const shift = (delta) => setView((v) => {
    const m = v.month + delta;
    return { year: v.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
  });

  const commitYear = (text) => {
    const y = Number(text);
    if (Number.isInteger(y) && y >= 1 && y <= 9999) setView((v) => ({ ...v, year: y }));
    else setYearText(String(view.year));
  };

  const pick = (v) => { onSelect(v); onClose(); };
  const ym = `${String(view.year).padStart(4, '0')}-${pad(view.month + 1)}`;
  const isToday = (d) => d === today.getDate() && view.month === today.getMonth() && view.year === today.getFullYear();
  const isSelected = (d) => parsed?.day === d && parsed?.month === view.month + 1 && parsed?.year === view.year;
  const weekdays = Array.from({ length: 7 }, (_, i) => WEEKDAYS[(i + weekStart) % 7]);

  return createPortal(
    <div
      ref={panel}
      data-floating
      role="dialog"
      aria-label="Choose date"
      className="fixed z-[100] popover anim-pop p-2.5 text-[0.8rem]"
      style={{ width: WIDTH, top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
    >
      <div className="flex items-center gap-1 mb-2">
        <button type="button" className="icon-btn !h-7 !w-7" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={15} /></button>
        <select
          className="select !h-7 !py-0 !text-[0.8rem] flex-1 min-w-0"
          value={view.month}
          onChange={(e) => setView((v) => ({ ...v, month: Number(e.target.value) }))}
          aria-label="Month"
        >
          {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
        </select>
        <input
          className="input !h-7 !py-0 !text-[0.8rem] w-[4.5rem] tabular-nums"
          inputMode="numeric"
          value={yearText}
          onChange={(e) => setYearText(e.target.value.replace(/\D/g, '').slice(0, 4))}
          onBlur={(e) => commitYear(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitYear(e.currentTarget.value); } }}
          aria-label="Year"
        />
        <button type="button" className="icon-btn !h-7 !w-7" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={15} /></button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center">
        {weekdays.map((w) => <div key={w} className="text-[0.68rem] text-muted py-1">{w}</div>)}
        {cells.map((d, i) => (d ? (
          <button
            key={i}
            type="button"
            onClick={() => pick(`${ym}-${pad(d)}`)}
            className={`h-8 rounded-md tabular-nums transition-colors ${
              isSelected(d) ? 'bg-[var(--c-button-bg)] text-[var(--c-button-text)] font-semibold'
                : isToday(d) ? 'ring-1 ring-accent text-accent hover:bg-surface-alt'
                  : 'hover:bg-surface-alt'}`}
            aria-label={`${d} ${MONTHS[view.month]} ${view.year}`}
            aria-pressed={isSelected(d)}
          >
            {d}
          </button>
        ) : <div key={i} />))}
      </div>

      <div className="flex flex-wrap items-center gap-1 mt-2 pt-2 border-t border-line">
        <button type="button" className="btn btn-ghost btn-sm !px-2" title="Only the month and year are known" onClick={() => pick(ym)}>Month only</button>
        <button type="button" className="btn btn-ghost btn-sm !px-2" title="Only the year is known" onClick={() => pick(String(view.year))}>Year only</button>
        <button
          type="button"
          className="btn btn-ghost btn-sm !px-2 ml-auto"
          onClick={() => pick(`${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`)}
        >
          Today
        </button>
        {value && <button type="button" className="btn btn-ghost btn-sm !px-2" onClick={() => pick('')}>Clear</button>}
      </div>
    </div>,
    document.body,
  );
}

function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
