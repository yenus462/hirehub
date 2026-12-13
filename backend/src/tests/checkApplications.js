// Checks "my applications": the list, the details and the status on one job.
// The server must be running (npm start). It creates its own test data and deletes it at the end.
// Usage:  npm run check:applications

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const secretNote = "PRIVATE-NOTE-" + id;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  let companyId = null;

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rReg = await register("Track Recruiter", "RECRUITER");
    const s1Reg = await register("Track Seeker One", "SEEKER");
    const s2Reg = await register("Track Seeker Two", "SEEKER");
    const R = rReg.data.token;
    const S1 = s1Reg.data.token;
    const S2 = s2Reg.data.token;
    const recruiterId = rReg.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    const company = await call("POST", "/api/recruiter/company", { name: "Trackco " + id }, R);
    companyId = company.data.company.id;
    const category = await prisma.jobCategory.findFirst();

    const basics = { headline: "Developer", bio: "I build things.", location: "Addis Ababa", phone: "0911000000" };
    await call("PUT", "/api/seeker/profile", basics, S1);
    await call("PUT", "/api/seeker/profile", basics, S2);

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
          postedById: recruiterId,
          ...extra,
        },
      });

    const j1 = await mkJob("Track One");
    const j2 = await mkJob("Track Two");
    const j3 = await mkJob("Track Three");
    const j4 = await mkJob("Track Four");

    const list = (query, token) => call("GET", "/api/applications" + (query || ""), undefined, token);
    const one = (applicationId, token) => call("GET", "/api/applications/" + applicationId, undefined, token);
    const forJob = (jobId, token) => call("GET", "/api/applications/by-job/" + jobId, undefined, token);
    const apply = (jobId, token) => call("POST", "/api/applications", { jobId, coverLetter: "Letter for " + jobId }, token);
    const titles = (response) => response.data.applications.map((item) => item.job.title.replace(" " + id, ""));

    // ---------- Access ----------
    check("the list without a token returns 401", (await list("")).status === 401);
    check("a recruiter cannot open the list (403)", (await list("", R)).status === 403);
    check("a recruiter cannot open one application (403)", (await one(1, R)).status === 403);
    check("a recruiter cannot use by-job (403)", (await forJob(j1.id, R)).status === 403);
    check("by-job without a token returns 401", (await forJob(j1.id)).status === 401);
    if (admin) check("an admin cannot open the list (403)", (await list("", admin)).status === 403);

    // ---------- Before any application ----------
    const none = await list("", S2);
    check("a seeker with no applications gets an empty list (200)", none.status === 200 && none.data.applications.length === 0 && none.data.pagination.total === 0);
    check("the counts are all zero", none.data.counts.ALL === 0 && none.data.counts.APPLIED === 0 && none.data.counts.WITHDRAWN === 0);
    const noneForJob = await forJob(j1.id, S1);
    check("by-job answers null when I have not applied (200)", noneForJob.status === 200 && noneForJob.data.application === null);

    // ---------- Three applications ----------
    const a1 = await apply(j1.id, S1);
    const a2 = await apply(j2.id, S1);
    const a3 = await apply(j3.id, S1);
    check("setup: three applications were sent", [a1, a2, a3].every((a) => a.status === 201), [a1.status, a2.status, a3.status].join(","));
    const app1 = a1.data.application.id;
    const app2 = a2.data.application.id;
    const app3 = a3.data.application.id;

    // The recruiter moves two of them along and writes a private note
    await prisma.application.update({ where: { id: app2 }, data: { status: "SHORTLISTED", recruiterNote: secretNote } });
    await prisma.application.update({ where: { id: app3 }, data: { status: "INTERVIEW" } });
    await prisma.application.update({ where: { id: app1 }, data: { recruiterNote: secretNote } });

    // ---------- The list ----------
    const all = await list("", S1);
    check("the list returns 200", all.status === 200, "got " + all.status);
    check("the newest application comes first", same(titles(all), ["Track Three", "Track Two", "Track One"]), JSON.stringify(titles(all)));
    check("each item carries the job and the company", all.data.applications.every((item) => item.job.title && item.job.company.name === "Trackco " + id && item.job.acceptingApplications === true));
    check("each item says whether it can be withdrawn", all.data.applications.every((item) => item.canWithdraw === true));
    check("the pagination says 3 applications", all.data.pagination.total === 3 && all.data.pagination.totalPages === 1);
    check("the counts per status are right", all.data.counts.ALL === 3 && all.data.counts.APPLIED === 1 && all.data.counts.SHORTLISTED === 1 && all.data.counts.INTERVIEW === 1 && all.data.counts.HIRED === 0, JSON.stringify(all.data.counts));
    check("the recruiter's private note never reaches the seeker", !all.text.includes(secretNote) && !/recruiterNote/i.test(all.text));
    check("the list has no emails, seeker ids or password data", !/@example\.com|seekerId|passwordhash/i.test(all.text));
    check("another seeker sees none of these applications", (await list("", S2)).data.applications.length === 0);

    // ---------- Filters ----------
    const shortlisted = await list("?status=SHORTLISTED", S1);
    check("filter by status shows only that status", same(titles(shortlisted), ["Track Two"]));
    check("the counts ignore the status filter", shortlisted.data.counts.ALL === 3 && shortlisted.data.counts.APPLIED === 1);
    check("filter by a status with no applications is empty", (await list("?status=HIRED", S1)).data.applications.length === 0);
    check("search by job title works, ignoring capital letters", same(titles(await list("?search=" + encodeURIComponent("track two " + id), S1)), ["Track Two"]));
    check("search by company name finds all three", (await list("?search=" + encodeURIComponent("trackco " + id), S1)).data.pagination.total === 3);
    check("a search with no match is empty", (await list("?search=zzznothing", S1)).data.applications.length === 0);

    const page1 = await list("?pageSize=2", S1);
    const page2 = await list("?pageSize=2&page=2", S1);
    check("pagination: 2 per page gives 2 pages", page1.data.applications.length === 2 && page1.data.pagination.totalPages === 2);
    check("pagination: page 2 has the oldest application", same(titles(page2), ["Track One"]));
    check("a page past the end is empty, not an error", (await list("?page=9", S1)).data.applications.length === 0);

    const badQueries = [
      ["a bad status", "?status=BANANA"],
      ["an empty status", "?status="],
      ["page 0", "?page=0"],
      ["a page size above 50", "?pageSize=51"],
      ["a search above 100 characters", "?search=" + "x".repeat(101)],
    ];
    for (const [name, query] of badQueries) {
      check(name + " returns 400", (await list(query, S1)).status === 400);
    }

    // ---------- One application ----------
    const details = await one(app1, S1);
    check("my application opens by id (200)", details.status === 200 && details.data.application.id === app1, "got " + details.status);
    check("details include the cover letter and the job", details.data.application.coverLetter === "Letter for " + j1.id && details.data.application.job.id === j1.id);
    check("details never include the private note", !details.text.includes(secretNote));
    check("another seeker cannot open my application (404)", (await one(app1, S2)).status === 404);
    check("a bad id returns 400", (await one("abc", S1)).status === 400);
    check("an unknown id returns 404", (await one(99999999, S1)).status === 404);
    check("opening without a token returns 401", (await one(app1)).status === 401);

    // ---------- The status on a job page ----------
    const mine = await forJob(j1.id, S1);
    check("by-job returns my application for that job", mine.status === 200 && mine.data.application.id === app1 && mine.data.application.status === "APPLIED" && mine.data.application.canWithdraw === true);
    check("by-job does not answer for a job I did not apply to", (await forJob(j4.id, S1)).data.application === null);
    check("by-job does not show another seeker's application", (await forJob(j1.id, S2)).data.application === null);
    check("by-job for an unknown job answers null (200)", (await forJob(99999999, S1)).data.application === null);
    check("by-job with a bad id returns 400", (await forJob("abc", S1)).status === 400);
    check("by-job never includes the private note", !mine.text.includes(secretNote));

    // ---------- After changes ----------
    const withdrawn = await call("POST", "/api/applications/" + app1 + "/withdraw", undefined, S1);
    check("setup: the first application was withdrawn", withdrawn.status === 200);
    const afterWithdraw = await list("", S1);
    check("a withdrawn application stays in the list", afterWithdraw.data.pagination.total === 3);
    const withdrawnItem = afterWithdraw.data.applications.find((item) => item.id === app1);
    check("it shows WITHDRAWN and cannot be withdrawn again", withdrawnItem.status === "WITHDRAWN" && withdrawnItem.canWithdraw === false);
    check("the counts follow: no APPLIED left, one WITHDRAWN", afterWithdraw.data.counts.APPLIED === 0 && afterWithdraw.data.counts.WITHDRAWN === 1);

    await prisma.application.update({ where: { id: app3 }, data: { status: "HIRED" } });
    const hired = (await one(app3, S1)).data.application;
    check("a HIRED application cannot be withdrawn", hired.status === "HIRED" && hired.canWithdraw === false);

    await prisma.job.update({ where: { id: j2.id }, data: { status: "CLOSED" } });
    const closedItem = (await one(app2, S1)).data.application;
    check("a job that was closed after I applied still shows, marked as not accepting", closedItem.job.status === "CLOSED" && closedItem.job.acceptingApplications === false);
    check("a closed job does not stop me from seeing my application on its page", (await forJob(j2.id, S1)).data.application.id === app2);

    const again = await call("POST", "/api/applications", { jobId: j1.id, coverLetter: "Second try" }, S1);
    check("applying again after withdrawing works (201)", again.status === 201 && again.data.application.id === app1);
    const afterAgain = await list("", S1);
    check("there is still one row per job (3 applications)", afterAgain.data.pagination.total === 3);
    check("the re-applied application moves to the top of the list", titles(afterAgain)[0] === "Track One", JSON.stringify(titles(afterAgain)));
    check("it is APPLIED again", afterAgain.data.applications[0].status === "APPLIED");
  } finally {
    // Order matters: applications and jobs protect users and companies
    if (companyId) {
      await prisma.application.deleteMany({ where: { job: { companyId } } });
      await prisma.job.deleteMany({ where: { companyId } });
    }
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    if (companyId) await prisma.company.deleteMany({ where: { id: companyId } });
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