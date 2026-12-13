import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { applyToJob } from "../services/applications";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Button from "./Button";
import Textarea from "./Textarea";

const MAX_LETTER = 3000;

// The content of the window. It is created fresh every time the window opens,
// so an old cover letter or error is never shown again.
function ApplyForm({ job, onApplied, onCancel }) {
  const [letter, setLetter] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const needsProfile = error.startsWith("Please complete your profile");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await applyToJob(job.id, letter.trim());
      onApplied();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6">
      <h2 id="apply-title" className="text-lg font-bold text-slate-900">
        Apply for {job.title}
      </h2>
      <p className="mt-1 text-sm text-slate-600">Your profile and CV are shared with the recruiter. A short message helps you stand out.</p>

      <Textarea
        label="Cover letter (optional)"
        className="mt-5"
        rows={7}
        maxLength={MAX_LETTER}
        value={letter}
        onChange={(event) => setLetter(event.target.value)}
        hint={letter.length + " of " + MAX_LETTER + " characters"}
      />

      <Alert tone="error" className="mt-4">
        {error}
      </Alert>
      {needsProfile && (
        <p className="mt-3 text-sm">
          <Link to="/seeker/profile" className="font-semibold text-brand-700 hover:underline">
            Complete my profile
          </Link>
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          {busy ? "Sending..." : "Send application"}
        </Button>
      </div>
    </form>
  );
}

// A window with the cover letter box. It uses the browser's native <dialog>, which keeps keyboard
// focus inside it and closes with Escape. The parent controls it with the "open" prop.
function ApplyDialog({ open, job, onApplied, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="apply-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl p-0 shadow-xl backdrop:bg-slate-900/50"
    >
      {open && <ApplyForm job={job} onApplied={onApplied} onCancel={onCancel} />}
    </dialog>
  );
}

export default ApplyDialog;