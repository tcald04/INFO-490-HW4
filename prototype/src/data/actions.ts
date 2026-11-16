// Trip actions used by the pages: each applies a pure operation, records it for
// undo/redo, and gives the confirmation (toast + temporary highlight).

import { dayLabel, timeLabel } from "../lib/dates";
import * as ops from "./operations";
import { activityFor, activityView, groupName } from "./selectors";
import { useStore } from "./StoreProvider";
import type { Activity, Reference } from "./types";

export type TripActions = ReturnType<typeof useTripActions>;

export function useTripActions(tripId: string) {
  const store = useStore();
  const trip = () => store.getTrip(tripId)!;
  const q = (s: string) => `“${s}”`;
  const toast = (message: string, goToDay?: string) => store.showToast({ message, tripId, action: "undo", goToDay });

  return {
    // ---------- references ----------

    addReference(input: ops.ReferenceInput) {
      const t = trip();
      const [next, id] = ops.addReference(t, input);
      const where = groupName(t, next.references[id].groupId);
      store.commit(tripId, next, { label: `Save ${q(input.title)}` });
      store.flash({ refId: id, label: "✓ Saved" });
      toast(`Saved ${q(input.title)} to ${where}`);
      return id;
    },

    editReference(id: string, patch: Partial<Omit<Reference, "id">>) {
      const t = trip();
      const title = patch.title ?? t.references[id].title;
      store.commit(tripId, ops.updateReference(t, id, patch), { label: `Edit ${q(title)}` });
      store.flash({ refId: id, label: "✓ Updated" });
      toast(`Updated ${q(title)}`);
    },

    moveReference(id: string, groupId: string) {
      const t = trip();
      const r = t.references[id];
      if (!r || r.groupId === groupId) return;
      store.commit(tripId, ops.moveReference(t, id, groupId), { label: `Move ${q(r.title)}` });
      store.flash({ refId: id, label: "✓ Moved" });
      toast(`Moved ${q(r.title)} to ${groupName(t, groupId)}`);
    },

    deleteReference(id: string) {
      const t = trip();
      const r = t.references[id];
      if (!r) return;
      const a = activityFor(t, id);
      store.commit(tripId, ops.deleteReferences(t, [id]), { label: `Delete ${q(r.title)}` });
      toast(`Deleted ${q(r.title)}${a ? ` and removed it from ${dayLabel(a.date)}` : ""}`);
    },

    // ---------- groups ----------

    addGroup(name: string) {
      const [next] = ops.addGroup(trip(), name);
      store.commit(tripId, next, { label: `Create group ${q(name)}` });
      toast(`Created group ${q(name)}`);
    },

    renameGroup(id: string, name: string) {
      const t = trip();
      const old = groupName(t, id);
      if (old === name) return;
      store.commit(tripId, ops.renameGroup(t, id, name), { label: `Rename group ${q(old)}` });
      toast(`Renamed ${q(old)} to ${q(name)}`);
    },

    deleteGroup(id: string, mode: "move" | "delete") {
      const t = trip();
      const name = groupName(t, id);
      const n = Object.values(t.references).filter((r) => r.groupId === id).length;
      store.commit(tripId, ops.deleteGroup(t, id, mode), { label: `Delete group ${q(name)}` });
      const refs = `${n} reference${n === 1 ? "" : "s"}`;
      toast(
        n === 0
          ? `Deleted group ${q(name)}`
          : mode === "move"
            ? `Deleted group ${q(name)} · ${refs} moved to Unsorted`
            : `Deleted group ${q(name)} and its ${refs}`,
      );
    },

    // ---------- scheduling ----------

    // mode "add": from an "Add to itinerary" button — never creates a duplicate.
    // mode "update": from "Manage schedule" — moves the existing activity if there is one.
    schedule(refId: string, date: string, time: string | null, mode: "add" | "update", fromReferences = false) {
      const t = trip();
      const r = t.references[refId];
      const existing = activityFor(t, refId);
      if (!r || (existing && mode === "add")) return;
      const [next, activityId] = ops.scheduleReference(t, refId, date, time);
      store.commit(tripId, next, {
        label: `${existing ? "Reschedule" : "Schedule"} ${q(r.title)}`,
        activityId,
        dateBefore: existing?.date ?? date,
        dateAfter: date,
      });
      // Jump the itinerary to the destination day so the card itself confirms the change.
      store.setSelectedDay(tripId, date);
      store.flash({ activityId, refId, label: existing ? "✓ Updated" : "✓ Just added" });
      const how = time ? `at ${timeLabel(time)}` : "as flexible (no set time)";
      const stays = `still in ${groupName(t, r.groupId)}`;
      toast(
        existing
          ? `Rescheduled ${q(r.title)} to ${dayLabel(date)} ${how} · ${stays}`
          : `Added ${q(r.title)} to ${dayLabel(date)} ${how} · ${stays}`,
        fromReferences ? date : undefined,
      );
    },

    moveActivity(a: Activity, date: string) {
      if (date === a.date) return;
      const t = trip();
      const { title } = activityView(t, a);
      store.commit(tripId, ops.updateActivity(t, a.id, { date }), {
        label: `Move ${q(title)} to ${dayLabel(date)}`,
        activityId: a.id,
        dateBefore: a.date,
        dateAfter: date,
      });
      store.flash({ activityId: a.id, label: "✓ Moved here" });
      toast(`Moved ${q(title)} from ${dayLabel(a.date)} to ${dayLabel(date)}`, date);
    },

    setActivityTime(a: Activity, time: string | null) {
      const t = trip();
      const { title } = activityView(t, a);
      store.commit(tripId, ops.updateActivity(t, a.id, { time }), {
        label: time ? `Fix ${q(title)} at ${timeLabel(time)}` : `Make ${q(title)} flexible`,
        activityId: a.id,
        dateBefore: a.date,
        dateAfter: a.date,
      });
      store.flash({ activityId: a.id, label: "✓ Updated" });
      toast(
        time
          ? `${q(title)} is now fixed at ${timeLabel(time)}`
          : `${q(title)} is now flexible — anytime on ${dayLabel(a.date)}`,
      );
    },

    // Removes the activity from its day; the reference stays in its group.
    unschedule(a: Activity) {
      const t = trip();
      const { title, reference } = activityView(t, a);
      store.commit(tripId, ops.unschedule(t, a.id), {
        label: `Unschedule ${q(title)}`,
        activityId: a.id,
        dateBefore: a.date,
        dateAfter: a.date,
      });
      store.flash({ refId: reference.id, label: "Unscheduled" });
      toast(`Unscheduled ${q(title)} from ${dayLabel(a.date)} — still saved in ${groupName(t, reference.groupId)}`);
    },

    // Itinerary "New activity": saves a reference and schedules it as one undoable step.
    createActivity(input: ops.ReferenceInput, date: string, time: string | null) {
      const t = trip();
      const [next, refId, activityId] = ops.createAndSchedule(t, input, date, time);
      store.commit(tripId, next, { label: `Add ${q(input.title)}`, activityId, dateBefore: date, dateAfter: date });
      store.setSelectedDay(tripId, date);
      store.flash({ activityId, refId, label: "✓ Just added" });
      const how = time ? `at ${timeLabel(time)}` : "as flexible (no set time)";
      toast(`Added ${q(input.title)} to ${dayLabel(date)} ${how} · saved in ${groupName(t, next.references[refId].groupId)}`);
    },
  };
}
