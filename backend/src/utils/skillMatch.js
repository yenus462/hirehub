// How many of a job's skills a candidate has. Both arguments are lists of skill ids.
function skillMatch(jobSkillIds, candidateSkillIds) {
  const have = new Set(candidateSkillIds);
  return { matched: jobSkillIds.filter((id) => have.has(id)).length, total: jobSkillIds.length };
}

module.exports = { skillMatch };