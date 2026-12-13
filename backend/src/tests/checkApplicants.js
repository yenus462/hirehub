// Checks the applicant list and the hiring pipeline. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// Usage:  npm run check:applicants

const prisma = require("../config/prisma");
const { allowedNext, canMove, moveError, candidateNotice } = require("../utils/pipeline");
const { skillMatch } = require("../utils/skillMatch");
const { createRunner, call } = require("./helpers");

const DAY = 24 * 60 * 60 * 1000;

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const secretNote = "PRIVATE-NOTE-" + id;
  const ago = (days) => new Date(Date.now() - days * DAY);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const companyIds = [];

  // ---------- The pipeline rules (no server needed) ----------
  check("an applied candidate can be shortlisted, interviewed, selected or rejected", same(allowedNext("APPLIED"), ["SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED"]));
  check("a hired candidate cannot move", allowedNext("HIRED").length === 0);
  check("a withdrawn candidate cannot move", allowedNext("WITHDRAWN").length === 0);
  check("a rejected candidate can be reconsidered, but not hired directly", canMove("REJECTED", "SHORTLISTED") && !canMove("REJECTED", "HIRED"));
  check("hiring needs a selection first", !canMove("APPLIED", "HIRED") && !canMove("SHORTLISTED", "HIRED") && !canMove("INTERVIEW", "HIRED") && canMove("SELECTED", "HIRED"));
  check("a move to the same status is not allowed", !canMove("SHORTLISTED", "SHORTLISTED"));
  check("an unknown status allows nothing", allowedNext("BANANA").length === 0);
  check("the move error names both stages", moveError("INTERVIEW", "APPLIED") === "An application cannot move from Interview to Applied.");
  check("the notice for a hire says congratulations", candidateNotice("HIRED", "Developer", "Acme").message.includes("Congratulations"));
  check("skillMatch counts shared skills", same(skillMatch([1, 2, 3], [2, 3, 9]), { matched: 2, total: 3 }));
  check("skillMatch for a job with no skills is 0 of 0", same(skillMatch([], [1]), { matched: 0, total: 0 }));

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rA = await register("Pipe Recruiter A", "RECRUITER");
    const rB = await register("Pipe Recruiter B", "RECRUITER");
    const rC = await register("Pipe Recruiter C", "RECRUITER");
    const rN = await register("Pipe Recruiter N", "RECRUITER");
    const sReg = [await register("Pipe Alpha", "SEEKER"), await register("Pipe Beta", "SEEKER"), await register("Pipe Gamma", "SEEKER"), await register("Pipe Delta", "SEEKER")];

    const A = rA.data.token;
    const B = rB.data.token;
    const C = rC.data.token;
    const N = rN.data.token;
    const [S1, S2, S3, S4] = sReg.map((r) => r.data.token);
    const [s1Id, s2Id, s3Id, s4Id] = sReg.map((r) => r.data.user.id);
    const recruiterAId = rA.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    const coA = await call("POST", "/api/recruiter/company", { name: "Pipeco A " + id }, A);
    const coB = await call("POST", "/api/recruiter/company", { name: "Pipeco B " + id }, B);
    check("setup: recruiters A and B have companies", coA.status === 201 && coB.status === 201);
    const companyA = coA.data.company.id;
    const companyB = coB.data.company.id;
    companyIds.push(companyA, companyB);

    // Recruiter C works for the same company as A
    await prisma.recruiterProfile.update({ where: { userId: rC.data.user.id }, data: { companyId: companyA } });

    const category = await prisma.jobCategory.findFirst();
    const sk1 = await prisma.skill.create({ data: { name: "Zzpipe1 " + id } });
    const sk2 = await prisma.skill.create({ data: { name: "Zzpipe2 " + id } });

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

    const jA1 = await mkJob("Pipe Job One", companyA, recruiterAId, { skills: { create: [{ skillId: sk1.id }, { skillId: sk2.id }] } });
    const jA2 = await mkJob("Pipe Job Two", companyA, recruiterAId);
    const jA3 = await mkJob("Pipe Job Removed", companyA, recruiterAId, { status: "REMOVED" });
    const jB1 = await mkJob("Pipe Job B", companyB, rB.data.user.id);

    // The candidates' profiles
    const profileOf = (userId, data) => prisma.seekerProfile.update({ where: { userId }, data });
    const p1 = await profileOf(s1Id, { headline: "Pipe Alpha Developer", location: "Addis Ababa", phone: "0911000001", cvUrl: "https://res.cloudinary.com/demo/raw/upload/alpha.pdf", cvFileName: "Alpha.pdf" });
    const p2 = await profileOf(s2Id, { headline: "Pipe Beta Designer", location: "Bahir Dar", phone: "0911000002" });
    await profileOf(s3Id, { headline: "Pipe Gamma Writer", phone: "0911000003" });
    await profileOf(s4Id, { headline: "Pipe Delta Tester", phone: "0911000004", cvUrl: "https://res.cloudinary.com/demo/raw/upload/delta.pdf", cvFileName: "Delta.pdf" });
    await prisma.profileSkill.createMany({
      data: [
        { profileId: p1.id, skillId: sk1.id },
        { profileId: p1.id, skillId: sk2.id },
        { profileId: p2.id, skillId: sk1.id },
      ],
    });
    await prisma.education.create({ data: { profileId: p1.id, school: "Pipe University", degree: "BSc", startYear: 2018, endYear: 2022 } });
    await prisma.experience.create({ data: { profileId: p1.id, title: "Pipe Dev", company: "Pipe Works", startDate: new Date("2022-01-01"), endDate: new Date("2023-01-01") } });

    // The applications
    const mkApp = (job, seekerId, extra = {}) =>
      prisma.application.create({ data: { jobId: job.id, seekerId, coverLetter: "Letter " + seekerId, ...extra } });
    const a1 = await mkApp(jA1, s1Id, { appliedAt: ago(3), recruiterNote: secretNote });
    const a2 = await mkApp(jA1, s2Id, { appliedAt: ago(2) });
    const a3 = await mkApp(jA1, s3Id, { appliedAt: ago(1) });
    const a4 = await mkApp(jA1, s4Id, { appliedAt: ago(4), status: "WITHDRAWN" });
    const a5 = await mkApp(jB1, s1Id);
    const a6 = await mkApp(jA2, s1Id);
    const a7 = await mkApp(jA2, s2Id);
    const a8 = await mkApp(jA3, s3Id);

    const list = (jobId, query, token) => call("GET", "/api/recruiter/jobs/" + jobId + "/applicants" + (query || ""), undefined, token);
    const detail = (applicationId, token) => call("GET", "/api/recruiter/applications/" + applicationId, undefined, token);
    const move = (applicationId, status, token) => call("PATCH", "/api/recruiter/applications/" + applicationId + "/status", { status }, token);
    const setNote = (applicationId, body, token) => call("PUT", "/api/recruiter/applications/" + applicationId + "/note", body, token);
    const noticeCount = (userId, applicationId) => prisma.notification.count({ where: { userId, link: "/seeker/applications/" + applicationId } });
    const names = (response) => response.data.applicants.map((item) => item.candidate.name);

    // ---------- Access ----------
    check("the applicant list without a token returns 401", (await list(jA1.id, "")).status === 401);
    check("a seeker cannot open the applicant list (403)", (await list(jA1.id, "", S1)).status === 403);
    check("a seeker cannot open an application as a recruiter (403)", (await detail(a1.id, S1)).status === 403);
    check("a seeker cannot move an application (403)", (await move(a1.id, "SHORTLISTED", S1)).status === 403);
    if (admin) check("an admin cannot use recruiter applicant routes (403)", (await list(jA1.id, "", admin)).status === 403);

    // ---------- Ownership ----------
    check("another company cannot list my applicants (404)", (await list(jA1.id, "", B)).status === 404);
    check("another company cannot open my application (404)", (await detail(a1.id, B)).status === 404);
    check("another company cannot move my application (404)", (await move(a1.id, "SHORTLISTED", B)).status === 404);
    check("another company cannot write a note on my application (404)", (await setNote(a1.id, { note: "hello" }, B)).status === 404);
    check("I cannot open another company's application (404)", (await detail(a5.id, A)).status === 404);
    check("a recruiter with no company gets 404 for a job list", (await list(jA1.id, "", N)).status === 404);
    check("a recruiter with no company gets 404 for an application", (await detail(a1.id, N)).status === 404);
    check("an unknown job returns 404", (await list(99999999, "", A)).status === 404);
    check("a bad job id returns 400", (await list("abc", "", A)).status === 400);
    check("a bad application id returns 400", (await detail("abc", A)).status === 400);
    check("an unknown application returns 404", (await detail(99999999, A)).status === 404);

    // ---------- The list ----------
    const all = await list(jA1.id, "", A);
    check("the applicant list returns 200", all.status === 200, "got " + all.status);
    check("the newest applicant comes first", same(names(all), ["Pipe Gamma", "Pipe Beta", "Pipe Alpha", "Pipe Delta"]), JSON.stringify(names(all)));
    check("the response names the job", all.data.job.id === jA1.id && all.data.job.status === "OPEN");
    check("the counts per status are right", all.data.counts.ALL === 4 && all.data.counts.APPLIED === 3 && all.data.counts.WITHDRAWN === 1 && all.data.counts.HIRED === 0, JSON.stringify(all.data.counts));
    check("the pagination says 4 applicants", all.data.pagination.total === 4 && all.data.pagination.totalPages === 1);

    const byName = Object.fromEntries(all.data.applicants.map((item) => [item.candidate.name, item]));
    check("skill match: Alpha has 2 of 2, Beta 1 of 2, Gamma 0 of 2", same(byName["Pipe Alpha"].skillMatch, { matched: 2, total: 2 }) && same(byName["Pipe Beta"].skillMatch, { matched: 1, total: 2 }) && same(byName["Pipe Gamma"].skillMatch, { matched: 0, total: 2 }));
    check("only the applicant with a note has hasNote", byName["Pipe Alpha"].hasNote === true && byName["Pipe Beta"].hasNote === false);
    check("a CV is offered for an active applicant but not for a withdrawn one", byName["Pipe Alpha"].candidate.hasCv === true && byName["Pipe Delta"].candidate.hasCv === false);
    check("the list carries the headline and location", byName["Pipe Beta"].candidate.headline === "Pipe Beta Designer" && byName["Pipe Beta"].candidate.location === "Bahir Dar");
    check("the list has no emails, phones, CV links or password data", !/@example\.com|0911000|cloudinary|passwordhash/i.test(all.text));
    check("the list never contains the private note", !all.text.includes(secretNote));

    check("filter by status shows only that status", same(names(await list(jA1.id, "?status=APPLIED", A)).sort(), ["Pipe Alpha", "Pipe Beta", "Pipe Gamma"]));
    check("the counts ignore the status filter", (await list(jA1.id, "?status=WITHDRAWN", A)).data.counts.ALL === 4);
    check("filter by a status with nobody is empty", (await list(jA1.id, "?status=HIRED", A)).data.applicants.length === 0);
    check("search by name ignores capital letters", same(names(await list(jA1.id, "?search=" + encodeURIComponent("pipe beta"), A)), ["Pipe Beta"]));
    check("search by email works", same(names(await list(jA1.id, "?search=pipegamma", A)), ["Pipe Gamma"]));
    check("search by headline works", same(names(await list(jA1.id, "?search=designer", A)), ["Pipe Beta"]));
    check("a search with no match is empty", (await list(jA1.id, "?search=zzznothing", A)).data.applicants.length === 0);
    check("sort=oldest puts the oldest first", names(await list(jA1.id, "?sort=oldest", A))[0] === "Pipe Delta");

    const page1 = await list(jA1.id, "?pageSize=2", A);
    const page2 = await list(jA1.id, "?pageSize=2&page=2", A);
    check("pagination: 2 per page gives 2 pages", page1.data.applicants.length === 2 && page1.data.pagination.totalPages === 2);
    check("pagination: page 2 has the two oldest", same(names(page2), ["Pipe Alpha", "Pipe Delta"]));
    check("a page past the end is empty, not an error", (await list(jA1.id, "?page=9", A)).data.applicants.length === 0);
    for (const [name, query] of [["a bad status", "?status=BANANA"], ["a bad sort", "?sort=random"], ["page 0", "?page=0"], ["a page size above 50", "?pageSize=51"], ["a search above 100 characters", "?search=" + "x".repeat(101)]]) {
      check(name + " returns 400", (await list(jA1.id, query, A)).status === 400);
    }
    check("a colleague of the same company can list the applicants (200)", (await list(jA1.id, "", C)).status === 200);

    // ---------- Details ----------
    const d1 = await detail(a1.id, A);
    const c1 = d1.data && d1.data.application && d1.data.application.candidate;
    check("an application opens by id (200)", d1.status === 200, "got " + d1.status);
    check("details carry the contact details and the CV of an active candidate", c1.email === "pipealpha" + suffix && c1.phone === "0911000001" && c1.cvUrl.includes("alpha.pdf") && c1.cvFileName === "Alpha.pdf" && c1.contactHidden === false);
    check("details carry the cover letter and the recruiter's own note", d1.data.application.coverLetter === "Letter " + s1Id && d1.data.application.recruiterNote === secretNote);
    check("details carry education and work experience", c1.education.length === 1 && c1.education[0].school === "Pipe University" && c1.experiences.length === 1 && c1.experiences[0].title === "Pipe Dev");
    check("details show which skills match the job", c1.skills.length === 2 && c1.skills.every((skill) => skill.matched === true) && same(d1.data.application.skillMatch, { matched: 2, total: 2 }));
    check("details show the moves that are allowed", same(d1.data.application.allowedNext, ["SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED"]));
    check("details name the job and the company", d1.data.application.job.id === jA1.id && d1.data.application.job.company.name === "Pipeco A " + id);
    check("details have no password data", !/passwordhash/i.test(d1.text));

    const d2 = await detail(a2.id, A);
    check("a skill the candidate lacks is not marked as matched", same(d2.data.application.skillMatch, { matched: 1, total: 2 }) && d2.data.application.candidate.skills.length === 1);

    const d4 = (await detail(a4.id, A)).data.application;
    check("a withdrawn candidate's email, phone and CV are hidden", d4.candidate.contactHidden === true && d4.candidate.email === null && d4.candidate.phone === null && d4.candidate.cvUrl === null && d4.candidate.cvFileName === null);
    check("their name and headline stay visible, and nothing can be moved", d4.candidate.name === "Pipe Delta" && d4.candidate.headline === "Pipe Delta Tester" && d4.allowedNext.length === 0);
    check("a colleague of the same company can open the application (200)", (await detail(a1.id, C)).status === 200);

    // ---------- Bad status requests ----------
    check("status APPLIED is refused (400)", (await move(a2.id, "APPLIED", A)).status === 400);
    check("status WITHDRAWN is refused (400)", (await move(a2.id, "WITHDRAWN", A)).status === 400);
    check("an unknown status is refused (400)", (await move(a2.id, "BANANA", A)).status === 400);
    check("an object as status is refused (400)", (await call("PATCH", "/api/recruiter/applications/" + a2.id + "/status", { status: { x: 1 } }, A)).status === 400);
    check("a missing status is refused (400)", (await call("PATCH", "/api/recruiter/applications/" + a2.id + "/status", {}, A)).status === 400);
    check("moving without a token returns 401", (await call("PATCH", "/api/recruiter/applications/" + a2.id + "/status", { status: "SHORTLISTED" })).status === 401);
    check("the refused requests changed nothing", (await prisma.application.findUnique({ where: { id: a2.id } })).status === "APPLIED" && (await noticeCount(s2Id, a2.id)) === 0);

    // ---------- Moving a candidate through the pipeline ----------
    const shortlisted = await move(a2.id, "SHORTLISTED", A);
    check("shortlisting returns 200 and the new status", shortlisted.status === 200 && shortlisted.data.application.status === "SHORTLISTED", "got " + shortlisted.status);
    check("the allowed moves follow the new status", same(shortlisted.data.application.allowedNext, ["INTERVIEW", "SELECTED", "REJECTED"]));
    check("the candidate got exactly one notification", (await noticeCount(s2Id, a2.id)) === 1);
    const note1 = await prisma.notification.findFirst({ where: { userId: s2Id, link: "/seeker/applications/" + a2.id }, orderBy: { id: "desc" } });
    check("the notification says the candidate was shortlisted", note1 && note1.type === "APPLICATION_STATUS" && note1.message.includes("shortlisted") && note1.read === false);
    const asSeeker = await call("GET", "/api/applications/" + a2.id, undefined, S2);
    check("the seeker sees the new status in their own list", asSeeker.status === 200 && asSeeker.data.application.status === "SHORTLISTED");

    const repeat = await move(a2.id, "SHORTLISTED", A);
    check("moving to the same status returns 409", repeat.status === 409 && repeat.data.error.message.includes("already"));
    check("a move that skips the order is refused (409)", (await move(a2.id, "HIRED", A)).status === 409);
    check("refused moves created no notification", (await noticeCount(s2Id, a2.id)) === 1);

    check("moving to Interview works (200)", (await move(a2.id, "INTERVIEW", A)).status === 200);
    check("moving to Selected works (200)", (await move(a2.id, "SELECTED", A)).status === 200);
    const withdrawSelected = await call("POST", "/api/applications/" + a2.id + "/withdraw", undefined, S2);
    check("a selected candidate cannot withdraw (409)", withdrawSelected.status === 409, "got " + withdrawSelected.status);
    check("moving to Hired works (200)", (await move(a2.id, "HIRED", A)).status === 200);
    const afterHire = await move(a2.id, "REJECTED", A);
    check("a hired candidate cannot be moved (409)", afterHire.status === 409 && afterHire.data.error.message.includes("hired"));
    check("the candidate got one notification per real move (4)", (await noticeCount(s2Id, a2.id)) === 4);
    const hireNote = await prisma.notification.findFirst({ where: { userId: s2Id, link: "/seeker/applications/" + a2.id }, orderBy: { id: "desc" } });
    check("the last notification says hired", hireNote.message.includes("hired"));

    check("a withdrawn candidate cannot be moved (409)", (await move(a4.id, "SHORTLISTED", A)).status === 409);
    check("no notification was sent to the withdrawn candidate", (await noticeCount(s4Id, a4.id)) === 0);

    const rejected = await move(a3.id, "REJECTED", A);
    check("rejecting works (200) and the candidate is told", rejected.status === 200 && (await noticeCount(s3Id, a3.id)) === 1);
    check("after a rejection only reconsidering is allowed", same(rejected.data.application.allowedNext, ["SHORTLISTED"]));
    check("a rejected candidate cannot be hired directly (409)", (await move(a3.id, "HIRED", A)).status === 409);
    check("a rejected candidate can be reconsidered (200)", (await move(a3.id, "SHORTLISTED", A)).status === 200);

    const byColleague = await move(a6.id, "SHORTLISTED", C);
    check("a colleague of the same company can move a candidate (200)", byColleague.status === 200);
    check("the candidate was told about the colleague's move", (await noticeCount(s1Id, a6.id)) === 1);

    // ---------- Simultaneous actions ----------
    const raceTokens = [A, C, A, C];
    const race = await Promise.all(raceTokens.map((token) => move(a1.id, "SHORTLISTED", token)));
    check("4 simultaneous shortlist clicks: exactly 1 succeeds", race.filter((r) => r.status === 200).length === 1, race.map((r) => r.status).join(","));
    check("the other 3 are refused with 409", race.filter((r) => r.status === 409).length === 3);
    check("the candidate received exactly one notification", (await noticeCount(s1Id, a1.id)) === 1);

    const [moveResult, withdrawResult] = await Promise.all([
      move(a7.id, "SELECTED", A),
      call("POST", "/api/applications/" + a7.id + "/withdraw", undefined, S2),
    ]);
    const finalStatus = (await prisma.application.findUnique({ where: { id: a7.id } })).status;
    check("a recruiter's move and the candidate's withdrawal at the same moment: exactly one wins", [moveResult.status, withdrawResult.status].filter((s) => s === 200).length === 1, moveResult.status + "," + withdrawResult.status);
    check("the final status matches the winner", (moveResult.status === 200 && finalStatus === "SELECTED") || (withdrawResult.status === 200 && finalStatus === "WITHDRAWN"), finalStatus);
    check("a notification exists only if the recruiter won", (await noticeCount(s2Id, a7.id)) === (moveResult.status === 200 ? 1 : 0));

    // ---------- Removed jobs are read-only ----------
    check("the applicants of a removed job can still be read (200)", (await list(jA3.id, "", A)).status === 200);
    const d8 = await detail(a8.id, A);
    check("a removed job's application has no allowed moves", d8.status === 200 && d8.data.application.allowedNext.length === 0);
    check("moving an application of a removed job returns 403", (await move(a8.id, "SHORTLISTED", A)).status === 403);
    check("writing a note on an application of a removed job returns 403", (await setNote(a8.id, { note: "x" }, A)).status === 403);
    check("a removed job's candidate was not notified", (await noticeCount(s3Id, a8.id)) === 0);

    // ---------- The private note ----------
    const saved = await setNote(a1.id, { note: "  Strong candidate  " }, A);
    check("saving a note returns 200 with trimmed text", saved.status === 200 && saved.data.application.recruiterNote === "Strong candidate", "got " + saved.status);
    check("the note shows in the list as hasNote", (await list(jA1.id, "", A)).data.applicants.find((item) => item.id === a1.id).hasNote === true);
    const seekerView = await call("GET", "/api/applications/" + a1.id, undefined, S1);
    check("the seeker never sees the note", seekerView.status === 200 && !seekerView.text.includes("Strong candidate") && !seekerView.text.includes(secretNote));
    check("a colleague sees the note", (await detail(a1.id, C)).data.application.recruiterNote === "Strong candidate");
    check("a note above 2000 characters is refused (400)", (await setNote(a1.id, { note: "x".repeat(2001) }, A)).status === 400);
    check("an object as the note is refused (400)", (await setNote(a1.id, { note: { x: 1 } }, A)).status === 400);
    check("a note on a withdrawn application is allowed (200)", (await setNote(a4.id, { note: "Withdrew early" }, A)).status === 200);
    check("an empty note clears it", (await setNote(a1.id, { note: "" }, A)).data.application.recruiterNote === null);
    await setNote(a1.id, { note: "again" }, A);
    check("a missing note clears it too", (await setNote(a1.id, {}, A)).data.application.recruiterNote === null);
  } finally {
    // Order matters: applications and jobs protect users and companies
    await prisma.application.deleteMany({ where: { job: { companyId: { in: companyIds } } } });
    await prisma.job.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
    await prisma.skill.deleteMany({ where: { name: { in: ["Zzpipe1 " + id, "Zzpipe2 " + id] } } });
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