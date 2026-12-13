import { useState } from "react";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Button from "./Button";
import Textarea from "./Textarea";

const MAX_NOTE = 2000;

// The recruiter's private note. initial is the saved text. onSave(text) must save and return a promise.
// The page gives this a new "key" for each application, so one candidate's text never shows on another.
function NoteEditor({ initial, disabled, onSave }) {
  const [text, setText] = useState(initial || "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const changed = text.trim() !== (initial || "").trim();

  const handleSave = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await onSave(text.trim());
      setNotice({ type: "success", text: text.trim() ? "Note saved." : "Note cleared." });
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Textarea
        label="Your private note"
        rows={5}
        maxLength={MAX_NOTE}
        value={text}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
        hint={"Only people at your company see this. The candidate never does. " + text.length + " of " + MAX_NOTE + " characters."}
      />

      <Alert tone={notice.type} className="mt-3">
        {notice.text}
      </Alert>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button onClick={handleSave} loading={busy} disabled={disabled || !changed}>
          {busy ? "Saving..." : "Save note"}
        </Button>
        {changed && !disabled && <span className="text-sm text-amber-700">You have unsaved changes.</span>}
      </div>
    </div>
  );
}

export default NoteEditor;