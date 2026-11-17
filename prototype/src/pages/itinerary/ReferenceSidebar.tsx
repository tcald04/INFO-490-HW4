import { type ReactNode, useState } from "react";
import { ScheduleFilter } from "../../components/ScheduleFilter";
import { SchedulePanel } from "../../components/SchedulePanel";
import {
  activityFor,
  clashTitles,
  filterCounts,
  matchesFilter,
  overlapCounts,
  refsInGroup,
  type ScheduleFilter as ScheduleFilterValue,
  tripDays,
  whenLabel,
} from "../../data/selectors";
import { useStore } from "../../data/StoreProvider";
import { KIND_ICON, type Reference, type Timing, type Trip } from "../../data/types";
import { dayLabel } from "../../lib/dates";
import { hrefFor } from "../../lib/route";

const ALL = "__all";

// Model B's saved panel, navigated with Model C's tab row. The tabs are the trip's
// own groups from the References page. Scheduled references stay listed with their day.
export function ReferenceSidebar({
  trip,
  days,
  dayCounts,
  defaultDay,
  onSchedule,
}: {
  trip: Trip;
  days: string[];
  dayCounts: Record<string, number>;
  defaultDay: string;
  onSchedule: (refId: string, date: string, timing: Timing) => void;
}) {
  const store = useStore();
  const [tab, setTab] = useState(ALL);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ScheduleFilterValue>("all");
  const activeTab = tab === ALL || trip.groups.some((g) => g.id === tab) ? tab : ALL;
  const all = trip.referenceOrder.map((id) => trip.references[id]).filter(Boolean);
  const inTab = activeTab === ALL ? all : refsInGroup(trip, activeTab);
  const refs = inTab.filter((r) => matchesFilter(trip, r.id, filter));
  const open = refs.filter((r) => !activityFor(trip, r.id)).length;
  // Tab counts follow the schedule filter, so they match what each tab will list.
  const count = (list: Reference[]) => list.filter((r) => matchesFilter(trip, r.id, filter)).length;
  const tabs = [
    { id: ALL, name: "All", count: count(all) },
    ...trip.groups.map((g) => ({ ...g, count: count(refsInGroup(trip, g.id)) })),
  ];

  return (
    <aside className="saved" aria-label="References">
      <div className="saved-head">
        <h2>References</h2>
        <a className="link small" href={hrefFor({ page: "references", tripId: trip.id })}>
          Manage →
        </a>
      </div>
      <p className="muted">Ideas you've collected. Add them to a day when you're ready.</p>

      <div className="ref-tabs" role="tablist" aria-label="Reference groups">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={activeTab === t.id}
            className={activeTab === t.id ? "ref-tab active" : "ref-tab"}
            onClick={() => {
              setTab(t.id);
              setAddingId(null);
            }}
          >
            {t.name} <span className="tab-count">{t.count}</span>
          </button>
        ))}
      </div>

      <ScheduleFilter
        value={filter}
        onChange={(f) => {
          setFilter(f);
          setAddingId(null);
        }}
        counts={filterCounts(trip, inTab)}
      />

      <p className="tab-summary">
        {filter !== "all" || refs.length === 0
          ? ""
          : open === 0
            ? "All of these are on the itinerary."
            : `${open} not scheduled yet`}
      </p>

      {refs.length === 0 &&
        (inTab.length > 0 ? (
          <p className="muted">
            {filter === "scheduled" ? "None of these are scheduled yet." : "Everything here is on the itinerary."}
          </p>
        ) : (
          <p className="muted">
            {all.length === 0 ? "No references yet. " : "Nothing in this group yet. "}
            <a href={hrefFor({ page: "references", tripId: trip.id })}>Add some on the References page.</a>
          </p>
        ))}

      {refs.map((r) => (
        <SidebarRow
          key={r.id}
          trip={trip}
          reference={r}
          adding={addingId === r.id}
          onAdd={() => setAddingId(r.id)}
          onShow={(activityId, date) => {
            store.setSelectedDay(trip.id, date);
            store.flash({ activityId, label: "Here it is" });
          }}
        >
          <SchedulePanel
            id={r.id}
            heading={`Schedule ${r.title}`}
            days={days}
            dayCounts={dayCounts}
            defaultDay={defaultDay}
            submitLabel={(d) => `Add to ${dayLabel(d)}`}
            onCancel={() => setAddingId(null)}
            dayOverlaps={overlapCounts(trip)}
            overlapsFor={clashTitles(trip)}
            onSubmit={(date, timing) => {
              setAddingId(null);
              onSchedule(r.id, date, timing);
            }}
          />
        </SidebarRow>
      ))}
    </aside>
  );
}

function SidebarRow({
  trip,
  reference: r,
  adding,
  onAdd,
  onShow,
  children,
}: {
  trip: Trip;
  reference: Reference;
  adding: boolean;
  onAdd: () => void;
  onShow: (activityId: string, date: string) => void;
  children: ReactNode;
}) {
  const a = activityFor(trip, r.id);
  const dayIndex = a ? tripDays(trip).indexOf(a.date) : -1;

  return (
    <div className={`ref ${a ? "is-scheduled" : ""}`}>
      <strong>
        {KIND_ICON[r.kind]} {r.title}
      </strong>
      {r.description && <span className="detail">{r.description}</span>}
      {a ? (
        <div className="ref-status">
          <span className="mini-day" title={`Scheduled ${dayLabel(a.date)}`}>
            <i aria-hidden /> D{dayIndex + 1} · {dayLabel(a.date)} · {whenLabel(a)}
          </span>
          <button className="link small" onClick={() => onShow(a.id, a.date)}>
            Show
          </button>
        </div>
      ) : adding ? (
        children
      ) : (
        <button className="add" onClick={onAdd}>
          + Add to itinerary
        </button>
      )}
    </div>
  );
}
