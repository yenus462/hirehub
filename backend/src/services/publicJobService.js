const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");

// Jobs the public can open by their address. DRAFT and REMOVED jobs are never visible.
const VISIBLE_STATUSES = ["OPEN", "CLOSED"];

// What a job looks like in a list
const listSelect = {
  id: true,
  title: true,
  type: true,
  level: true,
  workMode: true,
  location: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  deadline: true,
  publishedAt: true,
  status: true,
  category: { select: { id: true, name: true, slug: true } },
  company: { select: { id: true, name: true, slug: true, logoUrl: true } },
  skills: { select: { skill: { select: { id: true, name: true } } } },
};

// What a job looks like on its own page: the list fields plus the long texts and more company details
const detailSelect = {
  ...listSelect,
  description: true,
  requirements: true,
  responsibilities: true,
  company: {
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      description: true,
      website: true,
      location: true,
      industry: true,
      size: true,
    },
  },
};

// Jobs people can still apply to: OPEN and the deadline has not passed
function openJobsWhere(now = new Date()) {
  return { status: "OPEN", OR: [{ deadline: null }, { deadline: { gt: now } }] };
}

function isAccepting(job, now = new Date()) {
  return job.status === "OPEN" && (!job.deadline || job.deadline.getTime() > now.getTime());
}

// savedIds: the ids of the jobs the current seeker has saved
function shapeJob(job, savedIds = new Set(), now = new Date()) {
  const { skills, ...rest } = job;
  return {
    ...rest,
    skills: skills.map((item) => item.skill).sort((a, b) => a.name.localeCompare(b.name)),
    acceptingApplications: isAccepting(job, now),
    saved: savedIds.has(job.id),
  };
}

// Which of these jobs has the viewer saved? Only seekers can save jobs.
async function savedIdsFor(viewer, jobIds) {
  if (!viewer || viewer.role !== "SEEKER" || jobIds.length === 0) return new Set();

  const rows = await prisma.savedJob.findMany({
    where: { seekerId: viewer.id, jobId: { in: jobIds } },
    select: { jobId: true },
  });
  return new Set(rows.map((row) => row.jobId));
}

const ORDER_BY = {
  newest: [{ publishedAt: { sort: "desc", nulls: "last" } }, { id: "desc" }],
  salary: [{ salaryMax: { sort: "desc", nulls: "last" } }, { id: "desc" }],
  deadline: [{ deadline: { sort: "asc", nulls: "last" } }, { id: "desc" }],
};

// Every word must match somewhere. Up to 5 words are used.
function searchConditions(search) {
  const words = search.split(/\s+/).filter(Boolean).slice(0, 5);
  return words.map((word) => ({
    OR: [
      { title: { contains: word, mode: "insensitive" } },
      { description: { contains: word, mode: "insensitive" } },
      { location: { contains: word, mode: "insensitive" } },
      { company: { name: { contains: word, mode: "insensitive" } } },
      { category: { name: { contains: word, mode: "insensitive" } } },
      { skills: { some: { skill: { name: { contains: word, mode: "insensitive" } } } } },
    ],
  }));
}

async function listJobs(query, viewer) {
  const now = new Date();
  const { page, pageSize } = query;

  const where = openJobsWhere(now);
  const and = [];

  if (query.search) and.push(...searchConditions(query.search));
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.type) where.type = { in: query.type };
  if (query.level) where.level = { in: query.level };
  if (query.workMode) where.workMode = { in: query.workMode };
  if (query.location) where.location = { contains: query.location, mode: "insensitive" };
  if (query.company) where.company = { slug: query.company };
  if (query.postedWithin) where.publishedAt = { gte: new Date(now.getTime() - query.postedWithin * 86400000) };

  // "The top of the pay range is at least this much". Jobs with no salary are left out.
  if (query.salaryMin) {
    and.push({ OR: [{ salaryMax: { gte: query.salaryMin } }, { salaryMax: null, salaryMin: { gte: query.salaryMin } }] });
  }

  if (and.length > 0) where.AND = and;

  const [total, rows] = await prisma.$transaction([
    prisma.job.count({ where }),
    prisma.job.findMany({ where, orderBy: ORDER_BY[query.sort], ...toSkipTake(page, pageSize), select: listSelect }),
  ]);

  const savedIds = await savedIdsFor(viewer, rows.map((row) => row.id));

  return {
    jobs: rows.map((row) => shapeJob(row, savedIds, now)),
    pagination: buildPagination(page, pageSize, total),
  };
}

async function getJob(jobId, viewer) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, status: { in: VISIBLE_STATUSES } },
    select: detailSelect,
  });
  if (!job) throw new AppError("Job not found.", 404);

  const savedIds = await savedIdsFor(viewer, [job.id]);
  return shapeJob(job, savedIds);
}

module.exports = {
  VISIBLE_STATUSES,
  listSelect,
  openJobsWhere,
  isAccepting,
  shapeJob,
  savedIdsFor,
  listJobs,
  getJob,
};