import { type ReactNode, useEffect, useRef, useState } from "react";
import { dayLabel } from "../lib/dates";

// Model B's highlighted scheduling panel, shared by the Itinerary sidebar and the
// References page's "Manage schedule" dialog: large day buttons with planned counts,
// a Flexible / Fixed time choice, and one clear confirm button.
export function SchedulePanel({
  id,
  heading,
  days,
  dayCounts,
  defaultDay,
  initialTime = null,
  submitLabel,
  onSubmit,
  onCancel,
  canSubmit = true,
  takeFocus = true,
  children,
}: {
  id: string;
  heading: string;
  days: string[];
  dayCounts: Record<string, number>;
  defaultDay: string;
  initialTime?: string | null;
  submitLabel: (date: string) => string;
  onSubmit: (date: string, time: string | null) => void;
  onCancel: () => void;
  canSubmit?: boolean;
  takeFocus?: boolean; // false when a form field above the panel should get focus instead
  children?: ReactNode;
}) {
  const [date, setDate] = useState(defaultDay);
  const [fixed, setFixed] = useState(initialTime !== null);
  const [time, setTime] = useState(initialTime ?? "19:00");
  const headingRef = useRef<HTMLHeadingElement>(null);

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
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" />
      ) : (
        <span className="hint">No time needed — it'll go under “Anytime today”.</span>
      )}
      <div className="form-actions">
        <button type="button" className="primary" onClick={() => onSubmit(date, fixed ? time : null)} disabled={!canSubmit || (fixed && !time)}>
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
