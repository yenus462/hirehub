// Seed script: inserts starting data for HireHub. Safe to run more than once.
// Usage (from the backend folder):  npm run db:seed

require("dotenv").config();
const bcrypt = require("bcrypt");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const SALT_ROUNDS = 10;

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

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const sampleJobs = [
  {
    title: "Frontend Developer",
    category: "Software Development",
    type: "FULL_TIME",
    level: "JUNIOR",
    workMode: "HYBRID",
    location: "Addis Ababa",
    salaryMin: 25000,
    salaryMax: 40000,
    deadlineDays: 30,
    skills: ["React", "JavaScript", "Tailwind CSS", "Git"],
    description: "Join our product team to build fast, accessible interfaces for our customers.",
    requirements: "1+ years of React experience. Comfortable with Git and REST APIs. Good communication.",
    responsibilities: "Build and maintain UI components. Work with designers and backend developers. Fix bugs and improve performance.",
  },
  {
    title: "Backend Developer (Node.js)",
    category: "Software Development",
    type: "FULL_TIME",
    level: "MID",
    workMode: "REMOTE",
    location: "Remote (Ethiopia)",
    salaryMin: 40000,
    salaryMax: 65000,
    deadlineDays: 25,
    skills: ["Node.js", "Express", "PostgreSQL", "Prisma", "REST APIs", "Docker"],
    description: "Design and build the APIs that power our recruitment products.",
    requirements: "3+ years with Node.js and SQL databases. Experience writing tests and deploying services.",
    responsibilities: "Design REST APIs. Optimize database queries. Review code and mentor junior developers.",
  },
  {
    title: "UI/UX Designer",
    category: "Design",
    type: "CONTRACT",
    level: "MID",
    workMode: "ONSITE",
    location: "Addis Ababa",
    salaryMin: 30000,
    salaryMax: 50000,
    deadlineDays: 20,
    skills: ["Figma", "UI Design", "Communication"],
    description: "Create user-centred designs for web and mobile products.",
    requirements: "Portfolio of shipped products. Strong Figma skills. Ability to present and explain design decisions.",
    responsibilities: "Research user needs. Create wireframes and prototypes. Hand off designs to developers.",
  },
  {
    title: "Digital Marketing Intern",
    category: "Marketing",
    type: "INTERNSHIP",
    level: "ENTRY",
    workMode: "HYBRID",
    location: "Addis Ababa",
    salaryMin: 8000,
    salaryMax: 12000,
    deadlineDays: 15,
    skills: ["SEO", "Social Media", "Content Writing"],
    description: "Learn digital marketing by supporting real campaigns.",
    requirements: "Final-year student or recent graduate. Strong writing skills and curiosity.",
    responsibilities: "Write social posts and blog drafts. Track campaign results. Support the marketing team.",
  },
  {
    title: "Customer Support Specialist",
    category: "Customer Support",
    type: "PART_TIME",
    level: "ENTRY",
    workMode: "REMOTE",
    location: "Remote (Ethiopia)",
    salaryMin: 15000,
    salaryMax: 22000,
    deadlineDays: 18,
    skills: ["Customer Service", "Communication", "Teamwork"],
    description: "Help our customers get the most out of HireHub-powered products.",
    requirements: "Excellent written and spoken English and Amharic. Patient and organized.",
    responsibilities: "Answer customer questions. Document common issues. Pass feedback to the product team.",
  },
];

async function seedUsers() {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 8) {
    throw new Error("Set ADMIN_PASSWORD in backend/.env (at least 8 characters) before seeding.");
  }

  const accounts = [
    { name: "HireHub Admin", email: "admin@hirehub.com", password: adminPassword, role: "ADMIN" },
    { name: "Demo Recruiter", email: "recruiter@example.com", password: "Recruiter1234", role: "RECRUITER" },
    { name: "Demo Seeker", email: "seeker@example.com", password: "Seeker1234", role: "SEEKER" },
  ];

  const users = {};
  for (const account of accounts) {
    // update is empty on purpose: seeding twice never changes an existing account
    users[account.role] = await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: {
        name: account.name,
        email: account.email,
        passwordHash: await bcrypt.hash(account.password, SALT_ROUNDS),
        role: account.role,
      },
    });
  }
  return users;
}

