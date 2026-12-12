import api from "./api";

// ---------- Recruiter profile and company (the company pages use these in Task 21) ----------

// Returns { id, jobTitle, phone, company } where company is null until one is created
export async function fetchRecruiterProfile() {
  const response = await api.get("/recruiter/profile");
  return response.data.profile;
}

export async function updateRecruiterProfile(data) {
  const response = await api.put("/recruiter/profile", data);
  return response.data.profile;
}

export async function createCompany(data) {
  const response = await api.post("/recruiter/company", data);
  return response.data.company;
}

export async function updateCompany(data) {
  const response = await api.put("/recruiter/company", data);
  return response.data.company;
}

// file is a File chosen in a file input. The server expects the field name "logo".
export async function uploadCompanyLogo(file) {
  const form = new FormData();
  form.append("logo", file);
  const response = await api.post("/recruiter/company/logo", form);
  return response.data.company;
}

export async function removeCompanyLogo() {
  const response = await api.delete("/recruiter/company/logo");
  return response.data.company;
}

// ---------- Jobs of my company ----------

// params: status, search, page, pageSize. Returns { jobs, pagination }
export async function fetchMyJobs(params = {}) {
  const response = await api.get("/recruiter/jobs", { params });
  return response.data;
}

export async function fetchMyJob(id) {
  const response = await api.get("/recruiter/jobs/" + id);
  return response.data.job;
}

export async function createJob(data) {
  const response = await api.post("/recruiter/jobs", data);
  return response.data.job;
}

export async function updateJob(id, data) {
  const response = await api.put("/recruiter/jobs/" + id, data);
  return response.data.job;
}

// action is "publish" or "close"
export async function changeJobStatus(id, action) {
  const response = await api.patch("/recruiter/jobs/" + id + "/status", { action });
  return response.data.job;
}

export async function deleteJob(id) {
  await api.delete("/recruiter/jobs/" + id);
}