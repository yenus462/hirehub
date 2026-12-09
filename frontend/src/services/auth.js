import api from "./api";

// Each function returns what the backend sent: { user, token } or { user }

export async function loginRequest(email, password) {
  const response = await api.post("/auth/login", { email, password });
  return response.data;
}

// data: { name, email, password, role }  where role is "SEEKER" or "RECRUITER"
export async function registerRequest(data) {
  const response = await api.post("/auth/register", data);
  return response.data;
}

export async function meRequest() {
  const response = await api.get("/auth/me");
  return response.data;
}