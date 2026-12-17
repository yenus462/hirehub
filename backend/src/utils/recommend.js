// How well a job fits a seeker. The score is 0 to 100 and every point can be explained.
const DAY_MS = 24 * 60 * 60 * 1000;

// These five add up to exactly 100. A remote job earns REMOTE_POINTS only when there is no place match.
const WEIGHTS = { skills: 55, type: 15, location: 15, salary: 10, fresh: 5 };
const REMOTE_POINTS = 10;
const FRESH_DAYS = 7;

// A job needs at least this many points to be recommended
const MIN_SCORE = 15;

function normalize(text) {
  return String(text || "").toLowerCase().trim();
}

// The places a seeker cares about: the preferred one and where they live. Lower case, no repeats.
function placesOf(profile) {
  const places = [profile.desiredLocation, profile.location].map(normalize).filter(Boolean);
  return [...new Set(places)];
}

// Does the seeker give us anything to match on? (An expected salary alone is not enough.)
function hasSignals(profile) {
  return profile.skillIds.length > 0 || Boolean(profile.desiredJobType) || placesOf(profile).length > 0;
}

// profile: { skillIds, desiredJobType, desiredLocation, location, expectedSalary }
// job: { type, workMode, location, salaryMax, publishedAt, skills: [{ skill: { id, name } }] }
// Returns { score, reasons, matchedSkills }
function scoreJob(profile, job, now = new Date()) {
  let score = 0;
  const reasons = [];

  // Skills
  const mine = new Set(profile.skillIds);
  const matchedSkills = job.skills.filter((item) => mine.has(item.skill.id)).map((item) => item.skill.name);
  if (job.skills.length > 0 && matchedSkills.length > 0) {
    score += Math.round((WEIGHTS.skills * matchedSkills.length) / job.skills.length);
    reasons.push("Matches " + matchedSkills.length + " of " + job.skills.length + " required skills");
  }

  // Job type
  if (profile.desiredJobType && job.type === profile.desiredJobType) {
    score += WEIGHTS.type;
    reasons.push("Matches your preferred job type");
  }

  // Place: a text match wins. Otherwise a remote job still earns some points.
  const jobPlace = normalize(job.location);
  const placeMatch = jobPlace !== "" && placesOf(profile).some((place) => jobPlace.includes(place));
  if (placeMatch) {
    score += WEIGHTS.location;
    reasons.push("In your area: " + job.location);
  } else if (job.workMode === "REMOTE") {
    score += REMOTE_POINTS;
    reasons.push("Remote: work from anywhere");
  }

  // Salary
  if (profile.expectedSalary != null && job.salaryMax != null && job.salaryMax >= profile.expectedSalary) {
    score += WEIGHTS.salary;
    reasons.push("Offers at least your expected salary");
  }

  // Freshness
  if (job.publishedAt && now.getTime() - job.publishedAt.getTime() <= FRESH_DAYS * DAY_MS) {
    score += WEIGHTS.fresh;
    reasons.push("Posted this week");
  }

  return { score: Math.min(100, score), reasons, matchedSkills };
}

module.exports = { WEIGHTS, REMOTE_POINTS, FRESH_DAYS, MIN_SCORE, placesOf, hasSignals, scoreJob };