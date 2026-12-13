// Checks that the seed worked and that the database enforces our rules.
// It creates a temporary seeker and removes it again, so data you create while using the app
// (applications, saved jobs, registered users) never breaks this check and is never touched by it.
// Run the seed first (npm run db:seed).
// Usage:  npm run check:database

const prisma = require("../config/prisma");

let passed = 0;
let failed = 0;

function check(name, condition, extra) {
  if (condition) {
    passed++;
    console.log("PASS  " + name);
  } else {
    failed++;
    console.log("FAIL  " + name + (extra ? "  -> " + extra : ""));
  }
}

// Runs an action and returns the Prisma error code it caused (or null if it succeeded)
async function errorCodeOf(action) {
  try {
    await action();
    return null;
  } catch (error) {
    return error.code || "OTHER";
  }
}

const SEEDED_TITLES = [
  "Frontend Developer",
  "Backend Developer (Node.js)",
  "UI/UX Designer",
  "Digital Marketing Intern",
  "Customer Support Specialist",
];

async function main() {
  const id = Date.now();
  let temp = null;

  try {
    // ---------- Seed data ----------
    const demoEmails = ["admin@hirehub.com", "recruiter@example.com", "seeker@example.com"];
    const accounts = await prisma.user.findMany({
      where: { email: { in: demoEmails } },
      select: { email: true, role: true, passwordHash: true, seekerProfile: { select: { id: true } } },
    });
    const roleOf = Object.fromEntries(accounts.map((account) => [account.email, account.role]));
    check(
      "the admin, recruiter and seeker demo accounts exist with the right roles",
      roleOf["admin@hirehub.com"] === "ADMIN" && roleOf["recruiter@example.com"] === "RECRUITER" && roleOf["seeker@example.com"] === "SEEKER",
      JSON.stringify(roleOf)
    );
    check("their passwords are stored as bcrypt hashes", accounts.length === 3 && accounts.every((account) => account.passwordHash.startsWith("$2")));

    check("at least 11 job categories exist", (await prisma.jobCategory.count()) >= 11);
    check("at least 30 skills exist", (await prisma.skill.count()) >= 30);

    const company = await prisma.company.findUnique({ where: { slug: "nile-tech-solutions" }, select: { id: true } });
    const jobs = company
      ? await prisma.job.findMany({ where: { companyId: company.id, title: { in: SEEDED_TITLES } }, include: { skills: true } })
      : [];
    check("the 5 seeded jobs exist", jobs.length === 5, "found " + jobs.length);
    if (jobs.length === 0) throw new Error("The seed data is missing. Run: npm run db:seed");

    check("every seeded job has at least one skill", jobs.every((job) => job.skills.length > 0));
    check("every seeded job has a salary range with min not above max", jobs.every((job) => job.salaryMin != null && job.salaryMax != null && job.salaryMin <= job.salaryMax));

    const seeker = accounts.find((account) => account.email === "seeker@example.com");
    check("the demo seeker has a profile", Boolean(seeker && seeker.seekerProfile));

    // ---------- Database rules, tested with a temporary seeker ----------
    temp = await prisma.user.create({ data: { name: "Database Check", email: "dbcheck-" + id + "@example.com", passwordHash: "x", role: "SEEKER" } });
    const job = jobs[0];

    check("a duplicate email is refused (P2002)", (await errorCodeOf(() =>
      prisma.user.create({ data: { name: "Copy", email: "seeker@example.com", passwordHash: "x", role: "SEEKER" } })
    )) === "P2002");

    const first = await prisma.application.create({ data: { jobId: job.id, seekerId: temp.id, coverLetter: "Check script" } });
    check("a first application is accepted", Boolean(first));

    check("a second application to the same job is refused (P2002)", (await errorCodeOf(() =>
      prisma.application.create({ data: { jobId: job.id, seekerId: temp.id } })
    )) === "P2002");

    check("a job that has applications cannot be deleted (P2003)", (await errorCodeOf(() =>
      prisma.job.delete({ where: { id: job.id } })
    )) === "P2003");

    const racing = await Promise.all(
      Array.from({ length: 5 }, () => errorCodeOf(() => prisma.savedJob.create({ data: { seekerId: temp.id, jobId: job.id } })))
    );
    check("5 simultaneous saves of one job create exactly one row", racing.filter((code) => code === null).length === 1, racing.join(","));

    check("a company that has jobs cannot be deleted (P2003)", (await errorCodeOf(() =>
      prisma.company.delete({ where: { id: job.companyId } })
    )) === "P2003");

    // ---------- Clean up the temporary rows, then prove nothing was left behind ----------
    await prisma.savedJob.deleteMany({ where: { seekerId: temp.id } });
    await prisma.application.deleteMany({ where: { seekerId: temp.id } });
    const leftovers = (await prisma.application.count({ where: { seekerId: temp.id } })) + (await prisma.savedJob.count({ where: { seekerId: temp.id } }));
    check("cleanup left nothing of the temporary seeker behind", leftovers === 0);
  } finally {
    // Runs even when a check crashes, so the temporary seeker never stays in your database
    if (temp) {
      await prisma.savedJob.deleteMany({ where: { seekerId: temp.id } });
      await prisma.application.deleteMany({ where: { seekerId: temp.id } });
      await prisma.user.deleteMany({ where: { id: temp.id } });
    }
  }

  console.log("\nResult: " + passed + " passed, " + failed + " failed");
  return failed === 0 ? 0 : 1;
}

main()
  .catch((error) => {
    console.error("Could not run the checks:", error.message);
    return 1;
  })
  .then(async (code) => {
    await prisma.$disconnect();
    process.exit(code);
  });