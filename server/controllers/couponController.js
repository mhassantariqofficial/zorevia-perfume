import Coupon from "../models/Coupon.js";
import Cart from "../models/Cart.js";
import asyncHandler from "../utils/asyncHandler.js";
import { normalizeCode, assertCouponUsable, calculateDiscount } from "../utils/couponHelpers.js";
import { DELIVERY_CHARGE, FREE_DELIVERY_ABOVE } from "../utils/orderConfig.js";

const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

// "" or null means unlimited
const parseUsageLimit = (value) =>
  value === undefined || value === null || value === "" ? null : Number(value);

// @route   POST /api/coupons/apply
// @access  Private (customer)
// Body: { code }  - previews the discount on the user's current cart
export const applyCoupon = asyncHandler(async (req, res) => {
  const code = normalizeCode(req.body.code);
  if (!code) fail(res, "Coupon code is required");

  const cart = await Cart.findOne({ user: req.user._id }).populate({
    path: "items.product",
    select: "variants isActive",
  });

  let itemsTotal = 0;
  for (const item of cart?.items || []) {
    const product = item.product;
    if (!product || !product.isActive) continue;
    const variant = product.variants.find((v) => v.size === item.size);
    if (!variant) continue;
    itemsTotal += variant.price * item.quantity;
  }

  if (itemsTotal === 0) fail(res, "Your cart is empty");

  const coupon = await Coupon.findOne({ code });
  assertCouponUsable(coupon, itemsTotal);

  const discountAmount = calculateDiscount(coupon, itemsTotal);
  const deliveryCharge = itemsTotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_CHARGE;

  res.json({
    success: true,
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      value: coupon.value,
    },
    itemsTotal,
    discountAmount,
    deliveryCharge,
    totalAmount: itemsTotal - discountAmount + deliveryCharge,
  });
});

// @route   GET /api/coupons
// @access  Admin
export const getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, count: coupons.length, coupons });
});

// @route   POST /api/coupons
// @access  Admin
export const createCoupon = asyncHandler(async (req, res) => {
  const { code, discountType, value, minOrderAmount, expiresAt, usageLimit, isActive } = req.body;

  const coupon = await Coupon.create({
    code: normalizeCode(code),
    discountType,
    value: Number(value),
    minOrderAmount: Number(minOrderAmount) || 0,
    expiresAt,
    usageLimit: parseUsageLimit(usageLimit),
    isActive: isActive === undefined ? true : isActive === true || isActive === "true",
  });

  res.status(201).json({ success: true, coupon });
});

// @route   PUT /api/coupons/:id
// @access  Admin (also used to deactivate: { "isActive": false })
export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) fail(res, "Coupon not found", 404);

  const { code, discountType, value, minOrderAmount, expiresAt, usageLimit, isActive } = req.body;

  if (code !== undefined) coupon.code = normalizeCode(code);
  if (discountType !== undefined) coupon.discountType = discountType;
  if (value !== undefined) coupon.value = Number(value);
  if (minOrderAmount !== undefined) coupon.minOrderAmount = Number(minOrderAmount) || 0;
  if (expiresAt !== undefined) coupon.expiresAt = expiresAt;
  if (usageLimit !== undefined) coupon.usageLimit = parseUsageLimit(usageLimit);
  if (isActive !== undefined) coupon.isActive = isActive === true || isActive === "true";

  await coupon.save();
  res.json({ success: true, coupon });
});

// @route   DELETE /api/coupons/:id
// @access  Admin
export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) fail(res, "Coupon not found", 404);

  // Old orders keep their couponCode and discountAmount, so deleting is safe
  await coupon.deleteOne();
  res.json({ success: true, message: "Coupon deleted" });
});