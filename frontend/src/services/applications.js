import api from "./api";

// params: status, search, page, pageSize.
// Returns { applications, counts, pagination }. counts has ALL and one number per status.
export async function fetchMyApplications(params = {}) {
  const response = await api.get("/applications", { params });
  return response.data;
}

// One of my applications
export async function fetchApplication(id) {
  const response = await api.get("/applications/" + id);
  return response.data.application;
}

// My application for one job, or null when I have not applied
export async function fetchApplicationForJob(jobId) {
  const response = await api.get("/applications/by-job/" + jobId);
  return response.data.application;
}

// Sends an application. Returns the new application.
export async function applyToJob(jobId, coverLetter) {
  const response = await api.post("/applications", { jobId, coverLetter });
  return response.data.application;
}

export async function withdrawApplication(id) {
  const response = await api.post("/applications/" + id + "/withdraw");
  return response.data.application;
}