import { seedData } from "./seed";
import type { AppData } from "./types";

const KEY = "travel-folio:v1";

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed?.version === 1 && Array.isArray(parsed.trips)) return parsed;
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
