import { z } from "zod";
import { TYPE_LABEL, LEVEL_LABEL, WORK_MODE_LABEL } from "../utils/jobLabels";

const text = (label, min, max) =>
  z
    .string()
    .trim()
    .min(min, label + " must be at least " + min + " characters.")
    .max(max, label + " must be at most " + max + " characters.");

// A salary box holds text. Empty means "no salary shown"; otherwise a whole number.
const salary = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\d{1,9}$/.test(value), "Enter a whole number, or leave it empty.")
  .transform((value) => (value === "" ? null : Number(value)));

// The form checks for instant feedback. The server checks everything again.
export const jobFormSchema = z
  .object({
    title: text("Title", 3, 120),
    categoryId: z
      .string()
      .regex(/^[1-9]\d*$/, "Please choose a category.")
      .transform(Number),
    type: z.enum(Object.keys(TYPE_LABEL), { message: "Please choose a job type." }),
    level: z.enum(Object.keys(LEVEL_LABEL), { message: "Please choose an experience level." }),
    workMode: z.enum(Object.keys(WORK_MODE_LABEL), { message: "Please choose a work mode." }),
    location: text("Location", 2, 100),
    description: text("Description", 20, 5000),
    requirements: text("Requirements", 10, 3000),
    responsibilities: text("Responsibilities", 10, 3000),
    salaryMin: salary,
    salaryMax: salary,
    salaryCurrency: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/, "Use a 3-letter currency code such as ETB.")
      .transform((value) => value.toUpperCase()),
    deadline: z
      .string()
      .trim()
      .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), "Choose a valid date.")
      .transform((value) => (value === "" ? null : value)),
    skills: z.array(z.string()).max(15, "A job can have at most 15 skills."),
  })
  .refine((job) => job.salaryMin === null || job.salaryMax === null || job.salaryMin <= job.salaryMax, {
    message: "Minimum salary cannot be higher than maximum salary.",
    path: ["salaryMin"],
  });

// The values of a brand-new form
export const emptyJobForm = {
  title: "",
  categoryId: "",
  type: "",
  level: "",
  workMode: "ONSITE",
  location: "",
  description: "",
  requirements: "",
  responsibilities: "",
  salaryMin: "",
  salaryMax: "",
  salaryCurrency: "ETB",
  deadline: "",
  skills: [],
};

// Turns a job from the server into form values (everything becomes text, as in a form)
export function jobToFormValues(job) {
  return {
    title: job.title,
    categoryId: String(job.category.id),
    type: job.type,
    level: job.level,
    workMode: job.workMode,
    location: job.location,
    description: job.description,
    requirements: job.requirements,
    responsibilities: job.responsibilities,
    salaryMin: job.salaryMin == null ? "" : String(job.salaryMin),
    salaryMax: job.salaryMax == null ? "" : String(job.salaryMax),
    salaryCurrency: job.salaryCurrency,
    // The server stores a date-only deadline as the end of that day (UTC), so the first 10 characters are the date
    deadline: job.deadline ? job.deadline.slice(0, 10) : "",
    skills: job.skills.map((skill) => skill.name),
  };
}