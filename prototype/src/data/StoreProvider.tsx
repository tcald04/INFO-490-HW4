import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { replaceTrip } from "./operations";
import { seedData } from "./seed";
import { loadData, saveData } from "./storage";
import type { AppData, Trip } from "./types";

// One step of history: the trip before and after a change (Model B), kept as a
// multi-step stack per trip (Model A) so both Undo and Redo can go back several steps.
export interface HistoryEntry {
  before: Trip;
  after: Trip;
  label: string;
  activityId?: string;
  dateBefore?: string;
  dateAfter?: string;
}

interface TripHistory {
  past: HistoryEntry[];
  future: HistoryEntry[];
}

export interface Toast {
  key: number;
  message: string;
  tripId?: string;
  action?: "undo" | "redo";
  goToDay?: string; // offers "Go to <day>" on the itinerary
  clash?: Clash; // shown as a yellow warning, with "View in hourly"
}

// The change left an activity overlapping others.
export interface Clash {
  text: string; // e.g. overlaps “Portillo's” +1
  activityId: string;
  date: string;
}

export type ItineraryView = "list" | "calendar";

export interface Highlight {
  key: number;
  label: string;
  activityId?: string;
  refId?: string;
}

interface Store {
  data: AppData;
  getTrip: (id: string) => Trip | undefined; // latest, even before re-render
  commit: (tripId: string, next: Trip, entry: Omit<HistoryEntry, "before" | "after">) => void;
  undo: (tripId: string) => void;
  redo: (tripId: string) => void;
  historyLabels: (tripId: string) => { undo?: string; redo?: string };
  updateData: (next: AppData, clearHistoryFor?: string) => void;
  resetSample: () => void;
  toast: Toast | null;
  showToast: (t: Omit<Toast, "key">) => void;
  dismissToast: () => void;
  highlight: Highlight | null;
  flash: (h: Omit<Highlight, "key">) => void;
  selectedDay: (tripId: string, days: string[]) => string;
  setSelectedDay: (tripId: string, date: string) => void;
  itineraryView: ItineraryView;
  setItineraryView: (v: ItineraryView) => void;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

const HISTORY_LIMIT = 30;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData);
  const [histories, setHistories] = useState<Record<string, TripHistory>>({});
  const [toast, setToast] = useState<Toast | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [days, setDays] = useState<Record<string, string>>({});
  const [itineraryView, setItineraryView] = useState<ItineraryView>("list");
  // Updated synchronously, so a repeated click sees the change before React re-renders.
  const dataRef = useRef(data);
  const historyRef = useRef(histories);

  useEffect(() => saveData(data), [data]);

  useEffect(() => {
    if (!toast) return;
    // A little longer when there's an overlap warning and an extra button to read.
    const t = setTimeout(() => setToast(null), toast.clash ? 8000 : 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!highlight) return;
    const t = setTimeout(() => setHighlight(null), 3000);
    return () => clearTimeout(t);
  }, [highlight]);

  function setAll(next: AppData) {
    dataRef.current = next;
    setData(next);
  }

  function setHistory(tripId: string, h: TripHistory | undefined) {
    const next = { ...historyRef.current };
    if (h) next[tripId] = h;
    else delete next[tripId];
    historyRef.current = next;
    setHistories(next);
  }

  const getTrip = (id: string) => dataRef.current.trips.find((t) => t.id === id);
  const showToast = (t: Omit<Toast, "key">) => setToast({ ...t, key: Date.now() });
  const flash = (h: Omit<Highlight, "key">) => setHighlight({ ...h, key: Date.now() });
  const setSelectedDay = (tripId: string, date: string) => setDays((d) => ({ ...d, [tripId]: date }));

  function commit(tripId: string, next: Trip, entry: Omit<HistoryEntry, "before" | "after">) {
    const before = getTrip(tripId);
    if (!before) return;
    setAll(replaceTrip(dataRef.current, next));
    const h = historyRef.current[tripId] ?? { past: [], future: [] };
    setHistory(tripId, { past: [...h.past, { ...entry, before, after: next }].slice(-HISTORY_LIMIT), future: [] });
  }

  function undo(tripId: string) {
    const h = historyRef.current[tripId];
    const last = h?.past[h.past.length - 1];
    if (!h || !last) return;
    setAll(replaceTrip(dataRef.current, last.before));
    setHistory(tripId, { past: h.past.slice(0, -1), future: [last, ...h.future] });
    if (last.dateBefore) setSelectedDay(tripId, last.dateBefore);
    showToast({ message: `Undid: ${last.label}`, tripId, action: "redo" });
    if (last.activityId) flash({ activityId: last.activityId, label: "↶ Restored" });
  }

  function redo(tripId: string) {
    const h = historyRef.current[tripId];
    const next = h?.future[0];
    if (!h || !next) return;
    setAll(replaceTrip(dataRef.current, next.after));
    setHistory(tripId, { past: [...h.past, next], future: h.future.slice(1) });
    if (next.dateAfter) setSelectedDay(tripId, next.dateAfter);
    showToast({ message: `Redid: ${next.label}`, tripId, action: "undo" });
    if (next.activityId) flash({ activityId: next.activityId, label: "↷ Redone" });
  }

  function historyLabels(tripId: string) {
    const h = histories[tripId];
    return { undo: h?.past[h.past.length - 1]?.label, redo: h?.future[0]?.label };
  }

  // Trip-level edits from the dashboard aren't undoable; a stale snapshot would revert them.
  function updateData(next: AppData, clearHistoryFor?: string) {
    setAll(next);
    if (clearHistoryFor) setHistory(clearHistoryFor, undefined);
  }

  function resetSample() {
    setAll(seedData());
    historyRef.current = {};
    setHistories({});
    setDays({});
    setToast(null);
  }

  function selectedDay(tripId: string, tripDays: string[]) {
    const d = days[tripId];
    return d && tripDays.includes(d) ? d : tripDays[0];
  }

  const store: Store = {
    data,
    getTrip,
    commit,
    undo,
    redo,
    historyLabels,
    updateData,
    resetSample,
    toast,
    showToast,
    dismissToast: () => setToast(null),
    highlight,
    flash,
    selectedDay,
    setSelectedDay,
    itineraryView,
    setItineraryView,
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
