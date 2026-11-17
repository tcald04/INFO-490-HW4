import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TripCalendar } from "../../components/TripCalendar";
import { dayLabel } from "../../lib/dates";
import { useStickyHeight } from "../../lib/sticky";

// Sticky day navigation: one row of day tabs that scrolls sideways (with arrow buttons)
// instead of wrapping, so long trips don't push the itinerary down the page.
export function DayStrip({
  days,
  selectedDay,
  counts,
  overlaps,
  onSelect,
}: {
  days: string[];
  selectedDay: string;
  counts: Record<string, number>;
  overlaps: Record<string, number>;
  onSelect: (date: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [edges, setEdges] = useState({ start: true, end: true });
  useStickyHeight(wrapRef, "--strip-h");

  const updateEdges = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  };

  useLayoutEffect(updateEdges, [days.length]);
  useEffect(() => {
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, []);

  // Keep the selected day visible (e.g. after scheduling jumps to another day).
  // Scrolls only the strip, never the page.
  useEffect(() => {
    const el = scrollerRef.current;
    const tab = tabRefs.current[selectedDay];
    if (!el || !tab) return;
    const left = tab.offsetLeft - el.offsetLeft;
    if (left < el.scrollLeft) el.scrollTo({ left: left - 8, behavior: "smooth" });
    else if (left + tab.offsetWidth > el.scrollLeft + el.clientWidth)
      el.scrollTo({ left: left + tab.offsetWidth - el.clientWidth + 8, behavior: "smooth" });
  }, [selectedDay]);

  const page = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const step = (dir: 1 | -1) => {
    const next = days[days.indexOf(selectedDay) + dir];
    if (!next) return;
    onSelect(next);
    tabRefs.current[next]?.focus({ preventScroll: true });
  };

  const scrollable = !(edges.start && edges.end);

  return (
    <div ref={wrapRef} className="day-strip">
      {scrollable && (
        <button className="strip-arrow" onClick={() => page(-1)} disabled={edges.start} aria-label="Earlier days">
          ‹
        </button>
      )}
      <div
        ref={scrollerRef}
        className={`day-tabs ${edges.start ? "" : "fade-start"} ${edges.end ? "" : "fade-end"}`}
        role="tablist"
        aria-label="Trip days"
        onScroll={updateEdges}
      >
        {days.map((d, i) => {
          const count = counts[d];
          const on = d === selectedDay;
          return (
            <button
              key={d}
              ref={(el) => (tabRefs.current[d] = el)}
              role="tab"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              className={on ? "on" : ""}
              onClick={() => onSelect(d)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") step(1);
                if (e.key === "ArrowLeft") step(-1);
              }}
            >
              <span className="day-num">Day {i + 1}</span>
              <span>{dayLabel(d)}</span>
              <span className="day-count">
                {count === 0 ? "open" : `${count} planned`}
                {overlaps[d] > 0 && <span className="day-overlap"> · ⚠ {overlaps[d]}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {scrollable && (
        <button className="strip-arrow" onClick={() => page(1)} disabled={edges.end} aria-label="Later days">
          ›
        </button>
      )}
      <JumpToDay days={days} selectedDay={selectedDay} counts={counts} overlaps={overlaps} onSelect={onSelect} />
    </div>
  );
}

// 📅 button that opens the trip calendar for jumping straight to a day.
function JumpToDay({
  days,
  selectedDay,
  counts,
  overlaps,
  onSelect,
}: {
  days: string[];
  selectedDay: string;
  counts: Record<string, number>;
  overlaps: Record<string, number>;
  onSelect: (date: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <div ref={ref} className="jump-to-day">
      <button
        ref={buttonRef}
        className="strip-arrow jump-btn"
        aria-label="Jump to a day"
        title="Jump to a day"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        📅
      </button>
      {open && (
        <div
          className="jump-popover"
          role="dialog"
          aria-label="Jump to a day"
          // Arrow keys move through days live; a click, Enter, or Escape closes it.
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Enter") {
              e.preventDefault();
              close();
            }
          }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("button.trip-cal-cell")) close();
          }}
        >
          <TripCalendar
            id="jump"
            days={days}
            value={selectedDay}
            counts={counts}
            overlaps={overlaps}
            autoFocus
            onChange={(d) => onSelect(d)}
          />
          <p className="jump-hint">Click a day to go there · arrow keys to browse</p>
        </div>
      )}
    </div>
  );
}
