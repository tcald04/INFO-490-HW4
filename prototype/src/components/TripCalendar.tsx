import { useEffect, useRef } from "react";
import { addDays, dayLabel, longDayLabel, monthName, monthRange, weekday } from "../lib/dates";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

// Day picker for scheduling: a month-style grid trimmed to the weeks the trip covers.
// Trip days are selectable and show how busy they are; other dates stay in place
// (so weekdays line up) but are faint and disabled.
export function TripCalendar({
  id,
  days,
  value,
  onChange,
  counts,
  overlaps = {},
  autoFocus = false,
}: {
  id: string;
  days: string[];
  value: string;
  onChange: (date: string) => void;
  counts: Record<string, number>;
  overlaps?: Record<string, number>;
  autoFocus?: boolean; // focus the selected day when shown (e.g. in a pop-up)
}) {
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusNext = useRef(autoFocus);
  const first = days[0];
  const last = days[days.length - 1];
  const inTrip = new Set(days);

  // Whole weeks from the Sunday on/before the first day to the Saturday on/after the last.
  const gridStart = addDays(first, -weekday(first));
  const gridEnd = addDays(last, 6 - weekday(last));
  const weeks: string[][] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)));
  }

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    cellRefs.current[value]?.focus();
  }, [value]);

  // Arrow keys move a day or a week, staying within the trip.
  function move(target: string) {
    const clamped = target < first ? first : target > last ? last : target;
    if (clamped === value) return;
    focusNext.current = true;
    onChange(clamped);
  }

  const index = days.indexOf(value);
  const count = counts[value] ?? 0;
  const clash = overlaps[value] ?? 0;

  return (
    <div className="trip-cal">
      <div className="trip-cal-head" id={`cal-${id}-label`}>
        {monthRange(first, last)}
      </div>
      <div
        className="trip-cal-grid"
        role="radiogroup"
        aria-labelledby={`cal-${id}-label`}
        onKeyDown={(e) => {
          const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
          if (step) move(addDays(value, step));
          else if (e.key === "Home") move(first);
          else if (e.key === "End") move(last);
          else return;
          e.preventDefault();
        }}
      >
        {WEEKDAYS.map((w) => (
          <span key={w} className="trip-cal-wd" aria-hidden>
            {w}
          </span>
        ))}
        {weeks.flat().map((d) => {
          const day = Number(d.slice(8));
          // The header names the month; a new month is marked on its 1st.
          const label =
            day === 1 && d !== gridStart ? (
              <>
                <span className="cal-month">{monthName(d)}</span> 1
              </>
            ) : (
              day
            );
          if (!inTrip.has(d))
            return (
              <span key={d} className="trip-cal-cell outside" aria-hidden>
                <span className="cal-date">{label}</span>
              </span>
            );
          const n = counts[d] ?? 0;
          const selected = d === value;
          return (
            <button
              key={d}
              ref={(el) => (cellRefs.current[d] = el)}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              className={`trip-cal-cell ${selected ? "on" : ""}`}
              aria-label={`${longDayLabel(d)}, Day ${days.indexOf(d) + 1}, ${n === 0 ? "open" : `${n} planned`}${
                overlaps[d] ? `, ${overlaps[d]} overlapping` : ""
              }`}
              onClick={() => onChange(d)}
            >
              <span className="cal-daynum">D{days.indexOf(d) + 1}</span>
              <span className="cal-date">{label}</span>
              <span className="cal-load" aria-hidden>
                {n > 3 ? (
                  <span className="cal-more">3+</span>
                ) : (
                  Array.from({ length: n }, (_, i) => <i key={i} />)
                )}
                {overlaps[d] > 0 && <i className="cal-warn" />}
              </span>
            </button>
          );
        })}
      </div>
      <p className="trip-cal-summary" aria-live="polite">
        <strong>{dayLabel(value)}</strong> · Day {index + 1} · {count === 0 ? "open" : `${count} planned`}
        {clash > 0 && <span className="day-overlap"> · ⚠ {clash} overlap</span>}
      </p>
    </div>
  );
}
