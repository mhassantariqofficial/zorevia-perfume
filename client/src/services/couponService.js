import api from "./api";

export const applyCoupon = async (code) => (await api.post("/coupons/apply", { code })).data;

// Admin
export const fetchCoupons = async () => (await api.get("/coupons")).data;
export const createCoupon = async (payload) => (await api.post("/coupons", payload)).data;
export const updateCoupon = async (id, payload) => (await api.put(`/coupons/${id}`, payload)).data;
export const deleteCoupon = async (id) => (await api.delete(`/coupons/${id}`)).data;