const { z } = require("zod");
const { ApplicationStatus } = require("@prisma/client");
const { paginationQuery } = require("./common");

// The allowed values come straight from the database enum, so they can never get out of step
const STATUSES = Object.values(ApplicationStatus);

// The moves a recruiter can ask for. APPLIED and WITHDRAWN are never set by a recruiter.
const SETTABLE = ["SHORTLISTED", "INTERVIEW", "SELECTED", "HIRED", "REJECTED"];

// ?status=SHORTLISTED &search=abel &sort=oldest &page=2 &pageSize=10
const applicantsQuery = paginationQuery.extend({
  status: z.enum(STATUSES, { message: "status must be one of: " + STATUSES.join(", ") + "." }).optional(),
  search: z.string().trim().max(100, "Search is too long (maximum 100 characters).").optional(),
  sort: z.enum(["newest", "oldest"], { message: "sort must be newest or oldest." }).default("newest"),
});

const applicantStatusBody = z.object({
  status: z.enum(SETTABLE, { message: "status must be one of: " + SETTABLE.join(", ") + "." }),
});

// The whole note is sent every time (PUT). An empty or missing note clears it.
const applicantNoteBody = z.object({
  note: z
    .string({ message: "Note must be text." })
    .trim()
    .max(2000, "Note must be at most 2000 characters.")
    .nullish()
    .transform((value) => (value ? value : null)),
});

module.exports = { applicantsQuery, applicantStatusBody, applicantNoteBody };