async function seedCategoriesAndSkills() {
  for (const name of categoryNames) {
    const slug = slugify(name);
    await prisma.jobCategory.upsert({ where: { slug }, update: {}, create: { name, slug } });
  }
  for (const name of skillNames) {
    await prisma.skill.upsert({ where: { name }, update: {}, create: { name } });
  }
}

async function seedSeekerProfile(seeker) {
  const profile = await prisma.seekerProfile.upsert({
    where: { userId: seeker.id },
    update: {},
    create: {
      userId: seeker.id,
      headline: "Junior full-stack developer",
      bio: "Computer science graduate who builds web applications with React and Node.js.",
      location: "Addis Ababa",
      phone: "0911000002",
      desiredJobType: "FULL_TIME",
      desiredLocation: "Addis Ababa",
      expectedSalary: 30000,
    },
  });

  if ((await prisma.education.count({ where: { profileId: profile.id } })) === 0) {
    await prisma.education.create({
      data: {
        profileId: profile.id,
        school: "Addis Ababa University",
        degree: "BSc",
        fieldOfStudy: "Computer Science",
        startYear: 2021,
        endYear: 2025,
      },
    });
  }

  if ((await prisma.experience.count({ where: { profileId: profile.id } })) === 0) {
    await prisma.experience.create({
      data: {
        profileId: profile.id,
        title: "Web Development Intern",
        company: "Sample Software PLC",
        location: "Addis Ababa",
        startDate: new Date("2024-06-01"),
        endDate: new Date("2024-09-01"),
        description: "Built reusable React components and fixed bugs in a customer portal.",
      },
    });
  }

  for (const name of ["JavaScript", "React", "Node.js", "Git", "HTML", "CSS"]) {
    const skill = await prisma.skill.findUnique({ where: { name } });
    await prisma.profileSkill.upsert({
      where: { profileId_skillId: { profileId: profile.id, skillId: skill.id } },
      update: {},
      create: { profileId: profile.id, skillId: skill.id },
    });
  }
}

async function seedCompanyAndJobs(recruiter) {
  const company = await prisma.company.upsert({
    where: { slug: "nile-tech-solutions" },
    update: {},
    create: {
      name: "Nile Tech Solutions",
      slug: "nile-tech-solutions",
      description: "A software company building digital products for businesses across East Africa.",
      website: "https://example.com",
      location: "Addis Ababa",
      industry: "Software",
      size: "11-50 employees",
    },
  });

  await prisma.recruiterProfile.upsert({
    where: { userId: recruiter.id },
    update: {},
    create: { userId: recruiter.id, companyId: company.id, jobTitle: "Talent Acquisition Lead", phone: "0911000001" },
  });

  for (const job of sampleJobs) {
    const exists = await prisma.job.findFirst({ where: { title: job.title, companyId: company.id } });
    if (exists) continue;

    const category = await prisma.jobCategory.findUnique({ where: { slug: slugify(job.category) } });

    await prisma.job.create({
      data: {
        title: job.title,
        description: job.description,
        requirements: job.requirements,
        responsibilities: job.responsibilities,
        type: job.type,
        level: job.level,
        workMode: job.workMode,
        location: job.location,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        deadline: daysFromNow(job.deadlineDays),
        status: "OPEN",
        publishedAt: new Date(),
        companyId: company.id,
        categoryId: category.id,
        postedById: recruiter.id,
        skills: { create: job.skills.map((name) => ({ skill: { connect: { name } } })) },
      },
    });
  }
}

async function main() {
  const users = await seedUsers();
  await seedCategoriesAndSkills();
  await seedSeekerProfile(users.SEEKER);
  await seedCompanyAndJobs(users.RECRUITER);

  console.log("Seed finished:", {
    users: await prisma.user.count(),
    categories: await prisma.jobCategory.count(),
    skills: await prisma.skill.count(),
    companies: await prisma.company.count(),
    jobs: await prisma.job.count(),
  });
}

main()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });