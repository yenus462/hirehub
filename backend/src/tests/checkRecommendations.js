// Checks job recommendations. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// Usage:  npm run check:recommendations

const prisma = require("../config/prisma");
const { WEIGHTS, REMOTE_POINTS, MIN_SCORE, placesOf, hasSignals, scoreJob } = require("../utils/recommend");
const { createRunner, call } = require("./helpers");

const DAY = 24 * 60 * 60 * 1000;

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let companyId = null;

  // ---------- The scoring rules (no server needed) ----------
  const now = new Date("2026-06-15T12:00:00.000Z");
  const daysAgo = (days) => new Date(now.getTime() - days * DAY);
  const blank = { skillIds: [], desiredJobType: null, desiredLocation: null, location: null, expectedSalary: null };
  const plain = (extra = {}) => ({ type: "PART_TIME", workMode: "ONSITE", location: "Nowhere", salaryMax: null, publishedAt: daysAgo(30), skills: [], ...extra });
  const skills = (...ids) => ids.map((skillId) => ({ skill: { id: skillId, name: "S" + skillId } }));

  check("the weights add up to exactly 100", Object.values(WEIGHTS).reduce((total, value) => total + value, 0) === 100);
  check("the minimum score is 15 and a remote job is worth 10", MIN_SCORE === 15 && REMOTE_POINTS === 10);

  const perfect = scoreJob(
    { skillIds: [1, 2], desiredJobType: "FULL_TIME", desiredLocation: "Addis", location: null, expectedSalary: 30000 },
    plain({ type: "FULL_TIME", location: "Addis Ababa", salaryMax: 50000, publishedAt: daysAgo(1), skills: skills(1, 2) }),
    now
  );
  check("a perfect match scores 100 with 5 reasons", perfect.score === 100 && perfect.reasons.length === 5, JSON.stringify(perfect));

  const partial = scoreJob({ ...blank, skillIds: [1] }, plain({ skills: skills(1, 2, 3) }), now);
  check("1 of 3 skills scores 18 (55 divided by 3, rounded)", partial.score === 18 && same(partial.matchedSkills, ["S1"]) && partial.reasons[0] === "Matches 1 of 3 required skills", JSON.stringify(partial));

  check("a remote job with no place match scores 10", scoreJob({ ...blank, desiredLocation: "Addis" }, plain({ workMode: "REMOTE", location: "Elsewhere" }), now).score === 10);
  check("a place match beats the remote bonus (15, not 25)", scoreJob({ ...blank, desiredLocation: "Addis" }, plain({ workMode: "REMOTE", location: "Addis Ababa" }), now).score === 15);
  check("the place match ignores capital letters", scoreJob({ ...blank, desiredLocation: "ADDIS" }, plain({ location: "addis ababa" }), now).score === 15);
  check("the place where the seeker lives counts too", scoreJob({ ...blank, location: "Bahir Dar" }, plain({ location: "Bahir Dar" }), now).score === 15);

  check("a salary at the expected amount earns 10", scoreJob({ ...blank, expectedSalary: 30000 }, plain({ salaryMax: 30000 }), now).score === 10);
  check("a salary below the expected amount earns nothing", scoreJob({ ...blank, expectedSalary: 30000 }, plain({ salaryMax: 29999 }), now).score === 0);
  check("a job with no salary earns nothing for salary", scoreJob({ ...blank, expectedSalary: 30000 }, plain(), now).score === 0);

  check("a job posted exactly 7 days ago still counts as fresh (5)", scoreJob(blank, plain({ publishedAt: daysAgo(7) }), now).score === 5);
  check("a job posted 8 days ago does not", scoreJob(blank, plain({ publishedAt: daysAgo(8) }), now).score === 0);
  check("a job that was never published earns no freshness", scoreJob(blank, plain({ publishedAt: null }), now).score === 0);

  const nothing = scoreJob(blank, plain(), now);
  check("an empty profile and a plain job score 0 with no reasons", nothing.score === 0 && nothing.reasons.length === 0 && nothing.matchedSkills.length === 0);

  check("placesOf removes repeats and capital letters", same(placesOf({ ...blank, desiredLocation: "Addis", location: "ADDIS " }), ["addis"]));
  check("skills, a job type or a place are signals", hasSignals({ ...blank, skillIds: [1] }) && hasSignals({ ...blank, desiredJobType: "FULL_TIME" }) && hasSignals({ ...blank, location: "Addis" }));
  check("an empty profile or only an expected salary is not a signal", !hasSignals(blank) && !hasSignals({ ...blank, expectedSalary: 30000 }));

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const rReg = await register("Rec Recruiter", "RECRUITER");
    const sReg = await register("Rec Seeker", "SEEKER");
    const emptyReg = await register("Rec Empty Seeker", "SEEKER");
    const lostReg = await register("Rec Lost Seeker", "SEEKER");
    const R = rReg.data.token;
    const S = sReg.data.token;
    const E = emptyReg.data.token;
    const L = lostReg.data.token;
    const sId = sReg.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    const company = await call("POST", "/api/recruiter/company", { name: "Recco " + id }, R);
    check("setup: the recruiter created a company", company.status === 201, "got " + company.status);
    companyId = company.data.company.id;

    // Ten skills that exist only for this test
    const skillRows = [];
    for (let i = 1; i <= 10; i++) skillRows.push(await prisma.skill.create({ data: { name: "Zzrec" + i + " " + id } }));
    const sk = (...numbers) => ({ create: numbers.map((n) => ({ skillId: skillRows[n - 1].id })) });

    const place = "Zzcity" + id;
    const category = await prisma.jobCategory.findFirst();
    const mkJob = (title, extra = {}) =>
      prisma.job.create({
        data: {
          title: title + " " + id,
          description: "Check job description text.",
          requirements: "Check requirements.",
          responsibilities: "Check responsibilities.",
          type: "PART_TIME",
          level: "MID",
          workMode: "ONSITE",
          location: "Elsewhere",
          status: "OPEN",
          publishedAt: new Date(now.getTime() - 100 * DAY + 70 * DAY),
          companyId,
          categoryId: category.id,
          postedById: rReg.data.user.id,
          ...extra,
        },
      });

    // "Old" means published 30 days before the real moment, so it earns no freshness points
    const old = new Date(Date.now() - 30 * DAY);
    const jPerfect = await mkJob("Rec Perfect", { publishedAt: old, location: place, salaryMax: 50000, skills: sk(1, 2) });
    const jWithdrawn = await mkJob("Rec Withdrawn", { publishedAt: old, skills: sk(1, 2, 4) });
    const jPartial = await mkJob("Rec Partial", { publishedAt: old, skills: sk(1, 3) });
    const jFresh = await mkJob("Rec Fresh", { publishedAt: new Date(), skills: sk(1, 4, 5, 6) });
    const jLocal = await mkJob("Rec Local", { publishedAt: old, location: place });
    await mkJob("Rec Nothing", { publishedAt: old });
    const jApplied = await mkJob("Rec Applied", { publishedAt: old, location: place, skills: sk(1, 2) });
    await mkJob("Rec Closed", { publishedAt: old, status: "CLOSED", skills: sk(1, 2) });
    await mkJob("Rec Draft", { publishedAt: null, status: "DRAFT", skills: sk(1, 2) });
    await mkJob("Rec Expired", { publishedAt: old, deadline: new Date(Date.now() - DAY), skills: sk(1, 2) });
    await mkJob("Rec Below", { publishedAt: old, skills: sk(1, 4, 5, 6, 7, 8, 9, 10) });

    // The seeker: two skills, a preferred place and an expected salary (no preferred job type, so other jobs stay out)
    const profileSave = await call("PUT", "/api/seeker/profile", { headline: "Rec tester", desiredLocation: place, expectedSalary: 30000 }, S);
    const skillSave = await call("PUT", "/api/seeker/skills", { skills: ["Zzrec1 " + id, "Zzrec2 " + id] }, S);
    check("setup: the seeker saved a profile and two skills", profileSave.status === 200 && skillSave.status === 200 && skillSave.data.skills.length === 2);

    await prisma.application.create({ data: { jobId: jApplied.id, seekerId: sId } });
    await prisma.application.create({ data: { jobId: jWithdrawn.id, seekerId: sId, status: "WITHDRAWN" } });
    await prisma.savedJob.create({ data: { seekerId: sId, jobId: jPartial.id } });

    const get = (query, token) => call("GET", "/api/recommendations" + (query || ""), undefined, token);
    const titles = (response) => response.data.recommendations.map((item) => item.job.title.replace(" " + id, ""));

    // ---------- Access ----------
    check("recommendations without a token return 401", (await get("")).status === 401);
    check("a recruiter cannot use them (403)", (await get("", R)).status === 403);
    if (admin) check("an admin cannot use them (403)", (await get("", admin)).status === 403);

    // ---------- The ranking ----------
    const rec = await get("", S);
    check("recommendations return 200 and are personal", rec.status === 200 && rec.data.personalised === true && rec.data.hint === null, "got " + rec.status);
    check(
      "the jobs are ranked by score",
      same(titles(rec), ["Rec Perfect", "Rec Withdrawn", "Rec Partial", "Rec Fresh", "Rec Local"]),
      JSON.stringify(titles(rec))
    );
    check("the scores are 80, 37, 28, 19 and 15", same(rec.data.recommendations.map((item) => item.score), [80, 37, 28, 19, 15]), JSON.stringify(rec.data.recommendations.map((item) => item.score)));

    const byTitle = Object.fromEntries(rec.data.recommendations.map((item) => [item.job.title.replace(" " + id, ""), item]));
    check("the best job explains itself in 3 reasons", byTitle["Rec Perfect"].reasons.length === 3 && byTitle["Rec Perfect"].reasons[0] === "Matches 2 of 2 required skills" && byTitle["Rec Perfect"].reasons.includes("Offers at least your expected salary"));
    check("the matched skills are named", byTitle["Rec Perfect"].matchedSkills.length === 2 && byTitle["Rec Perfect"].matchedSkills.every((name) => name.endsWith(" " + id)));
    check("a fresh job earns the freshness reason", byTitle["Rec Fresh"].reasons.includes("Posted this week"));
    check("a job at exactly 15 points is included", byTitle["Rec Local"].score === 15 && byTitle["Rec Local"].reasons.length === 1);

    check("a job already applied to is left out", !titles(rec).includes("Rec Applied"));
    check("a job whose application was withdrawn can be recommended again", titles(rec).includes("Rec Withdrawn"));
    check("closed, draft and expired jobs are left out", !titles(rec).some((title) => ["Rec Closed", "Rec Draft", "Rec Expired"].includes(title)));
    check("a job with nothing in common is left out", !titles(rec).includes("Rec Nothing"));
    check("a job below the minimum score is left out", !titles(rec).includes("Rec Below"));

    check("each item carries the job with company, skills and flags", rec.data.recommendations.every((item) => item.job.company.name === "Recco " + id && Array.isArray(item.job.skills) && item.job.acceptingApplications === true));
    check("the saved flag is true only on the saved job", rec.data.recommendations.every((item) => item.job.saved === (item.job.id === jPartial.id)));
    check("the response says what it is based on", rec.data.basedOn.skills === 2 && rec.data.basedOn.preferredLocation === place && rec.data.basedOn.preferredJobType === null);
    check("the response has no emails, applicant data or password data", !/@example\.com|passwordhash|applicationCount|postedBy/i.test(rec.text));

    // ---------- The limit ----------
    check("limit=2 returns the 2 best jobs", same(titles(await get("?limit=2", S)), ["Rec Perfect", "Rec Withdrawn"]));
    check("limit=1 returns the best job", same(titles(await get("?limit=1", S)), ["Rec Perfect"]));
    for (const [name, query] of [["limit=0", "?limit=0"], ["limit=21", "?limit=21"], ["limit as text", "?limit=abc"], ["a decimal limit", "?limit=1.5"], ["a negative limit", "?limit=-1"]]) {
      check(name + " returns 400", (await get(query, S)).status === 400);
    }

    // ---------- Changes in the profile change the answer ----------
    await call("PUT", "/api/seeker/skills", { skills: [] }, S);
    const onlyPlace = await get("", S);
    check("without skills only the place and salary remain: Perfect (40) then Local (15)", same(titles(onlyPlace), ["Rec Perfect", "Rec Local", "Rec Applied"].filter((title) => title !== "Rec Applied")) && onlyPlace.data.recommendations[0].score === 25, JSON.stringify(onlyPlace.data.recommendations.map((item) => [item.job.title.replace(" " + id, ""), item.score])));

    // ---------- Seekers with little or nothing to match ----------
    const empty = await get("", E);
    check("a seeker with an empty profile gets non-personal jobs", empty.status === 200 && empty.data.personalised === false && empty.data.recommendations.length > 0);
    check("their items have no score and no reasons", empty.data.recommendations.every((item) => item.score === null && item.reasons.length === 0));
    check("the answer says how to get better results", typeof empty.data.hint === "string" && empty.data.hint.includes("skills"));
    check("the non-personal list respects the limit", (await get("?limit=1", E)).data.recommendations.length === 1);

    await call("PUT", "/api/seeker/skills", { skills: ["Zzrec99 " + id] }, L);
    const lost = await get("", L);
    check("a seeker with skills that no job needs gets an empty personal list", lost.status === 200 && lost.data.personalised === true && lost.data.recommendations.length === 0 && lost.data.basedOn.skills === 1);
  } finally {
    // Order matters: applications and jobs protect users and companies
    if (companyId) {
      await prisma.application.deleteMany({ where: { job: { companyId } } });
      await prisma.job.deleteMany({ where: { companyId } });
    }
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    if (companyId) await prisma.company.deleteMany({ where: { id: companyId } });
    await prisma.skill.deleteMany({ where: { name: { endsWith: " " + id } } });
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