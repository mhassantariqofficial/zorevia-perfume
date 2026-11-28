import api from "./api";

export const fetchStats = async () => (await api.get("/admin/stats")).data;
export const fetchCustomers = async (params) =>
  (await api.get("/admin/customers", { params })).data;