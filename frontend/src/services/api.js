import axios from "axios";

// The API address comes from the environment, never hardcoded in components.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

export default api;