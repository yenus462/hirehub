const prisma = require("../config/prisma");

// GET /api/categories
async function listCategories(req, res) {
  const categories = await prisma.jobCategory.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
  res.json({ categories });
}

// GET /api/skills   (?search=)  Returns at most 50 names, for pickers and suggestions
async function listSkills(req, res) {
  const { search } = req.validated.query;
  const skills = await prisma.skill.findMany({
    where: search ? { name: { contains: search, mode: "insensitive" } } : undefined,
    orderBy: { name: "asc" },
    take: 50,
    select: { id: true, name: true },
  });
  res.json({ skills });
}

module.exports = { listCategories, listSkills };