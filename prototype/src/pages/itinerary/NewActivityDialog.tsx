import { useState } from "react";
import { Dialog } from "../../components/Dialog";
import { SchedulePanel } from "../../components/SchedulePanel";
import { inferKind, type ReferenceInput } from "../../data/operations";
import { clashTitles, dayCounts, overlapCounts, tripDays } from "../../data/selectors";
import { KIND_ICON, KIND_LABEL, KINDS, type RefKind, type Timing, type Trip, UNSORTED_ID } from "../../data/types";
import { addMinutes, DEFAULT_DURATION, dayLabel } from "../../lib/dates";

export interface NewActivityPreset {
  date: string;
  start: string | null; // set when opened from empty space in the Hourly Calendar
}

// Creates a reference and schedules it in one step. Only the title and day are needed;
// type, group, and URL sit behind "More details" (group defaults to Unsorted).
export function NewActivityDialog({
  trip,
  preset,
  onCreate,
  onClose,
}: {
  trip: Trip;
  preset: NewActivityPreset;
  onCreate: (input: ReferenceInput, date: string, timing: Timing) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [more, setMore] = useState(false);
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<RefKind | null>(null); // null = guess from the URL
  const [groupId, setGroupId] = useState(UNSORTED_ID);
  const shownKind = kind ?? inferKind(url.trim() || undefined);

  return (
    <Dialog title="New activity" onClose={onClose} wide>
      <h2>New activity</h2>
      <div className="stack-form">
        <label>
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Dinner at Septime"
            autoFocus
          />
        </label>
        <label>
          Description <span className="optional">(optional)</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notes, address, booking details…"
          />
        </label>
        <button type="button" className="link more-toggle" aria-expanded={more} onClick={() => setMore((m) => !m)}>
          {more ? "▾ Fewer details" : "▸ More details"} <span className="muted-inline">type, group, link</span>
        </button>
        {more && (
          <>
            <div className="form-row">
              <label>
                Type
                <select value={shownKind} onChange={(e) => setKind(e.target.value as RefKind)}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {KIND_ICON[k]} {KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Group
                <select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                  {trip.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              URL
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
            </label>
          </>
        )}
      </div>

      <SchedulePanel
        id="new-activity"
        heading="When?"
        days={tripDays(trip)}
        dayCounts={dayCounts(trip)}
        defaultDay={preset.date}
        initialTiming={preset.start ? { start: preset.start, end: addMinutes(preset.start, DEFAULT_DURATION) } : null}
        dayOverlaps={overlapCounts(trip)}
        overlapsFor={clashTitles(trip)}
        takeFocus={false}
        canSubmit={!!title.trim()}
        submitLabel={(d) => `Add to ${dayLabel(d)}`}
        onCancel={onClose}
        onSubmit={(date, timing) => {
          const u = url.trim() || undefined;
          onCreate({ title: title.trim(), description: description.trim(), url: u, kind: shownKind, groupId }, date, timing);
          onClose();
        }}
      >
        <p className="hint muted-hint">It's also saved as a reference, so you'll find it on the References page.</p>
      </SchedulePanel>
    </Dialog>
  );
}
