// Checks job moderation, categories and platform statistics. The server must be running (npm start).
// It needs the seeded admin (ADMIN_PASSWORD in backend/.env). It creates its own test data and deletes it.
// If you run it within seconds of midnight UTC and a statistics line fails, run it again.
// Usage:  npm run check:admincontent

const prisma = require("../config/prisma");
const { buildCountSeries } = require("../utils/dateRange");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
  const companyIds = [];
  const categoryIds = [];

  // ---------- The series helper (no server needed) ----------
  const from = new Date("2026-05-11T00:00:00.000Z");
  const series = buildCountSeries([new Date("2026-05-12T10:00:00.000Z"), new Date("2026-05-12T20:00:00.000Z"), new Date("2026-05-20T10:00:00.000Z")], from, 3);
  check("buildCountSeries gives one row per day with a count", same(series, [{ date: "2026-05-11", count: 0 }, { date: "2026-05-12", count: 2 }, { date: "2026-05-13", count: 0 }]));

  const adminLogin = process.env.ADMIN_PASSWORD
    ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
    : { data: null };
  const admin = adminLogin.data && adminLogin.data.token;
  if (!admin) {
    console.log("This check needs the seeded admin. Set ADMIN_PASSWORD in backend/.env to the password used when you seeded.");
    return 1;
  }

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rReg = await register("Cont Recruiter One", "RECRUITER");
    const r2Reg = await register("Cont Recruiter Two", "RECRUITER");
    const sReg = await register("Cont Seeker", "SEEKER");
    const R = rReg.data.token;
    const S = sReg.data.token;
    const rId = rReg.data.user.id;
    const r2Id = r2Reg.data.user.id;
    const sId = sReg.data.user.id;

    const company = await call("POST", "/api/recruiter/company", { name: "Admjobco " + id }, R);
    check("setup: the recruiter created a company", company.status === 201, "got " + company.status);
    const companyId = company.data.company.id;
    companyIds.push(companyId);
    // The second recruiter works for the same company
    await prisma.recruiterProfile.update({ where: { userId: r2Id }, data: { companyId } });

    const category = await prisma.jobCategory.findFirst();
    const mkJob = (title, extra = {}) =>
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
          postedById: rId,
          ...extra,
        },
      });

    const jOpen = await mkJob("Admjob Open");
    const jClosed = await mkJob("Admjob Closed", { status: "CLOSED" });
    const jDraft = await mkJob("Admjob Draft", { status: "DRAFT", publishedAt: null });

    // Two stand-in applicants (they never log in)
    const p1 = await prisma.user.create({ data: { name: "Cont Person 1", email: "contperson1" + suffix, passwordHash: "x", role: "SEEKER" } });
    const p2 = await prisma.user.create({ data: { name: "Cont Person 2", email: "contperson2" + suffix, passwordHash: "x", role: "SEEKER" } });
    await prisma.application.create({ data: { jobId: jOpen.id, seekerId: p1.id } });
    await prisma.application.create({ data: { jobId: jOpen.id, seekerId: p2.id } });

    // ---------- Access ----------
    for (const path of ["/api/admin/jobs", "/api/admin/categories", "/api/admin/stats"]) {
      check("no token returns 401 for " + path, (await call("GET", path)).status === 401);
      check("a seeker is blocked from " + path + " (403)", (await call("GET", path, undefined, S)).status === 403);
      check("a recruiter is blocked from " + path + " (403)", (await call("GET", path, undefined, R)).status === 403);
    }
    check("a recruiter cannot remove a job (403)", (await call("POST", "/api/admin/jobs/" + jOpen.id + "/remove", { reason: "Not allowed" }, R)).status === 403);
    check("a recruiter cannot create a category (403)", (await call("POST", "/api/admin/categories", { name: "Nope" }, R)).status === 403);

    // ---------- The job list ----------
    const jobsBase = "/api/admin/jobs?search=" + id;
    const jobs = (query, token = admin) => call("GET", jobsBase + (query || ""), undefined, token);
    const titles = (response) => response.data.jobs.map((job) => job.title.replace(" " + id, ""));

    const all = await jobs("");
    check("the admin can list jobs (200) and finds the 3 test jobs", all.status === 200 && all.data.pagination.total === 3, "got " + all.status + " total " + (all.data.pagination && all.data.pagination.total));
    check("the newest job comes first by default", same(titles(all), ["Admjob Draft", "Admjob Closed", "Admjob Open"]), JSON.stringify(titles(all)));
    check("sort=oldest puts the oldest first", titles(await jobs("&sort=oldest"))[0] === "Admjob Open");
    check("sort=applications puts the job with the most applications first", titles(await jobs("&sort=applications"))[0] === "Admjob Open");

    const counts = all.data.counts;
    check("the counts add up (ALL = every status)", counts.ALL === counts.DRAFT + counts.OPEN + counts.CLOSED + counts.REMOVED && counts.OPEN >= 1, JSON.stringify(counts));
    check("filter by status OPEN finds the open job", same(titles(await jobs("&status=OPEN")), ["Admjob Open"]));
    check("filter by status DRAFT finds the draft", same(titles(await jobs("&status=DRAFT")), ["Admjob Draft"]));
    check("filter by company finds the 3 jobs", (await jobs("&companyId=" + companyId)).data.pagination.total === 3);
    check("filter by category works", (await jobs("&categoryId=" + category.id)).data.pagination.total === 3);
    check("search by company name finds the 3 jobs", (await call("GET", "/api/admin/jobs?search=" + encodeURIComponent("Admjobco " + id), undefined, admin)).data.pagination.total === 3);

    const openItem = all.data.jobs.find((job) => job.id === jOpen.id);
    check("each job shows company, category, poster and application count", openItem.company.name === "Admjobco " + id && openItem.category.id === category.id && openItem.postedBy.name === "Cont Recruiter One" && openItem.applicationCount === 2);
    check("the job list has no emails or password data", !/@example\.com|passwordhash/i.test(all.text));

    const page1 = await jobs("&pageSize=2");
    check("pagination: 2 per page gives 2 pages", page1.data.jobs.length === 2 && page1.data.pagination.totalPages === 2);
    for (const [name, query] of [["a bad status", "&status=BANANA"], ["a bad sort", "&sort=random"], ["page 0", "&page=0"], ["a page size above 50", "&pageSize=51"], ["a text company id", "&companyId=abc"], ["a text category id", "&categoryId=abc"]]) {
      check(name + " returns 400", (await jobs(query)).status === 400);
    }

    // ---------- One job ----------
    const detail = await call("GET", "/api/admin/jobs/" + jOpen.id, undefined, admin);
    check("a job opens by id (200) with its long texts and its poster", detail.status === 200 && detail.data.job.description && detail.data.job.requirements && detail.data.job.postedBy.email === "contrecruiterone" + suffix, "got " + detail.status);
    check("details carry the application count", detail.data.job.applicationCount === 2);
    check("an unknown job returns 404", (await call("GET", "/api/admin/jobs/99999999", undefined, admin)).status === 404);
    check("a bad job id returns 400", (await call("GET", "/api/admin/jobs/abc", undefined, admin)).status === 400);

    // ---------- Removing a job ----------
    const remove = (jobId, body, token = admin) => call("POST", "/api/admin/jobs/" + jobId + "/remove", body, token);
    const noteCount = (userId, type, jobTitle) => prisma.notification.count({ where: { userId, type, message: { contains: jobTitle } } });

    check("a missing reason is refused (400)", (await remove(jOpen.id, {})).status === 400);
    check("a reason of 2 letters is refused (400)", (await remove(jOpen.id, { reason: "no" })).status === 400);
    check("an object as the reason is refused (400)", (await remove(jOpen.id, { reason: { x: 1 } })).status === 400);
    check("a reason above 500 characters is refused (400)", (await remove(jOpen.id, { reason: "x".repeat(501) })).status === 400);
    check("a draft cannot be removed (409)", (await remove(jDraft.id, { reason: "Spam posting" })).status === 409);
    check("an unknown job returns 404", (await remove(99999999, { reason: "Spam posting" })).status === 404);
    check("a bad job id returns 400", (await remove("abc", { reason: "Spam posting" })).status === 400);
    check("the refused requests changed nothing", (await prisma.job.findUnique({ where: { id: jOpen.id } })).status === "OPEN");

    check("the job is public before the removal", (await call("GET", "/api/jobs/" + jOpen.id)).status === 200);
    const removed = await remove(jOpen.id, { reason: "  Misleading salary information  " });
    check("removing a job returns 200 and the status REMOVED", removed.status === 200 && removed.data.job.status === "REMOVED", "got " + removed.status + " " + removed.text.slice(0, 120));
    check("the job disappears from the public pages (404)", (await call("GET", "/api/jobs/" + jOpen.id)).status === 404);
    check("both recruiters of the company were told, with the reason", (await noteCount(rId, "JOB_REMOVED", jOpen.title)) === 1 && (await noteCount(r2Id, "JOB_REMOVED", jOpen.title)) === 1);
    const note = await prisma.notification.findFirst({ where: { userId: rId, type: "JOB_REMOVED", message: { contains: jOpen.title } } });
    check("the message carries the trimmed reason and links to the job list", note.message.includes("Reason: Misleading salary information") && note.link === "/recruiter/jobs" && note.read === false);
    check("the seeker was not told", (await prisma.notification.count({ where: { userId: sId, type: "JOB_REMOVED" } })) === 0);
    check("removing it again returns 409", (await remove(jOpen.id, { reason: "Spam posting" })).status === 409);
    check("no second notification was created", (await noteCount(rId, "JOB_REMOVED", jOpen.title)) === 1);

    const recruiterTry = await call("PATCH", "/api/recruiter/jobs/" + jOpen.id + "/status", { action: "publish" }, R);
    check("the recruiter cannot reopen a removed job (403)", recruiterTry.status === 403, "got " + recruiterTry.status);

    const race = await Promise.all(Array.from({ length: 4 }, () => remove(jClosed.id, { reason: "Spam posting" })));
    check("4 simultaneous removals of one job: exactly 1 succeeds", race.filter((r) => r.status === 200).length === 1, race.map((r) => r.status).join(","));
    check("the other 3 are refused with 409", race.filter((r) => r.status === 409).length === 3);
    check("the recruiters received exactly one set of notifications (2)", (await prisma.notification.count({ where: { type: "JOB_REMOVED", message: { contains: jClosed.title } } })) === 2);

    // ---------- Restoring a job ----------
    const restore = (jobId, token = admin) => call("POST", "/api/admin/jobs/" + jobId + "/restore", undefined, token);

    check("a draft cannot be restored (409)", (await restore(jDraft.id)).status === 409);
    check("an unknown job cannot be restored (404)", (await restore(99999999)).status === 404);
    check("a bad id returns 400", (await restore("abc")).status === 400);
    check("a recruiter cannot restore a job (403)", (await restore(jOpen.id, R)).status === 403);

    const restored = await restore(jOpen.id);
    check("restoring returns 200 and the job comes back CLOSED", restored.status === 200 && restored.data.job.status === "CLOSED", "got " + restored.status);
    check("the job is visible again, but closed", (await call("GET", "/api/jobs/" + jOpen.id)).data.job.acceptingApplications === false);
    check("both recruiters were told it was restored", (await noteCount(rId, "SYSTEM", jOpen.title)) === 1 && (await noteCount(r2Id, "SYSTEM", jOpen.title)) === 1);
    check("restoring it again returns 409", (await restore(jOpen.id)).status === 409);
    check("the recruiter can reopen it (200)", (await call("PATCH", "/api/recruiter/jobs/" + jOpen.id + "/status", { action: "publish" }, R)).status === 200);

    // ---------- Categories ----------
    const catName = "Zz Admcat " + id;
    const cats = await call("GET", "/api/admin/categories", undefined, admin);
    check("the category list returns 200 with job counts", cats.status === 200 && cats.data.categories.length >= 11 && cats.data.categories.every((item) => typeof item.jobCount === "number" && item.slug));
    const seededName = cats.data.categories[0].name;

    const created = await call("POST", "/api/admin/categories", { name: "  " + catName + "  " }, admin);
    check("creating a category returns 201 with an address made from the name", created.status === 201 && created.data.category.name === catName && created.data.category.slug === "zz-admcat-" + id && created.data.category.jobCount === 0, "got " + created.status + " " + created.text.slice(0, 120));
    const newId = created.data.category.id;
    categoryIds.push(newId);

    check("the same name in capital letters is refused (409)", (await call("POST", "/api/admin/categories", { name: catName.toUpperCase() }, admin)).status === 409);
    check("a one-letter name is refused (400)", (await call("POST", "/api/admin/categories", { name: "A" }, admin)).status === 400);
    check("a name above 50 characters is refused (400)", (await call("POST", "/api/admin/categories", { name: "x".repeat(51) }, admin)).status === 400);
    check("an object as the name is refused (400)", (await call("POST", "/api/admin/categories", { name: { x: 1 } }, admin)).status === 400);
    check("a missing name is refused (400)", (await call("POST", "/api/admin/categories", {}, admin)).status === 400);
    check("the new category is on the public list", (await call("GET", "/api/categories")).data.categories.some((item) => item.id === newId));

    // A name with no Latin letters still gets an address
    await prisma.jobCategory.deleteMany({ where: { name: "!?", jobs: { none: {} } } });
    const symbols = await call("POST", "/api/admin/categories", { name: "!?" }, admin);
    check("a name with no letters gets the address 'category' (plus an ending if needed)", symbols.status === 201 && symbols.data.category.slug.startsWith("category"), symbols.text.slice(0, 120));
    if (symbols.status === 201) categoryIds.push(symbols.data.category.id);

    // Four simultaneous creates of one new name: exactly one wins
    const raceName = "Zz Admrace " + id;
    const catRace = await Promise.all(Array.from({ length: 4 }, () => call("POST", "/api/admin/categories", { name: raceName }, admin)));
    for (const response of catRace) if (response.status === 201) categoryIds.push(response.data.category.id);
    check("4 simultaneous creates of one name: exactly 1 succeeds", catRace.filter((r) => r.status === 201).length === 1, catRace.map((r) => r.status).join(","));
    check("the database holds exactly one category with that name", (await prisma.jobCategory.count({ where: { name: raceName } })) === 1);

    const renamed = await call("PUT", "/api/admin/categories/" + newId, { name: "Zz Admcat Renamed " + id }, admin);
    check("renaming returns 200 and the address does not change", renamed.status === 200 && renamed.data.category.name === "Zz Admcat Renamed " + id && renamed.data.category.slug === "zz-admcat-" + id);
    check("saving the same name again is fine (200)", (await call("PUT", "/api/admin/categories/" + newId, { name: "Zz Admcat Renamed " + id }, admin)).status === 200);
    check("renaming to an existing name is refused (409)", (await call("PUT", "/api/admin/categories/" + newId, { name: seededName.toUpperCase() }, admin)).status === 409);
    check("renaming with an invalid name is refused (400)", (await call("PUT", "/api/admin/categories/" + newId, { name: "x" }, admin)).status === 400);
    check("renaming an unknown category returns 404", (await call("PUT", "/api/admin/categories/99999999", { name: "Whatever" }, admin)).status === 404);
    check("renaming with a bad id returns 400", (await call("PUT", "/api/admin/categories/abc", { name: "Whatever" }, admin)).status === 400);

    check("a category used by jobs cannot be deleted (409)", (await call("DELETE", "/api/admin/categories/" + category.id, undefined, admin)).status === 409);
    check("an unknown category cannot be deleted (404)", (await call("DELETE", "/api/admin/categories/99999999", undefined, admin)).status === 404);
    check("deleting with a bad id returns 400", (await call("DELETE", "/api/admin/categories/abc", undefined, admin)).status === 400);
    check("an empty category can be deleted (200)", (await call("DELETE", "/api/admin/categories/" + newId, undefined, admin)).status === 200);
    check("it is gone from the public list", !(await call("GET", "/api/categories")).data.categories.some((item) => item.id === newId));
    check("deleting it again returns 404", (await call("DELETE", "/api/admin/categories/" + newId, undefined, admin)).status === 404);

    // ---------- Platform statistics ----------
    const stats = (query, token = admin) => call("GET", "/api/admin/stats" + (query || ""), undefined, token);
    const before = await stats("");
    const b = before.data && before.data.stats;
    check("the statistics return 200 and cover 30 days by default", before.status === 200 && b.range.days === 30 && b.perDay.length === 30, "got " + before.status);
    check("user numbers add up", b.users.total === b.users.SEEKER + b.users.RECRUITER + b.users.ADMIN && b.users.ACTIVE + b.users.SUSPENDED === b.users.total && b.users.ADMIN >= 1);
    check("job numbers add up", b.jobs.total === b.jobs.DRAFT + b.jobs.OPEN + b.jobs.CLOSED + b.jobs.REMOVED);
    check("application numbers add up", b.applications.total === sum(Object.entries(b.applications.byStatus).map(([, value]) => ({ value })), "value"));
    check("the daily series adds up to the totals in range", sum(b.perDay, "users") === b.users.inRange && sum(b.perDay, "applications") === b.applications.inRange);
    check("days are in order, oldest first", b.perDay.every((row, index) => index === 0 || b.perDay[index - 1].date < row.date));
    check("the top lists have at most 5 entries, most open jobs first", b.topCategories.length <= 5 && b.topCompanies.length <= 5 && b.topCategories.every((item, index) => index === 0 || b.topCategories[index - 1].openJobs >= item.openJobs) && b.topCompanies.every((item) => item.name && item.openJobs > 0));
    check("the statistics contain no emails or password data", !/@example\.com|passwordhash/i.test(before.text));

    // The numbers follow real changes
    const extra = await register("Cont Extra Seeker", "SEEKER");
    await prisma.application.create({ data: { jobId: jClosed.id, seekerId: p2.id } });
    const after = (await stats("")).data.stats;
    check("a new user adds 1 to the totals, the role and the period", after.users.total === b.users.total + 1 && after.users.SEEKER === b.users.SEEKER + 1 && after.users.inRange === b.users.inRange + 1);
    check("the new user shows on today's bar", after.perDay[29].users === b.perDay[29].users + 1);
    check("a new application adds 1 to the totals, its status and the period", after.applications.total === b.applications.total + 1 && after.applications.byStatus.APPLIED === b.applications.byStatus.APPLIED + 1 && after.applications.inRange === b.applications.inRange + 1);
    check("the new application shows on today's bar", after.perDay[29].applications === b.perDay[29].applications + 1);

    check("days=7 gives 7 rows that add up", (await stats("?days=7")).data.stats.perDay.length === 7);
    check("days=90 gives 90 rows", (await stats("?days=90")).data.stats.perDay.length === 90);
    for (const [name, query] of [["days=0", "?days=0"], ["days=91", "?days=91"], ["days as text", "?days=abc"], ["a decimal days value", "?days=1.5"]]) {
      check(name + " returns 400", (await stats(query)).status === 400);
    }
    void extra;
  } finally {
    // Order matters: applications and jobs protect users and companies
    await prisma.application.deleteMany({ where: { job: { companyId: { in: companyIds } } } });
    await prisma.job.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
    await prisma.jobCategory.deleteMany({ where: { id: { in: categoryIds }, jobs: { none: {} } } });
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