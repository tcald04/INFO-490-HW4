import { useEffect, useRef, useState } from "react";
import { TimeRange, validRange } from "../../components/TimeRange";
import { activityView, groupName, isFlexible, overlapsOf, whenLabel } from "../../data/selectors";
import { type Highlight, useStore } from "../../data/StoreProvider";
import { type Activity, KIND_ICON, type Timing, type Trip } from "../../data/types";
import { addMinutes, DEFAULT_DURATION, dayLabel } from "../../lib/dates";
import { navigate } from "../../lib/route";

export interface CardActions {
  trip: Trip;
  days: string[];
  moveActivity: (a: Activity, date: string) => void;
  setActivityTiming: (a: Activity, timing: Timing) => void;
  unschedule: (a: Activity) => void;
}

// Model B's activity card for the Daily List. A linked activity reads its reference live.
export function ActivityCard({ a, highlight, actions }: { a: Activity; highlight: Highlight | null; actions: CardActions }) {
  const [open, setOpen] = useState(false);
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
    <article ref={cardRef} id={`act-${a.id}`} className={`card ${flex ? "flexible" : "fixed"} ${highlight ? "flash" : ""}`}>
      <div className="card-main">
        <span className={`when ${flex ? "flex" : ""}`}>{whenLabel(a)}</span>
        <div className="card-text">
          <strong>
            {KIND_ICON[view.kind]} {view.title}
          </strong>
          {view.detail && <span className="detail">{view.detail}</span>}
          <OverlapNote trip={actions.trip} a={a} />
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
      {open && <ActivityEditor a={a} actions={actions} />}
    </article>
  );
}

// Small amber note: noticeable for an accidental clash, easy to ignore for an intended one.
// Clicking a title highlights that activity.
export function OverlapNote({ trip, a }: { trip: Trip; a: Activity }) {
  const store = useStore();
  const others = overlapsOf(trip, a);
  if (!others.length) return null;
  return (
    <span className="overlap-note">
      <span aria-hidden>⚠</span> Overlaps{" "}
      {others.map((o, i) => (
        <span key={o.id}>
          {i > 0 && ", "}
          <button
            className="overlap-link"
            onClick={(e) => {
              e.stopPropagation();
              store.flash({ activityId: o.id, label: "Overlaps" });
            }}
          >
            {activityView(trip, o).title} ({whenLabel(o)})
          </button>
        </span>
      ))}
    </span>
  );
}

// The edit controls (Model B's card menu), shared by Daily List cards and the calendar pop-up.
export function ActivityEditor({ a, actions }: { a: Activity; actions: CardActions }) {
  const store = useStore();
  const flex = isFlexible(a);
  const [pickingTime, setPickingTime] = useState(false);
  const [start, setStart] = useState(a.time ?? "12:00");
  const [end, setEnd] = useState(a.endTime ?? addMinutes(a.time ?? "12:00", DEFAULT_DURATION));
  const view = activityView(actions.trip, a);
  const unchanged = start === a.time && end === a.endTime;

  return (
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
            if (!flex) actions.setActivityTiming(a, null);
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
          <TimeRange
            start={start}
            end={end}
            onChange={(s, e) => {
              setStart(s);
              setEnd(e);
            }}
          />
          <button
            onClick={() => {
              actions.setActivityTiming(a, { start, end });
              setPickingTime(false);
            }}
            disabled={!validRange(start, end) || unchanged}
          >
            Set time
          </button>
        </span>
      )}

      <button
        className="link"
        onClick={() => {
          store.flash({ refId: view.reference.id, label: "Here it is" });
          navigate({ page: "references", tripId: actions.trip.id });
        }}
      >
        📁 In {groupName(actions.trip, view.reference.groupId)} — show
      </button>
      <button className="link unschedule-link" onClick={() => actions.unschedule(a)}>
        Unschedule
      </button>
    </div>
  );
}
