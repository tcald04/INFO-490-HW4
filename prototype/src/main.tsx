import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { StoreProvider } from "./data/StoreProvider";
import "./styles/base.css";
import "./styles/trips.css";
import "./styles/references.css";
import "./styles/itinerary.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);
