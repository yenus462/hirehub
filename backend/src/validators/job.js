const { z } = require("zod");
const { paginationQuery } = require("./common");

const JOB_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "FREELANCE"];
const LEVELS = ["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD"];
const WORK_MODES = ["ONSITE", "REMOTE", "HYBRID"];
const STATUSES = ["DRAFT", "OPEN", "CLOSED", "REMOVED"];

const text = (label, min, max) =>
  z
    .string({ message: label + " is required." })
    .trim()
    .min(min, label + " must be at least " + min + " characters.")
    .max(max, label + " must be at most " + max + " characters.");

const salary = z
  .number({ message: "Salary must be a number." })
  .int("Salary must be a whole number.")
  .min(0, "Salary cannot be negative.")
  .max(100000000, "Salary is too high.")
  .nullish();

// "2026-12-31" means the END of that day (UTC). A full date and time is also accepted.
const deadline = z
  .string({ message: "Deadline must be a date such as 2026-12-31." })
  .trim()
  .refine((value) => /^\d{4}-\d{2}-\d{2}(T.+)?$/.test(value) && !Number.isNaN(Date.parse(value)), "Deadline must be a date such as 2026-12-31.")
  .transform((value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T23:59:59.999Z") : new Date(value)))
  .nullish();

// Letters, numbers, spaces and + # . - / & ( ) only
const skillName = z
  .string({ message: "Each skill must be text." })
  .trim()
  .regex(/^[\p{L}\p{N} +#.\-\/&()]{1,40}$/u, "Skill names may contain letters, numbers, spaces and + # . - / & ( ), up to 40 characters.");

// The whole job is sent every time (PUT). The company, the poster and the status can never be set here.
const jobBody = z
  .object({
    title: text("Title", 3, 120),
    categoryId: z.number({ message: "Please choose a category." }).int("Please choose a category.").min(1, "Please choose a category."),
    type: z.enum(JOB_TYPES, { message: "Please choose a job type." }),
    level: z.enum(LEVELS, { message: "Please choose an experience level." }),
    workMode: z.enum(WORK_MODES, { message: "Please choose a work mode." }).default("ONSITE"),
    location: text("Location", 2, 100),
    description: text("Description", 20, 5000),
    requirements: text("Requirements", 10, 3000),
    responsibilities: text("Responsibilities", 10, 3000),
    salaryMin: salary,
    salaryMax: salary,
    salaryCurrency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code such as ETB.")
      .default("ETB"),
    deadline,
    skills: z.array(skillName, { message: "Skills must be a list." }).max(15, "A job can have at most 15 skills.").default([]),
  })
  .refine((job) => job.salaryMin == null || job.salaryMax == null || job.salaryMin <= job.salaryMax, {
    message: "Minimum salary cannot be higher than maximum salary.",
    path: ["salaryMin"],
  });

const jobStatusBody = z.object({
  action: z.enum(["publish", "close"], { message: "Action must be publish or close." }),
});

const myJobsQuery = paginationQuery.extend({
  status: z.enum(STATUSES, { message: "Status must be DRAFT, OPEN, CLOSED or REMOVED." }).optional(),
  search: z.string().trim().max(100, "Search is too long (maximum 100 characters).").optional(),
});

const skillsQuery = z.object({
  search: z.string().trim().max(50, "Search is too long (maximum 50 characters).").optional(),
});

module.exports = { jobBody, jobStatusBody, myJobsQuery, skillsQuery };