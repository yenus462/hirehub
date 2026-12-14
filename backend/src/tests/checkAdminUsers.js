// Checks the admin user and company management. The server must be running (npm start).
// It needs the seeded admin (ADMIN_PASSWORD in backend/.env). It creates its own test data and deletes it.
// If you run it within seconds of midnight UTC and a line about dates fails, run it again.
// Usage:  npm run check:adminusers

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const logoUrl = "https://res.cloudinary.com/demo/image/upload/v1/hirehub/logos/check-" + id + ".png";
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const companyIds = [];

  const adminLogin = process.env.ADMIN_PASSWORD
    ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
    : { data: null };
  const admin = adminLogin.data && adminLogin.data.token;
  if (!admin) {
    console.log("This check needs the seeded admin. Set ADMIN_PASSWORD in backend/.env to the password used when you seeded.");
    return 1;
  }
  const adminId = adminLogin.data.user.id;

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    // Created in this order, so Delta is the newest and Alpha the oldest
    const alpha = await register("Adm Alpha Seeker", "SEEKER");
    const beta = await register("Adm Beta Seeker", "SEEKER");
    const gamma = await register("Adm Gamma Recruiter", "RECRUITER");
    const delta = await register("Adm Delta Recruiter", "RECRUITER");
    const S1 = alpha.data.token;
    const R1 = gamma.data.token;
    const alphaId = alpha.data.user.id;
    const betaId = beta.data.user.id;
    const gammaId = gamma.data.user.id;
    const deltaId = delta.data.user.id;

    const companyName = (letter) => "Admco " + id + " " + letter;
    const coA = await call("POST", "/api/recruiter/company", { name: companyName("A") }, R1);
    check("setup: the recruiter created a company", coA.status === 201, "got " + coA.status);
    const companyA = coA.data.company.id;
    companyIds.push(companyA);

    // A second company with no recruiters, created later, so it is the newest
    const companyBRow = await prisma.company.create({ data: { name: companyName("B"), slug: "admco-" + id + "-b" } });
    const companyB = companyBRow.id;
    companyIds.push(companyB);

    // One job of company A, posted by the recruiter, with one application from Alpha
    const category = await prisma.jobCategory.findFirst();
    const job = await prisma.job.create({
      data: {
        title: "Admuser Job " + id,
        description: "Check job description text.",
        requirements: "Check requirements.",
        responsibilities: "Check responsibilities.",
        type: "FULL_TIME",
        level: "MID",
        location: "Addis Ababa",
        status: "OPEN",
        publishedAt: new Date(),
        companyId: companyA,
        categoryId: category.id,
        postedById: gammaId,
      },
    });
    await prisma.application.create({ data: { jobId: job.id, seekerId: alphaId } });

    const base = "/api/admin/users?search=" + encodeURIComponent(suffix);
    const list = (query, token = admin) => call("GET", base + (query || ""), undefined, token);
    const names = (response) => response.data.users.map((user) => user.name);

    // ---------- Access ----------
    check("the user list without a token returns 401", (await call("GET", "/api/admin/users")).status === 401);
    check("a seeker cannot list users (403)", (await call("GET", "/api/admin/users", undefined, S1)).status === 403);
    check("a recruiter cannot list users (403)", (await call("GET", "/api/admin/users", undefined, R1)).status === 403);
    check("a seeker cannot open a user (403)", (await call("GET", "/api/admin/users/" + alphaId, undefined, S1)).status === 403);
    check("a recruiter cannot list companies (403)", (await call("GET", "/api/admin/companies", undefined, R1)).status === 403);
    check("a seeker cannot open a company (403)", (await call("GET", "/api/admin/companies/" + companyA, undefined, S1)).status === 403);
    check("a recruiter cannot remove a logo (403)", (await call("DELETE", "/api/admin/companies/" + companyA + "/logo", undefined, R1)).status === 403);

    // ---------- The user list ----------
    const all = await list("");
    check("the admin can list users (200) and finds the 4 test users", all.status === 200 && all.data.pagination.total === 4, "got " + all.status + " total " + (all.data.pagination && all.data.pagination.total));
    check("the newest user comes first by default", same(names(all), ["Adm Delta Recruiter", "Adm Gamma Recruiter", "Adm Beta Seeker", "Adm Alpha Seeker"]), JSON.stringify(names(all)));
    check("sort=oldest puts the oldest first", names(await list("&sort=oldest"))[0] === "Adm Alpha Seeker");
    check("sort=name sorts alphabetically", same(names(await list("&sort=name")), ["Adm Alpha Seeker", "Adm Beta Seeker", "Adm Delta Recruiter", "Adm Gamma Recruiter"]));

    const counts = all.data.counts;
    check("the counts add up (ALL = seekers + recruiters + admins)", counts.ALL === counts.SEEKER + counts.RECRUITER + counts.ADMIN && counts.ALL >= 5, JSON.stringify(counts));
    check("active plus suspended equals all", counts.ACTIVE + counts.SUSPENDED === counts.ALL && counts.ADMIN >= 1);

    check("filter by role SEEKER finds 2", (await list("&role=SEEKER")).data.pagination.total === 2);
    check("filter by role RECRUITER finds 2", (await list("&role=RECRUITER")).data.pagination.total === 2);
    check("filter by role ADMIN finds none of the test users", (await list("&role=ADMIN")).data.pagination.total === 0);
    check("nobody is suspended yet", (await list("&status=SUSPENDED")).data.pagination.total === 0);

    const byEmail = await call("GET", "/api/admin/users?search=" + encodeURIComponent("admgammarecruiter-" + id), undefined, admin);
    check("search by email finds exactly one user, ignoring capital letters", byEmail.data.pagination.total === 1 && byEmail.data.users[0].name === "Adm Gamma Recruiter");
    const byName = await call("GET", "/api/admin/users?search=" + encodeURIComponent("ADM DELTA RECRUITER"), undefined, admin);
    check("search by name ignores capital letters", byName.data.users.some((user) => user.id === deltaId));

    const page1 = await list("&pageSize=2");
    const page2 = await list("&pageSize=2&page=2");
    check("pagination: 2 per page gives 2 pages", page1.data.users.length === 2 && page1.data.pagination.totalPages === 2);
    check("pagination: page 2 has the two oldest", same(names(page2), ["Adm Beta Seeker", "Adm Alpha Seeker"]));
    check("a page past the end is empty, not an error", (await list("&page=9")).data.users.length === 0);

    const gammaItem = all.data.users.find((user) => user.id === gammaId);
    const deltaItem = all.data.users.find((user) => user.id === deltaId);
    const alphaItem = all.data.users.find((user) => user.id === alphaId);
    check("a recruiter shows their company and the jobs they posted", gammaItem.company && gammaItem.company.name === companyName("A") && gammaItem.jobCount === 1);
    check("a recruiter without a company shows none", deltaItem.company === null && deltaItem.jobCount === 0);
    check("a seeker shows how many applications they sent", alphaItem.applicationCount === 1 && alphaItem.company === null);
    check("the list never contains password data", !/passwordhash/i.test(all.text));

    for (const [name, query] of [
      ["a bad role", "&role=BOSS"],
      ["an empty role", "&role="],
      ["a bad status", "&status=BANANA"],
      ["a bad sort", "&sort=random"],
      ["page 0", "&page=0"],
      ["a page size above 50", "&pageSize=51"],
    ]) {
      check(name + " returns 400", (await list(query)).status === 400);
    }
    check("a search above 100 characters returns 400", (await call("GET", "/api/admin/users?search=" + "x".repeat(101), undefined, admin)).status === 400);

    // ---------- One user ----------
    const one = (userId) => call("GET", "/api/admin/users/" + userId, undefined, admin);

    const dAlpha = await one(alphaId);
    check("a seeker opens with a profile summary", dAlpha.status === 200 && dAlpha.data.user.role === "SEEKER" && dAlpha.data.user.recruiter === null);
    check("the seeker summary has the profile strength and the application numbers", dAlpha.data.user.seeker.completeness.percent === 0 && dAlpha.data.user.seeker.applications.total === 1 && dAlpha.data.user.seeker.applications.byStatus.APPLIED === 1);

    const dGamma = await one(gammaId);
    check("a recruiter opens with company and job numbers", dGamma.data.user.recruiter.company.id === companyA && dGamma.data.user.recruiter.jobs.total === 1 && dGamma.data.user.recruiter.jobs.byStatus.OPEN === 1 && dGamma.data.user.seeker === null, JSON.stringify(dGamma.data.user.recruiter));

    const dDelta = await one(deltaId);
    check("a recruiter without a company opens with no company and no jobs", dDelta.data.user.recruiter.company === null && dDelta.data.user.recruiter.jobs.total === 0);

    const dAdmin = await one(adminId);
    check("an admin opens with no seeker or recruiter summary", dAdmin.data.user.role === "ADMIN" && dAdmin.data.user.seeker === null && dAdmin.data.user.recruiter === null);
    check("user details never contain password data", !/passwordhash/i.test(dAlpha.text + dGamma.text + dAdmin.text));
    check("an unknown user returns 404", (await one(99999999)).status === 404);
    check("a bad user id returns 400", (await one("abc")).status === 400);

    // ---------- Suspending still works and shows in the list ----------
    const suspend = await call("PATCH", "/api/admin/users/" + betaId + "/status", { status: "SUSPENDED" }, admin);
    check("the admin can suspend a seeker (200)", suspend.status === 200 && suspend.data.user.status === "SUSPENDED", "got " + suspend.status);
    const suspended = await list("&status=SUSPENDED");
    check("the list shows the suspended user", suspended.data.pagination.total === 1 && suspended.data.users[0].id === betaId);
    check("the other three are still active", (await list("&status=ACTIVE")).data.pagination.total === 3);
    check("the details show the new status", (await one(betaId)).data.user.status === "SUSPENDED");
    check("the counts follow the change", (await list("")).data.counts.SUSPENDED >= 1);
    await call("PATCH", "/api/admin/users/" + betaId + "/status", { status: "ACTIVE" }, admin);

    // ---------- The company list ----------
    const cBase = "/api/admin/companies?search=" + encodeURIComponent("Admco " + id);
    const cList = (query, token = admin) => call("GET", cBase + (query || ""), undefined, token);
    const cNames = (response) => response.data.companies.map((company) => company.name);

    const companies = await cList("");
    check("the admin can list companies (200) and finds both", companies.status === 200 && companies.data.pagination.total === 2, "got " + companies.status);
    check("companies are sorted by name by default", same(cNames(companies), [companyName("A"), companyName("B")]));
    check("sort=newest puts the newest first", same(cNames(await cList("&sort=newest")), [companyName("B"), companyName("A")]));
    check("sort=jobs puts the company with the most jobs first", cNames(await cList("&sort=jobs"))[0] === companyName("A"));

    const itemA = companies.data.companies.find((company) => company.id === companyA);
    const itemB = companies.data.companies.find((company) => company.id === companyB);
    check("each company shows its job numbers by status", itemA.jobs.total === 1 && itemA.jobs.OPEN === 1 && itemA.jobs.DRAFT === 0 && itemB.jobs.total === 0);
    check("each company shows how many recruiters it has", itemA.recruiterCount === 1 && itemB.recruiterCount === 0);
    check("the company list has no emails or password data", !/@example\.com|passwordhash/i.test(companies.text));
    check("a company search with no match is empty", (await call("GET", "/api/admin/companies?search=zzznothing" + id, undefined, admin)).data.companies.length === 0);

    const cPage = await cList("&pageSize=1");
    check("company pagination: 1 per page gives 2 pages", cPage.data.companies.length === 1 && cPage.data.pagination.totalPages === 2);
    for (const [name, query] of [["a bad company sort", "&sort=banana"], ["company page 0", "&page=0"], ["a company page size above 50", "&pageSize=51"]]) {
      check(name + " returns 400", (await cList(query)).status === 400);
    }

    // ---------- One company ----------
    const detailA = await call("GET", "/api/admin/companies/" + companyA, undefined, admin);
    const a = detailA.data && detailA.data.company;
    check("a company opens by id (200)", detailA.status === 200 && a.id === companyA, "got " + detailA.status);
    check("it lists its recruiters with email and status", a.recruiters.length === 1 && a.recruiters[0].id === gammaId && a.recruiters[0].email === "admgammarecruiter" + suffix && a.recruiters[0].status === "ACTIVE");
    check("it has job and application numbers", a.jobs.total === 1 && a.jobs.OPEN === 1 && a.applicationCount === 1);
    check("company details never contain password data", !/passwordhash/i.test(detailA.text));
    check("an unknown company returns 404", (await call("GET", "/api/admin/companies/99999999", undefined, admin)).status === 404);
    check("a bad company id returns 400", (await call("GET", "/api/admin/companies/abc", undefined, admin)).status === 400);

    // ---------- Removing a logo ----------
    const logoPath = "/api/admin/companies/" + companyA + "/logo";
    const noLogo = await call("DELETE", logoPath, undefined, admin);
    check("removing a logo that does not exist is harmless (200, removed false)", noLogo.status === 200 && noLogo.data.removed === false);
    check("no notification was sent for that", (await prisma.notification.count({ where: { userId: gammaId, type: "SYSTEM" } })) === 0);

    await prisma.company.update({ where: { id: companyA }, data: { logoUrl } });
    check("the admin sees the logo address before removing it", (await call("GET", "/api/admin/companies/" + companyA, undefined, admin)).data.company.logoUrl === logoUrl);

    const removed = await call("DELETE", logoPath, undefined, admin);
    check("removing a real logo returns 200 and removed true", removed.status === 200 && removed.data.removed === true && removed.data.company.logoUrl === null, "got " + removed.status);
    check("the company has no logo in the database", (await prisma.company.findUnique({ where: { id: companyA } })).logoUrl === null);
    const note = await prisma.notification.findFirst({ where: { userId: gammaId, type: "SYSTEM" } });
    check("the recruiter was told, with a link to the company page", Boolean(note) && note.message.includes(companyName("A")) && note.link === "/recruiter/company" && note.read === false);
    check("removing again is harmless and sends nothing more", (await call("DELETE", logoPath, undefined, admin)).data.removed === false && (await prisma.notification.count({ where: { userId: gammaId, type: "SYSTEM" } })) === 1);
    check("a recruiter's own company is untouched otherwise", (await prisma.company.findUnique({ where: { id: companyA } })).name === companyName("A"));
    check("removing the logo of an unknown company returns 404", (await call("DELETE", "/api/admin/companies/99999999/logo", undefined, admin)).status === 404);
    check("removing a logo with a bad id returns 400", (await call("DELETE", "/api/admin/companies/abc/logo", undefined, admin)).status === 400);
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