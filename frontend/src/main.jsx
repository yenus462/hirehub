import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import "./styles/theme.css";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import OfflineBanner from "./components/OfflineBanner.jsx";
import RouteAnnouncer from "./components/RouteAnnouncer.jsx";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { NotificationsProvider } from "./context/NotificationsProvider.jsx";
import { ToastProvider } from "./context/ToastProvider.jsx";

// The accessibility auditor exists only while developing. The production build removes this line.
if (import.meta.env.DEV) import("./devAudit.js");

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <NotificationsProvider>
              <OfflineBanner />
              <RouteAnnouncer />
              <App />
            </NotificationsProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);