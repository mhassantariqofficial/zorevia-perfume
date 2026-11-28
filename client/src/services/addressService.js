import api from "./api";

export const getAddresses = async () => (await api.get("/addresses")).data;
export const addAddress = async (payload) => (await api.post("/addresses", payload)).data;
export const updateAddress = async (id, payload) =>
  (await api.put(`/addresses/${id}`, payload)).data;
export const setDefaultAddress = async (id) => (await api.put(`/addresses/${id}/default`)).data;
export const deleteAddress = async (id) => (await api.delete(`/addresses/${id}`)).data;