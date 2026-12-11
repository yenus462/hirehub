const crypto = require("crypto");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const storage = require("./storageService");
const { slugify } = require("../utils/slug");
const { toSkipTake, buildPagination } = require("../utils/pagination");

const companyFields = {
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
  updatedAt: true,
};

// Jobs that people can still apply to
function openJobsWhere() {
  return { status: "OPEN", OR: [{ deadline: null }, { deadline: { gt: new Date() } }] };
}

// What the public sees: the company plus how many jobs are open
function publicSelect() {
  return { ...companyFields, _count: { select: { jobs: { where: openJobsWhere() } } } };
}

function shapePublic(company) {
  const { _count, ...rest } = company;
  return { ...rest, openJobsCount: _count.jobs };
}

async function getProfileOrThrow(userId) {
  const profile = await prisma.recruiterProfile.findUnique({
    where: { userId },
    select: { id: true, companyId: true },
  });
  if (!profile) throw new AppError("Recruiter profile not found.", 404);
  return profile;
}

// ---------- The recruiter's own profile ----------

async function getRecruiterProfile(userId) {
  const profile = await prisma.recruiterProfile.findUnique({
    where: { userId },
    select: { id: true, jobTitle: true, phone: true, company: { select: companyFields } },
  });
  if (!profile) throw new AppError("Recruiter profile not found.", 404);
  return profile;
}

async function updateRecruiterProfile(userId, data) {
  await getProfileOrThrow(userId);
  await prisma.recruiterProfile.update({
    where: { userId },
    data: { jobTitle: data.jobTitle ?? null, phone: data.phone ?? null },
  });
  return getRecruiterProfile(userId);
}

// ---------- The recruiter's company ----------

function companyData(data) {
  return {
    name: data.name,
    description: data.description ?? null,
    website: data.website ?? null,
    location: data.location ?? null,
    industry: data.industry ?? null,
    size: data.size ?? null,
  };
}

async function createCompany(userId, data) {
  const profile = await getProfileOrThrow(userId);
  if (profile.companyId) throw new AppError("You already have a company profile.", 409);

  const base = slugify(data.name) || "company";

  // The slug is unique. If someone else has it, we try again with a short random ending.
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : base + "-" + crypto.randomBytes(2).toString("hex");

    try {
      return await prisma.$transaction(async (tx) => {
        const company = await tx.company.create({ data: { ...companyData(data), slug }, select: companyFields });

        // Link only if this recruiter still has no company. Two simultaneous clicks: only one can link.
        const linked = await tx.recruiterProfile.updateMany({
          where: { id: profile.id, companyId: null },
          data: { companyId: company.id },
        });
        if (linked.count !== 1) throw new AppError("You already have a company profile.", 409);

        return company;
      });
    } catch (error) {
      if (error.code === "P2002") continue; // the slug was taken: try another ending
      throw error;
    }
  }

  throw new AppError("Could not create a unique company address. Please try again.", 409);
}

async function updateCompany(userId, data) {
  const profile = await getProfileOrThrow(userId);
  if (!profile.companyId) throw new AppError("Create your company profile first.", 409);

  // The slug is not changed, so shared links keep working
  return prisma.company.update({ where: { id: profile.companyId }, data: companyData(data), select: companyFields });
}

async function setLogo(userId, buffer) {
  const profile = await getProfileOrThrow(userId);
  if (!profile.companyId) throw new AppError("Create your company profile first.", 409);

  const company = await prisma.company.findUnique({ where: { id: profile.companyId }, select: { id: true, logoUrl: true } });
  const uploaded = await storage.uploadImage(buffer, "logos");

  let updated;
  try {
    updated = await prisma.company.update({ where: { id: company.id }, data: { logoUrl: uploaded.url }, select: companyFields });
  } catch (error) {
    await storage.deleteByUrl(uploaded.url); // do not leave an unused file behind
    throw error;
  }

  if (company.logoUrl) await storage.deleteByUrl(company.logoUrl);
  return updated;
}

async function removeLogo(userId) {
  const profile = await getProfileOrThrow(userId);
  if (!profile.companyId) throw new AppError("Create your company profile first.", 409);

  const company = await prisma.company.findUnique({ where: { id: profile.companyId }, select: { id: true, logoUrl: true } });
  if (!company.logoUrl) {
    return prisma.company.findUnique({ where: { id: company.id }, select: companyFields });
  }

  const updated = await prisma.company.update({ where: { id: company.id }, data: { logoUrl: null }, select: companyFields });
  await storage.deleteByUrl(company.logoUrl);
  return updated;
}

// ---------- Public ----------

async function listCompanies({ search, page, pageSize }) {
  const where = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { industry: { contains: search, mode: "insensitive" } },
      { location: { contains: search, mode: "insensitive" } },
    ];
  }

  const [total, rows] = await prisma.$transaction([
    prisma.company.count({ where }),
    prisma.company.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      ...toSkipTake(page, pageSize),
      select: publicSelect(),
    }),
  ]);

  return { companies: rows.map(shapePublic), pagination: buildPagination(page, pageSize, total) };
}

async function getCompanyBySlug(slug) {
  const company = await prisma.company.findUnique({ where: { slug }, select: publicSelect() });
  if (!company) throw new AppError("Company not found.", 404);
  return shapePublic(company);
}

module.exports = {
  getRecruiterProfile,
  updateRecruiterProfile,
  createCompany,
  updateCompany,
  setLogo,
  removeLogo,
  listCompanies,
  getCompanyBySlug,
};