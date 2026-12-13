import api from "./api";

// params: status, search, sort ("newest" or "oldest"), page, pageSize.
// Returns { job, applicants, counts, pagination }
export async function fetchApplicants(jobId, params = {}) {
  const response = await api.get("/recruiter/jobs/" + jobId + "/applicants", { params });
  return response.data;
}

// One application with the full candidate profile
export async function fetchApplicant(id) {
  const response = await api.get("/recruiter/applications/" + id);
  return response.data.application;
}

// status is SHORTLISTED, INTERVIEW, SELECTED, HIRED or REJECTED. Returns the updated application.
export async function moveApplicant(id, status) {
  const response = await api.patch("/recruiter/applications/" + id + "/status", { status });
  return response.data.application;
}

// Saves the recruiter's private note. An empty text clears it. Returns the updated application.
export async function saveApplicantNote(id, note) {
  const response = await api.put("/recruiter/applications/" + id + "/note", { note });
  return response.data.application;
}