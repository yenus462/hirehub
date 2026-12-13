import { useState } from "react";
import { saveSkills } from "../services/seeker";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Button from "./Button";
import ProfileSection from "./ProfileSection";
import SkillsInput from "./SkillsInput";

// The seeker's skills. skills come from the profile as [{ id, name }].
// The list is edited here and saved with one button, because the server replaces the whole list.
function SkillsSection({ skills, onSaved }) {
  const savedNames = skills.map((skill) => skill.name);
  const [list, setList] = useState(savedNames);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const changed = list.length !== savedNames.length || list.some((name) => !savedNames.includes(name));

  const handleSave = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      const saved = await saveSkills(list);
      // The server may fix capital letters (react becomes React), so we show what it saved
      setList(saved.map((skill) => skill.name));
      setNotice({ type: "success", text: "Skills saved." });
      onSaved();
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ProfileSection id="skills" title="Skills" text="Add at least 3 skills. Recruiters and job recommendations use them.">
      <SkillsInput label="Add a skill" value={list} onChange={setList} max={30} />

      <Alert tone={notice.type} className="mt-4">
        {notice.text}
      </Alert>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={handleSave} loading={busy} disabled={!changed}>
          {busy ? "Saving..." : "Save skills"}
        </Button>
        {changed && <span className="text-sm text-amber-700">You have unsaved changes.</span>}
      </div>
    </ProfileSection>
  );
}

export default SkillsSection;