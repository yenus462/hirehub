import api from "./api";

// days is 1 to 90. Returns the analytics object from the server:
// { hasCompany, range, jobs, applications, attention, perDay, topJobs }
export async function fetchRecruiterAnalytics(days) {
  const response = await api.get("/recruiter/analytics", { params: { days } });
  return response.data.analytics;
}