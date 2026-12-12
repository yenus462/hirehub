import api from "./api";

// params can include: search, categoryId, type, level, workMode (comma lists), location,
// salaryMin, postedWithin, company, sort, page, pageSize. Returns { jobs, pagination }.
export async function fetchJobs(params = {}) {
  const response = await api.get("/jobs", { params });
  return response.data;
}

// One job with its full details. Returns the job.
export async function fetchJob(id) {
  const response = await api.get("/jobs/" + id);
  return response.data.job;
}

// Up to 4 similar jobs. Returns a list of jobs.
export async function fetchRelatedJobs(id) {
  const response = await api.get("/jobs/" + id + "/related");
  return response.data.jobs;
}

// Returns [{ id, name, slug }, ...]
export async function fetchCategories() {
  const response = await api.get("/categories");
  return response.data.categories;
}

export async function saveJob(jobId) {
  await api.put("/saved-jobs/" + jobId);
}

export async function unsaveJob(jobId) {
  await api.delete("/saved-jobs/" + jobId);
}

// The logged-in seeker's saved jobs. Params: page, pageSize.
// Returns { savedJobs: [{ savedAt, job }], pagination }
export async function fetchSavedJobs(params = {}) {
  const response = await api.get("/saved-jobs", { params });
  return response.data;
}