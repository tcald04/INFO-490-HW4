import { useEffect, useRef, useState } from "react";
import { activityView, groupName, isFlexible } from "../../data/selectors";
import { type Highlight, useStore } from "../../data/StoreProvider";
import { type Activity, KIND_ICON, type Trip } from "../../data/types";
import { dayLabel, timeLabel } from "../../lib/dates";
import { navigate } from "../../lib/route";

export interface CardActions {
  trip: Trip;
  days: string[];
  moveActivity: (a: Activity, date: string) => void;
  setActivityTime: (a: Activity, time: string | null) => void;
  unschedule: (a: Activity) => void;
}

// Model B's activity card, shared by both views. A linked activity reads its reference live.
export function ActivityCard({ a, highlight, actions }: { a: Activity; highlight: Highlight | null; actions: CardActions }) {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const [draftTime, setDraftTime] = useState(a.time ?? "12:00");
  const [pickingTime, setPickingTime] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const flex = isFlexible(a);
  const view = activityView(actions.trip, a);

  // Bring a just-changed card into view. Deferred a frame so it wins over the Daily List's day scroll.
  useEffect(() => {
    if (!highlight) return;
    const frame = requestAnimationFrame(() => cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, [highlight]);

  return (
    <article ref={cardRef} className={`card ${flex ? "flexible" : "fixed"} ${highlight ? "flash" : ""}`}>
      <div className="card-main">
        <span className={`when ${flex ? "flex" : ""}`}>{flex ? "Flexible" : timeLabel(a.time!)}</span>
        <div className="card-text">
          <strong>
            {KIND_ICON[view.kind]} {view.title}
          </strong>
          {view.detail && <span className="detail">{view.detail}</span>}
        </div>
        {highlight && (
          <span className="just-changed" role="status">
            {highlight.label}
          </span>
        )}
        <button className="ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Done" : "Edit ▾"}
        </button>
      </div>

      {open && (
        <div className="card-menu">
          <label>
            Move to
            <select value={a.date} onChange={(e) => actions.moveActivity(a, e.target.value)}>
              {actions.days.map((d) => (
                <option key={d} value={d}>
                  {dayLabel(d)}
                </option>
              ))}
            </select>
          </label>

          <div className="seg" role="group" aria-label="Timing">
            <button
              className={flex && !pickingTime ? "on" : ""}
              onClick={() => {
                setPickingTime(false);
                if (!flex) actions.setActivityTime(a, null);
              }}
            >
              Flexible
            </button>
            <button className={!flex || pickingTime ? "on" : ""} onClick={() => setPickingTime(true)}>
              Fixed time
            </button>
          </div>
          {(pickingTime || !flex) && (
            <span className="time-pick">
              <input type="time" value={draftTime} onChange={(e) => setDraftTime(e.target.value)} aria-label="Time" />
              <button
                onClick={() => {
                  actions.setActivityTime(a, draftTime);
                  setPickingTime(false);
                }}
                disabled={!draftTime || draftTime === a.time}
              >
                Set time
              </button>
            </span>
          )}

          {view.reference && (
            <button
              className="link"
              onClick={() => {
                store.flash({ refId: view.reference!.id, label: "Here it is" });
                navigate({ page: "references", tripId: actions.trip.id });
              }}
            >
              📁 In {groupName(actions.trip, view.reference.groupId)} — show
            </button>
          )}
          <button className="link unschedule-link" onClick={() => actions.unschedule(a)}>
            Unschedule
          </button>
        </div>
      )}
    </article>
  );
}
