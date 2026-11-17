import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Timing } from "../data/types";
import { addMinutes, DEFAULT_DURATION, dayLabel } from "../lib/dates";
import { TimeRange, validRange } from "./TimeRange";

// Model B's highlighted scheduling panel, shared by the Itinerary sidebar, "New activity",
// and the References page's "Manage schedule" dialog: large day buttons with planned counts,
// a Flexible / Fixed time choice with a start–end range, and one clear confirm button.
export function SchedulePanel({
  id,
  heading,
  days,
  dayCounts,
  defaultDay,
  initialTiming = null,
  submitLabel,
  onSubmit,
  onCancel,
  overlapsFor,
  canSubmit = true,
  takeFocus = true,
  children,
}: {
  id: string;
  heading: string;
  days: string[];
  dayCounts: Record<string, number>;
  defaultDay: string;
  initialTiming?: Timing;
  submitLabel: (date: string) => string;
  onSubmit: (date: string, timing: Timing) => void;
  onCancel: () => void;
  overlapsFor?: (date: string, timing: Timing) => string[]; // titles it would clash with
  canSubmit?: boolean;
  takeFocus?: boolean; // false when a form field above the panel should get focus instead
  children?: ReactNode;
}) {
  const [date, setDate] = useState(defaultDay);
  const [fixed, setFixed] = useState(initialTiming !== null);
  const [start, setStart] = useState(initialTiming?.start ?? "19:00");
  const [end, setEnd] = useState(initialTiming?.end ?? addMinutes("19:00", DEFAULT_DURATION));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const timing: Timing = fixed ? { start, end } : null;
  const valid = !fixed || validRange(start, end);
  const clashes = valid && overlapsFor ? overlapsFor(date, timing) : [];

  // Move keyboard focus into the panel when it opens.
  useEffect(() => {
    if (!takeFocus) return;
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [takeFocus]);

  return (
    <div
      className="schedule-panel"
      role="group"
      aria-labelledby={`schedule-${id}`}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <h3 id={`schedule-${id}`} ref={headingRef} tabIndex={-1}>
        {heading}
      </h3>
      {/* Native radios: all days visible at once, arrow keys move between them. */}
      <fieldset className="day-choice">
        <legend>Which day?</legend>
        {days.map((d, i) => {
          const count = dayCounts[d] ?? 0;
          return (
            <label key={d} className={d === date ? "on" : ""}>
              <input type="radio" name={`day-${id}`} value={d} checked={d === date} onChange={() => setDate(d)} />
              <span className="day-choice-num">Day {i + 1}</span>
              <span className="day-choice-name">{dayLabel(d)}</span>
              <span className="day-choice-count">{count === 0 ? "open" : `${count} planned`}</span>
            </label>
          );
        })}
      </fieldset>
      <div className="seg" role="group" aria-label="Timing">
        <button type="button" className={!fixed ? "on" : ""} onClick={() => setFixed(false)}>
          Flexible
        </button>
        <button type="button" className={fixed ? "on" : ""} onClick={() => setFixed(true)}>
          Fixed time
        </button>
      </div>
      {fixed ? (
        <TimeRange
          start={start}
          end={end}
          onChange={(s, e) => {
            setStart(s);
            setEnd(e);
          }}
        />
      ) : (
        <span className="hint">No time needed — it'll go under “Anytime today”.</span>
      )}
      {clashes.length > 0 && (
        <p className="overlap-hint" role="status">
          ⚠ Overlaps {clashes.map((c) => `“${c}”`).join(", ")} — you can still add it.
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="primary" onClick={() => onSubmit(date, timing)} disabled={!canSubmit || !valid}>
          {submitLabel(date)}
        </button>
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
      {children}
    </div>
  );
}
