const { ApplicationStatus } = require("@prisma/client");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");
const { VISIBLE_STATUSES, isAccepting } = require("./publicJobService");
const { getCompleteness } = require("./seekerProfileService");

// A seeker needs at least this much of the profile filled in before applying
const MIN_PROFILE_PERCENT = 30;

// An application can be withdrawn while it is still in progress
const WITHDRAWABLE = ["APPLIED", "SHORTLISTED", "INTERVIEW"];
const DECIDED_WORD = { SELECTED: "selected", HIRED: "hired", REJECTED: "rejected" };

const ALREADY_APPLIED = "You have already applied to this job.";

// What an application looks like when sent to the seeker.
// The recruiter's private note is NOT in this list, so a seeker can never read it.
const applicationSelect = {
  id: true,
  status: true,
  coverLetter: true,
  appliedAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      title: true,
      status: true,
      deadline: true,
      location: true,
      type: true,
      company: { select: { id: true, name: true, slug: true, logoUrl: true } },
    },
  },
};

function shapeApplication(application) {
  return {
    ...application,
    canWithdraw: WITHDRAWABLE.includes(application.status),
    job: { ...application.job, acceptingApplications: isAccepting(application.job) },
  };
}

async function getOwnApplication(seekerId, applicationId) {
  const application = await prisma.application.findFirst({
    where: { id: applicationId, seekerId },
    select: applicationSelect,
  });
  if (!application) throw new AppError("Application not found.", 404);
  return shapeApplication(application);
}

// ---------- Tracking ----------

// My applications, newest first, with a count for every status (the counts ignore the filters)
async function listMine(seekerId, { status, search, page, pageSize }) {
  const where = { seekerId };
  if (status) where.status = status;
  if (search) {
    where.job = {
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { company: { name: { contains: search, mode: "insensitive" } } },
      ],
    };
  }

  const [total, rows] = await prisma.$transaction([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      orderBy: [{ appliedAt: "desc" }, { id: "desc" }],
      ...toSkipTake(page, pageSize),
      select: applicationSelect,
    }),
  ]);

  const grouped = await prisma.application.groupBy({ by: ["status"], where: { seekerId }, _count: { _all: true } });
  const counts = { ALL: 0 };
  for (const name of Object.values(ApplicationStatus)) counts[name] = 0;
  for (const row of grouped) {
    counts[row.status] = row._count._all;
    counts.ALL += row._count._all;
  }

  return { applications: rows.map(shapeApplication), counts, pagination: buildPagination(page, pageSize, total) };
}

// My application for one job, or null. A missing application is not an error.
async function getForJob(seekerId, jobId) {
  const application = await prisma.application.findUnique({
    where: { jobId_seekerId: { jobId, seekerId } },
    select: { id: true, status: true, appliedAt: true, updatedAt: true },
  });
  if (!application) return null;
  return { ...application, canWithdraw: WITHDRAWABLE.includes(application.status) };
}

// ---------- Applying and withdrawing ----------

// One notification for every recruiter of the company that owns the job
async function recruiterNotifications(companyId, jobId, type, title, message) {
  const recruiters = await prisma.recruiterProfile.findMany({ where: { companyId }, select: { userId: true } });
  return recruiters.map((recruiter) => ({
    userId: recruiter.userId,
    type,
    title,
    message,
    link: "/recruiter/jobs/" + jobId + "/applicants",
  }));
}

async function apply(seeker, { jobId, coverLetter }) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, status: { in: VISIBLE_STATUSES } },
    select: { id: true, title: true, status: true, deadline: true, companyId: true },
  });
  if (!job) throw new AppError("Job not found.", 404);
  if (!isAccepting(job)) throw new AppError("This job is no longer accepting applications.", 409);

  const completeness = await getCompleteness(seeker.id);
  if (completeness.percent < MIN_PROFILE_PERCENT) {
    throw new AppError(
      "Please complete your profile before applying. It is " + completeness.percent + "% complete and at least " +
        MIN_PROFILE_PERCENT + "% is needed. Add: " + completeness.missing.join(", ") + ".",
      409
    );
  }

  const notifications = await recruiterNotifications(
    job.companyId,
    job.id,
    "APPLICATION_RECEIVED",
    "New application",
    seeker.name + " applied for " + job.title + "."
  );

  let applicationId;
  try {
    applicationId = await prisma.$transaction(async (tx) => {
      const existing = await tx.application.findUnique({
        where: { jobId_seekerId: { jobId, seekerId: seeker.id } },
        select: { id: true, status: true },
      });

      let id;
      if (!existing) {
        const created = await tx.application.create({ data: { jobId, seekerId: seeker.id, coverLetter }, select: { id: true } });
        id = created.id;
      } else if (existing.status === "WITHDRAWN") {
        // Applying again after withdrawing: the same row comes back to life.
        // The guard changes it only if it is still WITHDRAWN, so simultaneous clicks cannot both win.
        const revived = await tx.application.updateMany({
          where: { id: existing.id, status: "WITHDRAWN" },
          data: { status: "APPLIED", coverLetter, appliedAt: new Date(), recruiterNote: null },
        });
        if (revived.count !== 1) throw new AppError(ALREADY_APPLIED, 409);
        id = existing.id;
      } else {
        throw new AppError(ALREADY_APPLIED, 409);
      }

      if (notifications.length > 0) await tx.notification.createMany({ data: notifications });
      return id;
    });
  } catch (error) {
    // Simultaneous applications: the database unique rule let exactly one through
    if (error.code === "P2002") throw new AppError(ALREADY_APPLIED, 409);
    throw error;
  }

  return getOwnApplication(seeker.id, applicationId);
}

async function withdraw(seeker, applicationId) {
  const application = await prisma.application.findFirst({
    where: { id: applicationId, seekerId: seeker.id },
    select: { id: true, status: true, job: { select: { id: true, title: true, companyId: true } } },
  });
  if (!application) throw new AppError("Application not found.", 404);

  if (application.status === "WITHDRAWN") throw new AppError("You already withdrew this application.", 409);
  if (!WITHDRAWABLE.includes(application.status)) {
    throw new AppError("This application cannot be withdrawn because it was already " + DECIDED_WORD[application.status] + ".", 409);
  }

  const notifications = await recruiterNotifications(
    application.job.companyId,
    application.job.id,
    "APPLICATION_STATUS",
    "Application withdrawn",
    seeker.name + " withdrew their application for " + application.job.title + "."
  );

  await prisma.$transaction(async (tx) => {
    // The guard: the status changes only if it is still in progress.
    // With several simultaneous clicks, the database lets exactly one of them change it.
    const changed = await tx.application.updateMany({
      where: { id: application.id, seekerId: seeker.id, status: { in: WITHDRAWABLE } },
      data: { status: "WITHDRAWN" },
    });
    if (changed.count !== 1) throw new AppError("This application was just changed. Please reload and try again.", 409);

    if (notifications.length > 0) await tx.notification.createMany({ data: notifications });
  });

  return getOwnApplication(seeker.id, application.id);
}

module.exports = {
  MIN_PROFILE_PERCENT,
  WITHDRAWABLE,
  applicationSelect,
  shapeApplication,
  getOwnApplication,
  listMine,
  getForJob,
  apply,
  withdraw,
};