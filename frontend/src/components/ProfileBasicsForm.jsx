import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileFormSchema, profilePayload, profileToFormValues } from "../schemas/seeker";
import { updateSeekerProfile } from "../services/seeker";
import { applyServerError } from "../utils/formErrors";
import { TYPE_LABEL } from "../utils/jobLabels";
import Alert from "./Alert";
import Button from "./Button";
import Input from "./Input";
import Select from "./Select";
import Textarea from "./Textarea";

const FIELD_NAMES = ["headline", "bio", "location", "phone", "desiredJobType", "desiredLocation", "expectedSalary"];

// The basic details and job preferences. profile is the profile from the server.
function ProfileBasicsForm({ profile, onSaved }) {
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(profileFormSchema), defaultValues: profileToFormValues(profile) });

  const submit = async (values) => {
    setServerError("");
    setSaved(false);
    try {
      await updateSeekerProfile(profilePayload(values));
      setSaved(true);
      onSaved();
    } catch (error) {
      setServerError(applyServerError(error, setError, FIELD_NAMES));
    }
  };

  const message = (name) => errors[name] && errors[name].message;

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
      <Input label="Headline" maxLength={120} placeholder="For example Junior full-stack developer" error={message("headline")} {...register("headline")} />

      <Textarea label="About you" rows={5} maxLength={2000} placeholder="A few sentences about your background and goals." error={message("bio")} {...register("bio")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Where you live" maxLength={100} placeholder="For example Addis Ababa" error={message("location")} {...register("location")} />
        <Input label="Phone" type="tel" maxLength={15} placeholder="For example 0911000000" error={message("phone")} {...register("phone")} />
      </div>

      <h3 className="pt-2 text-sm font-bold uppercase tracking-wide text-slate-500">Job preferences</h3>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Select label="Preferred job type" {...register("desiredJobType")}>
            <option value="">No preference</option>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          {message("desiredJobType") && <p role="alert" className="mt-1.5 text-sm text-red-600">{message("desiredJobType")}</p>}
        </div>
        <Input label="Preferred location" maxLength={100} placeholder="For example Remote" error={message("desiredLocation")} {...register("desiredLocation")} />
      </div>

      <Input
        label="Expected salary (per month)"
        inputMode="numeric"
        placeholder="Optional"
        hint="A whole number, in your own currency."
        error={message("expectedSalary")}
        {...register("expectedSalary")}
      />

      <Alert tone="error">{serverError}</Alert>
      <Alert tone="success">{saved ? "Your details were saved." : ""}</Alert>

      <Button type="submit" loading={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save details"}
      </Button>
    </form>
  );
}

export default ProfileBasicsForm;