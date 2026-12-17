import api from "./api";

// ---------- Statistics ----------
// days is 1 to 90. Returns the stats object from the server.
export async function fetchAdminStats(days) {
  const response = await api.get("/admin/stats", { params: { days } });
  return response.data.stats;
}

// ---------- Users ----------
// params: role, status, search, sort, page, pageSize. Returns { users, counts, pagination }
export async function fetchAdminUsers(params = {}) {
  const response = await api.get("/admin/users", { params });
  return response.data;
}

// status is "ACTIVE" or "SUSPENDED"
export async function setAdminUserStatus(id, status) {
  const response = await api.patch("/admin/users/" + id + "/status", { status });
  return response.data.user;
}

// ---------- Companies ----------
// params: search, sort, page, pageSize. Returns { companies, pagination }
export async function fetchAdminCompanies(params = {}) {
  const response = await api.get("/admin/companies", { params });
  return response.data;
}

// Returns { removed, company }
export async function removeAdminCompanyLogo(id) {
  const response = await api.delete("/admin/companies/" + id + "/logo");
  return response.data;
}

// ---------- Jobs ----------
// params: status, search, companyId, categoryId, sort, page, pageSize. Returns { jobs, counts, pagination }
export async function fetchAdminJobs(params = {}) {
  const response = await api.get("/admin/jobs", { params });
  return response.data;
}

// The reason (5 to 500 characters) is written into the notification the recruiters receive
export async function removeAdminJob(id, reason) {
  const response = await api.post("/admin/jobs/" + id + "/remove", { reason });
  return response.data.job;
}

export async function restoreAdminJob(id) {
  const response = await api.post("/admin/jobs/" + id + "/restore");
  return response.data.job;
}

// ---------- Categories ----------
// Returns [{ id, name, slug, jobCount }, ...]
export async function fetchAdminCategories() {
  const response = await api.get("/admin/categories");
  return response.data.categories;
}

export async function createAdminCategory(name) {
  const response = await api.post("/admin/categories", { name });
  return response.data.category;
}

export async function renameAdminCategory(id, name) {
  const response = await api.put("/admin/categories/" + id, { name });
  return response.data.category;
}

export async function deleteAdminCategory(id) {
  await api.delete("/admin/categories/" + id);
}