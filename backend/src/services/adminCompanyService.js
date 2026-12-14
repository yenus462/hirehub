const { JobStatus } = require("@prisma/client");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const storage = require("./storageService");
const { toSkipTake, buildPagination } = require("../utils/pagination");

function zeroedJobs() {
  const counts = { total: 0 };
  for (const name of Object.values(JobStatus)) counts[name] = 0;
  return counts;
}

// groups: [{ status, _count: { _all } }]
function jobCounts(groups) {
  const counts = zeroedJobs();
  for (const group of groups) {
    counts[group.status] = group._count._all;
    counts.total += group._count._all;
  }
  return counts;
}

const listSelect = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  industry: true,
  location: true,
  size: true,
  createdAt: true,
  _count: { select: { recruiters: true } },
};

async function listCompanies({ search, sort, page, pageSize }) {
  const where = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { industry: { contains: search, mode: "insensitive" } },
      { location: { contains: search, mode: "insensitive" } },
    ];
  }

  const orderBy =
    sort === "newest"
      ? [{ createdAt: "desc" }, { id: "desc" }]
      : sort === "jobs"
        ? [{ jobs: { _count: "desc" } }, { name: "asc" }, { id: "asc" }]
        : [{ name: "asc" }, { id: "asc" }];

  const [total, rows] = await prisma.$transaction([
    prisma.company.count({ where }),
    prisma.company.findMany({ where, orderBy, ...toSkipTake(page, pageSize), select: listSelect }),
  ]);

  // One query gives the job numbers of every company on this page
  const ids = rows.map((row) => row.id);
  const groups = ids.length
    ? await prisma.job.groupBy({ by: ["companyId", "status"], where: { companyId: { in: ids } }, _count: { _all: true } })
    : [];

  const companies = rows.map((row) => {
    const { _count, ...rest } = row;
    return { ...rest, recruiterCount: _count.recruiters, jobs: jobCounts(groups.filter((group) => group.companyId === row.id)) };
  });

  return { companies, pagination: buildPagination(page, pageSize, total) };
}

async function getCompany(id) {
  const company = await prisma.company.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      logoUrl: true,
      website: true,
      location: true,
      industry: true,
      size: true,
      createdAt: true,
      recruiters: {
        orderBy: { id: "asc" },
        select: { jobTitle: true, user: { select: { id: true, name: true, email: true, status: true } } },
      },
    },
  });
  if (!company) throw new AppError("Company not found.", 404);

  const [groups, applicationCount] = await Promise.all([
    prisma.job.groupBy({ by: ["status"], where: { companyId: id }, _count: { _all: true } }),
    prisma.application.count({ where: { job: { companyId: id } } }),
  ]);

  const { recruiters, ...rest } = company;
  return {
    ...rest,
    recruiters: recruiters.map((item) => ({ ...item.user, jobTitle: item.jobTitle })),
    jobs: jobCounts(groups),
    applicationCount,
  };
}

// Removes an inappropriate logo and tells the company's recruiters. Removing a missing logo is harmless.
async function removeLogo(id) {
  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true, logoUrl: true } });
  if (!company) throw new AppError("Company not found.", 404);

  if (!company.logoUrl) return { removed: false, company: await getCompany(id) };

  const recruiters = await prisma.recruiterProfile.findMany({ where: { companyId: id }, select: { userId: true } });

  const removed = await prisma.$transaction(async (tx) => {
    // The guard: the logo is cleared only if it is still the one we read
    const changed = await tx.company.updateMany({ where: { id, logoUrl: company.logoUrl }, data: { logoUrl: null } });
    if (changed.count !== 1) return false;

    if (recruiters.length > 0) {
      await tx.notification.createMany({
        data: recruiters.map((recruiter) => ({
          userId: recruiter.userId,
          type: "SYSTEM",
          title: "Company logo removed",
          message: "An administrator removed the logo of " + company.name + " because it did not follow the platform rules. You can upload a new one.",
          link: "/recruiter/company",
        })),
      });
    }
    return true;
  });

  // The file is deleted from storage only after the database change succeeded
  if (removed) await storage.deleteByUrl(company.logoUrl);

  return { removed, company: await getCompany(id) };
}

module.exports = { listCompanies, getCompany, removeLogo };