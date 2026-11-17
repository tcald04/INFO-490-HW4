import { useRef } from "react";
import { ToastBar } from "./components/Toast";
import { useStickyHeight } from "./lib/sticky";
import { useStore } from "./data/StoreProvider";
import { hrefFor, type Route, useRoute } from "./lib/route";
import { ItineraryPage } from "./pages/itinerary/ItineraryPage";
import { ReferencesPage } from "./pages/references/ReferencesPage";
import { TripsPage } from "./pages/trips/TripsPage";

export default function App() {
  const route = useRoute();
  const store = useStore();
  const tripId = route.page === "trips" ? undefined : route.tripId;
  const trip = tripId ? store.data.trips.find((t) => t.id === tripId) : undefined;

  return (
    <div className="shell">
      <TopNav route={route} tripId={trip?.id} tripName={trip?.name} />
      {route.page === "trips" ? (
        <TripsPage />
      ) : !trip ? (
        <main className="page not-found">
          <h1>Trip not found</h1>
          <p className="muted">It may have been deleted.</p>
          <a className="button primary" href={hrefFor({ page: "trips" })}>
            ← Back to Trips
          </a>
        </main>
      ) : route.page === "references" ? (
        <ReferencesPage key={trip.id} trip={trip} />
      ) : (
        <ItineraryPage key={trip.id} trip={trip} />
      )}
      <ToastBar route={route} />
    </div>
  );
}

function TopNav({ route, tripId, tripName }: { route: Route; tripId?: string; tripName?: string }) {
  const store = useStore();
  const ref = useRef<HTMLElement>(null);
  useStickyHeight(ref, "--nav-h");
  const labels = tripId ? store.historyLabels(tripId) : {};
  const link = (r: Route, label: string, disabled = false) =>
    disabled ? (
      <span className="nav-link disabled" aria-disabled="true" title="Open a trip first">
        {label}
      </span>
    ) : (
      <a className={`nav-link ${route.page === r.page ? "on" : ""}`} href={hrefFor(r)} aria-current={route.page === r.page ? "page" : undefined}>
        {label}
      </a>
    );

  return (
    <header ref={ref} className="topnav">
      <a className="brand" href={hrefFor({ page: "trips" })}>
        <span className="brand-mark" aria-hidden>
          f
        </span>
        Travel Folio
      </a>
      {tripName && <span className="nav-trip">{tripName}</span>}
      <nav className="nav-links" aria-label="Main">
        {link({ page: "trips" }, "Trips")}
        {link({ page: "references", tripId: tripId ?? "" }, "References", !tripId)}
        {link({ page: "itinerary", tripId: tripId ?? "" }, "Itinerary", !tripId)}
      </nav>
      {tripId && (
        <div className="history-controls">
          <button
            className="ghost"
            onClick={() => store.undo(tripId)}
            disabled={!labels.undo}
            title={labels.undo ? `Undo: ${labels.undo}` : "Nothing to undo"}
          >
            ↶ Undo
          </button>
          <button
            className="ghost"
            onClick={() => store.redo(tripId)}
            disabled={!labels.redo}
            title={labels.redo ? `Redo: ${labels.redo}` : "Nothing to redo"}
          >
            ↷ Redo
          </button>
        </div>
      )}
    </header>
  );
}
