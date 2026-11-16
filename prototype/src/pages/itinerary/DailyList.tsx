import { useEffect, useRef } from "react";
import { activitiesOn } from "../../data/selectors";
import type { Highlight } from "../../data/StoreProvider";
import type { Trip } from "../../data/types";
import { dayLabel } from "../../lib/dates";
import { ActivityCard, type CardActions } from "./ActivityCard";

export function DailyList({
  trip,
  days,
  selectedDay,
  highlight,
  actions,
  onNewActivity,
}: {
  trip: Trip;
  days: string[];
  selectedDay: string;
  highlight: Highlight | null;
  actions: CardActions;
  onNewActivity: (date: string) => void;
}) {
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const shownDay = useRef(selectedDay);
  // "nearest" keeps the header in view when the selected day is already on screen.
  // Only on a change of day, so opening the page starts at the top.
  useEffect(() => {
    if (shownDay.current === selectedDay) return;
    shownDay.current = selectedDay;
    refs.current[selectedDay]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedDay]);

  const hl = (id: string) => (highlight?.activityId === id ? highlight : null);

  return (
    <div className="daily-list">
      {days.map((d, i) => {
        const { fixed, flexible } = activitiesOn(trip, d);
        const empty = fixed.length + flexible.length === 0;
        return (
          <section key={d} ref={(el) => (refs.current[d] = el)} className={`day ${d === selectedDay ? "selected" : ""}`}>
            <div className="day-head">
              <h2>
                <span className="day-num">Day {i + 1}</span> {dayLabel(d)}
              </h2>
              <button className="add day-add" onClick={() => onNewActivity(d)} aria-label={`Add an activity to ${dayLabel(d)}`}>
                + Add
              </button>
            </div>
            {empty ? (
              <p className="open-day">☀ Open day — nothing planned yet. Add something from References when you're ready.</p>
            ) : (
              <>
                {fixed.length > 0 && (
                  <div className="group">
                    <h3>Scheduled times</h3>
                    {fixed.map((a) => (
                      <ActivityCard key={a.id} a={a} highlight={hl(a.id)} actions={actions} />
                    ))}
                  </div>
                )}
                {flexible.length > 0 && (
                  <div className="group">
                    <h3>Anytime today</h3>
                    {flexible.map((a) => (
                      <ActivityCard key={a.id} a={a} highlight={hl(a.id)} actions={actions} />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
