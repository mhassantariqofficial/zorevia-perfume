import mongoose from "mongoose";
import crypto from "crypto";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  DELIVERY_CHARGE,
  FREE_DELIVERY_ABOVE,
  ORDER_STATUSES,
  STATUS_TRANSITIONS,
} from "../utils/orderConfig.js";
import { normalizeCode, assertCouponUsable, calculateDiscount } from "../utils/couponHelpers.js";
import { restoreStock, restoreCoupon, settleStripeOnCancel, cancelUnpaidStripeOrder } from "../utils/orderHelpers.js";
import { createCheckoutSession } from "./paymentController.js";
import { sendOrderConfirmation, sendOrderStatusEmail } from "../utils/emailService.js";

// Error with a status code (works inside transactions too)
const httpError = (message, status = 400) => {
  const error = new Error(message);
  error.statusCode = status;
  return error;
};

const generateOrderNumber = () =>
  `ZRV-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

const calculateDelivery = (itemsTotal) =>
  itemsTotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_CHARGE;

const resolveAddress = (user, body) => {
  let source;

  if (body.addressId) {
    source = user.addresses.id(body.addressId);
    if (!source) throw httpError("Saved address not found", 404);
  } else {
    source = body.shippingAddress;
  }

  if (!source) throw httpError("Delivery address is required");

  const address = {
    fullName: String(source.fullName || "").trim(),
    phone: String(source.phone || "").trim(),
    street: String(source.street || "").trim(),
    city: String(source.city || "").trim(),
    state: String(source.state || "").trim(),
    postalCode: String(source.postalCode || "").trim(),
    country: String(source.country || "Pakistan").trim(),
  };

  for (const field of ["fullName", "phone", "street", "city"]) {
    if (!address[field]) throw httpError(`Address ${field} is required`);
  }

  return address;
};



// @route   POST /api/orders
// @access  Private
// Body: { addressId OR shippingAddress: {...}, paymentMethod: "COD", couponCode (optional) }
export const createOrder = asyncHandler(async (req, res) => {
  const paymentMethod = req.body.paymentMethod || "COD";

  if (!["COD", "Stripe"].includes(paymentMethod)) throw httpError("Invalid payment method");

  const shippingAddress = resolveAddress(req.user, req.body);

  const session = await mongoose.startSession();
  let order;

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user._id }).session(session);
      if (!cart || cart.items.length === 0) throw httpError("Your cart is empty");

      const products = await Product.find({
        _id: { $in: cart.items.map((i) => i.product) },
        isActive: true,
      }).session(session);
      const productMap = new Map(products.map((p) => [p._id.toString(), p]));

      const orderItems = [];

      for (const item of cart.items) {
        const product = productMap.get(item.product.toString());
        const variant = product?.variants.find((v) => v.size === item.size);

        if (!product || !variant) {
          throw httpError("An item in your cart is no longer available");
        }

        // Atomic stock reduction: only succeeds if enough stock is still there
        const result = await Product.updateOne(
          {
            _id: product._id,
            variants: { $elemMatch: { size: item.size, stock: { $gte: item.quantity } } },
          },
          { $inc: { "variants.$.stock": -item.quantity } },
          { session }
        );

        if (result.modifiedCount !== 1) {
          throw httpError(`${product.name} (${item.size}ml) does not have enough stock`);
        }

        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.images[0]?.url || null,
          size: item.size,
          price: variant.price, // price saved at purchase time
          quantity: item.quantity,
        });
      }

      const itemsTotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

      let discountAmount = 0;
      let couponCode = null;

      if (req.body.couponCode) {
        const coupon = await Coupon.findOne({
          code: normalizeCode(req.body.couponCode),
        }).session(session);

        assertCouponUsable(coupon, itemsTotal);

        // Atomic: usedCount increases only if the usage limit is not reached yet
        const claimed = await Coupon.updateOne(
          {
            _id: coupon._id,
            isActive: true,
            expiresAt: { $gt: new Date() },
            $expr: {
              $or: [
                { $eq: [{ $ifNull: ["$usageLimit", null] }, null] },
                { $lt: ["$usedCount", "$usageLimit"] },
              ],
            },
          },
          { $inc: { usedCount: 1 } },
          { session }
        );

        if (claimed.modifiedCount !== 1) throw httpError("This coupon is no longer available");

        discountAmount = calculateDiscount(coupon, itemsTotal);
        couponCode = coupon.code;
      }

      const deliveryCharge = calculateDelivery(itemsTotal);
      const totalAmount = itemsTotal - discountAmount + deliveryCharge;

      const [created] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            user: req.user._id,
            items: orderItems,
            shippingAddress,
            paymentMethod,
            paymentStatus: "Pending",
            orderStatus: "Pending",
            couponCode,
            itemsTotal,
            discountAmount,
            deliveryCharge,
            totalAmount,
          },
        ],
        { session }
      );

      cart.items = [];
      await cart.save({ session });

      order = created;
    });
  } finally {
    await session.endSession();
  }

  if (paymentMethod === "COD") sendOrderConfirmation(order._id);

  if (paymentMethod === "Stripe") {
    try {
      const checkout = await createCheckoutSession(order, req.user);
      await Order.findByIdAndUpdate(order._id, { stripeSessionId: checkout.id });

      const freshOrder = await Order.findById(order._id);
      return res.status(201).json({ success: true, order: freshOrder, checkoutUrl: checkout.url });
    } catch (error) {
      console.error("Stripe checkout error:", error.message);
      // Could not open the payment page, so undo the order (stock and coupon come back)
      await cancelUnpaidStripeOrder(order._id);
      throw httpError("Could not start the card payment, please try again", 502);
    }
  }

  res.status(201).json({ success: true, order });
});

// @route   GET /api/orders/my
// @access  Private
export const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

  const filter = { user: req.user._id };
  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ success: true, orders, page, pages: Math.ceil(total / limit), total });
});

// @route   GET /api/orders/:id
// @access  Private (owner or admin)
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate("user", "name email phone");
  if (!order) throw httpError("Order not found", 404);

  const isOwner = order.user._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") throw httpError("Order not found", 404);

  res.json({ success: true, order });
});

// @route   PUT /api/orders/:id/cancel
// @access  Private (owner, only while Pending)
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const existing = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!existing) throw httpError("Order not found", 404);
  if (existing.orderStatus !== "Pending") {
    throw httpError("Only pending orders can be cancelled");
  }

  const session = await mongoose.startSession();
  let order;

  try {
    await session.withTransaction(async () => {
      // The status check inside the update stops double cancel (and double stock restore)
      const cancelled = await Order.findOneAndUpdate(
        { _id: existing._id, user: req.user._id, orderStatus: "Pending" },
        { $set: { orderStatus: "Cancelled", cancelledAt: new Date() } },
        { new: true, session }
      );

      if (!cancelled) throw httpError("Only pending orders can be cancelled");

      await restoreStock(cancelled.items, session);
      await restoreCoupon(cancelled, session);
      order = cancelled;
    });
  } finally {
    await session.endSession();
  }
  // Paid card order -> refund, unpaid card order -> close the payment page
  order = await settleStripeOnCancel(order._id);
  res.json({ success: true, order });
});

// @route   GET /api/orders
// @access  Admin
// Query: status, page, limit
export const getAllOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);

  const filter = {};
  if (req.query.status) {
    if (!ORDER_STATUSES.includes(req.query.status)) throw httpError("Invalid status filter");
    filter.orderStatus = req.query.status;
  }
  const term = String(req.query.search || "").trim();
  if (term) {
    filter.orderNumber = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  }
  
  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .populate("user", "name email phone")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ success: true, orders, page, pages: Math.ceil(total / limit), total });
});

// @route   PUT /api/orders/:id/status
// @access  Admin
// Body: { status }
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status)) throw httpError("Invalid status");

  const session = await mongoose.startSession();
  let order;

  try {
    await session.withTransaction(async () => {
      const found = await Order.findById(req.params.id).session(session);
      if (!found) throw httpError("Order not found", 404);

      const allowed = STATUS_TRANSITIONS[found.orderStatus];
      if (!allowed.includes(status)) {
        throw httpError(
          `Cannot change status from ${found.orderStatus} to ${status}` +
            (allowed.length ? `. Allowed: ${allowed.join(", ")}` : "")
        );
      }

      if (found.paymentMethod === "Stripe" && found.paymentStatus !== "Paid" && status !== "Cancelled") {
        throw httpError("Cannot move this order forward until the card payment is received");
      }
      if (status === "Cancelled") {
        await restoreStock(found.items, session);
        await restoreCoupon(found, session);
        found.cancelledAt = new Date();
      }

      if (status === "Delivered") {
        found.deliveredAt = new Date();
        // Cash is collected on delivery
        if (found.paymentMethod === "COD") found.paymentStatus = "Paid";
      }

      found.orderStatus = status;
      await found.save({ session });
      order = found;
    });
  } finally {
    await session.endSession();
  }


  if (order.orderStatus === "Cancelled") {
    order = await settleStripeOnCancel(order._id);
  }

  if (["Shipped", "Delivered", "Cancelled"].includes(order.orderStatus)) {
    sendOrderStatusEmail(order._id);
  }

  res.json({ success: true, order });
});