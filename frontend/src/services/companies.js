import api from "./api";

// params: search, page, pageSize. Returns { companies, pagination }
export async function fetchCompanies(params = {}) {
  const response = await api.get("/companies", { params });
  return response.data;
}

// One company by its address (slug), with openJobsCount. Returns the company.
export async function fetchCompany(slug) {
  const response = await api.get("/companies/" + slug);
  return response.data.company;
}