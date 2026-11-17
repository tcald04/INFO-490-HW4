// Shared application data. Each reference exists exactly once, in trip.references.
// An activity only *points* to it via referenceId (Model A), so scheduling never
// copies or removes the reference, and unscheduling only deletes the activity.

export type RefKind = "restaurant" | "place" | "link" | "video" | "note";

export interface Reference {
  id: string;
  title: string;
  kind: RefKind;
  description: string;
  url?: string;
  groupId: string; // unchanged by scheduling
}

export interface Group {
  id: string;
  name: string;
}

// An activity is "flexible" when time is null (Model B) — there is no separate flag,
// so the two itinerary views can never disagree about which kind it is.
// Every activity links to a reference; its title, kind, and description come from there.
export interface Activity {
  id: string;
  date: string; // YYYY-MM-DD, always within the trip's dates
  time: string | null; // start "HH:MM", or null when flexible
  endTime: string | null; // "HH:MM" after time on the same day; null when flexible
  referenceId: string;
}

// How an activity is timed: a start–end range, or null for flexible.
export type Timing = { start: string; end: string } | null;

export interface Trip {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  groups: Group[];
  references: Record<string, Reference>;
  referenceOrder: string[];
  activities: Activity[];
  updatedAt: number;
}

export interface AppData {
  version: 1;
  trips: Trip[];
}

export const UNSORTED_ID = "unsorted";

export const KIND_ICON: Record<RefKind, string> = {
  restaurant: "🍽",
  place: "📍",
  link: "🔗",
  video: "▶",
  note: "📝",
};

export const KIND_LABEL: Record<RefKind, string> = {
  restaurant: "Restaurant",
  place: "Place",
  link: "Link",
  video: "Video",
  note: "Note",
};

export const KINDS = Object.keys(KIND_ICON) as RefKind[];
