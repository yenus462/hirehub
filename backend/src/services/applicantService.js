const { ApplicationStatus } = require("@prisma/client");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");
const { allowedNext, canMove, moveError, candidateNotice } = require("../utils/pipeline");
const { skillMatch } = require("../utils/skillMatch");

// What one applicant looks like in a list. The recruiter note is read only to say "hasNote".
const listSelect = {
  id: true,
  status: true,
  appliedAt: true,
  updatedAt: true,
  recruiterNote: true,
  seeker: {
    select: {
      id: true,
      name: true,
      seekerProfile: {
        select: {
          headline: true,
          location: true,
          photoUrl: true,
          cvUrl: true,
          skills: { select: { skillId: true } },
        },
      },
    },
  },
};

// What one application looks like when a recruiter opens it
const detailSelect = {
  id: true,
  status: true,
  coverLetter: true,
  recruiterNote: true,
  appliedAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      title: true,
      status: true,
      company: { select: { id: true, name: true, slug: true } },
      skills: { select: { skillId: true } },
    },
  },
  seeker: {
    select: {
      id: true,
      name: true,
      email: true,
      seekerProfile: {
        select: {
          headline: true,
          bio: true,
          location: true,
          phone: true,
          photoUrl: true,
          cvUrl: true,
          cvFileName: true,
          desiredJobType: true,
          desiredLocation: true,
          expectedSalary: true,
          education: {
            orderBy: [{ startYear: "desc" }, { id: "desc" }],
            select: { id: true, school: true, degree: true, fieldOfStudy: true, startYear: true, endYear: true, description: true },
          },
          experiences: {
            orderBy: [{ startDate: "desc" }, { id: "desc" }],
            select: { id: true, title: true, company: true, location: true, startDate: true, endDate: true, isCurrent: true, description: true },
          },
          skills: { select: { skill: { select: { id: true, name: true } } } },
        },
      },
    },
  },
};

// The recruiter's company, or null. A recruiter with no company has no jobs and no applicants.
async function companyIdOf(userId) {
  const profile = await prisma.recruiterProfile.findUnique({ where: { userId }, select: { companyId: true } });
  return profile ? profile.companyId : null;
}

async function findOwnJob(userId, jobId) {
  const companyId = await companyIdOf(userId);
  const job = companyId
    ? await prisma.job.findFirst({
        where: { id: jobId, companyId },
        select: { id: true, title: true, status: true, skills: { select: { skillId: true } } },
      })
    : null;
  if (!job) throw new AppError("Job not found.", 404);
  return job;
}

// Loads an application only if its job belongs to the recruiter's company
async function findOwnApplication(userId, applicationId, select) {
  const companyId = await companyIdOf(userId);
  const application = companyId
    ? await prisma.application.findFirst({ where: { id: applicationId, job: { companyId } }, select })
    : null;
  if (!application) throw new AppError("Application not found.", 404);
  return application;
}

// An administrator removed the job: its applications can be read, but not changed
function assertJobWritable(job) {
  if (job.status === "REMOVED") {
    throw new AppError("This job was removed by an administrator, so its applications can only be read.", 403);
  }
}

function countsFrom(grouped) {
  const counts = { ALL: 0 };
  for (const name of Object.values(ApplicationStatus)) counts[name] = 0;
  for (const row of grouped) {
    counts[row.status] = row._count._all;
    counts.ALL += row._count._all;
  }
  return counts;
}

function shapeListItem(row, jobSkillIds) {
  const profile = row.seeker.seekerProfile || {};
  const withdrawn = row.status === "WITHDRAWN";

  return {
    id: row.id,
    status: row.status,
    appliedAt: row.appliedAt,
    updatedAt: row.updatedAt,
    hasNote: Boolean(row.recruiterNote),
    skillMatch: skillMatch(jobSkillIds, (profile.skills || []).map((item) => item.skillId)),
    candidate: {
      id: row.seeker.id,
      name: row.seeker.name,
      headline: profile.headline ?? null,
      location: profile.location ?? null,
      photoUrl: profile.photoUrl ?? null,
      // A withdrawn candidate's CV is no longer offered
      hasCv: Boolean(profile.cvUrl) && !withdrawn,
    },
  };
}

