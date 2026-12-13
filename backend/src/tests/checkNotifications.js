// Checks notifications. The server must be running (npm start).
// It creates its own test data and deletes it at the end.
// Usage:  npm run check:notifications

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const base = "/api/notifications";
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  let companyId = null;

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const u1Reg = await register("Note Seeker One", "SEEKER");
    const u2Reg = await register("Note Seeker Two", "SEEKER");
    const rReg = await register("Note Recruiter", "RECRUITER");
    const U1 = u1Reg.data.token;
    const U2 = u2Reg.data.token;
    const R = rReg.data.token;
    const u1Id = u1Reg.data.user.id;
    const u2Id = u2Reg.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;

    // 12 notifications for user one: N0 is the oldest and N11 the newest. N0, N3, N6 and N9 are already read.
    const now = Date.now();
    for (let i = 0; i < 12; i++) {
      await prisma.notification.create({
        data: { userId: u1Id, type: "SYSTEM", title: "N" + i, message: "Message " + i, link: "/seeker/applications/" + i, read: i % 3 === 0, createdAt: new Date(now - (12 - i) * 60000) },
      });
    }
    // 3 unread notifications for user two
    for (let i = 0; i < 3; i++) {
      await prisma.notification.create({ data: { userId: u2Id, type: "SYSTEM", title: "Two-" + i, message: "Message", read: false } });
    }
    const u2First = await prisma.notification.findFirst({ where: { userId: u2Id } });

    const get = (path, token) => call("GET", base + path, undefined, token);
    const titles = (response) => response.data.notifications.map((item) => item.title);

    // ---------- Access ----------
    check("the list without a token returns 401", (await get("", undefined)).status === 401);
    check("the unread count without a token returns 401", (await get("/unread-count", undefined)).status === 401);
    check("marking all read without a token returns 401", (await call("POST", base + "/read-all")).status === 401);
    check("marking one read without a token returns 401", (await call("PATCH", base + "/1/read")).status === 401);
    check("deleting without a token returns 401", (await call("DELETE", base + "/1")).status === 401);

    // ---------- The list ----------
    const first = await get("", U1);
    check("the list returns 200", first.status === 200, "got " + first.status);
    check("the newest notification comes first, 10 per page by default", first.data.notifications.length === 10 && titles(first)[0] === "N11" && titles(first)[9] === "N2", JSON.stringify(titles(first)));
    check("the total is 12 and there are 2 pages", first.data.pagination.total === 12 && first.data.pagination.totalPages === 2);
    check("8 are unread", first.data.unreadCount === 8, "got " + first.data.unreadCount);
    check("each item carries type, title, message, link, read and time", first.data.notifications.every((item) => item.type && item.title && item.message && typeof item.read === "boolean" && item.createdAt));
    check("the owner's id is never sent back", !/userId/i.test(first.text));

    check("page 2 has the two oldest", same(titles(await get("?page=2", U1)), ["N1", "N0"]));
    check("a smaller page size works", (await get("?pageSize=5", U1)).data.pagination.totalPages === 3);
    check("a page past the end is empty, not an error", (await get("?page=9", U1)).data.notifications.length === 0);

    const unread = await get("?unread=true", U1);
    check("unread=true shows only the unread ones", unread.data.pagination.total === 8 && unread.data.notifications.every((item) => item.read === false));
    check("the unread list is newest first", titles(unread)[0] === "N11");

    const count = await get("/unread-count", U1);
    check("the unread count returns 200 and the right number", count.status === 200 && count.data.unreadCount === 8);

    const other = await get("", U2);
    check("another user sees only their own notifications", other.data.pagination.total === 3 && titles(other).every((title) => title.startsWith("Two-")));
    check("a new user has none", (await get("", rReg.data.token)).data.pagination.total === 0 && (await get("/unread-count", R)).data.unreadCount === 0);

    for (const [name, query] of [["page 0", "?page=0"], ["a page size above 50", "?pageSize=51"], ["unread=false", "?unread=false"], ["unread with text", "?unread=maybe"], ["page as text", "?page=abc"]]) {
      check(name + " returns 400", (await get(query, U1)).status === 400);
    }

    // ---------- Marking one as read ----------
    const all1 = (await get("?pageSize=50", U1)).data.notifications;
    const n11 = all1.find((item) => item.title === "N11");
    const marked = await call("PATCH", base + "/" + n11.id + "/read", undefined, U1);
    check("marking an unread notification returns 200", marked.status === 200 && marked.data.notification.read === true, "got " + marked.status);
    check("the unread count went down by one", marked.data.unreadCount === 7);
    const markedAgain = await call("PATCH", base + "/" + n11.id + "/read", undefined, U1);
    check("marking it again is harmless (200, same count)", markedAgain.status === 200 && markedAgain.data.unreadCount === 7);
    check("another user cannot mark my notification (404)", (await call("PATCH", base + "/" + n11.id + "/read", undefined, U2)).status === 404);
    check("I cannot mark another user's notification (404)", (await call("PATCH", base + "/" + u2First.id + "/read", undefined, U1)).status === 404);
    check("the other user's notification stayed unread", (await prisma.notification.findUnique({ where: { id: u2First.id } })).read === false);
    check("an unknown id returns 404", (await call("PATCH", base + "/99999999/read", undefined, U1)).status === 404);
    check("a bad id returns 400", (await call("PATCH", base + "/abc/read", undefined, U1)).status === 400);

    // ---------- Mark all as read ----------
    const readAll = await call("POST", base + "/read-all", undefined, U1);
    check("marking all read returns 200 and says how many changed (7)", readAll.status === 200 && readAll.data.updated === 7 && readAll.data.unreadCount === 0, JSON.stringify(readAll.data));
    check("the unread list is now empty", (await get("?unread=true", U1)).data.notifications.length === 0);
    const readAllAgain = await call("POST", base + "/read-all", undefined, U1);
    check("doing it again changes nothing", readAllAgain.status === 200 && readAllAgain.data.updated === 0);
    check("another user's unread notifications were not touched", (await get("/unread-count", U2)).data.unreadCount === 3);

    // Four new unread notifications, then five simultaneous "mark all read" clicks
    for (let i = 0; i < 4; i++) await prisma.notification.create({ data: { userId: u1Id, type: "SYSTEM", title: "Fresh " + i, message: "Message", read: false } });
    const race = await Promise.all(Array.from({ length: 5 }, () => call("POST", base + "/read-all", undefined, U1)));
    check("5 simultaneous clicks all answer 200", race.every((r) => r.status === 200), race.map((r) => r.status).join(","));
    check("together they changed every row exactly once (4)", race.reduce((sum, r) => sum + r.data.updated, 0) === 4, race.map((r) => r.data.updated).join(","));
    check("nothing is unread afterwards", (await get("/unread-count", U1)).data.unreadCount === 0);

    // ---------- Deleting ----------
    const before = (await get("", U1)).data.pagination.total;
    const n0 = all1.find((item) => item.title === "N0");
    const deleted = await call("DELETE", base + "/" + n0.id, undefined, U1);
    check("deleting my notification returns 200", deleted.status === 200 && deleted.data.unreadCount === 0, "got " + deleted.status);
    check("the total went down by one", (await get("", U1)).data.pagination.total === before - 1);
    check("deleting it again returns 404", (await call("DELETE", base + "/" + n0.id, undefined, U1)).status === 404);
    check("I cannot delete another user's notification (404)", (await call("DELETE", base + "/" + u2First.id, undefined, U1)).status === 404);
    check("it still exists for its owner", Boolean(await prisma.notification.findUnique({ where: { id: u2First.id } })));
    check("deleting with a bad id returns 400", (await call("DELETE", base + "/abc", undefined, U1)).status === 400);

    // ---------- Every role can read its own ----------
    if (admin) check("an admin can open their own notifications (200)", (await get("", admin)).status === 200);
    check("a recruiter can open their own notifications (200)", (await get("", R)).status === 200);

    // ---------- Suspended accounts ----------
    await prisma.user.update({ where: { id: u1Id }, data: { status: "SUSPENDED" } });
    check("a suspended user cannot read notifications (403)", (await get("", U1)).status === 403);
    await prisma.user.update({ where: { id: u1Id }, data: { status: "ACTIVE" } });
    check("after reactivation they can again (200)", (await get("", U1)).status === 200);

    // ---------- The real flows create real notifications ----------
    const company = await call("POST", "/api/recruiter/company", { name: "Noteco " + id }, R);
    companyId = company.data.company.id;
    const category = await prisma.jobCategory.findFirst();
    const job = await prisma.job.create({
      data: {
        title: "Note Job " + id,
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
        postedById: rReg.data.user.id,
      },
    });

    await call("PUT", "/api/seeker/profile", { headline: "Developer", bio: "I build things.", location: "Addis Ababa", phone: "0911000000" }, U2);
    const applied = await call("POST", "/api/applications", { jobId: job.id }, U2);
    check("setup: a seeker applied for the job", applied.status === 201, "got " + applied.status);
    const applicationId = applied.data.application.id;

    const recruiterList = await get("?unread=true", R);
    const received = recruiterList.data.notifications.find((item) => item.type === "APPLICATION_RECEIVED");
    check("the recruiter was notified of the new application", Boolean(received) && received.message.includes("Note Seeker Two") && received.link === "/recruiter/jobs/" + job.id + "/applicants" && received.read === false);
    check("the recruiter's unread count is 1", (await get("/unread-count", R)).data.unreadCount === 1);
    check("the recruiter can mark it read", (await call("PATCH", base + "/" + received.id + "/read", undefined, R)).data.unreadCount === 0);

    const moved = await call("PATCH", "/api/recruiter/applications/" + applicationId + "/status", { status: "INTERVIEW" }, R);
    check("setup: the recruiter invited the candidate to an interview", moved.status === 200, "got " + moved.status);
    const seekerList = await get("?unread=true", U2);
    const statusNote = seekerList.data.notifications.find((item) => item.type === "APPLICATION_STATUS");
    check("the seeker was notified of the interview", Boolean(statusNote) && statusNote.message.includes("interview") && statusNote.link === "/seeker/applications/" + applicationId);
    check("the seeker's unread count includes it (4)", (await get("/unread-count", U2)).data.unreadCount === 4);
  } finally {
    // Notifications are removed together with their users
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