import { z } from "zod";

export const COMPANY_SIZES = ["1-10 employees", "11-50 employees", "51-200 employees", "201-500 employees", "501+ employees"];

const optional = (label, max) => z.string().trim().max(max, label + " must be at most " + max + " characters.");

// The form checks for instant feedback. The server checks everything again.
export const companyFormSchema = z.object({
  name: z.string().trim().min(2, "Company name must be at least 2 characters.").max(100, "Company name must be at most 100 characters."),
  industry: optional("Industry", 100),
  location: optional("Location", 100),
  size: optional("Company size", 50),
  website: z
    .string()
    .trim()
    .max(200, "Website must be at most 200 characters.")
    .refine((value) => value === "" || /^https?:\/\/\S+\.\S+$/i.test(value), "Website must start with http:// or https://"),
  description: optional("Description", 2000),
});

export const recruiterProfileSchema = z.object({
  jobTitle: optional("Job title", 100),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || /^[0-9+\s-]{7,15}$/.test(value), "Phone must be 7 to 15 digits (you may use + - and spaces)."),
});

// Starting values for the company form. A missing company gives an empty form.
export function companyToFormValues(company) {
  return {
    name: company ? company.name : "",
    industry: (company && company.industry) || "",
    location: (company && company.location) || "",
    size: (company && company.size) || "",
    website: (company && company.website) || "",
    description: (company && company.description) || "",
  };
}