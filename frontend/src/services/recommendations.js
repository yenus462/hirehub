import api from "./api";

// limit is 1 to 20. Returns { personalised, basedOn, hint, recommendations: [{ job, score, reasons, matchedSkills }] }
export async function fetchRecommendations(limit = 10) {
  const response = await api.get("/recommendations", { params: { limit } });
  return response.data;
}