import { tripDays } from "../data/selectors";
import { useStore } from "../data/StoreProvider";
import { dayLabel } from "../lib/dates";
import { navigate, type Route } from "../lib/route";

// Confirmation toast (Models A & B): what changed, plus Undo / Redo and "Go to <day>".
export function ToastBar({ route }: { route: Route }) {
  const store = useStore();
  const t = store.toast;
  if (!t) return null;
  const labels = t.tripId ? store.historyLabels(t.tripId) : {};
  const onItinerary = route.page === "itinerary" && route.tripId === t.tripId;
  const trip = t.tripId ? store.data.trips.find((x) => x.id === t.tripId) : undefined;
  const currentDay = trip && onItinerary ? store.selectedDay(trip.id, tripDays(trip)) : undefined;
  const showGoTo = t.goToDay && t.tripId && (!onItinerary || currentDay !== t.goToDay);

  return (
    <div className="toast" key={t.key} role="status">
      <span>✓ {t.message}</span>
      {showGoTo && (
        <button
          onClick={() => {
            store.setSelectedDay(t.tripId!, t.goToDay!);
            navigate({ page: "itinerary", tripId: t.tripId! });
            store.dismissToast();
          }}
        >
          {onItinerary ? `Go to ${dayLabel(t.goToDay!)}` : `View on itinerary`}
        </button>
      )}
      {t.action === "undo" && labels.undo && <button onClick={() => store.undo(t.tripId!)}>↶ Undo</button>}
      {t.action === "redo" && labels.redo && <button onClick={() => store.redo(t.tripId!)}>↷ Redo</button>}
      <button className="toast-x" aria-label="Dismiss" onClick={store.dismissToast}>
        ×
      </button>
    </div>
  );
}
