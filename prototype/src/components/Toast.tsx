import { tripDays } from "../data/selectors";
import { useStore } from "../data/StoreProvider";
import { dayLabel } from "../lib/dates";
import { navigate, type Route } from "../lib/route";

// Confirmation toast (Models A & B): what changed, plus Undo / Redo and "Go to <day>".
// When the change left an overlap, a yellow warning and "View in hourly" are added.
export function ToastBar({ route }: { route: Route }) {
  const store = useStore();
  const t = store.toast;
  if (!t) return null;
  const labels = t.tripId ? store.historyLabels(t.tripId) : {};
  const onItinerary = route.page === "itinerary" && route.tripId === t.tripId;
  const trip = t.tripId ? store.data.trips.find((x) => x.id === t.tripId) : undefined;
  const currentDay = trip && onItinerary ? store.selectedDay(trip.id, tripDays(trip)) : undefined;
  // Offered unless the hourly view is already showing that day.
  const showHourly =
    t.clash && t.tripId && !(onItinerary && store.itineraryView === "calendar" && currentDay === t.clash.date);
  const showGoTo = !showHourly && t.goToDay && t.tripId && (!onItinerary || currentDay !== t.goToDay);

  return (
    <div className="toast" key={t.key} role="status">
      <span>
        <span className="toast-check" aria-hidden>
          ✓
        </span>{" "}
        {t.message}
        {t.clash && (
          <>
            {" · "}
            <span className="toast-warn" aria-hidden>
              ⚠
            </span>{" "}
            {t.clash.text}
          </>
        )}
      </span>
      {showHourly && (
        <button
          onClick={() => {
            const c = t.clash!;
            store.setItineraryView("calendar");
            store.setSelectedDay(t.tripId!, c.date);
            store.flash({ activityId: c.activityId, label: "⚠ Overlap" });
            if (!onItinerary) navigate({ page: "itinerary", tripId: t.tripId! });
            store.dismissToast();
          }}
        >
          View in hourly
        </button>
      )}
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
