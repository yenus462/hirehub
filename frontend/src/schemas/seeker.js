import { z } from "zod";
import { TYPE_LABEL } from "../utils/jobLabels";
import { dateInputValue, todayLocal } from "../utils/dates";

const YEAR = /^\d{4}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const required = (label, min, max) =>
  z
    .string()
    .trim()
    .min(min, label + " must be at least " + min + " characters.")
    .max(max, label + " must be at most " + max + " characters.");

const optional = (label, max) => z.string().trim().max(max, label + " must be at most " + max + " characters.");

// Every form value is text, as in a real form. The payload functions turn them into what the server expects.
// The form checks for instant feedback. The server checks everything again.

// ---------- Basic details ----------

export const profileFormSchema = z.object({
  headline: optional("Headline", 120),
  bio: optional("About you", 2000),
  location: optional("Location", 100),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || /^[0-9+\s-]{7,15}$/.test(value), "Phone must be 7 to 15 digits (you may use + - and spaces)."),
  desiredJobType: z.string().refine((value) => value === "" || Object.keys(TYPE_LABEL).includes(value), "Please choose a valid job type."),
  desiredLocation: optional("Desired location", 100),
  expectedSalary: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{1,9}$/.test(value), "Enter a whole number, or leave it empty."),
});

export function profileToFormValues(profile) {
  return {
    headline: profile.headline || "",
    bio: profile.bio || "",
    location: profile.location || "",
    phone: profile.phone || "",
    desiredJobType: profile.desiredJobType || "",
    desiredLocation: profile.desiredLocation || "",
    expectedSalary: profile.expectedSalary == null ? "" : String(profile.expectedSalary),
  };
}

export function profilePayload(values) {
  return {
    headline: values.headline,
    bio: values.bio,
    location: values.location,
    phone: values.phone,
    desiredJobType: values.desiredJobType || null,
    desiredLocation: values.desiredLocation,
    expectedSalary: values.expectedSalary === "" ? null : Number(values.expectedSalary),
  };
}

// ---------- Education ----------

export const educationFormSchema = z
  .object({
    school: required("School", 2, 120),
    degree: required("Degree", 2, 100),
    fieldOfStudy: optional("Field of study", 100),
    startYear: z.string().trim().regex(YEAR, "Enter a 4-digit year such as 2021."),
    endYear: z
      .string()
      .trim()
      .refine((value) => value === "" || YEAR.test(value), "Enter a 4-digit year, or leave it empty if you are still studying."),
    description: optional("Description", 1000),
  })
  .superRefine((entry, ctx) => {
    // Only compare years that are real years (a bad year already has its own message)
    if (YEAR.test(entry.startYear) && YEAR.test(entry.endYear) && Number(entry.endYear) < Number(entry.startYear)) {
      ctx.addIssue({ code: "custom", path: ["endYear"], message: "End year cannot be before the start year." });
    }
  });

export const emptyEducation = { school: "", degree: "", fieldOfStudy: "", startYear: "", endYear: "", description: "" };

export function educationToFormValues(entry) {
  return {
    school: entry.school,
    degree: entry.degree,
    fieldOfStudy: entry.fieldOfStudy || "",
    startYear: String(entry.startYear),
    endYear: entry.endYear == null ? "" : String(entry.endYear),
    description: entry.description || "",
  };
}

export function educationPayload(values) {
  return {
    school: values.school,
    degree: values.degree,
    fieldOfStudy: values.fieldOfStudy,
    startYear: Number(values.startYear),
    endYear: values.endYear === "" ? null : Number(values.endYear),
    description: values.description,
  };
}

// ---------- Work experience ----------

export const experienceFormSchema = z
  .object({
    title: required("Job title", 2, 100),
    company: required("Company", 2, 100),
    location: optional("Location", 100),
    startDate: z.string().trim().regex(DATE, "Choose a start date."),
    endDate: z
      .string()
      .trim()
      .refine((value) => value === "" || DATE.test(value), "Choose a valid end date."),
    isCurrent: z.boolean(),
    description: optional("Description", 2000),
  })
  .superRefine((job, ctx) => {
    const today = todayLocal();
    const add = (path, message) => ctx.addIssue({ code: "custom", path: [path], message });
    const hasStart = DATE.test(job.startDate);
    const hasEnd = DATE.test(job.endDate);

    // Dates written as 2024-06-01 compare correctly as plain text
    if (hasStart && job.startDate > today) add("startDate", "Start date cannot be in the future.");

    if (!job.isCurrent) {
      if (job.endDate === "") add("endDate", "Add an end date, or tick \"I currently work here\".");
      if (hasEnd && job.endDate > today) add("endDate", "End date cannot be in the future.");
      if (hasStart && hasEnd && job.endDate < job.startDate) add("endDate", "End date cannot be before the start date.");
    }
  });

export const emptyExperience = { title: "", company: "", location: "", startDate: "", endDate: "", isCurrent: false, description: "" };

export function experienceToFormValues(entry) {
  return {
    title: entry.title,
    company: entry.company,
    location: entry.location || "",
    startDate: dateInputValue(entry.startDate),
    endDate: dateInputValue(entry.endDate),
    isCurrent: entry.isCurrent,
    description: entry.description || "",
  };
}

export function experiencePayload(values) {
  return {
    title: values.title,
    company: values.company,
    location: values.location,
    startDate: values.startDate,
    endDate: values.isCurrent ? null : values.endDate,
    isCurrent: values.isCurrent,
    description: values.description,
  };
}