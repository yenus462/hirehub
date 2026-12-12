import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { recruiterProfileSchema } from "../schemas/company";
import { updateRecruiterProfile } from "../services/recruiter";
import { applyServerError } from "../utils/formErrors";
import Alert from "./Alert";
import Button from "./Button";
import Input from "./Input";

// The recruiter's own details: job title and phone. profile is { jobTitle, phone }.
function RecruiterProfileForm({ profile }) {
  const [serverError, setServerError] = useState("");
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(recruiterProfileSchema),
    defaultValues: { jobTitle: profile.jobTitle || "", phone: profile.phone || "" },
  });

  const submit = async (values) => {
    setServerError("");
    setSaved(false);
    try {
      await updateRecruiterProfile(values);
      setSaved(true);
    } catch (error) {
      setServerError(applyServerError(error, setError, ["jobTitle", "phone"]));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Your job title" maxLength={100} placeholder="For example Talent Acquisition Lead" error={errors.jobTitle && errors.jobTitle.message} {...register("jobTitle")} />
        <Input label="Phone" type="tel" maxLength={15} placeholder="For example 0911000000" error={errors.phone && errors.phone.message} {...register("phone")} />
      </div>

      <Alert tone="error">{serverError}</Alert>
      <Alert tone="success">{saved ? "Your profile was saved." : ""}</Alert>

      <Button type="submit" loading={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save profile"}
      </Button>
    </form>
  );
}

export default RecruiterProfileForm;