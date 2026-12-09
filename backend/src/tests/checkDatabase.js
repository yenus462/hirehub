// Checks that the seed worked and that the database enforces our rules.
// It creates temporary rows and removes them. Run the seed first (npm run db:seed).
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

async function main() {
  // ---------- Seed data ----------
  const roles = await prisma.user.groupBy({ by: ["role"], _count: { _all: true } });
  const byRole = Object.fromEntries(roles.map((r) => [r.role, r._count._all]));
  check("one admin, one recruiter and one seeker exist", byRole.ADMIN === 1 && byRole.RECRUITER === 1 && byRole.SEEKER === 1, JSON.stringify(byRole));

  const users = await prisma.user.findMany({ select: { passwordHash: true } });
  check("every password is stored as a bcrypt hash", users.every((u) => u.passwordHash.startsWith("$2")));

  check("11 job categories exist", (await prisma.jobCategory.count()) === 11);
  check("30 skills exist", (await prisma.skill.count()) === 30);

  const jobs = await prisma.job.findMany({ include: { skills: true } });
  check("5 jobs exist and all are OPEN", jobs.length === 5 && jobs.every((j) => j.status === "OPEN"));
  check("every job has at least one skill", jobs.every((j) => j.skills.length > 0));
  check("every job has a salary range with min not above max", jobs.every((j) => j.salaryMin <= j.salaryMax));

  const seekerUser = await prisma.user.findUnique({
    where: { email: "seeker@example.com" },
    include: { seekerProfile: { include: { education: true, experiences: true, skills: true } } },
  });
  const profile = seekerUser && seekerUser.seekerProfile;
  check("the demo seeker has a profile with education, experience and skills", profile && profile.education.length === 1 && profile.experiences.length === 1 && profile.skills.length === 6);

  // ---------- Database rules ----------
  const job = jobs[0];
  const seeker = seekerUser;

  check("a duplicate email is refused (P2002)", (await errorCodeOf(() =>
    prisma.user.create({ data: { name: "Copy", email: "seeker@example.com", passwordHash: "x", role: "SEEKER" } })
  )) === "P2002");

  const first = await prisma.application.create({ data: { jobId: job.id, seekerId: seeker.id, coverLetter: "Check script" } });
  check("a first application is accepted", Boolean(first));

  check("a second application to the same job is refused (P2002)", (await errorCodeOf(() =>
    prisma.application.create({ data: { jobId: job.id, seekerId: seeker.id } })
  )) === "P2002");

  check("a job that has applications cannot be deleted (P2003)", (await errorCodeOf(() =>
    prisma.job.delete({ where: { id: job.id } })
  )) === "P2003");

  const racing = await Promise.all(
    Array.from({ length: 5 }, () =>
      errorCodeOf(() => prisma.savedJob.create({ data: { seekerId: seeker.id, jobId: job.id } }))
    )
  );
  check("5 simultaneous saves of one job create exactly one row", racing.filter((c) => c === null).length === 1, racing.join(","));

  check("a company that has jobs cannot be deleted (P2003)", (await errorCodeOf(() =>
    prisma.company.delete({ where: { id: job.companyId } })
  )) === "P2003");

  // ---------- Clean up the temporary rows ----------
  await prisma.application.delete({ where: { id: first.id } });
  await prisma.savedJob.deleteMany({ where: { seekerId: seeker.id, jobId: job.id } });
  check("cleanup left no applications behind", (await prisma.application.count()) === 0);

  console.log("\nResult: " + passed + " passed, " + failed + " failed");
  await prisma.$disconnect();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(async (error) => {
  console.error("Could not run the checks:", error.message);
  await prisma.$disconnect();
  process.exit(1);
});