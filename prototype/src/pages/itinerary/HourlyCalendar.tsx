import { useEffect, useRef, useState } from "react";
import { activitiesOn, activityView, overlapping, whenLabel } from "../../data/selectors";
import type { Highlight } from "../../data/StoreProvider";
import { type Activity, KIND_ICON, type Trip } from "../../data/types";
import { dayLabel, fromMinutes, rangeLabel, timeLabel, toMinutes } from "../../lib/dates";
import { layoutColumns, type Placement } from "../../lib/layout";
import { ActivityCard, ActivityEditor, type CardActions, OverlapNote } from "./ActivityCard";

const PX_PER_MIN = 0.9; // 54px per hour
const SLOT = 30; // clicking empty space snaps to half hours
const MIN_BLOCK = 24; // px, so short activities stay readable
const DRAG_SNAP = 15; // dragging a block moves its start in 15-minute steps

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
  onNewActivity: (start: string) => void;
}) {
  const { fixed, flexible } = activitiesOn(trip, day);
  const index = days.indexOf(day);
  const [openId, setOpenId] = useState<string | null>(null);
  const hl = (id: string) => (highlight?.activityId === id ? highlight : null);
  // 8:00 – midnight, extended earlier if something starts before 8 so it never disappears.
  const firstHour = Math.min(8, ...fixed.map((a) => Math.floor(toMinutes(a.time!) / 60)));
  const dayStart = firstHour * 60;
  const dayEnd = 24 * 60;
  const y = (mins: number) => (mins - dayStart) * PX_PER_MIN;
  const placements = layoutColumns(fixed.map((a) => ({ id: a.id, start: toMinutes(a.time!), end: toMinutes(a.endTime!) })));
  const open = fixed.find((a) => a.id === openId);

  useEffect(() => setOpenId(null), [day]);

  const hours = Array.from({ length: 24 - firstHour }, (_, i) => i + firstHour);
  const slots = Array.from({ length: (dayEnd - dayStart) / SLOT }, (_, i) => dayStart + i * SLOT);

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

      <div className="timegrid" style={{ height: y(dayEnd) }}>
        <div className="time-labels" aria-hidden>
          {hours.map((h) => (
            <span key={h} style={{ top: y(h * 60) }}>
              {timeLabel(fromMinutes(h * 60))}
            </span>
          ))}
        </div>
        <div className="time-area">
          {hours.map((h) => (
            <div key={h} className="hour-line" style={{ top: y(h * 60) }} />
          ))}
          {/* Empty space: half-hour targets under the blocks open "New activity" at that time. */}
          {slots.map((m) => (
            <button
              key={m}
              className="slot"
              style={{ top: y(m), height: SLOT * PX_PER_MIN }}
              onClick={() => onNewActivity(fromMinutes(m))}
              aria-label={`Add an activity at ${timeLabel(fromMinutes(m))}`}
            >
              <span>+ {timeLabel(fromMinutes(m))}</span>
            </button>
          ))}
          {fixed.map((a) => (
            <Block
              key={a.id}
              trip={trip}
              a={a}
              top={y(toMinutes(a.time!))}
              height={Math.max(MIN_BLOCK, (toMinutes(a.endTime!) - toMinutes(a.time!)) * PX_PER_MIN)}
              place={placements.get(a.id)!}
              highlight={hl(a.id)}
              open={openId === a.id}
              onOpen={() => setOpenId(openId === a.id ? null : a.id)}
              minStart={dayStart}
              onDragStart={() => setOpenId(null)}
              onRetime={(timing) => actions.setActivityTiming(a, timing)}
            />
          ))}
          {open && (
            <Popover
              a={open}
              actions={actions}
              top={y(toMinutes(open.time!))}
              height={Math.max(MIN_BLOCK, (toMinutes(open.endTime!) - toMinutes(open.time!)) * PX_PER_MIN)}
              place={placements.get(open.id)!}
              onClose={() => setOpenId(null)}
            />
          )}
        </div>
      </div>
      {fixed.length === 0 && <p className="muted center">No fixed-time plans on this day. Click a time to add one.</p>}
    </div>
  );
}

