// Checks recruiter profiles, companies, logos and the public company pages.
// The server must be running (npm start). It creates its own test data and deletes it at the end.
// Usage:  npm run check:company

const env = require("../config/env");
const prisma = require("../config/prisma");
const storage = require("../services/storageService");
const { createRunner, call, uploadFile, makePng } = require("./helpers");

const MB = 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const tag = "CheckCo " + id;
  const png = makePng();
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n");

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const A = (await register("Co Recruiter A", "RECRUITER")).data.token;
    const B = (await register("Co Recruiter B", "RECRUITER")).data.token;
    const C = (await register("Co Recruiter C", "RECRUITER")).data.token;
    const S = (await register("Co Seeker", "SEEKER")).data.token;
    check("setup: three recruiters and a seeker are registered", Boolean(A && B && C && S));

    const companyBody = (extra = {}) => ({
      name: tag + " A",
      description: "A test company created by the check script.",
      website: "https://example.com",
      location: "Addis Ababa",
      industry: "Software",
      size: "11-50",
      ...extra,
    });
    const profilePath = "/api/recruiter/profile";
    const companyPath = "/api/recruiter/company";
    const logoPath = companyPath + "/logo";

    // ---------- Access ----------
    check("profile without a token returns 401", (await call("GET", profilePath)).status === 401);
    check("a seeker cannot use recruiter routes (403)", (await call("GET", profilePath, undefined, S)).status === 403);
    check("a seeker cannot create a company (403)", (await call("POST", companyPath, companyBody(), S)).status === 403);

    // ---------- Recruiter profile ----------
    const first = await call("GET", profilePath, undefined, A);
    check("a new recruiter has a profile without a company", first.status === 200 && first.data.profile.company === null);

    const saved = await call("PUT", profilePath, { jobTitle: "  Talent Lead  ", phone: "0911 000 000", companyId: 1, userId: 1 }, A);
    check("saving the profile returns 200 with trimmed text", saved.status === 200 && saved.data.profile.jobTitle === "Talent Lead" && saved.data.profile.phone === "0911 000 000");
    check("a company cannot be attached through the profile", saved.data.profile.company === null);
    check("an invalid phone is refused (400)", (await call("PUT", profilePath, { jobTitle: "Lead", phone: "abc" }, A)).status === 400);
    const cleared = await call("PUT", profilePath, { jobTitle: "Lead" }, A);
    check("a field left out is cleared", cleared.status === 200 && cleared.data.profile.phone === null);

    // ---------- Before a company exists ----------
    check("editing a company that does not exist returns 409", (await call("PUT", companyPath, companyBody(), A)).status === 409);
    check("uploading a logo before creating a company returns 409", (await uploadFile(logoPath, A, { field: "logo", bytes: png, filename: "logo.png", type: "image/png" })).status === 409);
    check("removing a logo before creating a company returns 409", (await call("DELETE", logoPath, undefined, A)).status === 409);

    // ---------- Company validation ----------
    const shortName = await call("POST", companyPath, companyBody({ name: "A" }), A);
    check("a one-letter name is refused with the field named", shortName.status === 400 && shortName.data.error.details[0].field === "name");
    check("a javascript: website is refused (400)", (await call("POST", companyPath, companyBody({ website: "javascript:alert(1)" }), A)).status === 400);
    check("a description above 2000 characters is refused (400)", (await call("POST", companyPath, companyBody({ description: "x".repeat(2001) }), A)).status === 400);
    check("an object as name is refused (400)", (await call("POST", companyPath, companyBody({ name: { x: 1 } }), A)).status === 400);
    check("an empty body is refused (400)", (await call("POST", companyPath, {}, A)).status === 400);

    // ---------- Create ----------
    const created = await call("POST", companyPath, companyBody(), A);
    check("creating a company returns 201", created.status === 201, "got " + created.status + " " + created.text.slice(0, 150));
    const companyA = created.data && created.data.company;
    check("the address (slug) is made from the name", companyA && companyA.slug === "checkco-" + id + "-a");
    check("a new company has no logo", companyA && companyA.logoUrl === null);
    check("a second company for the same recruiter returns 409", (await call("POST", companyPath, companyBody({ name: tag + " Second" }), A)).status === 409);

    const createdB = await call("POST", companyPath, companyBody({ name: tag + " A" }), B);
    const companyB = createdB.data && createdB.data.company;
    check("another recruiter can use the same name (201)", createdB.status === 201);
    check("the second company gets a different address", companyB && companyB.slug !== companyA.slug && companyB.slug.startsWith("checkco-" + id + "-a-"));

    // Four simultaneous creates by one recruiter: only one company may exist afterwards
    const raceBody = companyBody({ name: tag + " C" });
    const race = await Promise.all(Array.from({ length: 4 }, () => call("POST", companyPath, raceBody, C)));
    check("4 simultaneous creates: exactly 1 succeeds", race.filter((r) => r.status === 201).length === 1, race.map((r) => r.status).join(","));
    check("no orphan company was left by the failed attempts", (await prisma.company.count({ where: { name: tag + " C" } })) === 1);

    // ---------- Update ----------
    const updated = await call("PUT", companyPath, companyBody({ name: tag + " A Renamed", description: "New description.", location: "Bahir Dar", size: "51-200" }), A);
    check("updating the company returns 200", updated.status === 200, "got " + updated.status);
    check("the name changed but the address did not", updated.data.company.name === tag + " A Renamed" && updated.data.company.slug === companyA.slug);
    check("other fields changed", updated.data.company.description === "New description." && updated.data.company.location === "Bahir Dar");

    const bProfile = await call("GET", profilePath, undefined, B);
    check("recruiter B's company was not touched", bProfile.data.profile.company.name === tag + " A" && bProfile.data.profile.company.id === companyB.id);

    const onlyName = await call("PUT", companyPath, { name: tag + " A Renamed" }, A);
    check("fields left out of an update are cleared", onlyName.data.company.description === null && onlyName.data.company.website === null && onlyName.data.company.size === null);
    check("the profile shows the company", (await call("GET", profilePath, undefined, A)).data.profile.company.id === companyA.id);

    // ---------- Public pages ----------
    const search = encodeURIComponent("CheckCo " + id);
    const list = await call("GET", "/api/companies?search=" + search);
    check("the public company list returns 200 without a login", list.status === 200);
    check("the search finds the 3 test companies", list.data.pagination.total === 3, "got " + (list.data.pagination && list.data.pagination.total));
    check("each company shows how many jobs are open", list.data.companies.every((c) => typeof c.openJobsCount === "number"));
    check("the public list has no emails or password data", !list.text.includes("@example.com") && !list.text.toLowerCase().includes("password"));

    const paged = await call("GET", "/api/companies?search=" + search + "&pageSize=2");
    check("pagination works (2 per page, 2 pages)", paged.data.companies.length === 2 && paged.data.pagination.totalPages === 2);
    check("a page size above 50 returns 400", (await call("GET", "/api/companies?pageSize=51")).status === 400);
    check("page 0 returns 400", (await call("GET", "/api/companies?page=0")).status === 400);

    const detail = await call("GET", "/api/companies/" + companyA.slug);
    check("a company page opens by its address (200)", detail.status === 200 && detail.data.company.id === companyA.id);
    check("an unknown address returns 404", (await call("GET", "/api/companies/does-not-exist-" + id)).status === 404);
    check("an invalid address returns 400", (await call("GET", "/api/companies/Bad%20Slug")).status === 400);

    const nile = await call("GET", "/api/companies/nile-tech-solutions");
    check("the seeded company opens and reports open jobs", nile.status === 200 && nile.data.company.name === "Nile Tech Solutions" && typeof nile.data.company.openJobsCount === "number");

    // ---------- Logo ----------
    const upload = (extra) => uploadFile(logoPath, A, { field: "logo", ...extra });
    check("a seeker cannot upload a logo (403)", (await uploadFile(logoPath, S, { field: "logo", bytes: png, filename: "logo.png", type: "image/png" })).status === 403);
    check("a request with no file returns 400", (await uploadFile(logoPath, A, {})).status === 400);
    check("a file in the wrong form field returns 400", (await uploadFile(logoPath, A, { field: "file", bytes: png, filename: "logo.png", type: "image/png" })).status === 400);
    check("a text file pretending to be a PNG is refused (400)", (await upload({ bytes: Buffer.from("not really a picture at all"), filename: "x.png", type: "image/png" })).status === 400);
    check("a PDF as a logo is refused (400)", (await upload({ bytes: pdf, filename: "x.pdf", type: "application/pdf" })).status === 400);
    check("a logo above 2 MB is refused (413)", (await upload({ bytes: Buffer.concat([PNG_SIGNATURE, Buffer.alloc(2 * MB + 16)]), filename: "big.png", type: "image/png" })).status === 413);

    if (env.cloudinary.configured) {
      const up1 = await upload({ bytes: png, filename: "logo.png", type: "image/png" });
      const url1 = up1.data && up1.data.company && up1.data.company.logoUrl;
      check("uploading a logo returns 200 with an address", up1.status === 200 && typeof url1 === "string" && url1.startsWith("https://res.cloudinary.com/"), "got " + up1.status);

      const up2 = await upload({ bytes: png, filename: "logo2.png", type: "image/png" });
      const url2 = up2.data && up2.data.company && up2.data.company.logoUrl;
      check("replacing the logo gives a new address", up2.status === 200 && url2 && url2 !== url1);

      const removed = await call("DELETE", logoPath, undefined, A);
      check("removing the logo returns 200 and clears the address", removed.status === 200 && removed.data.company.logoUrl === null);
    } else {
      const noStorage = await upload({ bytes: png, filename: "logo.png", type: "image/png" });
      check("without Cloudinary settings a valid logo returns 503", noStorage.status === 503, "got " + noStorage.status);
      check("the company still has no logo", (await call("GET", profilePath, undefined, A)).data.profile.company.logoUrl === null);
      check("removing a missing logo is harmless (200)", (await call("DELETE", logoPath, undefined, A)).status === 200);
      console.log("NOTE  Cloudinary is not configured, so real logo uploads were skipped.");
    }
  } finally {
    // Remove everything the script created
    const links = await prisma.recruiterProfile.findMany({
      where: { user: { email: { endsWith: suffix } } },
      select: { company: { select: { id: true, logoUrl: true } } },
    });
    const companies = links.map((link) => link.company).filter(Boolean);
    for (const company of companies) {
      if (company.logoUrl) await storage.deleteByUrl(company.logoUrl);
    }
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    await prisma.company.deleteMany({
      where: { OR: [{ id: { in: companies.map((company) => company.id) } }, { name: { startsWith: tag } }] },
    });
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