const { z } = require("zod");
const { ApplicationStatus } = require("@prisma/client");
const { paginationQuery, positiveInt } = require("./common");

// The allowed values come straight from the database enum, so they can never get out of step
const STATUSES = Object.values(ApplicationStatus);

// The seeker sends only the job and an optional cover letter.
// The status, the seeker and the recruiter note can never be set here.
const applyBody = z.object({
  jobId: z
    .number({ message: "A valid jobId is required." })
    .int("A valid jobId is required.")
    .min(1, "A valid jobId is required."),
  coverLetter: z
    .string({ message: "Cover letter must be text." })
    .trim()
    .max(3000, "Cover letter must be at most 3000 characters.")
    .nullish()
    .transform((value) => (value ? value : null)),
});

// ?status=SHORTLISTED &search=designer &page=2 &pageSize=10
const myApplicationsQuery = paginationQuery.extend({
  status: z.enum(STATUSES, { message: "status must be one of: " + STATUSES.join(", ") + "." }).optional(),
  search: z.string().trim().max(100, "Search is too long (maximum 100 characters).").optional(),
});

// For /api/applications/by-job/:jobId
const jobIdParams = z.object({ jobId: positiveInt });

module.exports = { applyBody, myApplicationsQuery, jobIdParams };