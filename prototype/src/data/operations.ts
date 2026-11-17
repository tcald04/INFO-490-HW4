// Pure updates: each takes a trip (or app data) and returns a new one.
// None of the scheduling operations touch trip.references.

import { datesBetween } from "../lib/dates";
import { activityFor } from "./selectors";
import { type Activity, type AppData, type RefKind, type Reference, type Timing, type Trip, UNSORTED_ID } from "./types";

let counter = 0;
export const uid = (prefix: string) => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;

const touch = (t: Trip): Trip => ({ ...t, updatedAt: Date.now() });

// From Model A: guess a kind from the URL when the user doesn't pick one.
export function inferKind(url?: string): RefKind {
  if (!url) return "place";
  if (/youtube|youtu\.be|tiktok|instagram|vimeo/i.test(url)) return "video";
  if (/maps\.google|goo\.gl\/maps|maps\.app/i.test(url)) return "place";
  return "link";
}

// ---------- references ----------

export type ReferenceInput = Omit<Reference, "id" | "groupId"> & { groupId?: string };

export function addReference(t: Trip, input: ReferenceInput): [Trip, string] {
  const id = uid("r");
  const ref: Reference = { ...input, id, groupId: input.groupId ?? UNSORTED_ID };
  return [
    touch({ ...t, references: { ...t.references, [id]: ref }, referenceOrder: [id, ...t.referenceOrder] }),
    id,
  ];
}

export function updateReference(t: Trip, id: string, patch: Partial<Omit<Reference, "id">>): Trip {
  return touch({ ...t, references: { ...t.references, [id]: { ...t.references[id], ...patch } } });
}

export const moveReference = (t: Trip, id: string, groupId: string) => updateReference(t, id, { groupId });

// Deleting a reference is the only way to remove it; its linked activity goes with it.
export function deleteReferences(t: Trip, ids: string[]): Trip {
  const gone = new Set(ids);
  const references = { ...t.references };
  ids.forEach((id) => delete references[id]);
  return touch({
    ...t,
    references,
    referenceOrder: t.referenceOrder.filter((id) => !gone.has(id)),
    activities: t.activities.filter((a) => !gone.has(a.referenceId)),
  });
}

// ---------- groups ----------

export function addGroup(t: Trip, name: string): [Trip, string] {
  const id = uid("g");
  return [touch({ ...t, groups: [...t.groups, { id, name }] }), id];
}

export function renameGroup(t: Trip, id: string, name: string): Trip {
  return touch({ ...t, groups: t.groups.map((g) => (g.id === id ? { ...g, name } : g)) });
}

// "move" keeps the references by sending them to Unsorted; "delete" removes them too.
export function deleteGroup(t: Trip, id: string, mode: "move" | "delete"): Trip {
  if (id === UNSORTED_ID) return t;
  const inGroup = Object.values(t.references).filter((r) => r.groupId === id).map((r) => r.id);
  const base = { ...t, groups: t.groups.filter((g) => g.id !== id) };
  if (mode === "delete") return deleteReferences(base, inGroup);
  const references = { ...t.references };
  inGroup.forEach((rid) => (references[rid] = { ...references[rid], groupId: UNSORTED_ID }));
  return touch({ ...base, references });
}

// ---------- activities ----------

export const timingFields = (timing: Timing) => ({ time: timing?.start ?? null, endTime: timing?.end ?? null });

// One activity per reference: scheduling an already-scheduled reference updates it instead.
export function scheduleReference(t: Trip, refId: string, date: string, timing: Timing): [Trip, string] {
  const existing = activityFor(t, refId);
  if (existing) return [updateActivity(t, existing.id, { date, ...timingFields(timing) }), existing.id];
  const activity: Activity = { id: uid("a"), date, ...timingFields(timing), referenceId: refId };
  return [touch({ ...t, activities: [...t.activities, activity] }), activity.id];
}

export function updateActivity(t: Trip, id: string, patch: Partial<Pick<Activity, "date" | "time" | "endTime">>): Trip {
  return touch({ ...t, activities: t.activities.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
}

// Saves a new reference and schedules it in one step (the itinerary's "New activity").
export function createAndSchedule(t: Trip, input: ReferenceInput, date: string, timing: Timing): [Trip, string, string] {
  const [withRef, refId] = addReference(t, input);
  const [next, activityId] = scheduleReference(withRef, refId, date, timing);
  return [next, refId, activityId];
}

// Removes the activity only. The reference stays in its group, ready to schedule again.
export function unschedule(t: Trip, activityId: string): Trip {
  return touch({ ...t, activities: t.activities.filter((x) => x.id !== activityId) });
}

// ---------- trips ----------

export interface TripInput {
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
}

export function createTrip(d: AppData, input: TripInput): [AppData, string] {
  const id = uid("t");
  const trip: Trip = {
    ...input,
    id,
    groups: [{ id: UNSORTED_ID, name: "Unsorted" }],
    references: {},
    referenceOrder: [],
    activities: [],
    updatedAt: Date.now(),
  };
  return [{ ...d, trips: [trip, ...d.trips] }, id];
}

// Returns an error message when the new dates would leave activities outside the trip.
export function tripDateProblem(t: Trip | undefined, input: TripInput): string | null {
  if (!input.startDate || !input.endDate) return "Choose a start and end date.";
  if (input.endDate < input.startDate) return "The end date is before the start date.";
  if (datesBetween(input.startDate, input.endDate).length > 30) return "Trips can be up to 30 days long.";
  if (t) {
    const outside = t.activities.filter((a) => a.date < input.startDate || a.date > input.endDate);
    if (outside.length)
      return `${outside.length} scheduled ${outside.length === 1 ? "activity falls" : "activities fall"} outside these dates. Move or unschedule ${outside.length === 1 ? "it" : "them"} first.`;
  }
  return null;
}

export function updateTrip(d: AppData, id: string, input: TripInput): AppData {
  return { ...d, trips: d.trips.map((t) => (t.id === id ? touch({ ...t, ...input }) : t)) };
}

export function deleteTrip(d: AppData, id: string): AppData {
  return { ...d, trips: d.trips.filter((t) => t.id !== id) };
}

export const replaceTrip = (d: AppData, trip: Trip): AppData => ({
  ...d,
  trips: d.trips.map((t) => (t.id === trip.id ? trip : t)),
});
