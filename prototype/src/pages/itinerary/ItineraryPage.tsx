import { useState } from "react";
import { useTripActions } from "../../data/actions";
import { dayCounts, overlapCounts, tripDays } from "../../data/selectors";
import { useStore } from "../../data/StoreProvider";
import type { Trip } from "../../data/types";
import { dayLabel } from "../../lib/dates";
import type { CardActions } from "./ActivityCard";
import { DailyList } from "./DailyList";
import { DayStrip } from "./DayStrip";
import { HourlyCalendar } from "./HourlyCalendar";
import { NewActivityDialog, type NewActivityPreset } from "./NewActivityDialog";
import { ReferenceSidebar } from "./ReferenceSidebar";

type View = "list" | "calendar";

export function ItineraryPage({ trip }: { trip: Trip }) {
  const store = useStore();
  const actions = useTripActions(trip.id);
  const [view, setView] = useState<View>("list");
  const [newActivity, setNewActivity] = useState<NewActivityPreset | null>(null);
  const days = tripDays(trip);
  const selectedDay = store.selectedDay(trip.id, days);
  const counts = dayCounts(trip);
  const overlaps = overlapCounts(trip);
  const highlight = store.highlight?.activityId ? store.highlight : null;
  const cardActions: CardActions = {
    trip,
    days,
    moveActivity: actions.moveActivity,
    setActivityTiming: actions.setActivityTiming,
    unschedule: actions.unschedule,
  };

  return (
    <main className="page itin-page">
      <div className="itin-head">
        <div>
          <h1>{trip.name} itinerary</h1>
          <p className="sub">
            {dayLabel(days[0])} – {dayLabel(days[days.length - 1])} · {days.length} {days.length === 1 ? "day" : "days"}
          </p>
        </div>
        <button className="primary new-activity" onClick={() => setNewActivity({ date: selectedDay, start: null })}>
          + New activity
        </button>
        <div className="view-toggle" role="tablist" aria-label="Itinerary view">
          <button role="tab" aria-selected={view === "list"} className={view === "list" ? "on" : ""} onClick={() => setView("list")}>
            ☰ Daily List
          </button>
          <button
            role="tab"
            aria-selected={view === "calendar"}
            className={view === "calendar" ? "on" : ""}
            onClick={() => setView("calendar")}
          >
            ◷ Hourly Calendar
          </button>
        </div>
      </div>

      <DayStrip
        days={days}
        selectedDay={selectedDay}
        counts={counts}
        overlaps={overlaps}
        onSelect={(d) => store.setSelectedDay(trip.id, d)}
      />

      <div className="layout">
        <section className="workspace" aria-label={view === "list" ? "Daily list" : "Hourly calendar"}>
          {view === "list" ? (
            <DailyList
              trip={trip}
              days={days}
              selectedDay={selectedDay}
              highlight={highlight}
              actions={cardActions}
              onNewActivity={(date) => setNewActivity({ date, start: null })}
            />
          ) : (
            <HourlyCalendar
              trip={trip}
              days={days}
              day={selectedDay}
              highlight={highlight}
              actions={cardActions}
              onNewActivity={(start) => setNewActivity({ date: selectedDay, start })}
            />
          )}
        </section>
        <ReferenceSidebar
          trip={trip}
          days={days}
          dayCounts={counts}
          defaultDay={selectedDay}
          onSchedule={(refId, date, timing) => actions.schedule(refId, date, timing, "add")}
        />
      </div>

      {newActivity && (
        <NewActivityDialog
          trip={trip}
          preset={newActivity}
          onCreate={actions.createActivity}
          onClose={() => setNewActivity(null)}
        />
      )}
    </main>
  );
}
