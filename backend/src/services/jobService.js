const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");

// What a job looks like when sent to the browser
const jobSelect = {
  id: true,
  title: true,
  description: true,
  requirements: true,
  responsibilities: true,
  type: true,
  level: true,
  workMode: true,
  location: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  deadline: true,
  status: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, slug: true } },
  company: { select: { id: true, name: true, slug: true, logoUrl: true } },
  skills: { select: { skill: { select: { id: true, name: true } } } },
  _count: { select: { applications: true } },
};

function shapeJob(job) {
  const { skills, _count, ...rest } = job;
  return {
    ...rest,
    skills: skills.map((item) => item.skill).sort((a, b) => a.name.localeCompare(b.name)),
    applicationCount: _count.applications,
  };
}

// The recruiter's company. A recruiter with no company cannot post jobs.
async function getCompanyId(userId) {
  const profile = await prisma.recruiterProfile.findUnique({ where: { userId }, select: { companyId: true } });
  if (!profile || !profile.companyId) {
    throw new AppError("Create your company profile before posting jobs.", 409);
  }
  return profile.companyId;
}

// Loads a job only if it belongs to the recruiter's company. Someone else's job looks like "not found".
async function findOwnJob(userId, jobId, select) {
  const companyId = await getCompanyId(userId);
  const job = await prisma.job.findFirst({ where: { id: jobId, companyId }, select });
  if (!job) throw new AppError("Job not found.", 404);
  return job;
}

function assertNotRemoved(job) {
  if (job.status === "REMOVED") {
    throw new AppError("This job was removed by an administrator and cannot be changed.", 403);
  }
}

function assertDeadlineInFuture(deadline) {
  if (deadline && deadline.getTime() <= Date.now()) {
    throw new AppError("The deadline must be in the future.", 400, [
      { field: "deadline", message: "The deadline must be in the future." },
    ]);
  }
}

async function assertCategory(categoryId) {
  const category = await prisma.jobCategory.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!category) {
    throw new AppError("Category not found.", 400, [{ field: "categoryId", message: "Please choose a valid category." }]);
  }
}

// Turns skill names into skill ids. Names are matched ignoring capital letters; unknown names are created.
async function resolveSkillIds(rawNames) {
  const seen = new Set();
  const names = [];
  for (const raw of rawNames) {
    const name = raw.replace(/\s+/g, " ").trim();
    const key = name.toLowerCase();
    if (name && !seen.has(key)) {
      seen.add(key);
      names.push(name);
    }
  }
  if (names.length === 0) return [];

  const find = () =>
    prisma.skill.findMany({
      where: { OR: names.map((name) => ({ name: { equals: name, mode: "insensitive" } })) },
      select: { id: true, name: true },
    });

  let existing = await find();
  const known = new Set(existing.map((skill) => skill.name.toLowerCase()));
  const missing = names.filter((name) => !known.has(name.toLowerCase()));

  if (missing.length > 0) {
    await prisma.skill.createMany({ data: missing.map((name) => ({ name })), skipDuplicates: true });
    existing = await find();
  }

  return existing.map((skill) => skill.id);
}

// The columns a job form can set
function jobFields(data) {
  return {
    title: data.title,
    description: data.description,
    requirements: data.requirements,
    responsibilities: data.responsibilities,
    type: data.type,
    level: data.level,
    workMode: data.workMode ?? "ONSITE",
    location: data.location,
    salaryMin: data.salaryMin ?? null,
    salaryMax: data.salaryMax ?? null,
    salaryCurrency: data.salaryCurrency ?? "ETB",
    deadline: data.deadline ?? null,
    categoryId: data.categoryId,
  };
}

// ---------- Recruiter operations ----------

async function listMyJobs(userId, { status, search, page, pageSize }) {
  const profile = await prisma.recruiterProfile.findUnique({ where: { userId }, select: { companyId: true } });

  // A recruiter with no company simply has no jobs yet
  if (!profile || !profile.companyId) {
    return { jobs: [], pagination: buildPagination(page, pageSize, 0) };
  }

  const where = { companyId: profile.companyId };
  if (status) where.status = status;
  if (search) where.title = { contains: search, mode: "insensitive" };

  const [total, rows] = await prisma.$transaction([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...toSkipTake(page, pageSize),
      select: jobSelect,
    }),
  ]);

  return { jobs: rows.map(shapeJob), pagination: buildPagination(page, pageSize, total) };
}

async function getMyJob(userId, jobId) {
  return shapeJob(await findOwnJob(userId, jobId, jobSelect));
}

async function createJob(userId, data) {
  const companyId = await getCompanyId(userId);
  await assertCategory(data.categoryId);
  assertDeadlineInFuture(data.deadline);

  const skillIds = await resolveSkillIds(data.skills || []);

  const job = await prisma.job.create({
    data: {
      ...jobFields(data),
      status: "DRAFT",
      companyId,
      postedById: userId,
      skills: { create: skillIds.map((skillId) => ({ skillId })) },
    },
    select: jobSelect,
  });

  return shapeJob(job);
}

async function updateJob(userId, jobId, data) {
  const existing = await findOwnJob(userId, jobId, { id: true, status: true, deadline: true });
  assertNotRemoved(existing);

  await assertCategory(data.categoryId);

  // Only a NEW deadline must be in the future. Saving an old job with its old deadline is fine.
  if (data.deadline && (!existing.deadline || existing.deadline.getTime() !== data.deadline.getTime())) {
    assertDeadlineInFuture(data.deadline);
  }

  const skillIds = await resolveSkillIds(data.skills || []);

  const job = await prisma.job.update({
    where: { id: jobId },
    data: {
      ...jobFields(data),
      // Replace the old skills with the new list, in one step
      skills: { deleteMany: {}, create: skillIds.map((skillId) => ({ skillId })) },
    },
    select: jobSelect,
  });

  return shapeJob(job);
}

async function changeStatus(userId, jobId, action) {
  const job = await findOwnJob(userId, jobId, { id: true, status: true, deadline: true, publishedAt: true });
  assertNotRemoved(job);

  let result;

  if (action === "publish") {
    if (job.status === "OPEN") throw new AppError("This job is already open.", 409);
    if (job.deadline && job.deadline.getTime() <= Date.now()) {
      throw new AppError("The deadline has passed. Edit the job and choose a new deadline before publishing.", 409);
    }

    // The guard: the status changes only if the job is still DRAFT or CLOSED.
    // With several simultaneous clicks, the database lets exactly one of them change it.
    result = await prisma.job.updateMany({
      where: { id: jobId, status: { in: ["DRAFT", "CLOSED"] } },
      data: { status: "OPEN", publishedAt: job.publishedAt ?? new Date() },
    });
  } else {
    if (job.status !== "OPEN") throw new AppError("Only an open job can be closed.", 409);

    result = await prisma.job.updateMany({
      where: { id: jobId, status: "OPEN" },
      data: { status: "CLOSED" },
    });
  }

  if (result.count !== 1) {
    throw new AppError("The job status was just changed. Please reload and try again.", 409);
  }

  return getMyJob(userId, jobId);
}

async function deleteJob(userId, jobId) {
  const job = await findOwnJob(userId, jobId, { id: true });

  const applications = await prisma.application.count({ where: { jobId: job.id } });
  if (applications > 0) {
    throw new AppError("This job has applications, so it cannot be deleted. Close it instead.", 409);
  }

  // The database also refuses (P2003) if an application arrives at the very last moment
  await prisma.job.delete({ where: { id: job.id } });
}

module.exports = { jobSelect, shapeJob, listMyJobs, getMyJob, createJob, updateJob, changeStatus, deleteJob };