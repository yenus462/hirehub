// Production seed: the administrator, the job categories and the skills. NOTHING else.
// No demo accounts, no demo company, no fake jobs. Safe to run more than once.
// The lists below match prisma/seed.js. Keep them in step if you change one.
// Usage:  ADMIN_PASSWORD must be set.  npm run db:seed:prod
require("dotenv").config();
const bcrypt = require("bcrypt");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const categoryNames = [
  "Software Development",
  "Design",
  "Marketing",
  "Sales",
  "Finance and Accounting",
  "Customer Support",
  "Human Resources",
  "Healthcare",
  "Education",
  "Engineering",
  "Operations and Logistics",
];

const skillNames = [
  "JavaScript", "TypeScript", "React", "Node.js", "Express", "PostgreSQL", "Prisma", "HTML", "CSS",
  "Tailwind CSS", "Python", "Django", "Java", "SQL", "Git", "Docker", "REST APIs", "UI Design", "Figma",
  "SEO", "Content Writing", "Social Media", "Sales", "Communication", "Accounting", "Excel",
  "Customer Service", "Project Management", "Teamwork", "Leadership",
];

async function main() {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 8) {
    throw new Error("Set ADMIN_PASSWORD (at least 8 characters) before seeding.");
  }
  if (adminPassword.length < 12) console.log("Warning: use at least 12 characters for a production admin password.");

  // update is empty on purpose: running this twice never changes an existing account
  await prisma.user.upsert({
    where: { email: "admin@hirehub.com" },
    update: {},
    create: { name: "HireHub Admin", email: "admin@hirehub.com", passwordHash: await bcrypt.hash(adminPassword, 10), role: "ADMIN" },
  });

  for (const name of categoryNames) {
    await prisma.jobCategory.upsert({ where: { slug: slugify(name) }, update: {}, create: { name, slug: slugify(name) } });
  }
  for (const name of skillNames) {
    await prisma.skill.upsert({ where: { name }, update: {}, create: { name } });
  }

  console.log("Production seed finished:", {
    admins: await prisma.user.count({ where: { role: "ADMIN" } }),
    users: await prisma.user.count(),
    categories: await prisma.jobCategory.count(),
    skills: await prisma.skill.count(),
    jobs: await prisma.job.count(),
  });
}

main()
  .catch((error) => {
    console.error("Production seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });