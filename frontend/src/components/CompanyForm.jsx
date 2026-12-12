import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { COMPANY_SIZES, companyFormSchema, companyToFormValues } from "../schemas/company";
import { createCompany, updateCompany } from "../services/recruiter";
import { applyServerError } from "../utils/formErrors";
import Alert from "./Alert";
import Button from "./Button";
import Input from "./Input";
import Select from "./Select";
import Textarea from "./Textarea";

const FIELD_NAMES = ["name", "industry", "location", "size", "website", "description"];

// Create or edit the recruiter's company. company is null until one exists.
// onSaved() runs after a successful save, so the page can load the company again.
function CompanyForm({ company, onSaved }) {
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(companyFormSchema),
    defaultValues: companyToFormValues(company),
  });

  // A size that is not in our list (for example set by an older version) is kept as an extra choice
  const sizes = company && company.size && !COMPANY_SIZES.includes(company.size) ? [company.size, ...COMPANY_SIZES] : COMPANY_SIZES;
  const exists = Boolean(company);

  const submit = async (values) => {
    setServerError("");
    setSuccess("");
    try {
      if (exists) await updateCompany(values);
      else await createCompany(values);
      setSuccess(exists ? "Your company was saved." : "Your company was created. You can now post jobs.");
      onSaved();
    } catch (error) {
      setServerError(applyServerError(error, setError, FIELD_NAMES));
    }
  };

  const message = (name) => errors[name] && errors[name].message;

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
      <Input label="Company name" maxLength={100} error={message("name")} {...register("name")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Industry" maxLength={100} placeholder="For example Software" error={message("industry")} {...register("industry")} />
        <Input label="Location" maxLength={100} placeholder="For example Addis Ababa" error={message("location")} {...register("location")} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Select label="Company size" {...register("size")}>
            <option value="">Not specified</option>
            {sizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
          {message("size") && <p role="alert" className="mt-1.5 text-sm text-red-600">{message("size")}</p>}
        </div>
        <Input label="Website" maxLength={200} placeholder="https://example.com" error={message("website")} {...register("website")} />
      </div>

      <Textarea label="About the company" rows={6} maxLength={2000} error={message("description")} {...register("description")} />

      <Alert tone="error">{serverError}</Alert>
      <Alert tone="success">{success}</Alert>

      <Button type="submit" loading={isSubmitting}>
        {isSubmitting ? "Saving..." : exists ? "Save company" : "Create company"}
      </Button>
    </form>
  );
}

export default CompanyForm;