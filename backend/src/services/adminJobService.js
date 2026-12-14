const { JobStatus } = require("@prisma/client");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");

const ORDER = {
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  oldest: [{ createdAt: "asc" }, { id: "asc" }],
  applications: [{ applications: { _count: "desc" } }, { id: "desc" }],
};

const listSelect = {
  id: true,
  title: true,
  status: true,
  type: true,
  level: true,
  workMode: true,
  location: true,
  deadline: true,
  publishedAt: true,
  createdAt: true,
  company: { select: { id: true, name: true, slug: true, logoUrl: true } },
  category: { select: { id: true, name: true } },
  postedBy: { select: { id: true, name: true } },
  _count: { select: { applications: true } },
};

const detailSelect = {
  ...listSelect,
  description: true,
  requirements: true,
  responsibilities: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  postedBy: { select: { id: true, name: true, email: true, status: true } },
  skills: { select: { skill: { select: { id: true, name: true } } } },
};

function shape(row) {
  const { _count, skills, ...rest } = row;
  const shaped = { ...rest, applicationCount: _count.applications };
  if (skills) shaped.skills = skills.map((item) => item.skill).sort((a, b) => a.name.localeCompare(b.name));
  return shaped;
}

// The same numbers whatever the filters are, so the tabs on the page keep their counts
async function jobCounts() {
  const groups = await prisma.job.groupBy({ by: ["status"], _count: { _all: true } });
  const counts = { ALL: 0 };
  for (const name of Object.values(JobStatus)) counts[name] = 0;
  for (const group of groups) {
    counts[group.status] = group._count._all;
    counts.ALL += group._count._all;
  }
  return counts;
}

async function listJobs({ status, search, companyId, categoryId, sort, page, pageSize }) {
  const where = {};
  if (status) where.status = status;
  if (companyId) where.companyId = companyId;
  if (categoryId) where.categoryId = categoryId;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { company: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  const [total, rows] = await prisma.$transaction([
    prisma.job.count({ where }),
    prisma.job.findMany({ where, orderBy: ORDER[sort], ...toSkipTake(page, pageSize), select: listSelect }),
  ]);

  return { jobs: rows.map(shape), counts: await jobCounts(), pagination: buildPagination(page, pageSize, total) };
}

async function getJob(id) {
  const row = await prisma.job.findUnique({ where: { id }, select: detailSelect });
  if (!row) throw new AppError("Job not found.", 404);
  return shape(row);
}

// The people who must hear about a moderation decision: the poster and every recruiter of the company
async function recipientsOf(companyId, postedById) {
  const rows = await prisma.recruiterProfile.findMany({ where: { companyId }, select: { userId: true } });
  return [...new Set([postedById, ...rows.map((row) => row.userId)])];
}

async function removeJob(id, reason) {
  const job = await prisma.job.findUnique({ where: { id }, select: { id: true, title: true, status: true, companyId: true, postedById: true } });
  if (!job) throw new AppError("Job not found.", 404);
  if (job.status === "REMOVED") throw new AppError("This job was already removed.", 409);
  if (job.status === "DRAFT") throw new AppError("A draft is private, so there is nothing to remove.", 409);

  const recipients = await recipientsOf(job.companyId, job.postedById);

  await prisma.$transaction(async (tx) => {
    // The guard: the status changes only if the job is still public.
    // With several simultaneous clicks, the database lets exactly one of them change it.
    const changed = await tx.job.updateMany({ where: { id, status: { in: ["OPEN", "CLOSED"] } }, data: { status: "REMOVED" } });
    if (changed.count !== 1) throw new AppError("This job was just changed. Please reload and try again.", 409);

    // Saved in the same transaction, so there is never a removal without its notifications
    await tx.notification.createMany({
      data: recipients.map((userId) => ({
        userId,
        type: "JOB_REMOVED",
        title: "A job was removed",
        message: "An administrator removed \"" + job.title + "\". Reason: " + reason,
        link: "/recruiter/jobs",
      })),
    });
  });

  return getJob(id);
}

async function restoreJob(id) {
  const job = await prisma.job.findUnique({ where: { id }, select: { id: true, title: true, status: true, companyId: true, postedById: true } });
  if (!job) throw new AppError("Job not found.", 404);
  if (job.status !== "REMOVED") throw new AppError("Only a removed job can be restored.", 409);

  const recipients = await recipientsOf(job.companyId, job.postedById);

  await prisma.$transaction(async (tx) => {
    // The job comes back CLOSED, not OPEN, so the recruiter reviews it and reopens it on purpose
    const changed = await tx.job.updateMany({ where: { id, status: "REMOVED" }, data: { status: "CLOSED" } });
    if (changed.count !== 1) throw new AppError("This job was just changed. Please reload and try again.", 409);

    await tx.notification.createMany({
      data: recipients.map((userId) => ({
        userId,
        type: "SYSTEM",
        title: "A job was restored",
        message: "An administrator restored \"" + job.title + "\". It is closed. Review it and reopen it when you are ready.",
        link: "/recruiter/jobs",
      })),
    });
  });

  return getJob(id);
}

module.exports = { listJobs, getJob, removeJob, restoreJob };