function Block({
  trip,
  a,
  top,
  height,
  place,
  highlight,
  open,
  onOpen,
  minStart,
  onDragStart,
  onRetime,
}: {
  trip: Trip;
  a: Activity;
  top: number;
  height: number;
  place: Placement;
  highlight: Highlight | null;
  open: boolean;
  onOpen: () => void;
  minStart: number; // earliest start the grid shows, in minutes
  onDragStart: () => void;
  onRetime: (timing: { start: string; end: string }) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [dragDy, setDragDy] = useState<number | null>(null);
  const view = activityView(trip, a);
  const start = toMinutes(a.time!);
  const duration = toMinutes(a.endTime!) - start;

  // While dragging: snap to 15 minutes, keep the duration, and stay within the day.
  const shift = dragDy === null ? 0 : Math.round(dragDy / PX_PER_MIN / DRAG_SNAP) * DRAG_SNAP;
  const newStart = Math.min(Math.max(start + shift, minStart), 23 * 60 + 59 - duration);
  const preview = { start: fromMinutes(newStart), end: fromMinutes(newStart + duration) };
  const dragging = dragDy !== null;
  const clash = overlapping(trip, a.date, dragging ? preview : { start: a.time!, end: a.endTime! }, a.id).length > 0;

  // Bring a just-changed block into view, unless it's already on screen.
  useEffect(() => {
    if (!highlight) return;
    const frame = requestAnimationFrame(() => {
      const r = ref.current?.getBoundingClientRect();
      if (r && (r.top < 0 || r.bottom > window.innerHeight)) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [highlight]);

  const endDrag = () => {
    drag.current = null;
    setDragDy(null);
  };

  return (
    <button
      ref={ref}
      id={`act-${a.id}`}
      className={`block ${clash ? "clash" : ""} ${highlight ? "flash" : ""} ${open ? "open" : ""} ${dragging ? "dragging" : ""} ${height < 40 ? "short" : ""}`}
      style={{
        top: top + (newStart - start) * PX_PER_MIN,
        height,
        left: `calc(${(place.col / place.cols) * 100}% + 2px)`,
        width: `calc(${(place.span / place.cols) * 100}% - 4px)`,
      }}
      aria-expanded={open}
      aria-label={`${view.title}, ${whenLabel(a)}${clash ? ", overlaps another activity" : ""}. Drag to change the start time.`}
      // Mouse and pen drag; on touch screens the page keeps scrolling and the pop-up edits the time.
      onPointerDown={(e) => {
        if (e.button !== 0 || e.pointerType === "touch") return;
        drag.current = { y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.abs(dy) < 4) return;
        if (!d.moved) onDragStart();
        d.moved = true;
        setDragDy(dy);
      }}
      onPointerUp={() => {
        const d = drag.current;
        if (d?.moved) {
          suppressClick.current = true;
          if (newStart !== start) onRetime(preview);
        }
        endDrag();
      }}
      onPointerCancel={endDrag}
      onKeyDown={(e) => {
        if (dragging && e.key === "Escape") {
          suppressClick.current = true;
          endDrag();
        }
      }}
      onClick={() => {
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        onOpen();
      }}
    >
      <span className="block-time">
        {clash && <span aria-hidden>⚠ </span>}
        {dragging ? rangeLabel(preview.start, preview.end) : whenLabel(a)}
      </span>
      <span className="block-title">
        {KIND_ICON[view.kind]} {view.title}
      </span>
      {highlight && !dragging && <span className="just-changed block-badge">{highlight.label}</span>}
    </button>
  );
}

// Pop-up beside the block with Model B's edit controls.
function Popover({
  a,
  actions,
  top,
  height,
  place,
  onClose,
}: {
  a: Activity;
  actions: CardActions;
  top: number;
  height: number;
  place: Placement;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const view = activityView(actions.trip, a);
  const leftEdge = place.col / place.cols;
  const rightEdge = (place.col + place.span) / place.cols;
  // Beside the block when there's room on one side, otherwise just below it.
  const style =
    rightEdge <= 0.5
      ? { top, left: `calc(${rightEdge * 100}% + 8px)` }
      : leftEdge >= 0.5
        ? { top, right: `calc(${(1 - leftEdge) * 100}% + 8px)` }
        : { top: top + height + 6, left: `calc(${leftEdge * 100}% + 8px)` };

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [a.id]);

  // Clicking anywhere outside closes it (its own block toggles it instead).
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!ref.current?.contains(target) && !target.closest(`#act-${a.id}`)) closeRef.current();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [a.id]);

  return (
    <div
      ref={ref}
      className="popover"
      style={style}
      role="dialog"
      aria-label={view.title}
      tabIndex={-1}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="popover-head">
        <div>
          <strong>
            {KIND_ICON[view.kind]} {view.title}
          </strong>
          <span className="detail">{whenLabel(a)}</span>
        </div>
        <button className="icon-btn" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      {view.detail && <p className="detail popover-detail">{view.detail}</p>}
      <OverlapNote trip={actions.trip} a={a} />
      <ActivityEditor key={`${a.time}-${a.endTime}`} a={a} actions={actions} />
    </div>
  );
}
