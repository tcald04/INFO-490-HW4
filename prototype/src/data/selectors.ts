import { datesBetween } from "../lib/dates";
import { type Activity, type RefKind, type Reference, type Trip, UNSORTED_ID } from "./types";

export const tripDays = (t: Trip) => datesBetween(t.startDate, t.endDate);

export const isFlexible = (a: Activity) => a.time === null;

export const byTime = (a: Activity, b: Activity) => (a.time ?? "").localeCompare(b.time ?? "");

export const activityFor = (t: Trip, refId: string) => t.activities.find((a) => a.referenceId === refId);

export const groupName = (t: Trip, id: string) =>
  t.groups.find((g) => g.id === id)?.name ?? "Unsorted";

export const refsInGroup = (t: Trip, groupId: string): Reference[] =>
  t.referenceOrder.map((id) => t.references[id]).filter((r) => r && r.groupId === groupId);

export function activitiesOn(t: Trip, date: string) {
  const all = t.activities.filter((a) => a.date === date);
  return {
    fixed: all.filter((a) => !isFlexible(a)).sort(byTime),
    flexible: all.filter(isFlexible),
  };
}

export function dayCounts(t: Trip): Record<string, number> {
  return Object.fromEntries(tripDays(t).map((d) => [d, t.activities.filter((a) => a.date === d).length]));
}

// What an activity card shows: a linked activity reads its reference live.
export interface ActivityView {
  title: string;
  kind: RefKind;
  detail: string;
  reference?: Reference;
}

export function activityView(t: Trip, a: Activity): ActivityView {
  const r = a.referenceId ? t.references[a.referenceId] : undefined;
  if (r) return { title: r.title, kind: r.kind, detail: r.description, reference: r };
  return { title: a.title ?? "Untitled", kind: a.kind ?? "note", detail: a.detail ?? "" };
}

export const isUnsorted = (groupId: string) => groupId === UNSORTED_ID;
