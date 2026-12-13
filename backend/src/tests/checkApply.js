// Checks applying for jobs and withdrawing. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// Usage:  npm run check:apply

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const daysFromNow = (days) => new Date(Date.now() + days * 86400000);

  let companyId = null;

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rReg = await register("Apply Recruiter", "RECRUITER");
    const s1Reg = await register("Apply Seeker One", "SEEKER");
    const s2Reg = await register("Apply Seeker Two", "SEEKER");
    const s3Reg = await register("Apply Seeker Three", "SEEKER");
    const s4Reg = await register("Apply Seeker Four", "SEEKER");
    const R = rReg.data.token;
    const S1 = s1Reg.data.token;
    const S2 = s2Reg.data.token;
    const S3 = s3Reg.data.token;
    const S4 = s4Reg.data.token;
    const recruiterId = rReg.data.user.id;
    const s1Id = s1Reg.data.user.id;
    const s2Id = s2Reg.data.user.id;
    const s3Id = s3Reg.data.user.id;
    const s4Id = s4Reg.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    const company = await call("POST", "/api/recruiter/company", { name: "Applyco " + id }, R);
    companyId = company.data.company.id;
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
          postedById: recruiterId,
          ...extra,
        },
      });

    const open = await mkJob("Apply Open");
    const second = await mkJob("Apply Second");
    const third = await mkJob("Apply Third");
    const draft = await mkJob("Apply Draft", { status: "DRAFT", publishedAt: null });
    const removed = await mkJob("Apply Removed", { status: "REMOVED" });
    const closed = await mkJob("Apply Closed", { status: "CLOSED" });
    const expired = await mkJob("Apply Expired", { deadline: daysFromNow(-1) });

    const apply = (jobId, token, extra = {}) => call("POST", "/api/applications", { jobId, ...extra }, token);
    const withdraw = (applicationId, token) => call("POST", "/api/applications/" + applicationId + "/withdraw", undefined, token);
    const rows = (seekerId, jobId) => prisma.application.count({ where: { seekerId, jobId } });
    const notes = (type) => prisma.notification.count({ where: { userId: recruiterId, type } });
    const fill = (fields, token) => call("PUT", "/api/seeker/profile", fields, token);
    const basics = { headline: "Developer", bio: "I build things.", location: "Addis Ababa", phone: "0911000000" };

    await fill(basics, S3);
    await fill(basics, S4);

    // ---------- Access ----------
    check("applying without a token returns 401", (await call("POST", "/api/applications", { jobId: open.id })).status === 401);
    check("a recruiter cannot apply (403)", (await apply(open.id, R)).status === 403);
    if (admin) check("an admin cannot apply (403)", (await apply(open.id, admin)).status === 403);
    check("withdrawing without a token returns 401", (await withdraw(1)).status === 401);
    check("a recruiter cannot withdraw (403)", (await withdraw(1, R)).status === 403);

    // ---------- Validation ----------
    check("a missing jobId is refused (400)", (await call("POST", "/api/applications", {}, S1)).status === 400);
    check("a jobId sent as text is refused (400)", (await call("POST", "/api/applications", { jobId: "1" }, S1)).status === 400);
    check("jobId 0 is refused (400)", (await apply(0, S1)).status === 400);
    check("a decimal jobId is refused (400)", (await apply(1.5, S1)).status === 400);
    check("an object as the cover letter is refused (400)", (await apply(open.id, S1, { coverLetter: { x: 1 } })).status === 400);
    check("a cover letter above 3000 characters is refused (400)", (await apply(open.id, S1, { coverLetter: "x".repeat(3001) })).status === 400);
    check("a bad withdraw id is refused (400)", (await withdraw("abc", S1)).status === 400);

    // ---------- Which jobs can be applied to ----------
    check("an unknown job returns 404", (await apply(99999999, S3)).status === 404);
    check("a draft job returns 404", (await apply(draft.id, S3)).status === 404);
    check("a removed job returns 404", (await apply(removed.id, S3)).status === 404);
    check("a closed job returns 409", (await apply(closed.id, S3)).status === 409);
    check("a job past its deadline returns 409", (await apply(expired.id, S3)).status === 409);
    check("the refused attempts created no applications", (await prisma.application.count({ where: { seekerId: s3Id } })) === 0);

    // ---------- The profile rule (30%) ----------
    const empty = await apply(open.id, S1);
    check("an empty profile cannot apply (409)", empty.status === 409, "got " + empty.status);
    check("the message says what is missing", empty.data && empty.data.error.message.includes("Headline") && empty.data.error.message.includes("0%"), empty.data && empty.data.error.message);
    check("no application was created", (await rows(s1Id, open.id)) === 0);

    await fill({ headline: "Developer", bio: "I build things.", location: "Addis Ababa" }, S1);
    const almost = await apply(open.id, S1);
    check("a profile at 25% still cannot apply (409)", almost.status === 409 && almost.data.error.message.includes("25%"), almost.data && almost.data.error.message);

    await fill(basics, S1);
    check("a suspended seeker cannot apply (403)", await (async () => {
      await prisma.user.update({ where: { id: s2Id }, data: { status: "SUSPENDED" } });
      const response = await apply(open.id, S2);
      await prisma.user.update({ where: { id: s2Id }, data: { status: "ACTIVE" } });
      return response.status === 403;
    })());

    // ---------- Applying ----------
    const before = await notes("APPLICATION_RECEIVED");
    const ok = await apply(open.id, S1, { coverLetter: "  Please consider me.  ", status: "HIRED", seekerId: 1, recruiterNote: "secret" });
    check("a profile at 30% can apply (201)", ok.status === 201, "got " + ok.status + " " + ok.text.slice(0, 150));
    const application = ok.data && ok.data.application;
    check("the application is APPLIED with a trimmed cover letter", application && application.status === "APPLIED" && application.coverLetter === "Please consider me.");
    check("the response carries the job and company", application.job.id === open.id && application.job.company.name === "Applyco " + id && application.job.acceptingApplications === true);
    const row = await prisma.application.findFirst({ where: { jobId: open.id, seekerId: s1Id } });
    check("sneaky fields (status, seekerId, recruiterNote) are ignored", row && row.status === "APPLIED" && row.seekerId === s1Id && row.recruiterNote === null);
    check("exactly one application exists", (await rows(s1Id, open.id)) === 1);

    check("the recruiter got one notification", (await notes("APPLICATION_RECEIVED")) === before + 1);
    const note = await prisma.notification.findFirst({ where: { userId: recruiterId, type: "APPLICATION_RECEIVED" }, orderBy: { id: "desc" } });
    check("the notification names the seeker and links to the applicants page", note && note.message.includes("Apply Seeker One") && note.link === "/recruiter/jobs/" + open.id + "/applicants");
    check("the seeker got no notification", (await prisma.notification.count({ where: { userId: s1Id } })) === 0);

    // ---------- Duplicates ----------
    const again = await apply(open.id, S1);
    check("applying twice to the same job returns 409", again.status === 409 && again.data.error.message.includes("already applied"));
    check("still one application and one notification", (await rows(s1Id, open.id)) === 1 && (await notes("APPLICATION_RECEIVED")) === before + 1);
    check("the same seeker can apply to a different job (201)", (await apply(second.id, S1)).status === 201);

    const sims = await Promise.all(Array.from({ length: 5 }, () => apply(open.id, S4)));
    check("5 simultaneous applications by one seeker: exactly 1 succeeds", sims.filter((r) => r.status === 201).length === 1, sims.map((r) => r.status).join(","));
    check("the other 4 are refused with 409", sims.filter((r) => r.status === 409).length === 4);
    check("the database holds exactly one application", (await rows(s4Id, open.id)) === 1);
    check("only one notification was created for that seeker", (await prisma.notification.count({ where: { userId: recruiterId, message: { contains: "Apply Seeker Four" } } })) === 1);

    const longLetter = await apply(third.id, S3, { coverLetter: "x".repeat(3000) });
    check("a 3000-character cover letter is accepted (201)", longLetter.status === 201, "got " + longLetter.status);

    // ---------- Withdrawing ----------
    const appId = application.id;
    check("another seeker cannot withdraw my application (404)", (await withdraw(appId, S3)).status === 404);
    check("an unknown application returns 404", (await withdraw(99999999, S1)).status === 404);

    const beforeStatus = await notes("APPLICATION_STATUS");
    const withdrawn = await withdraw(appId, S1);
    check("withdrawing returns 200 with status WITHDRAWN", withdrawn.status === 200 && withdrawn.data.application.status === "WITHDRAWN", "got " + withdrawn.status);
    check("the recruiter was told about the withdrawal", (await notes("APPLICATION_STATUS")) === beforeStatus + 1);
    const withdrawNote = await prisma.notification.findFirst({ where: { userId: recruiterId, type: "APPLICATION_STATUS" }, orderBy: { id: "desc" } });
    check("the withdrawal notification names the seeker", withdrawNote && withdrawNote.message.includes("withdrew"));
    check("withdrawing again returns 409", (await withdraw(appId, S1)).status === 409);

    // ---------- Applying again after withdrawing ----------
    const secondTry = await apply(open.id, S1, { coverLetter: "Second try" });
    check("applying again after withdrawing returns 201", secondTry.status === 201, "got " + secondTry.status);
    check("the same application comes back to life with the new cover letter", secondTry.data.application.id === appId && secondTry.data.application.status === "APPLIED" && secondTry.data.application.coverLetter === "Second try");
    check("there is still exactly one row for that seeker and job", (await rows(s1Id, open.id)) === 1);
    check("the new application times are later than the first", new Date(secondTry.data.application.appliedAt).getTime() > new Date(application.appliedAt).getTime());

    const withdrawRace = await Promise.all(Array.from({ length: 4 }, () => withdraw(appId, S1)));
    check("4 simultaneous withdrawals: exactly 1 succeeds", withdrawRace.filter((r) => r.status === 200).length === 1, withdrawRace.map((r) => r.status).join(","));
    check("the other 3 are refused with 409", withdrawRace.filter((r) => r.status === 409).length === 3);

    // ---------- Decided applications cannot be withdrawn ----------
    const thirdApp = longLetter.data.application.id;
    const setStatus = (status) => prisma.application.update({ where: { id: thirdApp }, data: { status } });

    await setStatus("SELECTED");
    const selected = await withdraw(thirdApp, S3);
    check("a SELECTED application cannot be withdrawn (409)", selected.status === 409 && selected.data.error.message.includes("selected"));
    await setStatus("HIRED");
    check("a HIRED application cannot be withdrawn (409)", (await withdraw(thirdApp, S3)).status === 409);
    await setStatus("REJECTED");
    check("a REJECTED application cannot be withdrawn (409)", (await withdraw(thirdApp, S3)).status === 409);
    check("a REJECTED application cannot be applied for again (409)", (await apply(third.id, S3)).status === 409);
    await setStatus("INTERVIEW");
    check("an application in INTERVIEW can be withdrawn (200)", (await withdraw(thirdApp, S3)).status === 200);

    // ---------- A closed job still lets people withdraw ----------
    const s3Second = await apply(second.id, S3);
    check("setup: seeker three applied to the second job", s3Second.status === 201);
    await prisma.job.update({ where: { id: second.id }, data: { status: "CLOSED" } });
    check("nobody new can apply to a job that was closed (409)", (await apply(second.id, S4)).status === 409);
    check("an application to a job that was closed can still be withdrawn (200)", (await withdraw(s3Second.data.application.id, S3)).status === 200);

    // ---------- Links to the recruiter side ----------
    const list = await call("GET", "/api/recruiter/jobs?search=" + encodeURIComponent("Apply Open " + id), undefined, R);
    check("the recruiter's job list counts the applications on the job", list.status === 200 && list.data.jobs[0].applicationCount === 2, JSON.stringify(list.data && list.data.jobs && list.data.jobs[0] && list.data.jobs[0].applicationCount));
    check("a job with applications cannot be deleted (409)", (await call("DELETE", "/api/recruiter/jobs/" + open.id, undefined, R)).status === 409);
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