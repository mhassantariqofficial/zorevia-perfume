export const formatPrice = (amount) => `Rs. ${Number(amount || 0).toLocaleString("en-US")}`;

export const capitalize = (text = "") => text.charAt(0).toUpperCase() + text.slice(1);

export const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

// Asks Cloudinary for a smaller, optimized version of the image
export const optimizeImage = (url, width = 600) =>
  url && url.includes("/upload/")
    ? url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`)
    : url;

// Default address first
export const sortAddresses = (list) =>
  [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));