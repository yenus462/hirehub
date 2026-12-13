const { ApplicationStatus, JobStatus } = require("@prisma/client");
const prisma = require("../config/prisma");
const { DAY_MS, rangeFor, buildDailySeries, ratio } = require("../utils/dateRange");

// A safety limit for the daily chart. One company never gets near it.
const MAX_ROWS = 50000;
const WAITING_DAYS = 3;
const CLOSING_SOON_DAYS = 7;

// "Shortlisted or further", by current status
const PROGRESSED = ["SHORTLISTED", "INTERVIEW", "SELECTED", "HIRED"];

function zeroed(names) {
  const counts = {};
  for (const name of names) counts[name] = 0;
  return counts;
}

// Builds the whole answer from plain numbers. It does no database work, so an empty company uses it too.
function buildOverview({ hasCompany, days, now, from, jobGroups, appGroups, rangeDates, previousCount, waiting, closingSoon, topJobs }) {
  const jobs = { ...zeroed(Object.values(JobStatus)), total: 0 };
  for (const group of jobGroups) {
    jobs[group.status] = group._count._all;
    jobs.total += group._count._all;
  }

  const byStatus = zeroed(Object.values(ApplicationStatus));
  let total = 0;
  for (const group of appGroups) {
    byStatus[group.status] = group._count._all;
    total += group._count._all;
  }

  const considered = total - byStatus.WITHDRAWN;
  const progressed = PROGRESSED.reduce((sum, status) => sum + byStatus[status], 0);

  return {
    hasCompany,
    range: { days, from: from.toISOString(), to: now.toISOString() },
    jobs,
    applications: {
      total,
      withdrawn: byStatus.WITHDRAWN,
      active: byStatus.APPLIED + byStatus.SHORTLISTED + byStatus.INTERVIEW + byStatus.SELECTED,
      byStatus,
      inRange: rangeDates.length,
      previousPeriod: previousCount,
      progressRate: ratio(progressed, considered),
      hireRate: ratio(byStatus.HIRED, considered),
    },
    attention: { waitingForReview: waiting, jobsClosingSoon: closingSoon },
    perDay: buildDailySeries(rangeDates, from, days),
    topJobs,
  };
}

async function getOverview(userId, days) {
  const now = new Date();
  const { from, previousFrom } = rangeFor(days, now);

  const profile = await prisma.recruiterProfile.findUnique({ where: { userId }, select: { companyId: true } });
  const companyId = profile ? profile.companyId : null;

  const empty = { days, now, from, jobGroups: [], appGroups: [], rangeDates: [], previousCount: 0, waiting: 0, closingSoon: 0, topJobs: [] };
  if (!companyId) return buildOverview({ hasCompany: false, ...empty });

  const inCompany = { job: { companyId } };

  const [jobGroups, appGroups, rangeRows, previousCount, waiting, closingSoon, topRows] = await Promise.all([
    prisma.job.groupBy({ by: ["status"], where: { companyId }, _count: { _all: true } }),
    prisma.application.groupBy({ by: ["status"], where: inCompany, _count: { _all: true } }),
    prisma.application.findMany({ where: { ...inCompany, appliedAt: { gte: from } }, select: { appliedAt: true }, take: MAX_ROWS }),
    prisma.application.count({ where: { ...inCompany, appliedAt: { gte: previousFrom, lt: from } } }),
    // Applied, not reviewed for more than 3 days. Removed and draft jobs do not count.
    prisma.application.count({
      where: {
        status: "APPLIED",
        appliedAt: { lt: new Date(now.getTime() - WAITING_DAYS * DAY_MS) },
        job: { companyId, status: { in: ["OPEN", "CLOSED"] } },
      },
    }),
    prisma.job.count({
      where: { companyId, status: "OPEN", deadline: { gt: now, lte: new Date(now.getTime() + CLOSING_SOON_DAYS * DAY_MS) } },
    }),
    // The jobs with the most applications. Ties go to the older job.
    prisma.job.findMany({
      where: { companyId },
      orderBy: [{ applications: { _count: "desc" } }, { id: "asc" }],
      take: 5,
      select: { id: true, title: true, status: true, _count: { select: { applications: true } } },
    }),
  ]);

  // Jobs without any application are not "top" jobs
  const topWithApplications = topRows.filter((row) => row._count.applications > 0);
  const topIds = topWithApplications.map((row) => row.id);

  const perJob = topIds.length
    ? await prisma.application.groupBy({ by: ["jobId", "status"], where: { jobId: { in: topIds } }, _count: { _all: true } })
    : [];

  const topJobs = topWithApplications.map((row) => {
    const counts = zeroed(Object.values(ApplicationStatus));
    for (const group of perJob) {
      if (group.jobId === row.id) counts[group.status] = group._count._all;
    }
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      applications: row._count.applications,
      waiting: counts.APPLIED,
      progressed: PROGRESSED.reduce((sum, status) => sum + counts[status], 0),
      hired: counts.HIRED,
    };
  });

  return buildOverview({
    hasCompany: true,
    days,
    now,
    from,
    jobGroups,
    appGroups,
    rangeDates: rangeRows.map((row) => row.appliedAt),
    previousCount,
    waiting,
    closingSoon,
    topJobs,
  });
}

module.exports = { getOverview };