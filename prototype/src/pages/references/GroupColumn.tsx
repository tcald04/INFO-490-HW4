import { useEffect, useRef, useState } from "react";
import { activityFor, groupName, matchesFilter, refsInGroup, type ScheduleFilter, whenLabel } from "../../data/selectors";
import { useStore } from "../../data/StoreProvider";
import { type Activity, type Group, KIND_ICON, type Reference, type Trip, UNSORTED_ID } from "../../data/types";
import { dayLabel } from "../../lib/dates";
import { navigate } from "../../lib/route";

const DRAG_KEY = "text/x-reference-id";

interface ColumnProps {
  trip: Trip;
  group: Group;
  filter: ScheduleFilter;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (refId: string, groupId: string) => void;
  onSchedule: (refId: string) => void;
  onEdit: (refId: string) => void;
  onDelete: (refId: string) => void;
  onRename: (name: string) => void;
  onDeleteGroup: () => void;
}

export function GroupColumn(p: ColumnProps) {
  const { trip, group } = p;
  const [over, setOver] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const all = refsInGroup(trip, group.id);
  const refs = all.filter((r) => matchesFilter(trip, r.id, p.filter));
  const hidden = all.length - refs.length;
  const unsorted = group.id === UNSORTED_ID;

  return (
    <section
      className={`column ${unsorted ? "unsorted" : ""} ${over ? "drop-over" : ""}`}
      aria-label={group.name}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        setOver(false);
        const id = e.dataTransfer.getData(DRAG_KEY);
        if (id) p.onMove(id, group.id);
      }}
    >
      {renaming ? (
        <RenameForm
          name={group.name}
          onSave={(name) => {
            p.onRename(name);
            setRenaming(false);
          }}
          onCancel={() => setRenaming(false)}
        />
      ) : (
        <div className="column-head">
          <h2>
            {group.name}{" "}
            <span className="count" title={hidden ? `${hidden} hidden by the filter` : undefined}>
              {hidden ? `${refs.length} of ${all.length}` : all.length}
            </span>
          </h2>
          {!unsorted && (
            <div className="column-tools">
              <button className="icon-btn" onClick={() => setRenaming(true)} aria-label={`Rename ${group.name}`} title="Rename group">
                ✎
              </button>
              <button className="icon-btn" onClick={p.onDeleteGroup} aria-label={`Delete ${group.name}`} title="Delete group">
                🗑
              </button>
            </div>
          )}
        </div>
      )}
      {refs.length === 0 && (
        <p className="empty">
          {all.length === 0
            ? "Drop or move cards here"
            : p.filter === "scheduled"
              ? "Nothing here is scheduled yet"
              : "Everything here is scheduled"}
        </p>
      )}
      {refs.map((r) => (
        <ReferenceCard
          key={r.id}
          trip={trip}
          reference={r}
          selected={p.selectedId === r.id}
          onSelect={() => p.onSelect(r.id)}
          onMove={(g) => p.onMove(r.id, g)}
          onSchedule={() => p.onSchedule(r.id)}
          onEdit={() => p.onEdit(r.id)}
          onDelete={() => p.onDelete(r.id)}
        />
      ))}
    </section>
  );
}

function RenameForm({ name, onSave, onCancel }: { name: string; onSave: (n: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(name);
  return (
    <form
      className="rename-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSave(value.trim());
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <input aria-label="Group name" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
      <div className="row">
        <button className="primary" type="submit" disabled={!value.trim()}>
          Save
        </button>
        <button className="ghost" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function NewGroup({ onCreate }: { onCreate: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  if (!open)
    return (
      <button className="column new-col" onClick={() => setOpen(true)}>
        + New group
      </button>
    );
  return (
    <form
      className="column new-col-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onCreate(name.trim());
        setName("");
        setOpen(false);
      }}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <input autoFocus aria-label="Group name" placeholder="Group name" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="row">
        <button className="primary" type="submit" disabled={!name.trim()}>
          Create
        </button>
        <button className="ghost" type="button" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

interface CardProps {
  trip: Trip;
  reference: Reference;
  selected: boolean;
  onSelect: () => void;
  onMove: (groupId: string) => void;
  onSchedule: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function ReferenceCard({ trip, reference: r, selected, onSelect, onMove, onSchedule, onEdit, onDelete }: CardProps) {
  const store = useStore();
  const activity = activityFor(trip, r.id);
  const flash = store.highlight?.refId === r.id ? store.highlight : null;
  const ref = useRef<HTMLElement>(null);

  // Bring a just-changed card into view (e.g. after "Show in References" on the itinerary).
  useEffect(() => {
    if (!flash) return;
    const frame = requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, [flash]);

  return (
    <article
      ref={ref}
      id={`card-${r.id}`}
      className={`card ${selected ? "selected" : ""} ${flash ? "flash" : ""}`}
      draggable
      onDragStart={(e) => e.dataTransfer.setData(DRAG_KEY, r.id)}
      onClick={onSelect}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-pressed={selected}
    >
      <CardBody trip={trip} reference={r} activity={activity} />
      {flash && <span className="just-changed">{flash.label}</span>}

      {selected && (
        <div className="card-actions" onClick={(e) => e.stopPropagation()}>
          <label>
            Move to{" "}
            <select value={r.groupId} onChange={(e) => onMove(e.target.value)}>
              {trip.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <button className="primary" onClick={onSchedule}>
            📅 {activity ? "Manage schedule…" : "Schedule…"}
          </button>
          <div className="row">
            <button className="ghost" onClick={onEdit}>
              ✎ Edit
            </button>
            {activity && (
              <button
                className="ghost"
                onClick={() => {
                  store.setSelectedDay(trip.id, activity.date);
                  store.flash({ activityId: activity.id, label: "Here it is" });
                  navigate({ page: "itinerary", tripId: trip.id });
                }}
              >
                View on itinerary
              </button>
            )}
            <button className="ghost danger-text" onClick={onDelete}>
              Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function CardBody({ trip, reference: r, activity }: { trip: Trip; reference: Reference; activity?: Activity }) {
  return (
    <>
      <div className="card-title">
        <span aria-hidden>{KIND_ICON[r.kind]}</span> {r.title}
      </div>
      {r.description && <div className="card-desc">{r.description}</div>}
      {r.url && (
        <div className="card-url" title={r.url}>
          {r.url.replace(/^https?:\/\//, "")}
        </div>
      )}
      <div className="chips">
        <span className="chip">{groupName(trip, r.groupId)}</span>
        {activity ? (
          <span className="chip chip-scheduled">
            📅 {dayLabel(activity.date)} · {whenLabel(activity)}
          </span>
        ) : (
          <span className="chip chip-saved">Not scheduled</span>
        )}
      </div>
    </>
  );
}
