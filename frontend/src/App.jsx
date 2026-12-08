import { useEffect, useState } from "react";
import api from "./services/api";

function App() {
  const [state, setState] = useState({ status: "loading", message: "" });

  // Ask the backend if it is alive
  useEffect(() => {
    let cancelled = false;

    api
      .get("/health")
      .then((response) => {
        if (!cancelled) setState({ status: "ok", message: response.data.service });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error", message: "Cannot reach the backend." });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const badge =
    state.status === "ok"
      ? "bg-emerald-100 text-emerald-800"
      : state.status === "error"
        ? "bg-red-100 text-red-800"
        : "bg-slate-200 text-slate-700";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 font-sans">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Hire<span className="text-indigo-600">Hub</span>
        </h1>
        <p className="mt-2 text-slate-600">Foundation check</p>

        <p className={"mt-6 inline-block rounded-full px-4 py-1 text-sm font-semibold " + badge}>
          {state.status === "loading" && "Checking backend..."}
          {state.status === "ok" && "Backend connected: " + state.message}
          {state.status === "error" && state.message}
        </p>
      </div>
    </main>
  );
}

export default App;