function shapeDetail(row) {
  const profile = row.seeker.seekerProfile || {};
  const withdrawn = row.status === "WITHDRAWN";
  const removed = row.job.status === "REMOVED";

  const jobSkillIds = row.job.skills.map((item) => item.skillId);
  const have = new Set(jobSkillIds);
  const skills = (profile.skills || []).map((item) => item.skill).sort((a, b) => a.name.localeCompare(b.name));

  return {
    id: row.id,
    status: row.status,
    coverLetter: row.coverLetter,
    recruiterNote: row.recruiterNote,
    appliedAt: row.appliedAt,
    updatedAt: row.updatedAt,
    allowedNext: removed ? [] : allowedNext(row.status),
    job: { id: row.job.id, title: row.job.title, status: row.job.status, company: row.job.company },
    skillMatch: skillMatch(jobSkillIds, skills.map((skill) => skill.id)),
    candidate: {
      id: row.seeker.id,
      name: row.seeker.name,
      // A candidate who withdrew is no longer contacted: contact details and the CV are hidden
      contactHidden: withdrawn,
      email: withdrawn ? null : row.seeker.email,
      phone: withdrawn ? null : (profile.phone ?? null),
      cvUrl: withdrawn ? null : (profile.cvUrl ?? null),
      cvFileName: withdrawn ? null : (profile.cvFileName ?? null),
      headline: profile.headline ?? null,
      bio: profile.bio ?? null,
      location: profile.location ?? null,
      photoUrl: profile.photoUrl ?? null,
      desiredJobType: profile.desiredJobType ?? null,
      desiredLocation: profile.desiredLocation ?? null,
      expectedSalary: profile.expectedSalary ?? null,
      education: profile.education || [],
      experiences: profile.experiences || [],
      skills: skills.map((skill) => ({ ...skill, matched: have.has(skill.id) })),
    },
  };
}

// ---------- Reading ----------

async function listApplicants(userId, jobId, { status, search, sort, page, pageSize }) {
  const job = await findOwnJob(userId, jobId);
  const jobSkillIds = job.skills.map((item) => item.skillId);

  const where = { jobId };
  if (status) where.status = status;
  if (search) {
    where.seeker = {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { seekerProfile: { headline: { contains: search, mode: "insensitive" } } },
      ],
    };
  }

  const direction = sort === "oldest" ? "asc" : "desc";

  const [total, rows] = await prisma.$transaction([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      orderBy: [{ appliedAt: direction }, { id: direction }],
      ...toSkipTake(page, pageSize),
      select: listSelect,
    }),
  ]);

  // The counts ignore the filters, so the tabs keep their numbers while you filter
  const grouped = await prisma.application.groupBy({ by: ["status"], where: { jobId }, _count: { _all: true } });

  return {
    job: { id: job.id, title: job.title, status: job.status },
    applicants: rows.map((row) => shapeListItem(row, jobSkillIds)),
    counts: countsFrom(grouped),
    pagination: buildPagination(page, pageSize, total),
  };
}

async function getApplicant(userId, applicationId) {
  const row = await findOwnApplication(userId, applicationId, detailSelect);
  return shapeDetail(row);
}

// ---------- Changing ----------

async function updateStatus(userId, applicationId, nextStatus) {
  const application = await findOwnApplication(userId, applicationId, {
    id: true,
    status: true,
    seekerId: true,
    job: { select: { title: true, status: true, company: { select: { name: true } } } },
  });

  assertJobWritable(application.job);
  if (!canMove(application.status, nextStatus)) throw new AppError(moveError(application.status, nextStatus), 409);

  const notice = candidateNotice(nextStatus, application.job.title, application.job.company.name);

  await prisma.$transaction(async (tx) => {
    // The guard: the status changes only if it is still what we read.
    // With several simultaneous clicks, or a candidate who withdraws at the same moment,
    // the database lets exactly one of them change it.
    const changed = await tx.application.updateMany({
      where: { id: application.id, status: application.status },
      data: { status: nextStatus },
    });
    if (changed.count !== 1) throw new AppError("This application was just changed. Please reload and try again.", 409);

    // Saved in the same transaction, so there is never a status change without its notification
    await tx.notification.create({
      data: {
        userId: application.seekerId,
        type: "APPLICATION_STATUS",
        title: notice.title,
        message: notice.message,
        link: "/seeker/applications/" + application.id,
      },
    });
  });

  return getApplicant(userId, applicationId);
}

async function setNote(userId, applicationId, note) {
  const application = await findOwnApplication(userId, applicationId, { id: true, job: { select: { status: true } } });
  assertJobWritable(application.job);

  await prisma.application.update({ where: { id: application.id }, data: { recruiterNote: note ?? null } });
  return getApplicant(userId, applicationId);
}

module.exports = { listApplicants, getApplicant, updateStatus, setNote };