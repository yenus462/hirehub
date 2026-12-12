import api from "./api";

// Skills whose name contains the search text (at most 50). Returns [{ id, name }, ...]
export async function fetchSkills(search = "") {
  const response = await api.get("/skills", { params: search ? { search } : {} });
  return response.data.skills;
}