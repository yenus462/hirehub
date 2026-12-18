
// Checks the seeker profile API. The server must be running (npm start).
// It creates its own test users and deletes them at the end.
// Usage: npm run check:seekerprofile

const prisma = require("../config/prisma");
const { profileCompleteness } = require("../utils/profileCompleteness");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const tag = "Zzseek" + id;
  const thisYear = new Date().getFullYear();
  const futureDate = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---------- Completeness rules (no server needed) ----------
  const filled = { headline: "a", bio: "b", location: "c", phone: "d", photoUrl: "e", cvUrl: "f", education: [1], experiences: [1], skills: [1, 2, 3] };
  const none = profileCompleteness({ education: [], experiences: [], skills: [] });
  check("an empty profile is 0% and lists all 9 missing items", none.percent === 0 && none.missing.length === 9);
  const full = profileCompleteness(filled);
  check("a full profile is 100% with nothing missing", full.percent === 100 && full.missing.length === 0);
  check("two skills do not count as skills", profileCompleteness({ ...filled, skills: [1, 2] }).missing.includes("At least 3 skills"));
  check("the CV is worth 20 points", profileCompleteness({ ...filled, cvUrl: null }).percent === 80);

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const aReg = await register("Prof Seeker A", "SEEKER");
    const bReg = await register("Prof Seeker B", "SEEKER");
    const rReg = await register("Prof Recruiter", "RECRUITER");
    const A = aReg.data.token;
    const B = bReg.data.token;
    const R = rReg.data.token;
    const aId = aReg.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    const profilePath = "/api/seeker/profile";
    const getProfile = (token) => call("GET", profilePath, undefined, token);

    // ---------- Access ----------
    check("the profile without a token returns 401", (await call("GET", profilePath)).status === 401);
    check("a recruiter cannot open a seeker profile (403)", (await getProfile(R)).status === 403);
    check("a recruiter cannot save a seeker profile (403)", (await call("PUT", profilePath, { headline: "x" }, R)).status === 403);
    if (admin) check("an admin cannot use seeker routes (403)", (await getProfile(admin)).status === 403);

    // ---------- A new profile ----------
    const first = await getProfile(A);
    const p0 = first.data && first.data.profile;
    check("a new seeker has an empty profile (200)", first.status === 200 && p0.headline === null && p0.education.length === 0 && p0.experiences.length === 0 && p0.skills.length === 0);
    check("the profile shows the name and email of its owner", p0.user.name === "Prof Seeker A" && p0.user.email === "profseekera" + suffix);
    check("a new profile is 0% complete", p0.completeness.percent === 0 && p0.completeness.missing.length === 9);
    check("the profile has no password data", !/passwordhash/i.test(first.text));

    // ---------- Basic details ----------
    const basics = { headline: "  Full-stack developer  ", bio: "I build web apps.", location: "Addis Ababa", phone: "0911 000 000", desiredJobType: "FULL_TIME", desiredLocation: "Remote", expectedSalary: 30000 };
    const saved = await call("PUT", profilePath, { ...basics, photoUrl: "https://evil.example.com/x.png", cvUrl: "https://evil.example.com/cv.pdf", cvFileName: "evil.pdf", userId: 1, id: 1 }, A);
    check("saving the profile returns 200 with trimmed text", saved.status === 200 && saved.data.profile.headline === "Full-stack developer", "got " + saved.status + " " + saved.text.slice(0, 150));
    check("the photo and the CV cannot be set through the profile", saved.data.profile.photoUrl === null && saved.data.profile.cvUrl === null && saved.data.profile.cvFileName === null);
    const aProfile = await prisma.seekerProfile.findUnique({ where: { userId: aId } });
    check("the owner and the id cannot be changed", aProfile && aProfile.userId === aId);
    check("preferences were saved", saved.data.profile.desiredJobType === "FULL_TIME" && saved.data.profile.expectedSalary === 30000);
    check("headline, bio, location and phone give 30%", saved.data.profile.completeness.percent === 30, "got " + saved.data.profile.completeness.percent);

    const badProfiles = [
      ["a headline above 120 characters", { headline: "x".repeat(121) }],
      ["a bio above 2000 characters", { bio: "x".repeat(2001) }],
      ["an invalid phone", { phone: "abc" }],
      ["an invalid desired job type", { desiredJobType: "FOREVER" }],
      ["an empty desired job type", { desiredJobType: "" }],
      ["a negative expected salary", { expectedSalary: -1 }],
      ["a decimal expected salary", { expectedSalary: 10.5 }],
      ["an expected salary sent as text", { expectedSalary: "5000" }],
      ["an object as headline", { headline: { x: 1 } }],
    ];
    for (const [name, change] of badProfiles) {
      const response = await call("PUT", profilePath, { ...basics, ...change }, A);
      check(name + " is refused (400)", response.status === 400, "got " + response.status);
    }

    const cleared = await call("PUT", profilePath, { headline: "Only a headline" }, A);
    check("fields left out are cleared", cleared.status === 200 && cleared.data.profile.bio === null && cleared.data.profile.expectedSalary === null && cleared.data.profile.desiredJobType === null);
    await call("PUT", profilePath, basics, A);

    // ---------- Education ----------
    const edPath = "/api/seeker/education";
    const edu = (extra = {}) => ({ school: "Addis Ababa University", degree: "BSc", fieldOfStudy: "Computer Science", startYear: 2018, endYear: 2022, description: "Studied software engineering.", ...extra });

    const createdEdu = await call("POST", edPath, edu(), A);
    check("adding an education entry returns 201", createdEdu.status === 201, "got " + createdEdu.status + " " + createdEdu.text.slice(0, 150));
    const eduId = createdEdu.data && createdEdu.data.education.id;
    check("an ongoing study has no end year (201)", (await call("POST", edPath, edu({ school: "Ongoing School", startYear: 2023, endYear: null }), A)).status === 201);
    const noEnd = edu({ school: "No End" });
    delete noEnd.endYear;
    const noEndRes = await call("POST", edPath, noEnd, A);
    check("an end year can be left out entirely (201)", noEndRes.status === 201);

    const badEdu = [
      ["a one-letter school", { school: "A" }],
      ["a missing degree", { degree: "" }],
      ["a start year sent as text", { startYear: "2018" }],
      ["a start year before 1950", { startYear: 1949 }],
      ["a start year far in the future", { startYear: thisYear + 20 }],
      ["an end year before the start year", { startYear: 2020, endYear: 2019 }],
      ["a decimal year", { startYear: 2018.5 }],
      ["a description above 1000 characters", { description: "x".repeat(1001) }],
      ["an object as school", { school: { x: 1 } }],
    ];
    for (const [name, change] of badEdu) {
      const response = await call("POST", edPath, edu(change), A);
      check(name + " is refused (400)", response.status === 400, "got " + response.status);
    }

    const updatedEdu = await call("PUT", edPath + "/" + eduId, edu({ degree: "MSc", endYear: 2024 }), A);
    check("editing an entry returns 200", updatedEdu.status === 200 && updatedEdu.data.education.degree === "MSc" && updatedEdu.data.education.endYear === 2024);
    check("another seeker cannot edit my entry (404)", (await call("PUT", edPath + "/" + eduId, edu(), B)).status === 404);
    check("another seeker cannot delete my entry (404)", (await call("DELETE", edPath + "/" + eduId, undefined, B)).status === 404);
    check("a bad id returns 400", (await call("PUT", edPath + "/abc", edu(), A)).status === 400);
    check("an unknown id returns 404", (await call("PUT", edPath + "/99999999", edu(), A)).status === 404);
    check("editing without a token returns 401", (await call("PUT", edPath + "/" + eduId, edu())).status === 401);

    const afterEdu = await getProfile(A);
    check("my entries are untouched by those attempts", afterEdu.data.profile.education.length === 3 && afterEdu.data.profile.education.some((e) => e.id === eduId && e.degree === "MSc"));
    check("education is sorted by start year, newest first", afterEdu.data.profile.education[0].school === "Ongoing School");

    const noEndId = noEndRes.data.education.id;
    check("deleting an entry returns 200", (await call("DELETE", edPath + "/" + noEndId, undefined, A)).status === 200);
    check("deleting it again returns 404", (await call("DELETE", edPath + "/" + noEndId, undefined, A)).status === 404);

    // The limit of 10: fill to 8, then 5 simultaneous adds with room for only 2
    for (let i = 0; i < 6; i++) await call("POST", edPath, edu({ school: "Filler " + i }), A);
    check("the education list holds 8 entries", (await prisma.education.count({ where: { profileId: aProfile.id } })) === 8);
    const eduRace = await Promise.all(Array.from({ length: 5 }, (_, i) => call("POST", edPath, edu({ school: "Race " + i }), A)));
    check("5 simultaneous adds with room for 2: exactly 2 succeed", eduRace.filter((r) => r.status === 201).length === 2, eduRace.map((r) => r.status).join(","));
    check("the other 3 are refused with 409", eduRace.filter((r) => r.status === 409).length === 3);
    check("the limit of 10 holds in the database", (await prisma.education.count({ where: { profileId: aProfile.id } })) === 10);
    check("an 11th entry is refused (409)", (await call("POST", edPath, edu(), A)).status === 409);

    // ---------- Work experience ----------
    const exPath = "/api/seeker/experience";
    const exp = (extra = {}) => ({ title: "Web Developer", company: "Sample Software PLC", location: "Addis Ababa", startDate: "2022-01-01", endDate: "2023-06-30", isCurrent: false, description: "Built web apps.", ...extra });

    const createdExp = await call("POST", exPath, exp(), A);
    check("adding an experience entry returns 201", createdExp.status === 201, "got " + createdExp.status + " " + createdExp.text.slice(0, 150));
    check("dates are stored as whole days", createdExp.data.experience.startDate === "2022-01-01T00:00:00.000Z" && createdExp.data.experience.endDate === "2023-06-30T00:00:00.000Z");
    const expId = createdExp.data.experience.id;

    const current = await call("POST", exPath, exp({ title: "Senior Developer", startDate: "2023-07-01", endDate: null, isCurrent: true }), A);
    check("a current job has no end date (201)", current.status === 201 && current.data.experience.isCurrent === true && current.data.experience.endDate === null);

    const badExp = [
      ["a current job with an end date", { isCurrent: true }],
      ["a finished job with no end date", { endDate: null }],
      ["an end date before the start date", { startDate: "2023-01-01", endDate: "2022-01-01" }],
      ["a start date in the future", { startDate: futureDate, endDate: null, isCurrent: true }],
      ["an end date in the future", { endDate: futureDate }],
      ["an impossible date (30 February)", { startDate: "2022-02-30" }],
      ["a date typed as 01/02/2022", { startDate: "01/02/2022" }],
      ["a one-letter title", { title: "A" }],
      ["a missing company", { company: "" }],
      ["isCurrent sent as text", { isCurrent: "yes" }],
      ["a description above 2000 characters", { description: "x".repeat(2001) }],
      ["an object as company", { company: { x: 1 } }],
    ];
    for (const [name, change] of badExp) {
      const response = await call("POST", exPath, exp(change), A);
      check(name + " is refused (400)", response.status === 400, "got " + response.status);
    }
    const futureRes = await call("POST", exPath, exp({ startDate: futureDate, endDate: null, isCurrent: true }), A);
    check("the error names the start date field", futureRes.data.error.details && futureRes.data.error.details[0].field === "startDate");

    const updatedExp = await call("PUT", exPath + "/" + expId, exp({ title: "Lead Developer" }), A);
    check("editing an entry returns 200", updatedExp.status === 200 && updatedExp.data.experience.title === "Lead Developer");
    check("another seeker cannot edit my entry (404)", (await call("PUT", exPath + "/" + expId, exp(), B)).status === 404);
    check("another seeker cannot delete my entry (404)", (await call("DELETE", exPath + "/" + expId, undefined, B)).status === 404);
    check("a bad id returns 400", (await call("DELETE", exPath + "/abc", undefined, A)).status === 400);

    const afterExp = await getProfile(A);
    check("experience is sorted by start date, newest first", afterExp.data.profile.experiences[0].title === "Senior Developer");

    const extraRes = await call("POST", exPath, exp({ title: "Short Job" }), A);
    check("deleting an entry returns 200", (await call("DELETE", exPath + "/" + extraRes.data.experience.id, undefined, A)).status === 200);
    check("deleting it again returns 404", (await call("DELETE", exPath + "/" + extraRes.data.experience.id, undefined, A)).status === 404);

    const haveExp = await prisma.experience.count({ where: { profileId: aProfile.id } });
    for (let i = haveExp; i < 15; i++) await call("POST", exPath, exp({ title: "Filler " + i }), A);
    check("the experience list is full at 15", (await prisma.experience.count({ where: { profileId: aProfile.id } })) === 15);
    check("a 16th entry is refused (409)", (await call("POST", exPath, exp(), A)).status === 409);

    // ---------- Skills ----------
    const skPath = "/api/seeker/skills";
    const putSkills = (skills, token) => call("PUT", skPath, { skills }, token);
    const skillNames = (response) => response.data.skills.map((skill) => skill.name);

    const first3 = await putSkills(["react", "Node.js", tag + " One"], A);
    check("saving skills returns 200", first3.status === 200, "got " + first3.status + " " + first3.text.slice(0, 150));
    check("skills are matched ignoring capital letters and sorted", same(skillNames(first3), ["Node.js", "React", tag + " One"]), JSON.stringify(skillNames(first3)));
    check("no second 'react' skill was created", (await prisma.skill.count({ where: { name: { equals: "react", mode: "insensitive" } } })) === 1);
    check("the new skill was created", (await prisma.skill.count({ where: { name: tag + " One" } })) === 1);

    const withSkills = await getProfile(A);
    check("basics, education, experience and 3 skills give 65%", withSkills.data.profile.completeness.percent === 65, "got " + withSkills.data.profile.completeness.percent);
    check("the profile lists the skills", same(withSkills.data.profile.skills.map((s) => s.name), ["Node.js", "React", tag + " One"]));

    // A photo and a CV (set directly, because Task 23 adds the upload endpoints)
    await prisma.seekerProfile.update({ where: { id: aProfile.id }, data: { photoUrl: "https://res.cloudinary.com/demo/image/upload/a.png" } });
    check("a photo adds 15 points", (await getProfile(A)).data.profile.completeness.percent === 80);
    await prisma.seekerProfile.update({ where: { id: aProfile.id }, data: { cvUrl: "https://res.cloudinary.com/demo/raw/upload/a.pdf" } });
    const complete = await getProfile(A);
    check("a CV adds 20 points: 100% with nothing missing", complete.data.profile.completeness.percent === 100 && complete.data.profile.completeness.missing.length === 0);

    const merged = await putSkills(["Git", "git ", "GIT"], A);
    check("duplicates are merged, ignoring capital letters", same(skillNames(merged), ["Git"]));
    check("an empty list clears all skills", (await putSkills([], A)).data.skills.length === 0);
    check("skills sent as text are refused (400)", (await call("PUT", skPath, { skills: "React" }, A)).status === 400);
    check("a missing skills list is refused (400)", (await call("PUT", skPath, {}, A)).status === 400);
    check("31 skills are refused (400)", (await putSkills(Array.from({ length: 31 }, (_, i) => tag + " " + i), A)).status === 400);
    check("a skill with unsafe characters is refused (400)", (await putSkills(["<script>"], A)).status === 400);
    check("an object inside the list is refused (400)", (await putSkills([{ x: 1 }], A)).status === 400);
    check("saving skills without a token returns 401", (await call("PUT", skPath, { skills: [] })).status === 401);
    check("a recruiter cannot save seeker skills (403)", (await putSkills(["Git"], R)).status === 403);

    // Another seeker is not affected, and the final list is exactly one of 4 simultaneous replacements
    await putSkills(["Git"], B);
    const skillRace = await Promise.all([1, 2, 3, 4].map((n) => putSkills([tag + " S" + n], A)));
    check("4 simultaneous skill replacements all answer 200", skillRace.every((r) => r.status === 200), skillRace.map((r) => r.status).join(","));
    check("the final list is exactly one replacement, never a mix", (await getProfile(A)).data.profile.skills.length === 1);
    check("the other seeker's skills were not touched", same((await getProfile(B)).data.profile.skills.map((s) => s.name), ["Git"]));

    // ---------- The seeded seeker ----------
    // The demo seeker is real data that people edit while using the app, so we only check that the profile loads
    const seededLogin = await call("POST", "/api/auth/login", { email: "seeker@example.com", password: "Seeker1234" });
    const seeded = await call("GET", "/api/seeker/profile", undefined, seededLogin.data.token);
    check("the seeded seeker's profile loads in the right shape", seeded.status === 200 && Array.isArray(seeded.data.profile.education) && Array.isArray(seeded.data.profile.experiences) && Array.isArray(seeded.data.profile.skills) && typeof seeded.data.profile.completeness.percent === "number");
  } finally {
    // The profile, its education, experience and skill links are removed together with the user
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    await prisma.skill.deleteMany({ where: { name: { startsWith: tag } } });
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
