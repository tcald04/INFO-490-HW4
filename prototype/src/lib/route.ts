import { useEffect, useState } from "react";

// Hash routes work on GitHub Pages, which has no fallback for unknown paths.
//   #/trips
//   #/trip/:id/references
//   #/trip/:id/itinerary
export type Route =
  | { page: "trips" }
  | { page: "references"; tripId: string }
  | { page: "itinerary"; tripId: string };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "trip" && parts[1]) {
    if (parts[2] === "references") return { page: "references", tripId: decodeURIComponent(parts[1]) };
    if (parts[2] === "itinerary") return { page: "itinerary", tripId: decodeURIComponent(parts[1]) };
  }
  return { page: "trips" };
}

export const hrefFor = (r: Route) =>
  r.page === "trips" ? "#/trips" : `#/trip/${encodeURIComponent(r.tripId)}/${r.page}`;

export function navigate(r: Route) {
  window.location.hash = hrefFor(r);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
