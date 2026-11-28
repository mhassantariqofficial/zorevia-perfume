import api from "./api";

export const createOrder = async (payload) => (await api.post("/orders", payload)).data;
export const fetchMyOrders = async (params) => (await api.get("/orders/my", { params })).data;
export const fetchOrder = async (id) => (await api.get(`/orders/${id}`)).data;
export const cancelOrder = async (id) => (await api.put(`/orders/${id}/cancel`)).data;

// Admin
export const fetchAllOrders = async (params) => (await api.get("/orders", { params })).data;
export const updateOrderStatus = async (id, status) =>
  (await api.put(`/orders/${id}/status`, { status })).data;