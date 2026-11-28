import api from "./api";

export const fetchProducts = async (params) => (await api.get("/products", { params })).data;
export const fetchFilterOptions = async () => (await api.get("/products/filters")).data;
export const fetchBestSellers = async (limit = 4) =>
  (await api.get("/products/best-sellers", { params: { limit } })).data;
export const fetchProduct = async (slug) => (await api.get(`/products/${slug}`)).data;

// Admin (these send FormData because of image upload)
export const fetchAdminProducts = async () => (await api.get("/products/admin/all")).data;
export const fetchAdminProduct = async (id) => (await api.get(`/products/admin/${id}`)).data;
export const createProduct = async (formData) => (await api.post("/products", formData)).data;
export const updateProduct = async (id, formData) =>
  (await api.put(`/products/${id}`, formData)).data;
export const deleteProduct = async (id) => (await api.delete(`/products/${id}`)).data;