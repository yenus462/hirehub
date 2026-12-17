import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Button from "./Button";
import Textarea from "./Textarea";

const MIN = 5;
const MAX = 500;

// The content of the window. It is created fresh every time the window opens,
// so an old reason or error is never shown again.
function ReasonForm({ title, message, label, confirmLabel, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (reason.trim().length < MIN) {
      setError("Please give a reason of at least " + MIN + " characters.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      // The parent closes the window when this succeeds
      await onConfirm(reason.trim());
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6">
      <h2 id="reason-title" className="text-lg font-bold text-slate-900">
        {title}
      </h2>
      <p className="mt-2 text-sm text-slate-600">{message}</p>

      <Textarea
        label={label}
        className="mt-5"
        rows={4}
        maxLength={MAX}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        hint={reason.length + " of " + MAX + " characters"}
      />

      <Alert tone="error" className="mt-4">
        {error}
      </Alert>

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" loading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}

// A window that asks for a written reason. It uses the browser's native <dialog>, which keeps keyboard
// focus inside it and closes with Escape. onConfirm(reason) must return a promise; if it throws, the message is shown.
function ReasonDialog({ open, title, message, label, confirmLabel = "Confirm", onConfirm, onCancel }) {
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
      aria-labelledby="reason-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl p-0 shadow-xl backdrop:bg-black/50"
    >
      {open && <ReasonForm title={title} message={message} label={label} confirmLabel={confirmLabel} onConfirm={onConfirm} onCancel={onCancel} />}
    </dialog>
  );
}

export default ReasonDialog;