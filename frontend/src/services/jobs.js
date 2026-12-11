import api from "./api";

// params can include: search, categoryId, type, level, workMode (comma lists), location,
// salaryMin, postedWithin, company, sort, page, pageSize. Returns { jobs, pagination }.
export async function fetchJobs(params = {}) {
  const response = await api.get("/jobs", { params });
  return response.data;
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