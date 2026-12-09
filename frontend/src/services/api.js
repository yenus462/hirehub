import axios from "axios";
import { getToken } from "../utils/tokenStorage";

// The API address comes from the environment, never hardcoded in components
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// The auth context registers a function here that ends the session
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

// Before every request: attach the token if we have one
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

// After every response: if the server says "not logged in", end the session.
// Login and register are excluded, because a wrong password also returns 401.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response && error.response.status;
    const url = (error.config && error.config.url) || "";
    const isAuthForm = url.startsWith("/auth/login") || url.startsWith("/auth/register");

    if (status === 401 && !isAuthForm && unauthorizedHandler) unauthorizedHandler();
    return Promise.reject(error);
  }
);

export default api;