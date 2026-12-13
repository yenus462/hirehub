import { useRef, useState } from "react";
import { removePhoto, uploadPhoto } from "../services/seeker";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Avatar from "./Avatar";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

// The profile photo with buttons to upload, replace or remove it.
// The browser checks the type and size first. The server reads the real file contents again.
function PhotoUploader({ profile, onChanged }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const handleFile = async (event) => {
    const file = event.target.files && event.target.files[0];
    // Clear the box, so choosing the same file again still triggers this handler
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setNotice({ type: "error", text: "Please choose a JPG, PNG or WebP image." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setNotice({ type: "error", text: "The image is too large. The maximum size is 2 MB." });
      return;
    }

    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await uploadPhoto(file);
      setNotice({ type: "success", text: "Photo updated." });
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
      await removePhoto();
      setNotice({ type: "success", text: "Photo removed." });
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
      <div className="flex flex-wrap items-center gap-5">
        {/* key restarts the image if a new address replaces one that failed to load */}
        <Avatar key={profile.photoUrl || "none"} name={profile.user.name} url={profile.photoUrl} />

        <div>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} className="sr-only" aria-label="Choose a profile photo" tabIndex={-1} />
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => inputRef.current && inputRef.current.click()} loading={busy}>
              {profile.photoUrl ? "Change photo" : "Upload photo"}
            </Button>
            {profile.photoUrl && (
              <Button variant="ghost" onClick={() => setConfirmRemove(true)} disabled={busy}>
                Remove
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP, up to 2 MB.</p>
        </div>
      </div>

      <Alert tone={notice.type} className="mt-4">
        {notice.text}
      </Alert>

      <ConfirmDialog
        open={confirmRemove}
        title="Remove your photo?"
        message="Your initials will be shown instead."
        confirmLabel="Remove photo"
        danger
        loading={busy}
        onConfirm={handleRemove}
        onCancel={() => setConfirmRemove(false)}
      />
    </div>
  );
}

export default PhotoUploader;