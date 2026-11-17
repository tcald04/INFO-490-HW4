import { datesBetween, rangeLabel, toMinutes } from "../lib/dates";
import { type Activity, type RefKind, type Reference, type Timing, type Trip, UNSORTED_ID } from "./types";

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

export const timingOf = (a: Activity): Timing =>
  a.time && a.endTime ? { start: a.time, end: a.endTime } : null;

export const whenLabel = (a: Activity) => (a.time && a.endTime ? rangeLabel(a.time, a.endTime) : "Flexible");

// Fixed activities on `date` whose time range overlaps start–end (touching ends don't count).
export function overlapping(t: Trip, date: string, timing: Timing, exceptId?: string): Activity[] {
  if (!timing) return [];
  const s = toMinutes(timing.start);
  const e = toMinutes(timing.end);
  return t.activities.filter(
    (a) =>
      a.id !== exceptId &&
      a.date === date &&
      a.time &&
      a.endTime &&
      toMinutes(a.time) < e &&
      s < toMinutes(a.endTime),
  ).sort(byTime);
}

export const overlapsOf = (t: Trip, a: Activity) => overlapping(t, a.date, timingOf(a), a.id);

// For the scheduling panel's live warning: titles a proposed time would clash with.
export const clashTitles = (t: Trip, exceptId?: string) => (date: string, timing: Timing) =>
  overlapping(t, date, timing, exceptId).map((a) => t.references[a.referenceId]?.title ?? "another activity");

// Number of activities on each day that overlap another one.
export function overlapCounts(t: Trip): Record<string, number> {
  return Object.fromEntries(
    tripDays(t).map((d) => [d, t.activities.filter((a) => a.date === d && overlapsOf(t, a).length > 0).length]),
  );
}

export function dayCounts(t: Trip): Record<string, number> {
  return Object.fromEntries(tripDays(t).map((d) => [d, t.activities.filter((a) => a.date === d).length]));
}

// What an activity card shows: it reads its reference live.
export interface ActivityView {
  title: string;
  kind: RefKind;
  detail: string;
  reference: Reference;
}

export function activityView(t: Trip, a: Activity): ActivityView {
  const r = t.references[a.referenceId];
  return { title: r.title, kind: r.kind, detail: r.description, reference: r };
}

export const isUnsorted = (groupId: string) => groupId === UNSORTED_ID;

export type ScheduleFilter = "all" | "scheduled" | "unscheduled";

export function matchesFilter(t: Trip, refId: string, f: ScheduleFilter): boolean {
  if (f === "all") return true;
  const scheduled = t.activities.some((a) => a.referenceId === refId);
  return f === "scheduled" ? scheduled : !scheduled;
}

export function filterCounts(t: Trip, refs: Reference[]): Record<ScheduleFilter, number> {
  const scheduled = refs.filter((r) => matchesFilter(t, r.id, "scheduled")).length;
  return { all: refs.length, scheduled, unscheduled: refs.length - scheduled };
}
