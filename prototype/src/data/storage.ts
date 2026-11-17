import { addMinutes, DEFAULT_DURATION } from "../lib/dates";
import { seedData } from "./seed";
import { type Activity, type AppData, type RefKind, type Trip, UNSORTED_ID } from "./types";

const KEY = "travel-folio:v1";

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed?.version === 1 && Array.isArray(parsed.trips))
        return { ...parsed, trips: parsed.trips.map((t) => addEndTimes(linkActivities(t))) };
    }
  } catch {
    // Unreadable or blocked storage: fall back to the sample trip.
  }
  return seedData();
}

export function saveData(data: AppData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage may be full or blocked (e.g. private browsing); the app still works for this visit.
  }
}

// Earlier saves had only a start time; give fixed activities the default length.
function addEndTimes(t: Trip): Trip {
  if (t.activities.every((a) => !a.time || a.endTime)) return t;
  return {
    ...t,
    activities: t.activities.map((a) => ({
      ...a,
      endTime: a.time ? (a.endTime || addMinutes(a.time, DEFAULT_DURATION)) : null,
    })),
  };
}

// Earlier saves could hold activities without a reference (e.g. a flight with its own title).
// Give each one a reference in Unsorted so every activity is linked.
type LegacyActivity = Partial<Activity> & { id: string; date: string; time: string | null; title?: string; kind?: RefKind; detail?: string };

function linkActivities(t: Trip): Trip {
  const legacy = t.activities as LegacyActivity[];
  if (legacy.every((a) => a.referenceId && t.references[a.referenceId])) return t;
  const references = { ...t.references };
  const added: string[] = [];
  const activities = legacy.map((a): Activity => {
    const endTime = a.endTime ?? null;
    if (a.referenceId && references[a.referenceId])
      return { id: a.id, date: a.date, time: a.time, endTime, referenceId: a.referenceId };
    const id = `r-${a.id}`;
    references[id] = { id, title: a.title ?? "Untitled", kind: a.kind ?? "note", description: a.detail ?? "", groupId: UNSORTED_ID };
    added.push(id);
    return { id: a.id, date: a.date, time: a.time, endTime, referenceId: id };
  });
  const groups = t.groups.some((g) => g.id === UNSORTED_ID) ? t.groups : [{ id: UNSORTED_ID, name: "Unsorted" }, ...t.groups];
  return { ...t, groups, references, referenceOrder: [...added, ...t.referenceOrder], activities };
}
