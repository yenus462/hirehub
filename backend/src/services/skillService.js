const prisma = require("../config/prisma");

// Turns skill names into skill ids. Names are matched ignoring capital letters; unknown names are created.
// Used by jobs and by seeker profiles.
async function resolveSkillIds(rawNames) {
  const seen = new Set();
  const names = [];
  for (const raw of rawNames) {
    const name = raw.replace(/\s+/g, " ").trim();
    const key = name.toLowerCase();
    if (name && !seen.has(key)) {
      seen.add(key);
      names.push(name);
    }
  }
  if (names.length === 0) return [];

  const find = () =>
    prisma.skill.findMany({
      where: { OR: names.map((name) => ({ name: { equals: name, mode: "insensitive" } })) },
      select: { id: true, name: true },
    });

  let existing = await find();
  const known = new Set(existing.map((skill) => skill.name.toLowerCase()));
  const missing = names.filter((name) => !known.has(name.toLowerCase()));

  if (missing.length > 0) {
    await prisma.skill.createMany({ data: missing.map((name) => ({ name })), skipDuplicates: true });
    existing = await find();
  }

  return existing.map((skill) => skill.id);
}

module.exports = { resolveSkillIds };