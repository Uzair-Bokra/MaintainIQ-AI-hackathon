import axios from "axios";

// In production, set VITE_API_URL in Vercel to your deployed backend URL,
// e.g. https://maintainiq-backend.vercel.app
const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : "http://localhost:5000/api";

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("miq_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("miq_token");
      localStorage.removeItem("miq_user");
    }
    return Promise.reject(err);
  }
);

export default api;
