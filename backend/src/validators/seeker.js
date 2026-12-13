const { z } = require("zod");
const { JobType } = require("@prisma/client");
const { skillName } = require("./skill");

const JOB_TYPES = Object.values(JobType);

const text = (label, min, max) =>
  z
    .string({ message: label + " is required." })
    .trim()
    .min(min, label + " must be at least " + min + " characters.")
    .max(max, label + " must be at most " + max + " characters.");

// Optional text. An empty box or a missing field becomes null.
const optionalText = (label, max) =>
  z
    .string({ message: label + " must be text." })
    .trim()
    .max(max, label + " must be at most " + max + " characters.")
    .nullish()
    .transform((value) => (value ? value : null));

const phone = z
  .string({ message: "Phone must be text." })
  .trim()
  .refine((value) => value === "" || /^[0-9+\-\s]{7,15}$/.test(value), "Phone must be 7 to 15 digits (you may use + - and spaces).")
  .nullish()
  .transform((value) => (value ? value : null));

// The whole basic profile is sent every time (PUT). Anything left out is cleared.
// The photo, the CV and the owner can never be set here: the upload endpoints set the files.
const profileBody = z.object({
  headline: optionalText("Headline", 120),
  bio: optionalText("About you", 2000),
  location: optionalText("Location", 100),
  phone,
  desiredJobType: z.enum(JOB_TYPES, { message: "Desired job type is not valid." }).nullish(),
  desiredLocation: optionalText("Desired location", 100),
  expectedSalary: z
    .number({ message: "Expected salary must be a number." })
    .int("Expected salary must be a whole number.")
    .min(0, "Expected salary cannot be negative.")
    .max(100000000, "Expected salary is too high.")
    .nullish(),
});

// ---------- Education ----------

const year = (label) =>
  z
    .number({ message: label + " must be a year such as 2021." })
    .int(label + " must be a whole year.")
    .min(1950, label + " must be 1950 or later.")
    .refine((value) => value <= new Date().getFullYear() + 8, label + " is too far in the future.");

const educationBody = z
  .object({
    school: text("School", 2, 120),
    degree: text("Degree", 2, 100),
    fieldOfStudy: optionalText("Field of study", 100),
    startYear: year("Start year"),
    endYear: year("End year").nullish(),
    description: optionalText("Description", 1000),
  })
  .refine((entry) => entry.endYear == null || entry.endYear >= entry.startYear, {
    message: "End year cannot be before the start year.",
    path: ["endYear"],
  });

// ---------- Work experience ----------

// A whole date such as 2024-06-01, checked to be a real day, read as midnight UTC
function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const dateOnly = (label) =>
  z
    .string({ message: label + " must be a date such as 2024-06-01." })
    .trim()
    .refine(isRealDate, label + " must be a real date such as 2024-06-01.")
    .transform((value) => new Date(value + "T00:00:00.000Z"));

// A date that was converted successfully. If a date was invalid, Zod has already reported it and the
// value is still plain text, so the checks below must skip it instead of crashing.
const isDate = (value) => value instanceof Date && !Number.isNaN(value.getTime());

const experienceBody = z
  .object({
    title: text("Job title", 2, 100),
    company: text("Company", 2, 100),
    location: optionalText("Location", 100),
    startDate: dateOnly("Start date"),
    endDate: dateOnly("End date").nullish(),
    isCurrent: z.boolean({ message: "isCurrent must be true or false." }).default(false),
    description: optionalText("Description", 2000),
  })
  .superRefine((job, ctx) => {
    // One day of tolerance, so a visitor in a time zone ahead of UTC can still enter "today"
    const limit = Date.now() + 24 * 60 * 60 * 1000;
    const problem = (path, message) => ctx.addIssue({ code: "custom", path: [path], message });

    const hasStart = isDate(job.startDate);
    const hasEnd = isDate(job.endDate);

    if (hasStart && job.startDate.getTime() > limit) problem("startDate", "Start date cannot be in the future.");

    if (job.isCurrent && job.endDate) problem("endDate", "A current job cannot have an end date.");
    if (!job.isCurrent && !job.endDate) problem("endDate", "Add an end date, or mark this as your current job.");

    if (hasStart && hasEnd && job.endDate.getTime() < job.startDate.getTime()) problem("endDate", "End date cannot be before the start date.");
    if (hasEnd && job.endDate.getTime() > limit) problem("endDate", "End date cannot be in the future.");
  });

// ---------- Skills ----------

const skillsBody = z.object({
  skills: z.array(skillName, { message: "Skills must be a list." }).max(30, "You can add at most 30 skills."),
});

module.exports = { profileBody, educationBody, experienceBody, skillsBody };