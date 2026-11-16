import { useState } from "react";
import { useTripActions } from "../../data/actions";
import { dayCounts, tripDays } from "../../data/selectors";
import { useStore } from "../../data/StoreProvider";
import type { Trip } from "../../data/types";
import { dayLabel } from "../../lib/dates";
import type { CardActions } from "./ActivityCard";
import { DailyList } from "./DailyList";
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
  const highlight = store.highlight?.activityId ? store.highlight : null;
  const cardActions: CardActions = {
    trip,
    days,
    moveActivity: actions.moveActivity,
    setActivityTime: actions.setActivityTime,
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
        <button className="primary new-activity" onClick={() => setNewActivity({ date: selectedDay, time: null })}>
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

      <nav className="day-tabs" aria-label="Trip days">
        {days.map((d, i) => {
          const count = counts[d];
          return (
            <button
              key={d}
              className={d === selectedDay ? "on" : ""}
              aria-current={d === selectedDay ? "date" : undefined}
              onClick={() => store.setSelectedDay(trip.id, d)}
            >
              <span className="day-num">Day {i + 1}</span>
              <span>{dayLabel(d)}</span>
              <span className="day-count">{count === 0 ? "open" : `${count} planned`}</span>
            </button>
          );
        })}
      </nav>

      <div className="layout">
        <section className="workspace" aria-label={view === "list" ? "Daily list" : "Hourly calendar"}>
          {view === "list" ? (
            <DailyList
              trip={trip}
              days={days}
              selectedDay={selectedDay}
              highlight={highlight}
              actions={cardActions}
              onNewActivity={(date) => setNewActivity({ date, time: null })}
            />
          ) : (
            <HourlyCalendar
              trip={trip}
              days={days}
              day={selectedDay}
              highlight={highlight}
              actions={cardActions}
              onNewActivity={(time) => setNewActivity({ date: selectedDay, time })}
            />
          )}
        </section>
        <ReferenceSidebar
          trip={trip}
          days={days}
          dayCounts={counts}
          defaultDay={selectedDay}
          onSchedule={(refId, date, time) => actions.schedule(refId, date, time, "add")}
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
