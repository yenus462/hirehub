import { useRef, useState } from "react";
import { removeCompanyLogo, uploadCompanyLogo } from "../services/recruiter";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Button from "./Button";
import CompanyLogo from "./CompanyLogo";
import ConfirmDialog from "./ConfirmDialog";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

// Shows the company logo with buttons to upload, replace or remove it.
// The browser checks the type and size first. The server reads the real file contents again.
function LogoUploader({ company, onChanged }) {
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
      await uploadCompanyLogo(file);
      setNotice({ type: "success", text: "Logo updated." });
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
      await removeCompanyLogo();
      setNotice({ type: "success", text: "Logo removed." });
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
        {/* key restarts the image if a new logo address replaces one that failed to load */}
        <CompanyLogo key={company.logoUrl || "none"} name={company.name} url={company.logoUrl} className="h-24 w-24 text-3xl" />

        <div>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} className="sr-only" aria-label="Choose a logo image" tabIndex={-1} />
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => inputRef.current && inputRef.current.click()} loading={busy}>
              {company.logoUrl ? "Change logo" : "Upload logo"}
            </Button>
            {company.logoUrl && (
              <Button variant="ghost" onClick={() => setConfirmRemove(true)} disabled={busy}>
                Remove logo
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP, up to 2 MB. Square images look best.</p>
        </div>
      </div>

      <Alert tone={notice.type} className="mt-4">
        {notice.text}
      </Alert>

      <ConfirmDialog
        open={confirmRemove}
        title="Remove the logo?"
        message="Your company will show its initials instead."
        confirmLabel="Remove logo"
        danger
        loading={busy}
        onConfirm={handleRemove}
        onCancel={() => setConfirmRemove(false)}
      />
    </div>
  );
}

export default LogoUploader;