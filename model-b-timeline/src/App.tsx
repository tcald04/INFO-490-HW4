import { useEffect, useRef, useState } from "react";
import {
  type Activity,
  type Reference,
  type Trip,
  KIND_ICON,
  activitiesOn,
  dayLabel,
  isFlexible,
  timeLabel,
} from "./model";
import { seedTrip } from "./seed";

type View = "list" | "calendar";

interface Highlight {
  id: string;
  label: string;
}

interface Toast {
  key: number;
  message: string;
  showDay?: string;
  action?: "undo" | "redo";
}

// One step of history: the trip before and after the most recent itinerary change.
interface HistoryEntry {
  before: Trip;
  after: Trip;
  label: string;
  activityId: string;
  dateBefore: string;
  dateAfter: string;
  undone: boolean;
}

let nextId = 100;

export default function App() {
  const [trip, setTrip] = useState<Trip>(seedTrip);
  const [view, setView] = useState<View>("list");
  const [selectedDay, setSelectedDay] = useState(seedTrip.days[0]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [history, setHistory] = useState<HistoryEntry | null>(null);
  // Updated synchronously, so it catches repeat clicks that state would miss.
  const scheduledRefIds = useRef(new Set<string>());

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!highlight) return;
    const t = setTimeout(() => setHighlight(null), 3000);
    return () => clearTimeout(t);
  }, [highlight]);

  function confirm(
    message: string,
    activityId?: string,
    showDay?: string,
    label = "✓ Updated",
    action: Toast["action"] = "undo",
  ) {
    setToast({ key: Date.now(), message, showDay, action });
    if (activityId) setHighlight({ id: activityId, label });
  }

  // Every itinerary change goes through here so the most recent one can be undone.
  function commit(after: Trip, entry: Omit<HistoryEntry, "before" | "after" | "undone">) {
    setHistory({ ...entry, before: trip, after, undone: false });
    setTrip(after);
  }

  // Undo/Redo swap whole trips, so rebuild the duplicate guard from what's now scheduled.
  function restore(next: Trip) {
    scheduledRefIds.current = new Set(next.activities.flatMap((a) => (a.refId ? [a.refId] : [])));
    setTrip(next);
  }

  function undo() {
    if (!history || history.undone) return;
    restore(history.before);
    setHistory({ ...history, undone: true });
    setSelectedDay(history.dateBefore);
    confirm(`Undid: ${history.label}`, history.activityId, undefined, "↶ Restored", "redo");
  }

  function redo() {
    if (!history || !history.undone) return;
    restore(history.after);
    setHistory({ ...history, undone: false });
    setSelectedDay(history.dateAfter);
    confirm(`Redid: ${history.label}`, history.activityId, undefined, "↷ Redone");
  }

  function scheduleReference(ref: Reference, date: string, time: string | null) {
    // Already scheduled (e.g. a repeated click before re-render) — never create a duplicate.
    if (scheduledRefIds.current.has(ref.id)) return;
    scheduledRefIds.current.add(ref.id);
    const activity: Activity = {
      id: `a${nextId++}`,
      title: ref.title,
      kind: ref.kind,
      detail: ref.detail,
      date,
      time,
      refId: ref.id,
    };
    commit(
      {
        ...trip,
        activities: [...trip.activities, activity],
        unscheduled: trip.unscheduled.filter((r) => r.id !== ref.id),
      },
      { label: `Schedule “${ref.title}”`, activityId: activity.id, dateBefore: date, dateAfter: date },
    );
    // Jump the itinerary to the destination day so the new card itself confirms the change.
    setSelectedDay(date);
    const how = time ? `at ${timeLabel(time)}` : "as flexible (no set time)";
    confirm(`Added “${ref.title}” to ${dayLabel(date)} ${how}`, activity.id, undefined, "✓ Just added");
  }

  function updateActivity(a: Activity, patch: Partial<Activity>, label: string) {
    commit(
      { ...trip, activities: trip.activities.map((x) => (x.id === a.id ? { ...x, ...patch } : x)) },
      { label, activityId: a.id, dateBefore: a.date, dateAfter: patch.date ?? a.date },
    );
  }

  function moveActivity(a: Activity, date: string) {
    if (date === a.date) return;
    updateActivity(a, { date }, `Move “${a.title}” to ${dayLabel(date)}`);
    confirm(`Moved “${a.title}” from ${dayLabel(a.date)} to ${dayLabel(date)}`, a.id, date, "✓ Moved here");
  }

  function setActivityTime(a: Activity, time: string | null) {
    updateActivity(a, { time }, time ? `Fix “${a.title}” at ${timeLabel(time)}` : `Make “${a.title}” flexible`);
    confirm(
      time
        ? `“${a.title}” is now fixed at ${timeLabel(time)}`
        : `“${a.title}” is now flexible — anytime on ${dayLabel(a.date)}`,
      a.id,
    );
  }

  // Removes the activity from its day; its reference goes back to Saved, ready to schedule again.
  function unschedule(a: Activity) {
    const ref: Reference = { id: a.refId ?? `r-${a.id}`, title: a.title, kind: a.kind, detail: a.detail };
    scheduledRefIds.current.delete(ref.id);
    commit(
      {
        ...trip,
        activities: trip.activities.filter((x) => x.id !== a.id),
        unscheduled: [ref, ...trip.unscheduled],
      },
      { label: `Unschedule “${a.title}”`, activityId: a.id, dateBefore: a.date, dateAfter: a.date },
    );
    confirm(`Unscheduled “${a.title}” from ${dayLabel(a.date)} — it's back in Saved`);
  }

  const actions: CardActions = { days: trip.days, moveActivity, setActivityTime, unschedule };
  const canUndo = !!history && !history.undone;
  const canRedo = !!history && history.undone;
  const dayCounts = Object.fromEntries(
    trip.days.map((d) => [d, trip.activities.filter((a) => a.date === d).length]),
  );

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>{trip.name} itinerary</h1>
          <p className="sub">
            {dayLabel(trip.days[0])} – {dayLabel(trip.days[trip.days.length - 1])} · {trip.days.length} days
          </p>
        </div>
        <div className="history-controls">
          <button
            className="ghost"
            onClick={undo}
            disabled={!canUndo}
            title={canUndo ? `Undo: ${history!.label}` : "Nothing to undo"}
          >
            ↶ Undo
          </button>
          <button
            className="ghost"
            onClick={redo}
            disabled={!canRedo}
            title={canRedo ? `Redo: ${history!.label}` : "Nothing to redo"}
          >
            ↷ Redo
          </button>
        </div>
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
      </header>

      <nav className="day-tabs" aria-label="Trip days">
        {trip.days.map((d, i) => {
          const count = dayCounts[d];
          return (
            <button key={d} className={d === selectedDay ? "on" : ""} onClick={() => setSelectedDay(d)}>
              <span className="day-num">Day {i + 1}</span>
              <span>{dayLabel(d)}</span>
              <span className="day-count">{count === 0 ? "open" : `${count} planned`}</span>
            </button>
          );
        })}
      </nav>

      <div className="layout">
        <main className="workspace">
          {view === "list" ? (
            <DailyList trip={trip} selectedDay={selectedDay} highlight={highlight} actions={actions} />
          ) : (
            <HourlyCalendar trip={trip} day={selectedDay} highlight={highlight} actions={actions} />
          )}
        </main>
        <SavedPanel
          refs={trip.unscheduled}
          days={trip.days}
          dayCounts={dayCounts}
          defaultDay={selectedDay}
          onSchedule={scheduleReference}
        />
      </div>

      {toast && (
        <div className="toast" key={toast.key} role="status">
          <span>✓ {toast.message}</span>
          {toast.showDay && toast.showDay !== selectedDay && (
            <button
              onClick={() => {
                setSelectedDay(toast.showDay!);
                setToast(null);
              }}
            >
              Go to {dayLabel(toast.showDay)}
            </button>
          )}
          {toast.action === "undo" && canUndo && <button onClick={undo}>↶ Undo</button>}
          {toast.action === "redo" && canRedo && <button onClick={redo}>↷ Redo</button>}
          <button className="toast-x" aria-label="Dismiss" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- Daily List ---------- */

function DailyList({
  trip,
  selectedDay,
  highlight,
  actions,
}: {
  trip: Trip;
  selectedDay: string;
  highlight: Highlight | null;
  actions: CardActions;
}) {
  const refs = useRef<Record<string, HTMLElement | null>>({});
  // "nearest" keeps the header in view when the selected day is already on screen.
  useEffect(() => {
    refs.current[selectedDay]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedDay]);

  return (
    <div className="daily-list">
      {trip.days.map((d, i) => {
        const { fixed, flexible } = activitiesOn(trip, d);
        const empty = fixed.length + flexible.length === 0;
        return (
          <section key={d} ref={(el) => (refs.current[d] = el)} className={`day ${d === selectedDay ? "selected" : ""}`}>
            <h2>
              <span className="day-num">Day {i + 1}</span> {dayLabel(d)}
            </h2>
            {empty ? (
              <p className="open-day">☀ Open day — nothing planned yet. Add something from Saved when you're ready.</p>
            ) : (
              <>
                {fixed.length > 0 && (
                  <div className="group">
                    <h3>Scheduled times</h3>
                    {fixed.map((a) => (
                      <ActivityCard key={a.id} a={a} highlight={highlight?.id === a.id ? highlight.label : null} actions={actions} />
                    ))}
                  </div>
                )}
                {flexible.length > 0 && (
                  <div className="group">
                    <h3>Anytime today</h3>
                    {flexible.map((a) => (
                      <ActivityCard key={a.id} a={a} highlight={highlight?.id === a.id ? highlight.label : null} actions={actions} />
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

/* ---------- Hourly Calendar ---------- */

const HOURS = Array.from({ length: 16 }, (_, i) => i + 8); // 8:00 – 23:00

function HourlyCalendar({
  trip,
  day,
  highlight,
  actions,
}: {
  trip: Trip;
  day: string;
  highlight: Highlight | null;
  actions: CardActions;
}) {
  const { fixed, flexible } = activitiesOn(trip, day);
  const index = trip.days.indexOf(day);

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
          flexible.map((a) => <ActivityCard key={a.id} a={a} highlight={highlight?.id === a.id ? highlight.label : null} actions={actions} />)
        )}
      </section>

      <div className="grid">
        {HOURS.map((h) => {
          const inHour = fixed.filter((a) => Number(a.time!.slice(0, 2)) === h);
          return (
            <div className="hour" key={h}>
              <div className="hour-label">{timeLabel(`${String(h).padStart(2, "0")}:00`)}</div>
              <div className="hour-slot">
                {inHour.map((a) => (
                  <ActivityCard key={a.id} a={a} highlight={highlight?.id === a.id ? highlight.label : null} actions={actions} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {fixed.length === 0 && <p className="muted center">No fixed-time plans on this day.</p>}
    </div>
  );
}

/* ---------- Activity card (shared by both views) ---------- */

interface CardActions {
  days: string[];
  moveActivity: (a: Activity, date: string) => void;
  setActivityTime: (a: Activity, time: string | null) => void;
  unschedule: (a: Activity) => void;
}

function ActivityCard({ a, highlight, actions }: { a: Activity; highlight: string | null; actions: CardActions }) {
  const [open, setOpen] = useState(false);
  const [draftTime, setDraftTime] = useState(a.time ?? "12:00");
  const [pickingTime, setPickingTime] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const flex = isFlexible(a);

  // Bring a just-changed card into view. Deferred a frame so it wins over the Daily List's day scroll.
  useEffect(() => {
    if (!highlight) return;
    const frame = requestAnimationFrame(() =>
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [highlight]);

  return (
    <article ref={cardRef} className={`card ${flex ? "flexible" : "fixed"} ${highlight ? "flash" : ""}`}>
      <div className="card-main">
        <span className={`when ${flex ? "flex" : ""}`}>{flex ? "Flexible" : timeLabel(a.time!)}</span>
        <div className="card-text">
          <strong>
            {KIND_ICON[a.kind]} {a.title}
          </strong>
          <span className="detail">{a.detail}</span>
        </div>
        {highlight && (
          <span className="just-changed" role="status">
            {highlight}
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
              <input type="time" value={draftTime} onChange={(e) => setDraftTime(e.target.value)} />
              <button
                onClick={() => {
                  actions.setActivityTime(a, draftTime);
                  setPickingTime(false);
                }}
                disabled={draftTime === a.time}
              >
                Set time
              </button>
            </span>
          )}

          <button className="link" onClick={() => actions.unschedule(a)}>
            Unschedule
          </button>
        </div>
      )}
    </article>
  );
}

/* ---------- Saved references panel ---------- */

function SavedPanel({
  refs,
  days,
  dayCounts,
  defaultDay,
  onSchedule,
}: {
  refs: Reference[];
  days: string[];
  dayCounts: Record<string, number>;
  defaultDay: string;
  onSchedule: (r: Reference, date: string, time: string | null) => void;
}) {
  const [addingId, setAddingId] = useState<string | null>(null);

  return (
    <aside className="saved">
      <h2>Saved · not scheduled</h2>
      <p className="muted">Ideas you've collected. Add them to a day when you're ready.</p>
      {refs.length === 0 && <p className="muted">Everything's on the itinerary.</p>}
      {refs.map((r) => (
        <div className="ref" key={r.id}>
          <strong>
            {KIND_ICON[r.kind]} {r.title}
          </strong>
          <span className="detail">{r.detail}</span>
          {addingId === r.id ? (
            <AddForm
              refId={r.id}
              title={r.title}
              days={days}
              dayCounts={dayCounts}
              defaultDay={defaultDay}
              onCancel={() => setAddingId(null)}
              onAdd={(date, time) => {
                setAddingId(null);
                onSchedule(r, date, time);
              }}
            />
          ) : (
            <button className="add" onClick={() => setAddingId(r.id)}>
              + Add to itinerary
            </button>
          )}
        </div>
      ))}
    </aside>
  );
}

function AddForm({
  refId,
  title,
  days,
  dayCounts,
  defaultDay,
  onAdd,
  onCancel,
}: {
  refId: string;
  title: string;
  days: string[];
  dayCounts: Record<string, number>;
  defaultDay: string;
  onAdd: (date: string, time: string | null) => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(defaultDay);
  const [fixed, setFixed] = useState(false);
  const [time, setTime] = useState("19:00");
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move keyboard focus into the panel when it opens.
  useEffect(() => {
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  return (
    <div
      className="add-form"
      role="group"
      aria-labelledby={`schedule-${refId}`}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <h3 id={`schedule-${refId}`} ref={headingRef} tabIndex={-1}>
        Schedule {title}
      </h3>
      {/* Native radios: all days visible at once, arrow keys move between them. */}
      <fieldset className="day-choice">
        <legend>Which day?</legend>
        {days.map((d) => {
          const count = dayCounts[d] ?? 0;
          return (
            <label key={d} className={d === date ? "on" : ""}>
              <input
                type="radio"
                name={`day-${refId}`}
                value={d}
                checked={d === date}
                onChange={() => setDate(d)}
              />
              <span className="day-choice-name">{dayLabel(d)}</span>
              <span className="day-choice-count">{count === 0 ? "open" : `${count} planned`}</span>
            </label>
          );
        })}
      </fieldset>
      <div className="seg" role="group" aria-label="Timing">
        <button className={!fixed ? "on" : ""} onClick={() => setFixed(false)}>
          Flexible
        </button>
        <button className={fixed ? "on" : ""} onClick={() => setFixed(true)}>
          Fixed time
        </button>
      </div>
      {fixed ? (
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" />
      ) : (
        <span className="hint">No time needed — it'll go under “Anytime today”.</span>
      )}
      <div className="form-actions">
        <button className="primary" onClick={() => onAdd(date, fixed ? time : null)}>
          Add to {dayLabel(date)}
        </button>
        <button className="ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
