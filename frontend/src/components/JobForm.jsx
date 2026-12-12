import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { emptyJobForm, jobFormSchema, jobToFormValues } from "../schemas/job";
import { applyServerError } from "../utils/formErrors";
import { TYPE_LABEL, LEVEL_LABEL, WORK_MODE_LABEL } from "../utils/jobLabels";
import Alert from "./Alert";
import Button from "./Button";
import ButtonLink from "./ButtonLink";
import Input from "./Input";
import Select from "./Select";
import SkillsInput from "./SkillsInput";
import Textarea from "./Textarea";

const FIELD_NAMES = [
  "title", "categoryId", "type", "level", "workMode", "location", "description",
  "requirements", "responsibilities", "salaryMin", "salaryMax", "salaryCurrency", "deadline", "skills",
];

// A card with a heading, used to group fields
function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

// Create or edit a job. job is optional: with a job the form starts filled in.
// onSubmit(payload) must save and return a promise. If it throws, the message is shown on the form.
function JobForm({ categories, job, onSubmit, submitLabel, cancelTo }) {
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(jobFormSchema),
    defaultValues: job ? jobToFormValues(job) : emptyJobForm,
  });

  const submit = async (values) => {
    setServerError("");
    try {
      await onSubmit(values);
    } catch (error) {
      setServerError(applyServerError(error, setError, FIELD_NAMES));
    }
  };

  const message = (name) => errors[name] && errors[name].message;
  const skillsError = errors.skills && (errors.skills.message || (errors.skills.root && errors.skills.root.message));
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-6">
      <Section title="Basics">
        <Input label="Job title" maxLength={120} placeholder="For example Frontend Developer" error={message("title")} {...register("title")} />

        <Select label="Category" error={message("categoryId")} {...register("categoryId")}>
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        {message("categoryId") && <p role="alert" className="-mt-3 text-sm text-red-600">{message("categoryId")}</p>}

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <Select label="Job type" {...register("type")}>
              <option value="">Choose...</option>
              {Object.entries(TYPE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            {message("type") && <p role="alert" className="mt-1.5 text-sm text-red-600">{message("type")}</p>}
          </div>
          <div>
            <Select label="Experience level" {...register("level")}>
              <option value="">Choose...</option>
              {Object.entries(LEVEL_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            {message("level") && <p role="alert" className="mt-1.5 text-sm text-red-600">{message("level")}</p>}
          </div>
          <div>
            <Select label="Work mode" {...register("workMode")}>
              {Object.entries(WORK_MODE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            {message("workMode") && <p role="alert" className="mt-1.5 text-sm text-red-600">{message("workMode")}</p>}
          </div>
        </div>

        <Input label="Location" maxLength={100} placeholder="For example Addis Ababa, or Remote" error={message("location")} {...register("location")} />
      </Section>

      <Section title="Description">
        <Textarea label="About the role" rows={6} maxLength={5000} error={message("description")} {...register("description")} />
        <Textarea label="Responsibilities" rows={5} maxLength={3000} error={message("responsibilities")} {...register("responsibilities")} />
        <Textarea label="Requirements" rows={5} maxLength={3000} error={message("requirements")} {...register("requirements")} />
      </Section>

      <Section title="Pay and deadline">
        <div className="grid gap-5 sm:grid-cols-3">
          <Input label="Minimum salary (per month)" inputMode="numeric" placeholder="Optional" error={message("salaryMin")} {...register("salaryMin")} />
          <Input label="Maximum salary (per month)" inputMode="numeric" placeholder="Optional" error={message("salaryMax")} {...register("salaryMax")} />
          <Input label="Currency" maxLength={3} placeholder="ETB" error={message("salaryCurrency")} {...register("salaryCurrency")} />
        </div>
        <Input
          label="Application deadline"
          type="date"
          hint="Optional. People can apply until the end of this day."
          error={message("deadline")}
          {...register("deadline")}
        />
      </Section>

      <Section title="Skills">
        <Controller
          name="skills"
          control={control}
          render={({ field }) => <SkillsInput value={field.value} onChange={field.onChange} error={skillsError} />}
        />
      </Section>

      <Alert tone="error">{serverError}</Alert>
      {hasErrors && !serverError && <Alert tone="error">Please fix the highlighted fields and try again.</Alert>}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" loading={isSubmitting}>
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
        <ButtonLink to={cancelTo} variant="secondary" size="lg">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}

export default JobForm;