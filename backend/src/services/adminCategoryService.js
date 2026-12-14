const crypto = require("crypto");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { slugify } = require("../utils/slug");

const NAME_TAKEN = "A category with this name already exists.";

const select = { id: true, name: true, slug: true, _count: { select: { jobs: true } } };

function shape(row) {
  return { id: row.id, name: row.name, slug: row.slug, jobCount: row._count.jobs };
}

// Names are unique ignoring capital letters
function findByName(name, exceptId) {
  const where = { name: { equals: name, mode: "insensitive" } };
  if (exceptId) where.id = { not: exceptId };
  return prisma.jobCategory.findFirst({ where, select: { id: true } });
}

async function listCategories() {
  const rows = await prisma.jobCategory.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }], select });
  return rows.map(shape);
}

async function createCategory(name) {
  if (await findByName(name)) throw new AppError(NAME_TAKEN, 409);

  const base = slugify(name) || "category";

  // The address (slug) is unique. If it is taken, we try again with a short random ending.
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : base + "-" + crypto.randomBytes(2).toString("hex");

    try {
      return shape(await prisma.jobCategory.create({ data: { name, slug }, select }));
    } catch (error) {
      if (error.code !== "P2002") throw error;
      // Simultaneous creates of the same name: the database unique rule let exactly one through
      if (await findByName(name)) throw new AppError(NAME_TAKEN, 409);
    }
  }

  throw new AppError("Could not create a unique category address. Please try again.", 409);
}

// The address (slug) never changes, so links keep working
async function renameCategory(id, name) {
  const current = await prisma.jobCategory.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new AppError("Category not found.", 404);

  if (await findByName(name, id)) throw new AppError(NAME_TAKEN, 409);

  try {
    return shape(await prisma.jobCategory.update({ where: { id }, data: { name }, select }));
  } catch (error) {
    if (error.code === "P2002") throw new AppError(NAME_TAKEN, 409);
    throw error;
  }
}

async function deleteCategory(id) {
  const current = await prisma.jobCategory.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new AppError("Category not found.", 404);

  const jobs = await prisma.job.count({ where: { categoryId: id } });
  if (jobs > 0) {
    throw new AppError(jobs + (jobs === 1 ? " job uses" : " jobs use") + " this category, so it cannot be deleted.", 409);
  }

  // The database also refuses (P2003) if a job is added at the very last moment
  await prisma.jobCategory.delete({ where: { id } });
}

module.exports = { listCategories, createCategory, renameCategory, deleteCategory };