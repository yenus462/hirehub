// Adds sample companies, jobs, seekers and applications for screenshots and demos.
// It refuses to run in production and skips anything that already exists.
// Usage (from the backend folder):  npm run db:demo
const env = require("../src/config/env");
const prisma = require("../src/config/prisma");

let bcrypt;
try {
  bcrypt = require("bcrypt");
} catch {
  bcrypt = require("bcryptjs");
}

const DAY = 24 * 60 * 60 * 1000;
const PASSWORD = "Demo1234";

const COMPANIES = [
  { name: "Habesha Cloud", slug: "habesha-cloud", industry: "Software", location: "Addis Ababa", size: "51-200", website: "https://example.com/habesha-cloud", description: "We build cloud tools for African businesses." },
  { name: "Blue Nile Finance", slug: "blue-nile-finance", industry: "Finance", location: "Addis Ababa", size: "201-500", website: "https://example.com/blue-nile-finance", description: "Modern banking and payments for everyone." },
  { name: "Lalibela Health", slug: "lalibela-health", industry: "Healthcare", location: "Bahir Dar", size: "51-200", website: "https://example.com/lalibela-health", description: "Clinics and digital health services." },
  { name: "Entoto Studio", slug: "entoto-studio", industry: "Design", location: "Remote", size: "11-50", website: "https://example.com/entoto-studio", description: "A small studio designing brands and apps." },
];

const JOBS = [
  ["Frontend Developer", "FULL_TIME", "MID", "HYBRID", "Addis Ababa", 40000, 65000, ["React", "JavaScript", "CSS"]],
  ["Backend Engineer", "FULL_TIME", "SENIOR", "REMOTE", "Remote", 60000, 95000, ["Node.js", "PostgreSQL", "Docker"]],
  ["QA Tester", "CONTRACT", "JUNIOR", "ONSITE", "Addis Ababa", 20000, 32000, ["JavaScript", "Git"]],
  ["Product Designer", "FULL_TIME", "MID", "HYBRID", "Addis Ababa", 35000, 55000, ["Figma", "CSS"]],
];

const SEEKERS = [
  ["Selam Tesfaye", "Frontend developer", "Addis Ababa", ["React", "JavaScript", "CSS"]],
  ["Dawit Alemu", "Backend developer", "Bahir Dar", ["Node.js", "PostgreSQL", "Docker"]],
  ["Meron Girma", "UI and UX designer", "Addis Ababa", ["Figma", "CSS"]],
  ["Yonas Bekele", "QA engineer", "Hawassa", ["JavaScript", "Git"]],
  ["Hana Worku", "Full-stack developer", "Remote", ["React", "Node.js", "Git"]],
  ["Biruk Haile", "Junior developer", "Addis Ababa", ["JavaScript", "Git"]],
];

const STATUSES = ["APPLIED", "APPLIED", "SHORTLISTED", "INTERVIEW", "APPLIED", "REJECTED", "SELECTED"];

async function main() {
  if (env.isProduction) {
    console.log("Refusing to run: NODE_ENV is production. The demo data is for development only.");
    return 1;
  }

  const hash = await bcrypt.hash(PASSWORD, 10);
  const categories = await prisma.jobCategory.findMany({ orderBy: { id: "asc" } });
  const skillRows = await prisma.skill.findMany();
  const skillId = (name) => (skillRows.find((s) => s.name.toLowerCase() === name.toLowerCase()) || {}).id;
  if (categories.length === 0) {
    console.log("Run the seed first: npm run db:seed");
    return 1;
  }

  const jobIds = [];
  let created = 0;

  for (const [index, c] of COMPANIES.entries()) {
    if (await prisma.company.findUnique({ where: { slug: c.slug } })) continue;

    const company = await prisma.company.create({ data: c });
    const recruiter = await prisma.user.upsert({
      where: { email: "demo.recruiter" + (index + 1) + "@example.com" },
      update: {},
      create: { name: "Demo Recruiter " + (index + 1), email: "demo.recruiter" + (index + 1) + "@example.com", passwordHash: hash, role: "RECRUITER" },
    });
    await prisma.recruiterProfile.upsert({ where: { userId: recruiter.id }, update: { companyId: company.id }, create: { userId: recruiter.id, companyId: company.id, jobTitle: "Talent Lead" } });

    for (const [j, [title, type, level, workMode, location, salaryMin, salaryMax, skills]] of JOBS.entries()) {
      const job = await prisma.job.create({
        data: {
          title: title + (index % 2 ? " II" : ""),
          description: "Join " + c.name + " as a " + title + ". You will work with a friendly team on products people use every day.",
          requirements: "Experience with the listed skills and a habit of finishing what you start.",
          responsibilities: "Build, test and improve features together with designers and product managers.",
          type, level, workMode, location, salaryMin, salaryMax, status: "OPEN",
          publishedAt: new Date(Date.now() - (index * 4 + j * 2) * DAY),
          companyId: company.id,
          categoryId: categories[(index + j) % categories.length].id,
          postedById: recruiter.id,
          skills: { create: skills.map(skillId).filter(Boolean).map((id) => ({ skillId: id })) },
        },
      });
      jobIds.push(job.id);
      created++;
    }
  }

  const seekerIds = [];
  for (const [index, [name, headline, location, skills]] of SEEKERS.entries()) {
    const email = "demo.seeker" + (index + 1) + "@example.com";
    const user = await prisma.user.upsert({ where: { email }, update: {}, create: { name, email, passwordHash: hash, role: "SEEKER" } });
    const profile = await prisma.seekerProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, headline, bio: "I enjoy building useful things and learning fast.", location, phone: "09110000" + String(10 + index) },
    });
    await prisma.profileSkill.createMany({ data: skills.map(skillId).filter(Boolean).map((id) => ({ profileId: profile.id, skillId: id })), skipDuplicates: true });
    if ((await prisma.education.count({ where: { profileId: profile.id } })) === 0) {
      await prisma.education.create({ data: { profileId: profile.id, school: "Addis Ababa University", degree: "BSc", fieldOfStudy: "Computer Science", startYear: 2018, endYear: 2022 } });
    }
    seekerIds.push(user.id);
  }

  // Each seeker applies to a few of the new jobs
  let applications = 0;
  if (jobIds.length > 0) {
    for (const [s, seekerId] of seekerIds.entries()) {
      for (let k = 0; k < 3; k++) {
        const jobId = jobIds[(s * 3 + k) % jobIds.length];
        const result = await prisma.application.createMany({
          data: [{ jobId, seekerId, coverLetter: "I would love to join your team.", status: STATUSES[(s + k) % STATUSES.length], appliedAt: new Date(Date.now() - (s + k) * DAY) }],
          skipDuplicates: true,
        });
        applications += result.count;
      }
    }
  }

  console.log("Demo data ready: " + created + " new jobs, " + applications + " new applications.");
  console.log("Demo logins: demo.recruiter1@example.com, demo.seeker1@example.com. Password: " + PASSWORD);
  return 0;
}

main()
  .catch((error) => {
    console.error("The demo script failed:", error.message);
    return 1;
  })
  .then(async (code) => {
    await prisma.$disconnect();
    process.exit(code);
  });