import { addMinutes, toMinutes } from "../lib/dates";

// Start – End inputs. Changing the start moves the end with it, keeping the same length.
export function TimeRange({
  start,
  end,
  onChange,
}: {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
}) {
  const invalid = !!start && !!end && toMinutes(end) <= toMinutes(start);
  return (
    <span className="time-range">
      <input
        type="time"
        aria-label="Start time"
        value={start}
        onChange={(e) => {
          const s = e.target.value;
          if (!s || !start || !end) return onChange(s, end);
          const length = Math.max(15, toMinutes(end) - toMinutes(start));
          onChange(s, addMinutes(s, length));
        }}
      />
      <span aria-hidden>–</span>
      <input type="time" aria-label="End time" value={end} onChange={(e) => onChange(start, e.target.value)} aria-invalid={invalid} />
      {invalid && (
        <span className="range-error" role="alert">
          End must be after start
        </span>
      )}
    </span>
  );
}

export const validRange = (start: string, end: string) => !!start && !!end && toMinutes(end) > toMinutes(start);
