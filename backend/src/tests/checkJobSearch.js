// Checks public job search and job details. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// Usage:  npm run check:jobsearch

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const hoursAgo = (hours) => new Date(Date.now() - hours * 3600000);
  const daysFromNow = (days) => new Date(Date.now() + days * 86400000);

  const base = "/api/jobs?search=" + encodeURIComponent("Zebra " + id);
  const list = (extra = "", token) => call("GET", base + extra, undefined, token);
  const titlesOf = (response) => response.data.jobs.map((job) => job.title.replace(" " + id, ""));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  let companyId = null;

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rReg = await register("Search Recruiter", "RECRUITER");
    const sReg = await register("Search Seeker", "SEEKER");
    const recruiter = rReg.data.token;
    const seeker = sReg.data.token;
    const seekerId = sReg.data.user.id;

    const company = await call("POST", "/api/recruiter/company", { name: "Zcorp " + id }, recruiter);
    companyId = company.data.company.id;
    const companySlug = company.data.company.slug;

    const catA = await prisma.jobCategory.create({ data: { name: "Zz Cat A " + id, slug: "zz-cat-a-" + id } });
    const catB = await prisma.jobCategory.create({ data: { name: "Zz Cat B " + id, slug: "zz-cat-b-" + id } });
    const skill = await prisma.skill.create({ data: { name: "Zzskill" + id } });

    const mkJob = (title, extra = {}) =>
      prisma.job.create({
        data: {
          title: title + " " + id,
          description: "Check job description text.",
          requirements: "Check requirements.",
          responsibilities: "Check responsibilities.",
          type: "FULL_TIME",
          level: "MID",
          workMode: "ONSITE",
          location: "Zzcity" + id,
          status: "OPEN",
          publishedAt: new Date(),
          companyId,
          categoryId: catA.id,
          postedById: rReg.data.user.id,
          ...extra,
        },
      });

    const alpha = await mkJob("Zebra Alpha", {
      type: "FULL_TIME", level: "SENIOR", workMode: "REMOTE", salaryMin: 50000, salaryMax: 70000,
      deadline: daysFromNow(30), publishedAt: hoursAgo(1), skills: { create: [{ skillId: skill.id }] },
    });
    const beta = await mkJob("Zebra Beta", {
      type: "PART_TIME", level: "ENTRY", workMode: "ONSITE", salaryMin: 5000, salaryMax: 8000,
      deadline: daysFromNow(1), publishedAt: hoursAgo(2),
    });
    const gamma = await mkJob("Zebra Gamma", {
      type: "CONTRACT", level: "MID", workMode: "HYBRID", location: "Otherville" + id,
      categoryId: catB.id, publishedAt: hoursAgo(240),
    });
    const draft = await mkJob("Zebra Draft", { status: "DRAFT", publishedAt: null });
    const closed = await mkJob("Zebra Closed", { status: "CLOSED" });
    const expired = await mkJob("Zebra Expired", { deadline: daysFromNow(-1) });
    const removed = await mkJob("Zebra Removed", { status: "REMOVED" });

    // ---------- Who is visible ----------
    const all = await list();
    check("the public list returns 200 without a login", all.status === 200, "got " + all.status);
    check("only the 3 open jobs are listed (not draft, closed, expired or removed)", same(titlesOf(all), ["Zebra Alpha", "Zebra Beta", "Zebra Gamma"]), JSON.stringify(titlesOf(all)));
    check("the total is 3", all.data.pagination.total === 3);
    check("list items carry company, category, skills and flags", all.data.jobs.every((j) => j.company.name && j.category.name && Array.isArray(j.skills) && j.acceptingApplications === true && j.saved === false));
    check("list items do not carry the long texts", !("description" in all.data.jobs[0]));
    check("the public list has no applicant counts, poster or email data", !/applicationCount|postedBy|@example\.com|passwordhash/i.test(all.text));

    // ---------- Search ----------
    check("search by company name works", same(titlesOf(await call("GET", "/api/jobs?search=" + encodeURIComponent("Zcorp " + id))), ["Zebra Alpha", "Zebra Beta", "Zebra Gamma"]));
    check("search by skill name works", same(titlesOf(await call("GET", "/api/jobs?search=Zzskill" + id)), ["Zebra Alpha"]));
    check("search by location works", same(titlesOf(await call("GET", "/api/jobs?search=Otherville" + id)), ["Zebra Gamma"]));
    check("search ignores capital letters", same(titlesOf(await call("GET", "/api/jobs?search=" + encodeURIComponent("zEbRa aLpHa " + id))), ["Zebra Alpha"]));
    check("every word must match", (await call("GET", "/api/jobs?search=" + encodeURIComponent("Zebra Alpha Beta " + id))).data.jobs.length === 0);

    // ---------- Filters ----------
    check("filter by type", same(titlesOf(await list("&type=FULL_TIME")), ["Zebra Alpha"]));
    check("filter by two types (a comma list)", same(titlesOf(await list("&type=FULL_TIME,PART_TIME")), ["Zebra Alpha", "Zebra Beta"]));
    check("filter by level", same(titlesOf(await list("&level=SENIOR")), ["Zebra Alpha"]));
    check("filter by two work modes", same(titlesOf(await list("&workMode=REMOTE,HYBRID")), ["Zebra Alpha", "Zebra Gamma"]));
    check("filter by category", same(titlesOf(await call("GET", "/api/jobs?categoryId=" + catB.id)), ["Zebra Gamma"]));
    check("filter by location ignores capital letters", same(titlesOf(await list("&location=zzcity" + id)), ["Zebra Alpha", "Zebra Beta"]));
    check("filter by company address", (await call("GET", "/api/jobs?company=" + companySlug)).data.pagination.total === 3);
    check("minimum salary 60000 keeps only Alpha (jobs with no salary are left out)", same(titlesOf(await list("&salaryMin=60000")), ["Zebra Alpha"]));
    check("minimum salary 6000 keeps Alpha and Beta", same(titlesOf(await list("&salaryMin=6000")), ["Zebra Alpha", "Zebra Beta"]));
    check("minimum salary 100000 keeps nothing", (await list("&salaryMin=100000")).data.jobs.length === 0);
    check("posted within 5 days leaves out the 10-day-old job", same(titlesOf(await list("&postedWithin=5")), ["Zebra Alpha", "Zebra Beta"]));
    check("posted within 30 days keeps all three", (await list("&postedWithin=30")).data.jobs.length === 3);
    check("filters combine (type and level and category)", same(titlesOf(await list("&type=FULL_TIME&level=SENIOR&categoryId=" + catA.id)), ["Zebra Alpha"]));

    // ---------- Sorting and pagination ----------
    check("sort newest is the default order", same(titlesOf(await list("&sort=newest")), ["Zebra Alpha", "Zebra Beta", "Zebra Gamma"]));
    check("sort by salary puts the highest first and no salary last", same(titlesOf(await list("&sort=salary")), ["Zebra Alpha", "Zebra Beta", "Zebra Gamma"]));
    check("sort by deadline puts the closest first and no deadline last", same(titlesOf(await list("&sort=deadline")), ["Zebra Beta", "Zebra Alpha", "Zebra Gamma"]));

    const page1 = await list("&pageSize=2");
    const page2 = await list("&pageSize=2&page=2");
    check("pagination: 2 per page gives 2 pages", page1.data.jobs.length === 2 && page1.data.pagination.totalPages === 2);
    check("pagination: page 2 has the last job", same(titlesOf(page2), ["Zebra Gamma"]));
    check("a page past the end is empty, not an error", (await list("&page=9")).data.jobs.length === 0);

    // ---------- Bad input ----------
    const bad = [
      ["page 0", "&page=0"],
      ["a page size above 50", "&pageSize=51"],
      ["a bad type", "&type=BANANA"],
      ["a bad item inside a type list", "&type=FULL_TIME,BANANA"],
      ["an empty type", "&type="],
      ["a repeated type parameter", "&type=FULL_TIME&type=PART_TIME"],
      ["a bad level", "&level=GOD"],
      ["a bad work mode", "&workMode=MOON"],
      ["a text category id", "&categoryId=abc"],
      ["a negative salary", "&salaryMin=-1"],
      ["a decimal salary", "&salaryMin=1.5"],
      ["posted within 0", "&postedWithin=0"],
      ["posted within 91", "&postedWithin=91"],
      ["an unsafe company address", "&company=Bad%20Slug!"],
      ["a bad sort", "&sort=banana"],
      ["a search above 100 characters", "&search=" + "x".repeat(101)],
    ];
    for (const [name, extra] of bad) {
      const response = extra.startsWith("&search=") ? await call("GET", "/api/jobs?" + extra.slice(1)) : await list(extra);
      check(name + " returns 400", response.status === 400, "got " + response.status);
    }
    const sql = await call("GET", "/api/jobs?search=" + encodeURIComponent("' OR 1=1 --"));
    check("SQL-style search is harmless (200, nothing found)", sql.status === 200 && sql.data.jobs.length === 0);

    // ---------- Job details ----------
    const detail = await call("GET", "/api/jobs/" + alpha.id);
    check("a job opens by its id without a login (200)", detail.status === 200, "got " + detail.status);
    check("details include the long texts", detail.data.job.description && detail.data.job.requirements && detail.data.job.responsibilities);
    check("details include the company page data and the skills", detail.data.job.company.slug === companySlug && detail.data.job.skills.some((s) => s.name === "Zzskill" + id));
    check("an open job accepts applications", detail.data.job.acceptingApplications === true && detail.data.job.status === "OPEN");
    check("details have no applicant counts or emails", !/applicationCount|postedBy|@example\.com/i.test(detail.text));

    const closedDetail = await call("GET", "/api/jobs/" + closed.id);
    check("a closed job can still be opened but does not accept applications", closedDetail.status === 200 && closedDetail.data.job.status === "CLOSED" && closedDetail.data.job.acceptingApplications === false);
    const expiredDetail = await call("GET", "/api/jobs/" + expired.id);
    check("a job past its deadline does not accept applications", expiredDetail.status === 200 && expiredDetail.data.job.acceptingApplications === false);
    check("a draft job returns 404", (await call("GET", "/api/jobs/" + draft.id)).status === 404);
    check("a removed job returns 404", (await call("GET", "/api/jobs/" + removed.id)).status === 404);
    check("an unknown job returns 404", (await call("GET", "/api/jobs/99999999")).status === 404);
    check("a bad id returns 400", (await call("GET", "/api/jobs/abc")).status === 400);
    check("details of a job with no deadline or salary work", (await call("GET", "/api/jobs/" + gamma.id)).status === 200);
    check("beta is still open", (await call("GET", "/api/jobs/" + beta.id)).data.job.acceptingApplications === true);

    // ---------- Optional login ----------
    check("a fake token does not break the public list (200)", (await list("", "not.a.real.token")).status === 200);
    check("a fake token does not break job details (200)", (await call("GET", "/api/jobs/" + alpha.id, undefined, "not.a.real.token")).status === 200);

    await prisma.savedJob.create({ data: { seekerId, jobId: alpha.id } });
    const withSeeker = await list("", seeker);
    const flags = Object.fromEntries(withSeeker.data.jobs.map((j) => [j.title.replace(" " + id, ""), j.saved]));
    check("a logged-in seeker sees saved = true only on the saved job", flags["Zebra Alpha"] === true && flags["Zebra Beta"] === false && flags["Zebra Gamma"] === false);
    check("the seeker sees saved on the details page too", (await call("GET", "/api/jobs/" + alpha.id, undefined, seeker)).data.job.saved === true);
    check("a visitor never sees saved = true", (await list()).data.jobs.every((j) => j.saved === false));
    check("a recruiter never gets saved flags", (await list("", recruiter)).data.jobs.every((j) => j.saved === false));

    await prisma.user.update({ where: { id: seekerId }, data: { status: "SUSPENDED" } });
    const suspended = await list("", seeker);
    check("a suspended seeker is treated as a visitor (200, saved = false)", suspended.status === 200 && suspended.data.jobs.every((j) => j.saved === false));
    await prisma.user.update({ where: { id: seekerId }, data: { status: "ACTIVE" } });
  } finally {
    const users = await prisma.user.findMany({ where: { email: { endsWith: suffix } }, select: { id: true } });
    if (companyId) await prisma.job.deleteMany({ where: { companyId } });
    await prisma.user.deleteMany({ where: { id: { in: users.map((user) => user.id) } } });
    if (companyId) await prisma.company.deleteMany({ where: { id: companyId } });
    await prisma.jobCategory.deleteMany({ where: { slug: { in: ["zz-cat-a-" + id, "zz-cat-b-" + id] } } });
    await prisma.skill.deleteMany({ where: { name: "Zzskill" + id } });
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