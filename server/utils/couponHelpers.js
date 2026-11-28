const httpError = (message, status = 400) => {
  const error = new Error(message);
  error.statusCode = status;
  return error;
};

export const normalizeCode = (code) => String(code || "").trim().toUpperCase();

// Throws a clear error if the coupon cannot be used for this order total
export const assertCouponUsable = (coupon, itemsTotal) => {
  if (!coupon || !coupon.isActive) throw httpError("Invalid coupon code");
  if (coupon.expiresAt < new Date()) throw httpError("This coupon has expired");
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw httpError("This coupon has reached its usage limit");
  }
  if (itemsTotal < coupon.minOrderAmount) {
    throw httpError(`Minimum order amount for this coupon is Rs. ${coupon.minOrderAmount}`);
  }
};

export const calculateDiscount = (coupon, itemsTotal) => {
  const raw =
    coupon.discountType === "percentage"
      ? Math.round((itemsTotal * coupon.value) / 100)
      : coupon.value;

  // Discount can never be more than the items total
  return Math.min(raw, itemsTotal);
};