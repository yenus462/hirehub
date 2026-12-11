const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { VISIBLE_STATUSES, listSelect, openJobsWhere, shapeJob, savedIdsFor } = require("./publicJobService");

const RESULT_COUNT = 4;
const CANDIDATE_COUNT = 40;

// Open jobs that share skills or the category with this job.
// Score: 2 points per shared skill, plus 1 point for the same category.
async function getRelatedJobs(jobId, viewer) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, status: { in: VISIBLE_STATUSES } },
    select: { id: true, categoryId: true, skills: { select: { skillId: true } } },
  });
  if (!job) throw new AppError("Job not found.", 404);

  const skillIds = job.skills.map((item) => item.skillId);
  const matchers = [{ categoryId: job.categoryId }];
  if (skillIds.length > 0) matchers.push({ skills: { some: { skillId: { in: skillIds } } } });

  const now = new Date();
  const candidates = await prisma.job.findMany({
    where: { ...openJobsWhere(now), id: { not: job.id }, AND: [{ OR: matchers }] },
    orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }, { id: "desc" }],
    take: CANDIDATE_COUNT,
    select: listSelect,
  });

  const mine = new Set(skillIds);
  const scored = candidates
    .map((candidate) => {
      const shared = candidate.skills.filter((item) => mine.has(item.skill.id)).length;
      const sameCategory = candidate.category.id === job.categoryId ? 1 : 0;
      return { candidate, score: shared * 2 + sameCategory };
    })
    // Array.sort is stable, so equal scores keep the "newest first" order from the query
    .sort((a, b) => b.score - a.score)
    .slice(0, RESULT_COUNT)
    .map((item) => item.candidate);

  const savedIds = await savedIdsFor(viewer, scored.map((item) => item.id));
  return scored.map((item) => shapeJob(item, savedIds, now));
}

module.exports = { getRelatedJobs };