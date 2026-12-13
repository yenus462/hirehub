// Checks the recruiter analytics. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// If you run it within seconds of midnight UTC, run it again.
// Usage:  npm run check:analytics

const prisma = require("../config/prisma");
const { rangeFor, buildDailySeries, ratio, dayKey } = require("../utils/dateRange");
const { createRunner, call } = require("./helpers");

const DAY = 24 * 60 * 60 * 1000;

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const now = Date.now();
  const ago = (days) => new Date(now - days * DAY);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const companyIds = [];

  // ---------- The date helpers (no server needed) ----------
  const noon = new Date("2026-05-17T15:30:00.000Z");
  const range = rangeFor(7, noon);
  check("a 7-day window starts at midnight six days earlier", range.from.toISOString() === "2026-05-11T00:00:00.000Z");
  check("the previous window is the 7 days before that", range.previousFrom.toISOString() === "2026-05-04T00:00:00.000Z");
  const series = buildDailySeries([new Date("2026-05-17T01:00:00.000Z"), new Date("2026-05-17T23:00:00.000Z"), new Date("2026-05-12T10:00:00.000Z"), new Date("2026-04-01T10:00:00.000Z")], range.from, 7);
  check("the daily series has 7 rows, oldest first, ending today", series.length === 7 && series[0].date === "2026-05-11" && series[6].date === "2026-05-17");
  check("the series counts per day and ignores dates outside the window", series[6].applications === 2 && series[1].applications === 1 && series.reduce((sum, row) => sum + row.applications, 0) === 3);
  check("ratio rounds to 3 decimals and handles zero", ratio(1, 9) === 0.111 && ratio(4, 9) === 0.444 && ratio(0, 0) === 0 && ratio(5, 0) === 0);
  check("dayKey gives the UTC date", dayKey(new Date("2026-05-17T23:59:59.000Z")) === "2026-05-17");

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rA = await register("Stat Recruiter A", "RECRUITER");
    const rB = await register("Stat Recruiter B", "RECRUITER");
    const rN = await register("Stat Recruiter N", "RECRUITER");
    const sReg = await register("Stat Seeker", "SEEKER");
    const A = rA.data.token;
    const B = rB.data.token;
    const N = rN.data.token;
    const S = sReg.data.token;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    const coA = await call("POST", "/api/recruiter/company", { name: "Statco A " + id }, A);
    const coB = await call("POST", "/api/recruiter/company", { name: "Statco B " + id }, B);
    check("setup: recruiters A and B have companies", coA.status === 201 && coB.status === 201);
    const companyA = coA.data.company.id;
    const companyB = coB.data.company.id;
    companyIds.push(companyA, companyB);

    const category = await prisma.jobCategory.findFirst();
    const mkJob = (title, companyId, postedById, extra = {}) =>
      prisma.job.create({
        data: {
          title: title + " " + id,
          description: "Check job description text.",
          requirements: "Check requirements.",
          responsibilities: "Check responsibilities.",
          type: "FULL_TIME",
          level: "MID",
          location: "Addis Ababa",
          status: "OPEN",
          publishedAt: new Date(),
          companyId,
          categoryId: category.id,
          postedById,
          ...extra,
        },
      });

    // Company A has five jobs. They are created in this order, so their ids grow in this order.
    const aId = rA.data.user.id;
    const jSoon = await mkJob("Stat Soon", companyA, aId, { deadline: new Date(now + 3 * DAY) });
    const jOpen = await mkJob("Stat Open", companyA, aId);
    const jDraft = await mkJob("Stat Draft", companyA, aId, { status: "DRAFT", publishedAt: null });
    const jClosed = await mkJob("Stat Closed", companyA, aId, { status: "CLOSED" });
    const jRemoved = await mkJob("Stat Removed", companyA, aId, { status: "REMOVED" });
    const jB = await mkJob("Stat B", companyB, rB.data.user.id);

    // Six applicants (stand-ins that never log in). Each can apply once per job.
    const people = [];
    for (let i = 0; i < 6; i++) {
      people.push(await prisma.user.create({ data: { name: "Stat Person " + i, email: "statperson" + i + suffix, passwordHash: "x", role: "SEEKER" } }));
    }

    const plan = [
      { job: jSoon, person: 0, status: "APPLIED", daysAgo: 0 },
      { job: jSoon, person: 1, status: "APPLIED", daysAgo: 5 },
      { job: jSoon, person: 2, status: "SHORTLISTED", daysAgo: 2 },
      { job: jSoon, person: 3, status: "HIRED", daysAgo: 10 },
      { job: jSoon, person: 4, status: "WITHDRAWN", daysAgo: 40 },
      { job: jOpen, person: 0, status: "REJECTED", daysAgo: 1 },
      { job: jOpen, person: 1, status: "INTERVIEW", daysAgo: 0 },
      { job: jClosed, person: 2, status: "APPLIED", daysAgo: 8 },
      { job: jClosed, person: 3, status: "SELECTED", daysAgo: 20 },
      { job: jRemoved, person: 0, status: "APPLIED", daysAgo: 6 },
    ];
    for (const item of plan) {
      await prisma.application.create({ data: { jobId: item.job.id, seekerId: people[item.person].id, status: item.status, appliedAt: ago(item.daysAgo) } });
    }
    // Company B has one application, which must never appear in company A's numbers
    await prisma.application.create({ data: { jobId: jB.id, seekerId: people[5].id, status: "HIRED", appliedAt: ago(1) } });

    const get = (query, token) => call("GET", "/api/recruiter/analytics" + (query || ""), undefined, token);

    // ---------- Access ----------
    check("analytics without a token returns 401", (await get("", undefined)).status === 401);
    check("a seeker cannot open recruiter analytics (403)", (await get("", S)).status === 403);
    if (admin) check("an admin cannot open recruiter analytics (403)", (await get("", admin)).status === 403);

    // ---------- Company A, the last 30 days ----------
    const r30 = await get("", A);
    const a = r30.data && r30.data.analytics;
    check("the overview returns 200", r30.status === 200, "got " + r30.status);
    check("the range is 30 days by default and the company exists", a.hasCompany === true && a.range.days === 30);

    check("jobs per status are right", a.jobs.OPEN === 2 && a.jobs.DRAFT === 1 && a.jobs.CLOSED === 1 && a.jobs.REMOVED === 1 && a.jobs.total === 5, JSON.stringify(a.jobs));
    check("applications per status are right", a.applications.total === 10 && a.applications.byStatus.APPLIED === 4 && a.applications.byStatus.SHORTLISTED === 1 && a.applications.byStatus.INTERVIEW === 1 && a.applications.byStatus.SELECTED === 1 && a.applications.byStatus.HIRED === 1 && a.applications.byStatus.REJECTED === 1 && a.applications.byStatus.WITHDRAWN === 1, JSON.stringify(a.applications.byStatus));
    check("withdrawn and active counts are right", a.applications.withdrawn === 1 && a.applications.active === 7);
    check("the progress rate is 4 of 9 and the hire rate is 1 of 9", a.applications.progressRate === 0.444 && a.applications.hireRate === 0.111, a.applications.progressRate + " " + a.applications.hireRate);
    check("9 applications arrived in the last 30 days, 1 in the 30 days before", a.applications.inRange === 9 && a.applications.previousPeriod === 1, a.applications.inRange + " " + a.applications.previousPeriod);
    check("2 applications wait for review (the removed job does not count)", a.attention.waitingForReview === 2, String(a.attention.waitingForReview));
    check("1 job closes within 7 days", a.attention.jobsClosingSoon === 1);

    check("company B's application is not in company A's numbers", a.applications.total === 10 && a.applications.byStatus.HIRED === 1);

    // ---------- The daily chart ----------
    check("the chart has 30 rows, oldest first, ending today", a.perDay.length === 30 && a.perDay[29].date === dayKey(new Date(now)) && a.perDay.every((row, i) => i === 0 || a.perDay[i - 1].date < row.date));
    check("the chart adds up to the applications in range", a.perDay.reduce((sum, row) => sum + row.applications, 0) === a.applications.inRange);
    const rowFor = (daysAgo) => a.perDay.find((row) => row.date === dayKey(ago(daysAgo)));
    check("two applications arrived today, one yesterday and one 2 days ago", rowFor(0).applications === 2 && rowFor(1).applications === 1 && rowFor(2).applications === 1);
    check("a quiet day shows zero", rowFor(3).applications === 0 && rowFor(4).applications === 0);

    // ---------- Top jobs ----------
    check("the top jobs are ordered by applications, ties by the older job", same(a.topJobs.map((job) => job.title.replace(" " + id, "")), ["Stat Soon", "Stat Open", "Stat Closed", "Stat Removed"]), JSON.stringify(a.topJobs.map((job) => job.title)));
    const soon = a.topJobs[0];
    check("the top job has the right numbers", soon.applications === 5 && soon.waiting === 2 && soon.progressed === 2 && soon.hired === 1 && soon.status === "OPEN", JSON.stringify(soon));
    check("another job's numbers are right", a.topJobs[1].applications === 2 && a.topJobs[1].waiting === 0 && a.topJobs[1].progressed === 1 && a.topJobs[2].waiting === 1 && a.topJobs[3].progressed === 0);
    check("a draft job without applications is not listed", !a.topJobs.some((job) => job.id === jDraft.id));

    // ---------- Other windows ----------
    const r7 = (await get("?days=7", A)).data.analytics;
    check("days=7 counts 6 applications in range and 2 before", r7.applications.inRange === 6 && r7.applications.previousPeriod === 2, r7.applications.inRange + " " + r7.applications.previousPeriod);
    check("days=7 gives 7 rows that add up", r7.perDay.length === 7 && r7.perDay.reduce((sum, row) => sum + row.applications, 0) === 6);
    check("the status totals do not depend on the window", r7.applications.total === 10 && r7.applications.byStatus.APPLIED === 4);

    const r90 = (await get("?days=90", A)).data.analytics;
    check("days=90 counts all 10 applications and 0 before", r90.applications.inRange === 10 && r90.applications.previousPeriod === 0 && r90.perDay.length === 90);
    check("days=1 gives one row for today", (await get("?days=1", A)).data.analytics.perDay.length === 1);

    for (const [name, query] of [["days=0", "?days=0"], ["days=91", "?days=91"], ["days as text", "?days=abc"], ["a decimal days value", "?days=1.5"], ["a negative days value", "?days=-5"], ["an empty days value", "?days="]]) {
      check(name + " returns 400", (await get(query, A)).status === 400);
    }

    // ---------- Other companies and privacy ----------
    const b = (await get("", B)).data.analytics;
    check("company B sees only its own numbers", b.jobs.total === 1 && b.applications.total === 1 && b.applications.byStatus.HIRED === 1 && b.topJobs.length === 1 && b.topJobs[0].id === jB.id);

    const none = (await get("", N)).data.analytics;
    check("a recruiter with no company gets zeros and hasCompany false", none.hasCompany === false && none.jobs.total === 0 && none.applications.total === 0 && none.applications.hireRate === 0 && none.topJobs.length === 0);
    check("their chart is all zeros", none.perDay.length === 30 && none.perDay.every((row) => row.applications === 0));

    check("the overview has no names, emails or notes", !/@example\.com|Stat Person|recruiterNote|passwordhash/i.test(r30.text));
  } finally {
    // Order matters: applications and jobs protect users and companies
    await prisma.application.deleteMany({ where: { job: { companyId: { in: companyIds } } } });
    await prisma.job.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
  }

  return finish();
}

run()
  .catch((error) => {
    console.error("Could not run the checks. Is the server running (npm start)? ", error.message);
    return 1;
  })
  .then(async (code) => {
    await prisma.$disconnect();
    process.exit(code);
  });