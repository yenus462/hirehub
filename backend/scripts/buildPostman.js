// Writes docs/postman/HireHub.postman_collection.json. Import that file in Postman.
// Usage (from the backend folder):  npm run docs:postman
// It contains no secrets: the admin password is an empty variable you fill in inside Postman.
const fs = require("fs");
const path = require("path");

const bearer = (variable) => ({ type: "bearer", bearer: [{ key: "token", value: "{{" + variable + "}}", type: "string" }] });

// as = which saved token to send. ok = accepted status codes. save = extra test code that stores a value.
function item(name, method, route, { as, body, ok = [200], save } = {}) {
  const exec = ['pm.test("Status is ' + ok.join(" or ") + '", function () { pm.expect(' + JSON.stringify(ok) + ").to.include(pm.response.code); });"];
  if (save) exec.push(save);

  const request = { method, header: [], url: "{{baseUrl}}/api" + route };
  if (as) request.auth = bearer(as);
  if (body !== undefined) {
    request.header.push({ key: "Content-Type", value: "application/json" });
    request.body = { mode: "raw", raw: typeof body === "string" ? body : JSON.stringify(body, null, 2), options: { raw: { language: "json" } } };
  }
  return { name, request, event: [{ listen: "test", script: { type: "text/javascript", exec } }] };
}

const folder = (name, ...items) => ({ name, item: items });
const saveToken = (variable) => 'pm.collectionVariables.set("' + variable + '", pm.response.json().token);';
const login = (name, email, password, variable) => item(name, "POST", "/auth/login", { body: '{ "email": "' + email + '", "password": "' + password + '" }', save: saveToken(variable) });

const collection = {
  info: {
    name: "HireHub API",
    description: "Run the three login requests first. They save the tokens used by the other folders.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:5000" },
    { key: "seekerToken", value: "" },
    { key: "recruiterToken", value: "" },
    { key: "adminToken", value: "" },
    { key: "adminPassword", value: "", type: "secret" },
    { key: "jobId", value: "1" },
    { key: "myJobId", value: "1" },
    { key: "applicationId", value: "1" },
  ],
  item: [
    folder("1 Health", item("Health", "GET", "/health"), item("Health with database", "GET", "/health/db")),
    folder(
      "2 Login (run first)",
      login("Login as seeker", "seeker@example.com", "Seeker1234", "seekerToken"),
      login("Login as recruiter", "recruiter@example.com", "Recruiter1234", "recruiterToken"),
      login("Login as admin", "admin@hirehub.com", "{{adminPassword}}", "adminToken"),
      item("Who am I (seeker)", "GET", "/auth/me", { as: "seekerToken" })
    ),
    folder(
      "3 Public",
      item("Search jobs", "GET", "/jobs?search=developer&sort=newest", { save: 'const j = pm.response.json().jobs; if (j.length) pm.collectionVariables.set("jobId", j[0].id);' }),
      item("Job details", "GET", "/jobs/{{jobId}}"),
      item("Similar jobs", "GET", "/jobs/{{jobId}}/related"),
      item("Companies", "GET", "/companies"),
      item("Categories", "GET", "/categories"),
      item("Skills", "GET", "/skills?search=react")
    ),
    folder(
      "4 Seeker",
      item("My profile", "GET", "/seeker/profile", { as: "seekerToken" }),
      item("Recommendations", "GET", "/recommendations?limit=5", { as: "seekerToken" }),
      item("Save a job", "PUT", "/saved-jobs/{{jobId}}", { as: "seekerToken", ok: [200, 409] }),
      item("Saved jobs", "GET", "/saved-jobs", { as: "seekerToken" }),
      item("Unsave a job", "DELETE", "/saved-jobs/{{jobId}}", { as: "seekerToken" }),
      item("Apply", "POST", "/applications", {
        as: "seekerToken",
        body: '{ "jobId": {{jobId}}, "coverLetter": "Sent from Postman." }',
        ok: [201, 409],
        save: "const a = pm.response.json().application; if (a) pm.collectionVariables.set(\"applicationId\", a.id);",
      }),
      item("My applications", "GET", "/applications", { as: "seekerToken" }),
      item("My status on a job", "GET", "/applications/by-job/{{jobId}}", { as: "seekerToken" }),
      item("Withdraw", "POST", "/applications/{{applicationId}}/withdraw", { as: "seekerToken", ok: [200, 404, 409] })
    ),
    folder(
      "5 Recruiter",
      item("My profile", "GET", "/recruiter/profile", { as: "recruiterToken" }),
      item("My jobs", "GET", "/recruiter/jobs", { as: "recruiterToken", save: 'const j = pm.response.json().jobs; if (j.length) pm.collectionVariables.set("myJobId", j[0].id);' }),
      item("Applicants of a job", "GET", "/recruiter/jobs/{{myJobId}}/applicants", { as: "recruiterToken" }),
      item("Dashboard numbers", "GET", "/recruiter/analytics?days=30", { as: "recruiterToken" })
    ),
    folder(
      "6 Admin",
      item("Users", "GET", "/admin/users", { as: "adminToken" }),
      item("Companies", "GET", "/admin/companies", { as: "adminToken" }),
      item("Jobs", "GET", "/admin/jobs", { as: "adminToken" }),
      item("Categories", "GET", "/admin/categories", { as: "adminToken" }),
      item("Platform statistics", "GET", "/admin/stats?days=30", { as: "adminToken" })
    ),
    folder(
      "7 Notifications (any role)",
      item("My notifications", "GET", "/notifications", { as: "seekerToken" }),
      item("Unread count", "GET", "/notifications/unread-count", { as: "seekerToken" }),
      item("Mark all as read", "POST", "/notifications/read-all", { as: "seekerToken" })
    ),
  ],
};

const folderPath = path.join(__dirname, "..", "..", "docs", "postman");
fs.mkdirSync(folderPath, { recursive: true });
fs.writeFileSync(path.join(folderPath, "HireHub.postman_collection.json"), JSON.stringify(collection, null, 2));
console.log("Wrote docs/postman/HireHub.postman_collection.json");