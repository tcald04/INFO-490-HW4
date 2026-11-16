import { activitiesOn } from "../../data/selectors";
import type { Highlight } from "../../data/StoreProvider";
import type { Trip } from "../../data/types";
import { dayLabel, timeLabel } from "../../lib/dates";
import { ActivityCard, type CardActions } from "./ActivityCard";

export function HourlyCalendar({
  trip,
  days,
  day,
  highlight,
  actions,
  onNewActivity,
}: {
  trip: Trip;
  days: string[];
  day: string;
  highlight: Highlight | null;
  actions: CardActions;
  onNewActivity: (time: string) => void;
}) {
  const { fixed, flexible } = activitiesOn(trip, day);
  const index = days.indexOf(day);
  const hl = (id: string) => (highlight?.activityId === id ? highlight : null);
  // 8:00 – 23:00, extended earlier if something is fixed before 8 so it never disappears.
  const first = Math.min(8, ...fixed.map((a) => Number(a.time!.slice(0, 2))));
  const hours = Array.from({ length: 24 - first }, (_, i) => i + first);

  return (
    <div className="calendar">
      <h2>
        <span className="day-num">Day {index + 1}</span> {dayLabel(day)}
      </h2>

      <section className="anytime">
        <h3>Anytime today · no set time</h3>
        {flexible.length === 0 ? (
          <p className="muted">No flexible plans — that's fine.</p>
        ) : (
          flexible.map((a) => <ActivityCard key={a.id} a={a} highlight={hl(a.id)} actions={actions} />)
        )}
      </section>

      <div className="grid">
        {hours.map((h) => {
          const inHour = fixed.filter((a) => Number(a.time!.slice(0, 2)) === h);
          const time = `${String(h).padStart(2, "0")}:00`;
          return (
            <div className="hour" key={h}>
              <div className="hour-label">{timeLabel(time)}</div>
              <div className="hour-slot">
                {inHour.length === 0 ? (
                  // An empty hour opens "New activity" with this day and time filled in.
                  <button className="empty-hour" onClick={() => onNewActivity(time)}>
                    <span>+ Add at {timeLabel(time)}</span>
                  </button>
                ) : (
                  inHour.map((a) => <ActivityCard key={a.id} a={a} highlight={hl(a.id)} actions={actions} />)
                )}
              </div>
            </div>
          );
        })}
      </div>
      {fixed.length === 0 && <p className="muted center">No fixed-time plans on this day.</p>}
    </div>
  );
}
