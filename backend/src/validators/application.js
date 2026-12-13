const { z } = require("zod");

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

module.exports = { applyBody };