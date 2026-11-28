import api from "./api";

export const fetchReviews = async (slug, params) =>
  (await api.get(`/products/${slug}/reviews`, { params })).data;
export const createReview = async (slug, payload) =>
  (await api.post(`/products/${slug}/reviews`, payload)).data;
export const deleteReview = async (id) => (await api.delete(`/reviews/${id}`)).data;