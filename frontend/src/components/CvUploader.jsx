import { useRef, useState } from "react";
import { removeCv, uploadCv } from "../services/seeker";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";

const MAX_BYTES = 5 * 1024 * 1024;

// The CV (a PDF) with buttons to upload, replace or remove it.
// The browser checks the type and size first. The server reads the real file contents again.
function CvUploader({ profile, onChanged }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const handleFile = async (event) => {
    const file = event.target.files && event.target.files[0];
    // Clear the box, so choosing the same file again still triggers this handler
    event.target.value = "";
    if (!file) return;

    if (file.type !== "application/pdf") {
      setNotice({ type: "error", text: "Please choose a PDF file." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setNotice({ type: "error", text: "The file is too large. The maximum size is 5 MB." });
      return;
    }

    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await uploadCv(file);
      setNotice({ type: "success", text: "CV updated." });
      onChanged();
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await removeCv();
      setNotice({ type: "success", text: "CV removed." });
      onChanged();
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy(false);
      setConfirmRemove(false);
    }
  };

  return (
    <div>
      {profile.cvUrl ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="break-words text-sm font-semibold text-slate-900">{profile.cvFileName || "CV.pdf"}</p>
          <a href={profile.cvUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">
            View CV
          </a>
        </div>
      ) : (
        <p className="text-sm text-slate-600">No CV uploaded yet. Recruiters like to see one.</p>
      )}

      <input ref={inputRef} type="file" accept="application/pdf" onChange={handleFile} className="sr-only" aria-label="Choose a CV file" tabIndex={-1} />
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => inputRef.current && inputRef.current.click()} loading={busy}>
          {profile.cvUrl ? "Replace CV" : "Upload CV"}
        </Button>
        {profile.cvUrl && (
          <Button variant="ghost" onClick={() => setConfirmRemove(true)} disabled={busy}>
            Remove
          </Button>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">PDF only, up to 5 MB.</p>

      <Alert tone={notice.type} className="mt-4">
        {notice.text}
      </Alert>

      <ConfirmDialog
        open={confirmRemove}
        title="Remove your CV?"
        message="Recruiters will no longer be able to open it."
        confirmLabel="Remove CV"
        danger
        loading={busy}
        onConfirm={handleRemove}
        onCancel={() => setConfirmRemove(false)}
      />
    </div>
  );
}

export default CvUploader;