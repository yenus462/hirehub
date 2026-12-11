// Checks saved jobs and similar jobs. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// Usage:  npm run check:savedjobs

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  let companyId = null;

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rReg = await register("Saved Recruiter", "RECRUITER");
    const s1Reg = await register("Saved Seeker One", "SEEKER");
    const s2Reg = await register("Saved Seeker Two", "SEEKER");
    const recruiter = rReg.data.token;
    const s1 = s1Reg.data.token;
    const s2 = s2Reg.data.token;
    const s1Id = s1Reg.data.user.id;
    const s2Id = s2Reg.data.user.id;

    const company = await call("POST", "/api/recruiter/company", { name: "Savedco " + id }, recruiter);
    companyId = company.data.company.id;

    const catA = await prisma.jobCategory.create({ data: { name: "Zz Cat A " + id, slug: "zz-cat-a-" + id } });
    const catB = await prisma.jobCategory.create({ data: { name: "Zz Cat B " + id, slug: "zz-cat-b-" + id } });
    const skill = await prisma.skill.create({ data: { name: "Zzskill" + id } });
    const withSkill = () => ({ create: [{ skillId: skill.id }] });

    const mkJob = (title, extra = {}) =>
      prisma.job.create({
        data: {
          title: title + " " + id,
          description: "Check job description text.",
          requirements: "Check requirements.",
          responsibilities: "Check responsibilities.",
          type: "FULL_TIME",
          level: "MID",
          location: "Zzcity" + id,
          status: "OPEN",
          publishedAt: new Date(),
          companyId,
          categoryId: catA.id,
          postedById: rReg.data.user.id,
          ...extra,
        },
      });

    const a = await mkJob("Rel A", { skills: withSkill() });
    const b = await mkJob("Rel B", { skills: withSkill() });
    const c = await mkJob("Rel C", { categoryId: catB.id, skills: withSkill() });
    const d = await mkJob("Rel D");
    const e = await mkJob("Rel E", { categoryId: catB.id });
    const closed = await mkJob("Rel Closed", { status: "CLOSED", skills: withSkill() });
    const draft = await mkJob("Rel Draft", { status: "DRAFT", publishedAt: null, skills: withSkill() });

    const put = (jobId, token) => call("PUT", "/api/saved-jobs/" + jobId, undefined, token);
    const del = (jobId, token) => call("DELETE", "/api/saved-jobs/" + jobId, undefined, token);
    const savedList = (extra, token) => call("GET", "/api/saved-jobs" + (extra || ""), undefined, token);
    const savedTitles = (response) => response.data.savedJobs.map((item) => item.job.title.replace(" " + id, ""));
    const countRows = (seekerId, jobId) => prisma.savedJob.count({ where: { seekerId, jobId } });

    // ---------- Access ----------
    check("saving without a token returns 401", (await put(a.id)).status === 401);
    check("the saved list without a token returns 401", (await savedList("")).status === 401);
    check("a recruiter cannot save jobs (403)", (await put(a.id, recruiter)).status === 403);
    check("a recruiter cannot open the saved list (403)", (await savedList("", recruiter)).status === 403);

    // ---------- Saving ----------
    const first = await put(a.id, s1);
    check("a seeker can save an open job (200)", first.status === 200 && first.data.saved === true, "got " + first.status);
    check("one row exists in the database", (await countRows(s1Id, a.id)) === 1);
    const again = await put(a.id, s1);
    check("saving the same job again is harmless (200)", again.status === 200 && again.data.saved === true);
    check("still only one row", (await countRows(s1Id, a.id)) === 1);

    const race = await Promise.all(Array.from({ length: 5 }, () => put(b.id, s1)));
    check("5 simultaneous saves all answer 200", race.every((r) => r.status === 200), race.map((r) => r.status).join(","));
    check("5 simultaneous saves created exactly one row", (await countRows(s1Id, b.id)) === 1);

    check("a draft job cannot be saved (404)", (await put(draft.id, s1)).status === 404);
    check("a closed job cannot be newly saved (409)", (await put(closed.id, s1)).status === 409);
    check("an unknown job returns 404", (await put(99999999, s1)).status === 404);
    check("a bad id returns 400", (await put("abc", s1)).status === 400);

    // ---------- The saved list ----------
    const list = await savedList("", s1);
    check("the saved list returns 200", list.status === 200, "got " + list.status);
    check("the newest saved job comes first", same(savedTitles(list), ["Rel B", "Rel A"]), JSON.stringify(savedTitles(list)));
    check("every item says saved = true and carries job and company data", list.data.savedJobs.every((item) => item.job.saved === true && item.job.company.name && item.savedAt));
    check("the saved list has no emails or password data", !/@example\.com|passwordhash/i.test(list.text));

    // A job that was saved while open and closed afterwards stays in the list. A draft is hidden.
    await prisma.savedJob.create({ data: { seekerId: s1Id, jobId: closed.id } });
    await prisma.savedJob.create({ data: { seekerId: s1Id, jobId: draft.id } });
    const afterClose = await savedList("", s1);
    const closedItem = afterClose.data.savedJobs.find((item) => item.job.id === closed.id);
    check("a saved job that is now closed stays in the list, marked as not accepting", Boolean(closedItem) && closedItem.job.acceptingApplications === false && closedItem.job.status === "CLOSED");
    check("a saved draft job is hidden", !afterClose.data.savedJobs.some((item) => item.job.id === draft.id) && afterClose.data.pagination.total === 3);
    check("saving an already saved closed job is still fine (200)", (await put(closed.id, s1)).status === 200);

    const paged = await savedList("?pageSize=1", s1);
    check("pagination: 1 per page gives 3 pages", paged.data.savedJobs.length === 1 && paged.data.pagination.totalPages === 3);
    check("a page size above 50 returns 400", (await savedList("?pageSize=51", s1)).status === 400);
    check("page 0 returns 400", (await savedList("?page=0", s1)).status === 400);
    check("another seeker's list is empty", (await savedList("", s2)).data.savedJobs.length === 0);

    // ---------- The flag on public pages ----------
    const search = "/api/jobs?search=" + encodeURIComponent("Rel " + id);
    const flagged = await call("GET", search, undefined, s1);
    const flags = Object.fromEntries(flagged.data.jobs.map((job) => [job.title.replace(" " + id, ""), job.saved]));
    check("the public list marks my saved jobs", flags["Rel A"] === true && flags["Rel B"] === true && flags["Rel C"] === false);
    check("the other seeker sees no saved jobs", (await call("GET", search, undefined, s2)).data.jobs.every((job) => job.saved === false));
    check("job details show the saved flag", (await call("GET", "/api/jobs/" + a.id, undefined, s1)).data.job.saved === true);

    // ---------- Removing ----------
    await put(a.id, s2);
    const removed = await del(a.id, s1);
    check("removing a saved job returns 200 and saved = false", removed.status === 200 && removed.data.saved === false);
    check("the row is gone for me", (await countRows(s1Id, a.id)) === 0);
    check("the other seeker's saved job is untouched", (await countRows(s2Id, a.id)) === 1);
    check("removing a job that is not saved is harmless (200)", (await del(a.id, s1)).status === 200);
    check("removing without a token returns 401", (await del(a.id)).status === 401);
    check("a recruiter cannot remove saved jobs (403)", (await del(a.id, recruiter)).status === 403);
    check("a bad id returns 400", (await del("abc", s1)).status === 400);

    // ---------- Similar jobs ----------
    const related = await call("GET", "/api/jobs/" + a.id + "/related");
    check("similar jobs are public (200)", related.status === 200, "got " + related.status);
    const names = related.data.jobs.map((job) => job.title.replace(" " + id, ""));
    check("similar jobs are ordered by score: same skill and category, same skill, same category", same(names, ["Rel B", "Rel C", "Rel D"]), JSON.stringify(names));
    check("the job itself, closed jobs, drafts and unrelated jobs are left out", !names.some((name) => ["Rel A", "Rel E", "Rel Closed", "Rel Draft"].includes(name)));
    check("similar jobs carry company data and flags", related.data.jobs.every((job) => job.company.name && job.acceptingApplications === true && job.saved === false));

    const relatedForE = await call("GET", "/api/jobs/" + e.id + "/related");
    check("a job with no skills is matched by category only", same(relatedForE.data.jobs.map((job) => job.title.replace(" " + id, "")), ["Rel C"]));

    const relatedSaved = await call("GET", "/api/jobs/" + a.id + "/related", undefined, s1);
    check("similar jobs show my saved flag", relatedSaved.data.jobs.find((job) => job.id === b.id).saved === true);
    check("similar jobs of a draft job return 404", (await call("GET", "/api/jobs/" + draft.id + "/related")).status === 404);
    check("similar jobs of an unknown job return 404", (await call("GET", "/api/jobs/99999999/related")).status === 404);
    check("similar jobs with a bad id return 400", (await call("GET", "/api/jobs/abc/related")).status === 400);
    check("similar jobs of a closed job still work (200)", (await call("GET", "/api/jobs/" + closed.id + "/related")).status === 200);
    void c;
    void d;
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