const { Role, AccountStatus, JobStatus, ApplicationStatus } = require("@prisma/client");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");
const { getCompleteness } = require("./seekerProfileService");

const ORDER = {
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  oldest: [{ createdAt: "asc" }, { id: "asc" }],
  name: [{ name: "asc" }, { id: "asc" }],
};

function zeroed(names) {
  const counts = {};
  for (const name of names) counts[name] = 0;
  return counts;
}

// What one user looks like in a list. The password hash is never selected.
const listSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
  recruiterProfile: { select: { company: { select: { id: true, name: true, slug: true } } } },
  _count: { select: { applications: true, postedJobs: true } },
};

function shapeListItem(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    createdAt: row.createdAt,
    company: row.recruiterProfile && row.recruiterProfile.company ? row.recruiterProfile.company : null,
    applicationCount: row._count.applications,
    jobCount: row._count.postedJobs,
  };
}

// The same numbers whatever the filters are, so the tabs on the page keep their counts
async function userCounts() {
  const [roleGroups, statusGroups] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.user.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = { ALL: 0, ...zeroed(Object.values(Role)), ...zeroed(Object.values(AccountStatus)) };
  for (const row of roleGroups) {
    counts[row.role] = row._count._all;
    counts.ALL += row._count._all;
  }
  for (const row of statusGroups) counts[row.status] = row._count._all;
  return counts;
}

async function listUsers({ role, status, search, sort, page, pageSize }) {
  const where = {};
  if (role) where.role = role;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  const [total, rows] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: ORDER[sort], ...toSkipTake(page, pageSize), select: listSelect }),
  ]);

  return { users: rows.map(shapeListItem), counts: await userCounts(), pagination: buildPagination(page, pageSize, total) };
}

function groupCounts(groups, names) {
  const byStatus = zeroed(names);
  let total = 0;
  for (const group of groups) {
    byStatus[group.status] = group._count._all;
    total += group._count._all;
  }
  return { total, byStatus };
}

async function getUser(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      seekerProfile: { select: { headline: true, location: true, phone: true } },
      recruiterProfile: {
        select: { jobTitle: true, phone: true, company: { select: { id: true, name: true, slug: true, logoUrl: true } } },
      },
    },
  });
  if (!user) throw new AppError("User not found.", 404);

  let seeker = null;
  let recruiter = null;

  if (user.role === "SEEKER") {
    const [completeness, groups] = await Promise.all([
      getCompleteness(user.id),
      prisma.application.groupBy({ by: ["status"], where: { seekerId: user.id }, _count: { _all: true } }),
    ]);
    const profile = user.seekerProfile || {};
    seeker = {
      headline: profile.headline ?? null,
      location: profile.location ?? null,
      phone: profile.phone ?? null,
      completeness,
      applications: groupCounts(groups, Object.values(ApplicationStatus)),
    };
  }

  if (user.role === "RECRUITER") {
    const groups = await prisma.job.groupBy({ by: ["status"], where: { postedById: user.id }, _count: { _all: true } });
    const profile = user.recruiterProfile || {};
    recruiter = {
      jobTitle: profile.jobTitle ?? null,
      phone: profile.phone ?? null,
      company: profile.company ?? null,
      jobs: groupCounts(groups, Object.values(JobStatus)),
    };
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    seeker,
    recruiter,
  };
}

module.exports = { listUsers, getUser };