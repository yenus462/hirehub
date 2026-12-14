const { Role, AccountStatus, JobStatus, ApplicationStatus } = require("@prisma/client");
const prisma = require("../config/prisma");
const { rangeFor, buildCountSeries } = require("../utils/dateRange");

// A safety limit for the daily series. This platform never gets near it.
const MAX_ROWS = 50000;
const TOP = 5;

// groups: [{ <field>: "X", _count: { _all: 3 } }] becomes { counts: { X: 3, ... }, total }
function toCounts(groups, field, names) {
  const counts = {};
  for (const name of names) counts[name] = 0;

  let total = 0;
  for (const group of groups) {
    counts[group[field]] = group._count._all;
    total += group._count._all;
  }
  return { counts, total };
}

// The groups with the most open jobs, ties going to the lower id
function topOf(groups, key) {
  return groups
    .map((group) => ({ id: group[key], openJobs: group._count._all }))
    .sort((a, b) => b.openJobs - a.openJobs || a.id - b.id)
    .slice(0, TOP);
}

async function getStats(days) {
  const now = new Date();
  const { from, previousFrom } = rangeFor(days, now);

  const [roleGroups, userStatusGroups, jobGroups, appGroups, companyTotal, userRows, previousUsers, appRows, previousApps, openByCategory, openByCompany] =
    await Promise.all([
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
      prisma.user.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.application.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.company.count(),
      prisma.user.findMany({ where: { createdAt: { gte: from } }, select: { createdAt: true }, take: MAX_ROWS }),
      prisma.user.count({ where: { createdAt: { gte: previousFrom, lt: from } } }),
      prisma.application.findMany({ where: { appliedAt: { gte: from } }, select: { appliedAt: true }, take: MAX_ROWS }),
      prisma.application.count({ where: { appliedAt: { gte: previousFrom, lt: from } } }),
      prisma.job.groupBy({ by: ["categoryId"], where: { status: "OPEN" }, _count: { _all: true } }),
      prisma.job.groupBy({ by: ["companyId"], where: { status: "OPEN" }, _count: { _all: true } }),
    ]);

  const roles = toCounts(roleGroups, "role", Object.values(Role));
  const accountStatuses = toCounts(userStatusGroups, "status", Object.values(AccountStatus));
  const jobs = toCounts(jobGroups, "status", Object.values(JobStatus));
  const applications = toCounts(appGroups, "status", Object.values(ApplicationStatus));

  // The names of the top categories and companies
  const topCategoryRows = topOf(openByCategory, "categoryId");
  const topCompanyRows = topOf(openByCompany, "companyId");
  const [categoryNames, companyNames] = await Promise.all([
    topCategoryRows.length ? prisma.jobCategory.findMany({ where: { id: { in: topCategoryRows.map((row) => row.id) } }, select: { id: true, name: true } }) : [],
    topCompanyRows.length ? prisma.company.findMany({ where: { id: { in: topCompanyRows.map((row) => row.id) } }, select: { id: true, name: true, slug: true } }) : [],
  ]);

  const topCategories = topCategoryRows.map((row) => ({ id: row.id, name: (categoryNames.find((item) => item.id === row.id) || {}).name || "Unknown", openJobs: row.openJobs }));
  const topCompanies = topCompanyRows.map((row) => {
    const company = companyNames.find((item) => item.id === row.id) || {};
    return { id: row.id, name: company.name || "Unknown", slug: company.slug || null, openJobs: row.openJobs };
  });

  // Two daily series side by side: new users and new applications
  const usersSeries = buildCountSeries(userRows.map((row) => row.createdAt), from, days);
  const appsSeries = buildCountSeries(appRows.map((row) => row.appliedAt), from, days);
  const perDay = usersSeries.map((row, index) => ({ date: row.date, users: row.count, applications: appsSeries[index].count }));

  return {
    range: { days, from: from.toISOString(), to: now.toISOString() },
    users: { total: roles.total, ...roles.counts, ...accountStatuses.counts, inRange: userRows.length, previousPeriod: previousUsers },
    companies: { total: companyTotal },
    jobs: { total: jobs.total, ...jobs.counts },
    applications: { total: applications.total, byStatus: applications.counts, inRange: appRows.length, previousPeriod: previousApps },
    perDay,
    topCategories,
    topCompanies,
  };
}

module.exports = { getStats };