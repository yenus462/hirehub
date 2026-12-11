const { z } = require("zod");
const { JobType, ExperienceLevel, WorkMode } = require("@prisma/client");
const { paginationQuery, positiveInt } = require("./common");

// The allowed values come straight from the database enums, so they can never get out of step
const JOB_TYPES = Object.values(JobType);
const LEVELS = Object.values(ExperienceLevel);
const WORK_MODES = Object.values(WorkMode);

// "FULL_TIME,PART_TIME" becomes ["FULL_TIME", "PART_TIME"]. Every item must be allowed.
function csvEnum(values, label) {
  return z
    .string()
    .trim()
    .transform((text) => [...new Set(text.split(",").map((part) => part.trim()).filter(Boolean))])
    .refine(
      (list) => list.length > 0 && list.every((item) => values.includes(item)),
      label + " must be one or more of: " + values.join(", ") + "."
    );
}

// Empty or missing values are simply not sent by the frontend
const jobSearchQuery = paginationQuery.extend({
  search: z.string().trim().max(100, "Search is too long (maximum 100 characters).").optional(),
  categoryId: positiveInt.optional(),
  type: csvEnum(JOB_TYPES, "type").optional(),
  level: csvEnum(LEVELS, "level").optional(),
  workMode: csvEnum(WORK_MODES, "workMode").optional(),
  location: z.string().trim().max(100, "Location is too long (maximum 100 characters).").optional(),
  salaryMin: z.coerce.number().int().min(0, "salaryMin cannot be negative.").max(100000000, "salaryMin is too high.").optional(),
  postedWithin: z.coerce.number().int().min(1, "postedWithin must be 1 to 90 days.").max(90, "postedWithin must be 1 to 90 days.").optional(),
  company: z
    .string()
    .trim()
    .toLowerCase()
    .max(120, "Company address is too long.")
    .regex(/^[a-z0-9-]+$/, "Invalid company address.")
    .optional(),
  sort: z.enum(["newest", "salary", "deadline"], { message: "sort must be newest, salary or deadline." }).default("newest"),
});

module.exports = { jobSearchQuery };