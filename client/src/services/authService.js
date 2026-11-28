import api from "./api";

export const register = async (payload) => (await api.post("/auth/register", payload)).data;
export const login = async (payload) => (await api.post("/auth/login", payload)).data;
export const getMe = async () => (await api.get("/auth/me")).data;
export const updateProfile = async (payload) => (await api.put("/auth/profile", payload)).data;
export const forgotPassword = async (email) =>
  (await api.post("/auth/forgot-password", { email })).data;
export const resetPassword = async (token, password) =>
  (await api.post(`/auth/reset-password/${token}`, { password })).data;
