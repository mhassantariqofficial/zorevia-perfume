import api from "./api";

export const confirmPayment = async (orderId) =>
  (await api.post("/payments/confirm", { orderId })).data;
export const payForOrder = async (orderId) =>
  (await api.post(`/payments/checkout/${orderId}`)).data;