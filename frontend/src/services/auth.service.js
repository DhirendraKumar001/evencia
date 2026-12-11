import { apiRequest } from "./api";

export const authService = {
  login: (credentials) =>
    apiRequest("/auth/login", { method: "POST", body: credentials }),
  register: (details) =>
    apiRequest("/auth/register", { method: "POST", body: details }),
  me: (token) => apiRequest("/auth/me", { token }),
};
