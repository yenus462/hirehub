import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { saveJob, unsaveJob } from "../services/jobs";
import { cx } from "../utils/cx";

// A heart that saves or unsaves a job.
// - Seekers: toggles instantly, and goes back if the server refuses
// - Visitors: sent to log in
// - Recruiters and admins: not shown, because only seekers can save jobs
// onChange(saved) is called after the server accepted the change.
function SaveJobButton({ jobId, initialSaved = false, onChange, className }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);

  if (loading) return null;
  if (user && user.role !== "SEEKER") return null;

  const handleClick = async () => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }

    const next = !saved;
    setSaved(next);
    setBusy(true);
    try {
      if (next) await saveJob(jobId);
      else await unsaveJob(jobId);
      if (onChange) onChange(next);
    } catch {
      setSaved(!next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved jobs" : "Save job"}
      title={saved ? "Remove from saved jobs" : "Save job"}
      className={cx(
        "rounded-full p-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60",
        saved ? "text-red-500 hover:bg-red-50" : "text-slate-400 hover:bg-slate-100 hover:text-slate-700",
        className
      )}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  );
}

export default SaveJobButton;