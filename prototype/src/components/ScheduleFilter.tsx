import type { ScheduleFilter as Filter } from "../data/selectors";

const OPTIONS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "scheduled", label: "Scheduled" },
  { value: "unscheduled", label: "Not scheduled" },
];

// Shows all references, only scheduled ones, or only ones not on the itinerary yet.
export function ScheduleFilter({
  value,
  onChange,
  counts,
}: {
  value: Filter;
  onChange: (f: Filter) => void;
  counts: Record<Filter, number>;
}) {
  return (
    <div className="schedule-filter" role="group" aria-label="Filter by schedule">
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} className={value === o.value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label} <span className="filter-count">{counts[o.value]}</span>
        </button>
      ))}
    </div>
  );
}
