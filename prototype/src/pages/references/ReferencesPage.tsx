import { useState } from "react";
import { ConfirmDialog, Dialog } from "../../components/Dialog";
import { useTripActions } from "../../data/actions";
import { ScheduleFilter } from "../../components/ScheduleFilter";
import {
  activityFor,
  filterCounts,
  groupName,
  refsInGroup,
  type ScheduleFilter as ScheduleFilterValue,
} from "../../data/selectors";
import type { Group, Trip } from "../../data/types";
import { dayLabel } from "../../lib/dates";
import { hrefFor } from "../../lib/route";
import { AddReferenceForm } from "./AddReferenceForm";
import { GroupColumn, NewGroup } from "./GroupColumn";
import { ManageScheduleDialog } from "./ManageScheduleDialog";
import { ReferenceEditor } from "./ReferenceEditor";

export function ReferencesPage({ trip }: { trip: Trip }) {
  const actions = useTripActions(trip.id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const [deletingRefId, setDeletingRefId] = useState<string | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<Group | null>(null);
  const [filter, setFilter] = useState<ScheduleFilterValue>("all");

  const allRefs = trip.referenceOrder.map((id) => trip.references[id]).filter(Boolean);
  const total = trip.referenceOrder.length;
  const scheduled = trip.activities.filter((a) => a.referenceId).length;

  return (
    <main className="page refs-page">
      <div className="page-head">
        <div>
          <h1>References</h1>
          <p className="muted">
            {trip.name} · {total} saved · {scheduled} on the itinerary. Scheduling links a card to a day — it always stays
            in its group.
          </p>
        </div>
        <a className="button" href={hrefFor({ page: "itinerary", tripId: trip.id })}>
          Open itinerary →
        </a>
      </div>

      <AddReferenceForm
        groups={trip.groups}
        onAdd={(input) => {
          // A new reference isn't scheduled yet; make sure the filter doesn't hide it.
          if (filter === "scheduled") setFilter("all");
          setSelectedId(actions.addReference(input));
        }}
      />

      <div className="refs-toolbar">
        <span className="toolbar-label">Show</span>
        <ScheduleFilter value={filter} onChange={setFilter} counts={filterCounts(trip, allRefs)} />
      </div>

      <div className="columns">
        {trip.groups.map((g) => (
          <GroupColumn
            key={g.id}
            trip={trip}
            group={g}
            filter={filter}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
            onMove={actions.moveReference}
            onSchedule={setSchedulingId}
            onEdit={setEditingId}
            onDelete={setDeletingRefId}
            onRename={(name) => actions.renameGroup(g.id, name)}
            onDeleteGroup={() => setDeletingGroup(g)}
          />
        ))}
        <NewGroup onCreate={actions.addGroup} />
      </div>

      {editingId && trip.references[editingId] && (
        <Dialog title="Edit reference" onClose={() => setEditingId(null)}>
          <ReferenceEditor
            reference={trip.references[editingId]}
            groups={trip.groups}
            onSave={(patch) => {
              actions.editReference(editingId, patch);
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
          />
        </Dialog>
      )}

      {schedulingId && trip.references[schedulingId] && (
        <ManageScheduleDialog trip={trip} refId={schedulingId} actions={actions} onClose={() => setSchedulingId(null)} />
      )}

      {deletingRefId && trip.references[deletingRefId] && (
        <DeleteReferenceDialog
          trip={trip}
          refId={deletingRefId}
          onConfirm={() => {
            actions.deleteReference(deletingRefId);
            if (selectedId === deletingRefId) setSelectedId(null);
            setDeletingRefId(null);
          }}
          onCancel={() => setDeletingRefId(null)}
        />
      )}

      {deletingGroup && (
        <DeleteGroupDialog
          trip={trip}
          group={deletingGroup}
          onConfirm={(mode) => {
            actions.deleteGroup(deletingGroup.id, mode);
            setDeletingGroup(null);
          }}
          onCancel={() => setDeletingGroup(null)}
        />
      )}
    </main>
  );
}

function DeleteReferenceDialog({
  trip,
  refId,
  onConfirm,
  onCancel,
}: {
  trip: Trip;
  refId: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const r = trip.references[refId];
  const a = activityFor(trip, refId);
  return (
    <ConfirmDialog
      title={`Delete “${r.title}”?`}
      body={
        <>
          <p>This removes the reference from {groupName(trip, r.groupId)}.</p>
          {a && (
            <p className="warn">
              It's scheduled on {dayLabel(a.date)} — that activity will be removed from the itinerary too. To keep the
              reference and only take it off the itinerary, use <strong>Unschedule</strong> instead.
            </p>
          )}
          <p className="muted">You can undo this.</p>
        </>
      }
      choices={[{ label: "Delete reference", danger: true, onClick: onConfirm }]}
      onCancel={onCancel}
    />
  );
}

function DeleteGroupDialog({
  trip,
  group,
  onConfirm,
  onCancel,
}: {
  trip: Trip;
  group: Group;
  onConfirm: (mode: "move" | "delete") => void;
  onCancel: () => void;
}) {
  const refs = refsInGroup(trip, group.id);
  const scheduled = refs.filter((r) => activityFor(trip, r.id)).length;
  const n = refs.length;
  const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;

  if (n === 0)
    return (
      <ConfirmDialog
        title={`Delete group “${group.name}”?`}
        body={<p>This group is empty.</p>}
        choices={[{ label: "Delete group", danger: true, onClick: () => onConfirm("move") }]}
        onCancel={onCancel}
      />
    );

  return (
    <ConfirmDialog
      title={`Delete group “${group.name}”?`}
      body={
        <>
          <p>
            It contains {plural(n, "reference")}
            {scheduled > 0 && <> ({scheduled} on the itinerary)</>}. Should those references be deleted too?
          </p>
          <ul className="choice-notes">
            <li>
              <strong>Keep references:</strong> they move to Unsorted
              {scheduled > 0 && " and stay on the itinerary"}.
            </li>
            <li>
              <strong>Delete references too:</strong> they're removed
              {scheduled > 0 &&
                (scheduled === 1 ? ", along with its itinerary activity" : `, along with their ${scheduled} itinerary activities`)}
              .
            </li>
          </ul>
          <p className="muted">You can undo either choice.</p>
        </>
      }
      choices={[
        { label: "Keep references", onClick: () => onConfirm("move") },
        { label: `Delete ${plural(n, "reference")} too`, danger: true, onClick: () => onConfirm("delete") },
      ]}
      onCancel={onCancel}
    />
  );
}
