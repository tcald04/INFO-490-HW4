import { useState } from "react";
import { ConfirmDialog, Dialog } from "../../components/Dialog";
import * as ops from "../../data/operations";
import { tripDays } from "../../data/selectors";
import { useStore } from "../../data/StoreProvider";
import type { Trip } from "../../data/types";
import { shortDate } from "../../lib/dates";
import { hrefFor, navigate } from "../../lib/route";
import { TripForm } from "./TripForm";

export function TripsPage() {
  const store = useStore();
  const [editing, setEditing] = useState<Trip | "new" | null>(null);
  const [deleting, setDeleting] = useState<Trip | null>(null);
  const [resetting, setResetting] = useState(false);
  const trips = [...store.data.trips].sort((a, b) => a.startDate.localeCompare(b.startDate));

  function save(input: ops.TripInput) {
    if (editing === "new") {
      const [next, id] = ops.createTrip(store.data, input);
      store.updateData(next);
      store.showToast({ message: `Created trip “${input.name}” — start by saving some references` });
      navigate({ page: "references", tripId: id });
    } else if (editing) {
      store.updateData(ops.updateTrip(store.data, editing.id, input), editing.id);
      store.showToast({ message: `Updated trip “${input.name}”` });
    }
    setEditing(null);
  }

  return (
    <main className="page trips-page">
      <div className="page-head">
        <div>
          <h1>Your trips</h1>
          <p className="muted">Collect references for each trip, then plan them day by day.</p>
        </div>
        <button className="primary" onClick={() => setEditing("new")}>
          + New trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="empty-state">
          <p>No trips yet.</p>
          <button className="primary" onClick={() => setEditing("new")}>
            Plan your first trip
          </button>
        </div>
      ) : (
        <ul className="trip-grid">
          {trips.map((t) => (
            <TripCard key={t.id} trip={t} onEdit={() => setEditing(t)} onDelete={() => setDeleting(t)} />
          ))}
        </ul>
      )}

      <footer className="trips-foot">
        <button className="link" onClick={() => setResetting(true)}>
          Reset to sample data
        </button>
        <span className="muted">Your trips are saved in this browser.</span>
      </footer>

      {editing && (
        <Dialog title={editing === "new" ? "New trip" : "Edit trip"} onClose={() => setEditing(null)}>
          <TripForm trip={editing === "new" ? undefined : editing} onSave={save} onCancel={() => setEditing(null)} />
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete “${deleting.name}”?`}
          body={
            <p>
              This deletes the trip with its {Object.keys(deleting.references).length} references and{" "}
              {deleting.activities.length} scheduled activities. This can't be undone.
            </p>
          }
          choices={[
            {
              label: "Delete trip",
              danger: true,
              onClick: () => {
                store.updateData(ops.deleteTrip(store.data, deleting.id), deleting.id);
                store.showToast({ message: `Deleted trip “${deleting.name}”` });
                setDeleting(null);
              },
            },
          ]}
          onCancel={() => setDeleting(null)}
        />
      )}

      {resetting && (
        <ConfirmDialog
          title="Reset to sample data?"
          body={<p>All trips in this browser will be replaced with the sample Paris and Chicago trips.</p>}
          choices={[
            {
              label: "Reset",
              danger: true,
              onClick: () => {
                store.resetSample();
                setResetting(false);
              },
            },
          ]}
          onCancel={() => setResetting(false)}
        />
      )}
    </main>
  );
}

function TripCard({ trip: t, onEdit, onDelete }: { trip: Trip; onEdit: () => void; onDelete: () => void }) {
  const days = tripDays(t).length;
  const refs = Object.keys(t.references).length;
  const scheduled = t.activities.length;
  const unscheduled = Object.values(t.references).filter((r) => !t.activities.some((a) => a.referenceId === r.id)).length;

  return (
    <li className="trip-card">
      <a className="trip-card-main" href={hrefFor({ page: "itinerary", tripId: t.id })}>
        <span className="trip-dest">{t.destination}</span>
        <h2>{t.name}</h2>
        <span className="trip-dates">
          {shortDate(t.startDate)} – {shortDate(t.endDate)} · {days} {days === 1 ? "day" : "days"}
        </span>
      </a>
      <dl className="trip-stats">
        <div>
          <dt>References</dt>
          <dd>{refs}</dd>
        </div>
        <div>
          <dt>Planned</dt>
          <dd>{scheduled}</dd>
        </div>
        <div>
          <dt>Not yet scheduled</dt>
          <dd>{unscheduled}</dd>
        </div>
      </dl>
      <div className="trip-actions">
        <a className="button primary" href={hrefFor({ page: "itinerary", tripId: t.id })}>
          Itinerary
        </a>
        <a className="button" href={hrefFor({ page: "references", tripId: t.id })}>
          References
        </a>
        <span className="spacer" />
        <button className="ghost" onClick={onEdit}>
          Edit
        </button>
        <button className="ghost danger-text" onClick={onDelete}>
          Delete
        </button>
      </div>
    </li>
  );
}
