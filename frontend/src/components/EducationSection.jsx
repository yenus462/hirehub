import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { educationFormSchema, educationPayload, educationToFormValues, emptyEducation } from "../schemas/seeker";
import { addEducation, deleteEducation, updateEducation } from "../services/seeker";
import { applyServerError } from "../utils/formErrors";
import { getErrorMessage } from "../utils/errors";
import Alert from "./Alert";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";
import Input from "./Input";
import ProfileSection from "./ProfileSection";
import Textarea from "./Textarea";

const FIELD_NAMES = ["school", "degree", "fieldOfStudy", "startYear", "endYear", "description"];

// Add or edit one education entry. entry = null adds a new one.
function EducationForm({ entry, onDone, onCancel }) {
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(educationFormSchema),
    defaultValues: entry ? educationToFormValues(entry) : emptyEducation,
  });

  const submit = async (values) => {
    setServerError("");
    try {
      const payload = educationPayload(values);
      if (entry) await updateEducation(entry.id, payload);
      else await addEducation(payload);
      onDone();
    } catch (error) {
      setServerError(applyServerError(error, setError, FIELD_NAMES));
    }
  };

  const message = (name) => errors[name] && errors[name].message;

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5 rounded-xl border border-brand-200 bg-brand-50/40 p-5">
      <h3 className="font-bold text-slate-900">{entry ? "Edit education" : "Add education"}</h3>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="School" maxLength={120} error={message("school")} {...register("school")} />
        <Input label="Degree" maxLength={100} placeholder="For example BSc" error={message("degree")} {...register("degree")} />
      </div>

      <Input label="Field of study" maxLength={100} placeholder="Optional" error={message("fieldOfStudy")} {...register("fieldOfStudy")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Start year" inputMode="numeric" maxLength={4} placeholder="For example 2021" error={message("startYear")} {...register("startYear")} />
        <Input label="End year" inputMode="numeric" maxLength={4} placeholder="Leave empty if still studying" error={message("endYear")} {...register("endYear")} />
      </div>

      <Textarea label="Notes" rows={3} maxLength={1000} placeholder="Optional" error={message("description")} {...register("description")} />

      <Alert tone="error">{serverError}</Alert>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Saving..." : entry ? "Save changes" : "Add education"}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

// The list of education, with add, edit and delete. entries come from the profile.
function EducationSection({ entries, onChanged }) {
  const [editing, setEditing] = useState(null); // null, "new", or an entry id
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const editingEntry = typeof editing === "number" ? entries.find((entry) => entry.id === editing) : null;

  const handleDone = () => {
    setEditing(null);
    setNotice({ type: "success", text: "Education saved." });
    onChanged();
  };

  const handleDelete = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await deleteEducation(toDelete.id);
      setNotice({ type: "success", text: "Education deleted." });
      onChanged();
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  };

  return (
    <ProfileSection
      id="education"
      title="Education"
      text="Schools, universities and training."
      action={
        editing === null && (
          <Button variant="secondary" size="sm" onClick={() => setEditing("new")}>
            Add education
          </Button>
        )
      }
    >
      <Alert tone={notice.type} className="mb-4">
        {notice.text}
      </Alert>

      {entries.length === 0 && editing === null && <p className="text-sm text-slate-600">No education added yet.</p>}

      <ul className="space-y-4">
        {entries.map((entry) =>
          editingEntry && editingEntry.id === entry.id ? (
            <li key={entry.id}>
              <EducationForm key={entry.id} entry={entry} onDone={handleDone} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={entry.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900">
                    {entry.degree}
                    {entry.fieldOfStudy && " in " + entry.fieldOfStudy}
                  </h3>
                  <p className="text-sm text-slate-700">{entry.school}</p>
                  <p className="text-sm text-slate-500">
                    {entry.startYear} &ndash; {entry.endYear == null ? "present" : entry.endYear}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setEditing(entry.id)} disabled={editing !== null}>
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setToDelete(entry)} disabled={editing !== null}>
                    Delete
                  </Button>
                </div>
              </div>
              {entry.description && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{entry.description}</p>}
            </li>
          )
        )}
      </ul>

      {editing === "new" && (
        <div className="mt-4">
          <EducationForm key="new" entry={null} onDone={handleDone} onCancel={() => setEditing(null)} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this education?"
        message={toDelete ? "\u201C" + toDelete.degree + ", " + toDelete.school + "\u201D will be removed from your profile." : ""}
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </ProfileSection>
  );
}

export default EducationSection;