const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { profileCompleteness } = require("../utils/profileCompleteness");
const { resolveSkillIds } = require("./skillService");

const MAX_EDUCATION = 10;
const MAX_EXPERIENCES = 15;

const educationSelect = {
  id: true,
  school: true,
  degree: true,
  fieldOfStudy: true,
  startYear: true,
  endYear: true,
  description: true,
};

const experienceSelect = {
  id: true,
  title: true,
  company: true,
  location: true,
  startDate: true,
  endDate: true,
  isCurrent: true,
  description: true,
};

// What a seeker sees about their own profile
const profileSelect = {
  id: true,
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
  updatedAt: true,
  user: { select: { id: true, name: true, email: true } },
  education: { orderBy: [{ startYear: "desc" }, { id: "desc" }], select: educationSelect },
  experiences: { orderBy: [{ startDate: "desc" }, { id: "desc" }], select: experienceSelect },
  skills: { select: { skill: { select: { id: true, name: true } } } },
};

function shapeProfile(row) {
  const profile = { ...row, skills: row.skills.map((item) => item.skill).sort((a, b) => a.name.localeCompare(b.name)) };
  return { ...profile, completeness: profileCompleteness(profile) };
}

// Every seeker has a profile (created at registration). This also makes one if it is somehow missing.
function ensureProfile(userId) {
  return prisma.seekerProfile.upsert({ where: { userId }, update: {}, create: { userId }, select: { id: true } });
}

// Runs work inside a transaction that first locks this profile's row.
// Two requests for the same profile then run one after the other, so limits and replacements stay exact.
function withProfileLock(profileId, work) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "SeekerProfile" WHERE "id" = ${profileId} FOR UPDATE`;
    return work(tx);
  });
}

async function getProfile(userId) {
  const { id } = await ensureProfile(userId);
  const row = await prisma.seekerProfile.findUnique({ where: { id }, select: profileSelect });
  return shapeProfile(row);
}

// Used by applications: how complete is this seeker's profile?
async function getCompleteness(userId) {
  await ensureProfile(userId);
  const row = await prisma.seekerProfile.findUnique({
    where: { userId },
    select: {
      headline: true,
      bio: true,
      location: true,
      phone: true,
      photoUrl: true,
      cvUrl: true,
      education: { select: { id: true } },
      experiences: { select: { id: true } },
      skills: { select: { skillId: true } },
    },
  });
  return profileCompleteness(row);
}

async function updateProfile(userId, data) {
  const { id } = await ensureProfile(userId);

  await prisma.seekerProfile.update({
    where: { id },
    data: {
      headline: data.headline ?? null,
      bio: data.bio ?? null,
      location: data.location ?? null,
      phone: data.phone ?? null,
      desiredJobType: data.desiredJobType ?? null,
      desiredLocation: data.desiredLocation ?? null,
      expectedSalary: data.expectedSalary ?? null,
    },
  });

  return getProfile(userId);
}

// ---------- Education ----------

function educationFields(data) {
  return {
    school: data.school,
    degree: data.degree,
    fieldOfStudy: data.fieldOfStudy ?? null,
    startYear: data.startYear,
    endYear: data.endYear ?? null,
    description: data.description ?? null,
  };
}

async function addEducation(userId, data) {
  const { id: profileId } = await ensureProfile(userId);

  return withProfileLock(profileId, async (tx) => {
    const count = await tx.education.count({ where: { profileId } });
    if (count >= MAX_EDUCATION) {
      throw new AppError("You can add at most " + MAX_EDUCATION + " education entries.", 409);
    }
    return tx.education.create({ data: { ...educationFields(data), profileId }, select: educationSelect });
  });
}

async function updateEducation(userId, id, data) {
  const profile = await ensureProfile(userId);

  // The owner is part of the query, so someone else's entry is simply "not found"
  const result = await prisma.education.updateMany({ where: { id, profileId: profile.id }, data: educationFields(data) });
  if (result.count !== 1) throw new AppError("Education entry not found.", 404);

  return prisma.education.findUnique({ where: { id }, select: educationSelect });
}

async function deleteEducation(userId, id) {
  const profile = await ensureProfile(userId);
  const result = await prisma.education.deleteMany({ where: { id, profileId: profile.id } });
  if (result.count !== 1) throw new AppError("Education entry not found.", 404);
}

// ---------- Experience ----------

function experienceFields(data) {
  return {
    title: data.title,
    company: data.company,
    location: data.location ?? null,
    startDate: data.startDate,
    endDate: data.endDate ?? null,
    isCurrent: data.isCurrent ?? false,
    description: data.description ?? null,
  };
}

async function addExperience(userId, data) {
  const { id: profileId } = await ensureProfile(userId);

  return withProfileLock(profileId, async (tx) => {
    const count = await tx.experience.count({ where: { profileId } });
    if (count >= MAX_EXPERIENCES) {
      throw new AppError("You can add at most " + MAX_EXPERIENCES + " work experience entries.", 409);
    }
    return tx.experience.create({ data: { ...experienceFields(data), profileId }, select: experienceSelect });
  });
}

async function updateExperience(userId, id, data) {
  const profile = await ensureProfile(userId);

  const result = await prisma.experience.updateMany({ where: { id, profileId: profile.id }, data: experienceFields(data) });
  if (result.count !== 1) throw new AppError("Work experience entry not found.", 404);

  return prisma.experience.findUnique({ where: { id }, select: experienceSelect });
}

async function deleteExperience(userId, id) {
  const profile = await ensureProfile(userId);
  const result = await prisma.experience.deleteMany({ where: { id, profileId: profile.id } });
  if (result.count !== 1) throw new AppError("Work experience entry not found.", 404);
}

// ---------- Skills ----------

// Replaces the whole list. Returns the new list, sorted by name.
async function setSkills(userId, names) {
  const { id: profileId } = await ensureProfile(userId);
  const skillIds = await resolveSkillIds(names);

  await withProfileLock(profileId, async (tx) => {
    await tx.profileSkill.deleteMany({ where: { profileId } });
    if (skillIds.length > 0) {
      await tx.profileSkill.createMany({ data: skillIds.map((skillId) => ({ profileId, skillId })), skipDuplicates: true });
    }
  });

  const rows = await prisma.profileSkill.findMany({ where: { profileId }, select: { skill: { select: { id: true, name: true } } } });
  return rows.map((row) => row.skill).sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = {
  ensureProfile,
  getProfile,
  getCompleteness,
  updateProfile,
  addEducation,
  updateEducation,
  deleteEducation,
  addExperience,
  updateExperience,
  deleteExperience,
  setSkills,
};