const prisma = require("../config/prisma");
const { listSelect, openJobsWhere, shapeJob, savedIdsFor } = require("./publicJobService");
const { ensureProfile } = require("./seekerProfileService");
const { MIN_SCORE, hasSignals, placesOf, scoreJob } = require("../utils/recommend");

// At most this many of the newest matching jobs are scored in code
const POOL_SIZE = 200;
const NEWEST = [{ publishedAt: { sort: "desc", nulls: "last" } }, { id: "desc" }];

const time = (job) => (job.publishedAt ? job.publishedAt.getTime() : 0);

async function getRecommendations(seeker, limit) {
  await ensureProfile(seeker.id);

  const row = await prisma.seekerProfile.findUnique({
    where: { userId: seeker.id },
    select: { location: true, desiredJobType: true, desiredLocation: true, expectedSalary: true, skills: { select: { skillId: true } } },
  });
  const profile = {
    skillIds: row.skills.map((item) => item.skillId),
    desiredJobType: row.desiredJobType,
    desiredLocation: row.desiredLocation,
    location: row.location,
    expectedSalary: row.expectedSalary,
  };

  // Jobs the seeker already applied to are left out, unless they withdrew
  const applied = await prisma.application.findMany({ where: { seekerId: seeker.id, status: { not: "WITHDRAWN" } }, select: { jobId: true } });
  const excluded = applied.map((item) => item.jobId);

  const now = new Date();
  const and = [openJobsWhere(now)];
  if (excluded.length > 0) and.push({ id: { notIn: excluded } });

  const basedOn = {
    skills: profile.skillIds.length,
    preferredJobType: profile.desiredJobType,
    preferredLocation: profile.desiredLocation || profile.location || null,
  };

  // Nothing to match on: show the newest jobs, honestly marked as not personal
  if (!hasSignals(profile)) {
    const rows = await prisma.job.findMany({ where: { AND: and }, orderBy: NEWEST, take: limit, select: listSelect });
    const savedIds = await savedIdsFor(seeker, rows.map((job) => job.id));
    return {
      personalised: false,
      basedOn,
      hint: "Add skills and preferences to your profile to get personal recommendations.",
      recommendations: rows.map((job) => ({ job: shapeJob(job, savedIds, now), score: null, reasons: [], matchedSkills: [] })),
    };
  }

  // Narrow the candidates in the database: a shared skill, the preferred type, or the place
  const matchers = [];
  if (profile.skillIds.length > 0) matchers.push({ skills: { some: { skillId: { in: profile.skillIds } } } });
  if (profile.desiredJobType) matchers.push({ type: profile.desiredJobType });
  for (const place of placesOf(profile)) matchers.push({ location: { contains: place, mode: "insensitive" } });
  and.push({ OR: matchers });

  const pool = await prisma.job.findMany({ where: { AND: and }, orderBy: NEWEST, take: POOL_SIZE, select: listSelect });

  const ranked = pool
    .map((job) => ({ job, ...scoreJob(profile, job, now) }))
    .filter((item) => item.score >= MIN_SCORE)
    // The best score first. Ties go to the newer job.
    .sort((a, b) => b.score - a.score || time(b.job) - time(a.job) || b.job.id - a.job.id)
    .slice(0, limit);

  const savedIds = await savedIdsFor(seeker, ranked.map((item) => item.job.id));

  return {
    personalised: true,
    basedOn,
    hint: null,
    recommendations: ranked.map((item) => ({
      job: shapeJob(item.job, savedIds, now),
      score: item.score,
      reasons: item.reasons,
      matchedSkills: item.matchedSkills,
    })),
  };
}

module.exports = { getRecommendations };