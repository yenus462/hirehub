const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");
const { VISIBLE_STATUSES, listSelect, shapeJob, isAccepting } = require("./publicJobService");

// Saving twice is not an error: the job is simply saved.
async function saveJob(seekerId, jobId) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, status: { in: VISIBLE_STATUSES } },
    select: { id: true, status: true, deadline: true },
  });
  if (!job) throw new AppError("Job not found.", 404);

  const already = await prisma.savedJob.findUnique({
    where: { seekerId_jobId: { seekerId, jobId } },
    select: { id: true },
  });
  if (already) return { saved: true };

  // A job can only be NEWLY saved while it still accepts applications
  if (!isAccepting(job)) throw new AppError("This job is no longer open.", 409);

  try {
    await prisma.savedJob.create({ data: { seekerId, jobId } });
  } catch (error) {
    // Simultaneous saves: the database unique rule let one through, so the job IS saved
    if (error.code !== "P2002") throw error;
  }

  return { saved: true };
}

// Removing a job that is not saved is harmless
async function unsaveJob(seekerId, jobId) {
  await prisma.savedJob.deleteMany({ where: { seekerId, jobId } });
  return { saved: false };
}

async function listSaved(seekerId, { page, pageSize }) {
  // Jobs that became drafts or were removed by an administrator are hidden
  const where = { seekerId, job: { status: { in: VISIBLE_STATUSES } } };

  const [total, rows] = await prisma.$transaction([
    prisma.savedJob.count({ where }),
    prisma.savedJob.findMany({
      where,
      orderBy: [{ savedAt: "desc" }, { id: "desc" }],
      ...toSkipTake(page, pageSize),
      select: { savedAt: true, job: { select: listSelect } },
    }),
  ]);

  const savedIds = new Set(rows.map((row) => row.job.id));

  return {
    savedJobs: rows.map((row) => ({ savedAt: row.savedAt, job: shapeJob(row.job, savedIds) })),
    pagination: buildPagination(page, pageSize, total),
  };
}

module.exports = { saveJob, unsaveJob, listSaved };