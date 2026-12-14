const { z } = require("zod");
const { JobStatus } = require("@prisma/client");
const { paginationQuery, positiveInt } = require("./common");

const JOB_STATUSES = Object.values(JobStatus);

// ?status=OPEN &search=designer &companyId=3 &categoryId=2 &sort=applications &page=2 &pageSize=10
const adminJobsQuery = paginationQuery.extend({
  status: z.enum(JOB_STATUSES, { message: "status must be one of: " + JOB_STATUSES.join(", ") + "." }).optional(),
  search: z.string().trim().max(100, "Search is too long (maximum 100 characters).").optional(),
  companyId: positiveInt.optional(),
  categoryId: positiveInt.optional(),
  sort: z.enum(["newest", "oldest", "applications"], { message: "sort must be newest, oldest or applications." }).default("newest"),
});

// The reason is written into the notification the recruiters receive
const removeJobBody = z.object({
  reason: z
    .string({ message: "A reason is required." })
    .trim()
    .min(5, "Please give a reason of at least 5 characters.")
    .max(500, "The reason must be at most 500 characters."),
});

const categoryBody = z.object({
  name: z
    .string({ message: "Category name is required." })
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(50, "Category name must be at most 50 characters."),
});

module.exports = { adminJobsQuery, removeJobBody, categoryBody };