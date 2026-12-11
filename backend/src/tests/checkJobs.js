// Checks job management. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// Usage:  npm run check:jobs

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const tag = "JobCo " + id;
  const newSkill = "Zzz Newskill " + id;
  const future = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const past = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const aReg = await register("Job Recruiter A", "RECRUITER");
    const bReg = await register("Job Recruiter B", "RECRUITER");
    const cReg = await register("Job Recruiter C", "RECRUITER");
    const sReg = await register("Job Seeker", "SEEKER");
    const A = aReg.data.token;
    const B = bReg.data.token;
    const C = cReg.data.token;
    const S = sReg.data.token;
    const seekerId = sReg.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    const coA = await call("POST", "/api/recruiter/company", { name: tag + " A" }, A);
    const coB = await call("POST", "/api/recruiter/company", { name: tag + " B" }, B);
    check("setup: recruiters A and B have companies, C has none", coA.status === 201 && coB.status === 201);
    const companyAId = coA.data.company.id;

    const cats = await call("GET", "/api/categories");
    check("the category list is public and has the 11 seeded categories", cats.status === 200 && cats.data.categories.length >= 11);
    const categoryId = cats.data.categories[0].id;

    const goodJob = (extra = {}) => ({
      title: "Check Job " + id,
      categoryId,
      type: "FULL_TIME",
      level: "MID",
      workMode: "HYBRID",
      location: "Addis Ababa",
      description: "This is a long enough description for the check job.",
      requirements: "Some requirements for the job.",
      responsibilities: "Some responsibilities for the job.",
      salaryMin: 10000,
      salaryMax: 20000,
      salaryCurrency: "ETB",
      deadline: future(30),
      skills: ["react", newSkill],
      ...extra,
    });

    const jobs = "/api/recruiter/jobs";
    const post = (body, token) => call("POST", jobs, body, token);
    const put = (jobId, body, token) => call("PUT", jobs + "/" + jobId, body, token);
    const get = (jobId, token) => call("GET", jobs + "/" + jobId, undefined, token);
    const act = (jobId, action, token) => call("PATCH", jobs + "/" + jobId + "/status", { action }, token);
    const del = (jobId, token) => call("DELETE", jobs + "/" + jobId, undefined, token);

    // ---------- Access ----------
    check("the job list without a token returns 401", (await call("GET", jobs)).status === 401);
    check("a seeker cannot use recruiter job routes (403)", (await call("GET", jobs, undefined, S)).status === 403);
    check("a seeker cannot create a job (403)", (await post(goodJob(), S)).status === 403);
    if (admin) check("an admin cannot use recruiter job routes (403)", (await call("GET", jobs, undefined, admin)).status === 403);

    check("a recruiter without a company cannot post a job (409)", (await post(goodJob(), C)).status === 409);
    const emptyList = await call("GET", jobs, undefined, C);
    check("a recruiter without a company has an empty job list (200)", emptyList.status === 200 && emptyList.data.jobs.length === 0 && emptyList.data.pagination.total === 0);

    // ---------- Create ----------
    const created = await post(goodJob(), A);
    const job1 = created.data && created.data.job;
    check("creating a job returns 201", created.status === 201, "got " + created.status + " " + created.text.slice(0, 150));
    check("a new job is a DRAFT of the recruiter's company", job1 && job1.status === "DRAFT" && job1.company.id === companyAId && job1.applicationCount === 0);
    check("skills: React matched ignoring capital letters, and the new skill was added", job1 && job1.skills.length === 2 && job1.skills.some((s) => s.name === "React") && job1.skills.some((s) => s.name === newSkill));
    check("no second 'react' skill was created", (await prisma.skill.count({ where: { name: { equals: "react", mode: "insensitive" } } })) === 1);
    check("a date-only deadline means the end of that day", job1 && job1.deadline.endsWith("T23:59:59.999Z"));

    const extra = await post(goodJob({ title: "Extra Fields " + id, status: "OPEN", companyId: 1, postedById: 1, publishedAt: "2020-01-01" }), A);
    const extraJob = extra.data && extra.data.job;
    check("sneaky fields (status, companyId, postedById) are ignored", extra.status === 201 && extraJob.status === "DRAFT" && extraJob.company.id === companyAId);
    const extraRow = await prisma.job.findUnique({ where: { id: extraJob.id } });
    check("the job is posted by the logged-in recruiter", extraRow.postedById === aReg.data.user.id);

    // ---------- Validation ----------
    const bad = [
      ["a short title", { title: "ab" }],
      ["a short description", { description: "too short" }],
      ["a minimum salary above the maximum", { salaryMin: 30000, salaryMax: 10000 }],
      ["an invalid job type", { type: "FOREVER" }],
      ["an unknown category", { categoryId: 99999999 }],
      ["a category sent as text", { categoryId: "1" }],
      ["a deadline in the past", { deadline: past }],
      ["a deadline that is not a date", { deadline: "soon" }],
      ["16 skills", { skills: Array.from({ length: 16 }, (_, i) => "Skill " + i) }],
      ["a skill with unsafe characters", { skills: ["<script>"] }],
      ["an object as the title", { title: { x: 1 } }],
      ["a negative salary", { salaryMin: -5 }],
      ["a decimal salary", { salaryMin: 10.5 }],
      ["an invalid currency", { salaryCurrency: "birr" }],
    ];
    for (const [name, change] of bad) {
      const r = await post(goodJob(change), A);
      check(name + " is refused (400)", r.status === 400, "got " + r.status);
    }
    check("an empty body is refused (400)", (await post({}, A)).status === 400);
    const pastDeadline = await post(goodJob({ deadline: past }), A);
    check("the error names the deadline field", pastDeadline.data.error.details && pastDeadline.data.error.details[0].field === "deadline");

    // ---------- Long text and size limit ----------
    const longJob = await post(goodJob({ title: "Long Job " + id, description: "d".repeat(5000), requirements: "r".repeat(3000), responsibilities: "p".repeat(3000) }), A);
    check("long text (about 11 KB in total) is accepted (201)", longJob.status === 201, "got " + longJob.status);
    const huge = await post(goodJob({ description: "d".repeat(70000) }), A);
    check("a body above 64 KB is refused (413)", huge.status === 413, "got " + huge.status);

    // ---------- List and read ----------
    const bJobRes = await post(goodJob({ title: "B Job " + id }), B);
    const bJob = bJobRes.data && bJobRes.data.job;
    check("recruiter B can create a job in their own company (201)", bJobRes.status === 201);

    const list = await call("GET", jobs, undefined, A);
    check("my list returns 200 and includes my jobs", list.status === 200 && list.data.jobs.some((j) => j.id === job1.id));
    check("my list never shows another company's jobs", !list.data.jobs.some((j) => j.id === bJob.id));
    const listB = await call("GET", jobs, undefined, B);
    check("recruiter B sees only their own job", listB.data.jobs.length === 1 && listB.data.jobs[0].id === bJob.id);
    check("filter by status works", (await call("GET", jobs + "?status=DRAFT", undefined, A)).data.jobs.every((j) => j.status === "DRAFT"));
    const found = await call("GET", jobs + "?search=" + encodeURIComponent("Extra Fields " + id), undefined, A);
    check("search by title works", found.data.jobs.length === 1 && found.data.jobs[0].id === extraJob.id);
    const paged = await call("GET", jobs + "?pageSize=1", undefined, A);
    check("pagination works", paged.data.jobs.length === 1 && paged.data.pagination.totalPages >= 3);
    check("a bad status returns 400", (await call("GET", jobs + "?status=BANANA", undefined, A)).status === 400);
    check("a page size above 50 returns 400", (await call("GET", jobs + "?pageSize=51", undefined, A)).status === 400);
    check("page 0 returns 400", (await call("GET", jobs + "?page=0", undefined, A)).status === 400);

    check("my job opens by id (200)", (await get(job1.id, A)).status === 200);
    check("another company's job looks like not found (404)", (await get(job1.id, B)).status === 404);
    check("A cannot open B's job either (404)", (await get(bJob.id, A)).status === 404);
    check("a bad id returns 400", (await get("abc", A)).status === 400);
    check("an unknown id returns 404", (await get(99999999, A)).status === 404);

    // ---------- Update ----------
    const updated = await put(job1.id, goodJob({ title: "Updated Job " + id, skills: ["Node.js"], salaryMin: null, salaryMax: null, deadline: null }), A);
    check("editing a job returns 200", updated.status === 200, "got " + updated.status + " " + updated.text.slice(0, 150));
    check("the title, salary and deadline changed", updated.data.job.title === "Updated Job " + id && updated.data.job.salaryMin === null && updated.data.job.deadline === null);
    check("the skills were replaced by the new list", updated.data.job.skills.length === 1 && updated.data.job.skills[0].name === "Node.js");
    check("another company cannot edit my job (404)", (await put(job1.id, goodJob(), B)).status === 404);
    check("editing with invalid data returns 400", (await put(job1.id, goodJob({ title: "x" }), A)).status === 400);

    const removedRes = await post(goodJob({ title: "Removed Job " + id }), A);
    const removedJob = removedRes.data.job;
    await prisma.job.update({ where: { id: removedJob.id }, data: { status: "REMOVED" } });
    check("a job removed by an administrator cannot be edited (403)", (await put(removedJob.id, goodJob(), A)).status === 403);
    check("a removed job cannot be published (403)", (await act(removedJob.id, "publish", A)).status === 403);

    // ---------- Status ----------
    const published = await act(job1.id, "publish", A);
    check("publishing returns 200 and the job is OPEN", published.status === 200 && published.data.job.status === "OPEN", "got " + published.status);
    const firstPublishedAt = published.data.job.publishedAt;
    check("publishing sets the published time", Boolean(firstPublishedAt));
    check("publishing an open job again returns 409", (await act(job1.id, "publish", A)).status === 409);
    check("another company cannot publish my job (404)", (await act(job1.id, "publish", B)).status === 404);
    check("an unknown action returns 400", (await act(job1.id, "explode", A)).status === 400);

    const closed = await act(job1.id, "close", A);
    check("closing returns 200 and the job is CLOSED", closed.status === 200 && closed.data.job.status === "CLOSED");
    check("closing a closed job returns 409", (await act(job1.id, "close", A)).status === 409);
    const reopened = await act(job1.id, "publish", A);
    check("a closed job can be published again", reopened.status === 200 && reopened.data.job.status === "OPEN");
    check("the first published time is kept", reopened.data.job.publishedAt === firstPublishedAt);
    check("a draft job cannot be closed (409)", (await act(extraJob.id, "close", A)).status === 409);

    const pastRes = await post(goodJob({ title: "Past Job " + id }), A);
    await prisma.job.update({ where: { id: pastRes.data.job.id }, data: { deadline: new Date(Date.now() - 86400000) } });
    check("a job whose deadline has passed cannot be published (409)", (await act(pastRes.data.job.id, "publish", A)).status === 409);

    const raceRes = await post(goodJob({ title: "Race Job " + id }), A);
    const race = await Promise.all(Array.from({ length: 4 }, () => act(raceRes.data.job.id, "publish", A)));
    check("4 simultaneous publish clicks: exactly 1 succeeds", race.filter((r) => r.status === 200).length === 1, race.map((r) => r.status).join(","));
    check("the other 3 are refused with 409", race.filter((r) => r.status === 409).length === 3);

    // ---------- Delete ----------
    const withApp = await post(goodJob({ title: "Applied Job " + id }), A);
    await prisma.application.create({ data: { jobId: withApp.data.job.id, seekerId } });
    check("a job with applications cannot be deleted (409)", (await del(withApp.data.job.id, A)).status === 409);
    check("another company cannot delete my job (404)", (await del(withApp.data.job.id, B)).status === 404);

    const free = await post(goodJob({ title: "Free Job " + id }), A);
    const freeId = free.data.job.id;
    check("a job without applications can be deleted (200)", (await del(freeId, A)).status === 200);
    check("a deleted job returns 404", (await get(freeId, A)).status === 404);
    check("its skill links were removed too", (await prisma.jobSkill.count({ where: { jobId: freeId } })) === 0);

    // ---------- Public skill list ----------
    const skills = await call("GET", "/api/skills?search=react");
    check("the skill search is public and finds React", skills.status === 200 && skills.data.skills.some((s) => s.name === "React"));
    check("the skill list without a search returns names", (await call("GET", "/api/skills")).data.skills.length > 0);
    check("a skill search above 50 characters returns 400", (await call("GET", "/api/skills?search=" + "x".repeat(60))).status === 400);
  } finally {
    const users = await prisma.user.findMany({
      where: { email: { endsWith: suffix } },
      select: { id: true, recruiterProfile: { select: { companyId: true } } },
    });
    const userIds = users.map((user) => user.id);
    const companyIds = users.map((user) => user.recruiterProfile && user.recruiterProfile.companyId).filter(Boolean);

    // Order matters: applications and jobs protect users and companies
    await prisma.application.deleteMany({ where: { OR: [{ seekerId: { in: userIds } }, { job: { companyId: { in: companyIds } } }] } });
    await prisma.job.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
    await prisma.skill.deleteMany({ where: { name: { startsWith: "Zzz Newskill " + id } } });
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