import { useEffect, useRef, useState } from 'react';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// '01072024', '1/7/2024', '01-07-2024' or '1 Jul 2024' -> '2024-07-01'.
// Returns '' until the text is a full, real date. A two-digit year counts only
// when `shortYear` is set, because '01-07-20' may be the start of 2024.
function parseDate(text, shortYear = false) {
  const t = text.trim().toLowerCase();
  const m = t.match(/^(\d{2})(\d{2})(\d{4}|\d{2})$/) ?? t.match(/^(\d{1,2})[-/. ]*(\d{1,2}|[a-z]{3,9})[-/. ]+(\d{4}|\d{2})$/) ?? t.match(/^(\d{1,2})[-/. ]*([a-z]{3,9})(\d{4}|\d{2})$/);
  if (!m || (m[3].length === 2 && !shortYear)) return '';
  const day = Number(m[1]);
  const month = /^\d/.test(m[2]) ? Number(m[2]) : MONTHS.indexOf(m[2].slice(0, 3)) + 1;
  const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return '';
  return d.toISOString().slice(0, 10);
}

const toText = (iso) => (iso ? iso.split('-').reverse().join('-') : '');

// Date box that can be typed in or picked from the calendar. `value` and
// onChange use 'YYYY-MM-DD' ('' when empty or not yet a full date).
// A plain <input type="date"> is not used for typing: when Windows shows
// months as names (dd-MMM-yyyy), Chrome does not move on from the month, so
// the year stays empty and no date is ever set.
export default function DateField({ label, value, onChange, min, max }) {
  const [text, setText] = useState(toText(value));
  const [touched, setTouched] = useState(false);
  const sent = useRef(value);
  const picker = useRef(null);

  // The value was changed from outside (for example by a Clear button).
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setText(toText(value));
  }, [value]);

  function send(iso) {
    sent.current = iso;
    if (iso !== value) onChange(iso);
  }

  function handleBlur() {
    const iso = parseDate(text, true);
    setTouched(true);
    if (iso) setText(toText(iso));
    send(iso);
  }

  const invalid = touched && text.trim() !== '' && !parseDate(text, true);

  return (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      {label}
      <span className="relative">
        <input
          type="text"
          value={text}
          placeholder="dd-mm-yyyy"
          autoComplete="off"
          aria-invalid={invalid}
          title={invalid ? 'Enter a date as dd-mm-yyyy' : undefined}
          onChange={(e) => {
            setTouched(false);
            setText(e.target.value);
            send(parseDate(e.target.value));
          }}
          onBlur={handleBlur}
          onKeyDown={(e) => e.key === 'Enter' && handleBlur()}
          className={`h-10 w-36 rounded-lg border bg-white pl-3 pr-9 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:outline-none focus:ring-3 focus:ring-brand-500/10 ${
            invalid ? 'border-error-500' : 'border-gray-300 focus:border-brand-300'
          }`}
        />
        <input
          ref={picker}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={value}
          min={min || undefined}
          max={max || undefined}
          onChange={(e) => {
            setTouched(false);
            setText(toText(e.target.value));
            send(e.target.value);
          }}
          className="pointer-events-none absolute bottom-0 left-0 h-full w-full opacity-0"
        />
        <button
          type="button"
          aria-label={`Open calendar: ${label}`}
          onClick={() => picker.current.showPicker()}
          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-500 hover:text-gray-800"
        >
          <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
            <path d="M3 8h14M6.5 2.5v3M13.5 2.5v3M4.5 4h11A1.5 1.5 0 0 1 17 5.5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.5v-10A1.5 1.5 0 0 1 4.5 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </span>
    </label>
  );
}
