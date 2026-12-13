import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { emptyExperience, experienceFormSchema, experiencePayload, experienceToFormValues } from "../schemas/seeker";
import { addExperience, deleteExperience, updateExperience } from "../services/seeker";
import { applyServerError } from "../utils/formErrors";
import { getErrorMessage } from "../utils/errors";
import { formatDayUtc } from "../utils/dates";
import Alert from "./Alert";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";
import Input from "./Input";
import ProfileSection from "./ProfileSection";
import Textarea from "./Textarea";

const FIELD_NAMES = ["title", "company", "location", "startDate", "endDate", "isCurrent", "description"];

// Add or edit one work experience entry. entry = null adds a new one.
function ExperienceForm({ entry, onDone, onCancel }) {
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(experienceFormSchema),
    defaultValues: entry ? experienceToFormValues(entry) : emptyExperience,
  });

  // useWatch re-renders this form when the tick box changes, so the end date box can switch off
  const isCurrent = useWatch({ control, name: "isCurrent" });

  const submit = async (values) => {
    setServerError("");
    try {
      const payload = experiencePayload(values);
      if (entry) await updateExperience(entry.id, payload);
      else await addExperience(payload);
      onDone();
    } catch (error) {
      setServerError(applyServerError(error, setError, FIELD_NAMES));
    }
  };

  const message = (name) => errors[name] && errors[name].message;

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5 rounded-xl border border-brand-200 bg-brand-50/40 p-5">
      <h3 className="font-bold text-slate-900">{entry ? "Edit work experience" : "Add work experience"}</h3>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Job title" maxLength={100} error={message("title")} {...register("title")} />
        <Input label="Company" maxLength={100} error={message("company")} {...register("company")} />
      </div>

      <Input label="Location" maxLength={100} placeholder="Optional" error={message("location")} {...register("location")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Start date" type="date" error={message("startDate")} {...register("startDate")} />
        <Input label="End date" type="date" disabled={isCurrent} error={message("endDate")} {...register("endDate")} />
      </div>

      <Controller
        name="isCurrent"
        control={control}
        render={({ field }) => (
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={field.value} onChange={(event) => field.onChange(event.target.checked)} className="h-4 w-4 accent-brand-600" />
            I currently work here
          </label>
        )}
      />

      <Textarea label="What did you do?" rows={4} maxLength={2000} placeholder="Optional" error={message("description")} {...register("description")} />

      <Alert tone="error">{serverError}</Alert>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Saving..." : entry ? "Save changes" : "Add experience"}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

// The list of work experience, with add, edit and delete. entries come from the profile.
function ExperienceSection({ entries, onChanged }) {
  const [editing, setEditing] = useState(null); // null, "new", or an entry id
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const editingEntry = typeof editing === "number" ? entries.find((entry) => entry.id === editing) : null;

  const handleDone = () => {
    setEditing(null);
    setNotice({ type: "success", text: "Work experience saved." });
    onChanged();
  };

  const handleDelete = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await deleteExperience(toDelete.id);
      setNotice({ type: "success", text: "Work experience deleted." });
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
      id="experience"
      title="Work experience"
      text="Your most recent job comes first."
      action={
        editing === null && (
          <Button variant="secondary" size="sm" onClick={() => setEditing("new")}>
            Add experience
          </Button>
        )
      }
    >
      <Alert tone={notice.type} className="mb-4">
        {notice.text}
      </Alert>

      {entries.length === 0 && editing === null && <p className="text-sm text-slate-600">No work experience yet. Internships and volunteering count too.</p>}

      <ul className="space-y-4">
        {entries.map((entry) =>
          editingEntry && editingEntry.id === entry.id ? (
            <li key={entry.id}>
              <ExperienceForm key={entry.id} entry={entry} onDone={handleDone} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={entry.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900">{entry.title}</h3>
                  <p className="text-sm text-slate-700">
                    {entry.company}
                    {entry.location && " · " + entry.location}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formatDayUtc(entry.startDate)} &ndash; {entry.isCurrent || !entry.endDate ? "Present" : formatDayUtc(entry.endDate)}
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
          <ExperienceForm key="new" entry={null} onDone={handleDone} onCancel={() => setEditing(null)} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this work experience?"
        message={toDelete ? "\u201C" + toDelete.title + " at " + toDelete.company + "\u201D will be removed from your profile." : ""}
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </ProfileSection>
  );
}

export default ExperienceSection;