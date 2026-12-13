import api from "./api";

// ---------- Profile ----------

// Returns the full profile: basics, user, education, experiences, skills, completeness
export async function fetchSeekerProfile() {
  const response = await api.get("/seeker/profile");
  return response.data.profile;
}

export async function updateSeekerProfile(data) {
  const response = await api.put("/seeker/profile", data);
  return response.data.profile;
}

// ---------- Education ----------

export async function addEducation(data) {
  const response = await api.post("/seeker/education", data);
  return response.data.education;
}

export async function updateEducation(id, data) {
  const response = await api.put("/seeker/education/" + id, data);
  return response.data.education;
}

export async function deleteEducation(id) {
  await api.delete("/seeker/education/" + id);
}

// ---------- Work experience ----------

export async function addExperience(data) {
  const response = await api.post("/seeker/experience", data);
  return response.data.experience;
}

export async function updateExperience(id, data) {
  const response = await api.put("/seeker/experience/" + id, data);
  return response.data.experience;
}

export async function deleteExperience(id) {
  await api.delete("/seeker/experience/" + id);
}

// ---------- Skills ----------

// Replaces the whole list with the given names. Returns the saved list [{ id, name }, ...]
export async function saveSkills(skills) {
  const response = await api.put("/seeker/skills", { skills });
  return response.data.skills;
}

// ---------- Files (each returns the updated profile) ----------

// file is a File chosen in a file input. The server expects the field name "photo".
export async function uploadPhoto(file) {
  const form = new FormData();
  form.append("photo", file);
  const response = await api.post("/seeker/photo", form);
  return response.data.profile;
}

export async function removePhoto() {
  const response = await api.delete("/seeker/photo");
  return response.data.profile;
}

// The server expects the field name "cv" and a PDF
export async function uploadCv(file) {
  const form = new FormData();
  form.append("cv", file);
  const response = await api.post("/seeker/cv", form);
  return response.data.profile;
}

export async function removeCv() {
  const response = await api.delete("/seeker/cv");
  return response.data.profile;
}