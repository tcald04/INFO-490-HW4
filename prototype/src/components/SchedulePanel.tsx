import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Timing } from "../data/types";
import { addMinutes, DEFAULT_DURATION } from "../lib/dates";
import { TimeRange, validRange } from "./TimeRange";
import { TripCalendar } from "./TripCalendar";

// Model B's highlighted scheduling panel, shared by the Itinerary sidebar, "New activity",
// and the References page's "Manage schedule" dialog: a trip calendar for the day,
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
  dayOverlaps,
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
  dayOverlaps?: Record<string, number>; // overlapping activities per day, for the calendar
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
      <div className="field-label">Which day?</div>
      <TripCalendar id={id} days={days} value={date} onChange={setDate} counts={dayCounts} overlaps={dayOverlaps} />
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
