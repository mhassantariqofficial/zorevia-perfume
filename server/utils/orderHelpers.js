import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import stripe from "../config/stripe.js";
import { sendOrderConfirmation } from "./emailService.js";

// Puts stock back for every item in an order
export const restoreStock = async (items, session) => {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.product, "variants.size": item.size },
      { $inc: { "variants.$.stock": item.quantity } },
      { session }
    );
  }
};

// Gives back the coupon use when an order is cancelled
export const restoreCoupon = async (order, session) => {
  if (!order.couponCode) return;
  await Coupon.updateOne(
    { code: order.couponCode, usedCount: { $gt: 0 } },
    { $inc: { usedCount: -1 } },
    { session }
  );
};

const getPaymentIntentId = (checkoutSession) =>
  typeof checkoutSession.payment_intent === "string"
    ? checkoutSession.payment_intent
    : checkoutSession.payment_intent?.id || null;

// Marks an order as paid. Safe to call many times (webhook + confirm endpoint).
export const markOrderPaid = async (checkoutSession) => {
  if (checkoutSession.payment_status !== "paid") return null;

  const orderId = checkoutSession.metadata?.orderId;
  if (!mongoose.isValidObjectId(orderId)) return null;

  const order = await Order.findById(orderId);
  if (!order || order.paymentMethod !== "Stripe") return null;
  if (order.stripeSessionId !== checkoutSession.id) return null; // session must belong to this order
  if (order.paymentStatus === "Paid" || order.paymentStatus === "Refunded") return order;

  const paymentIntentId = getPaymentIntentId(checkoutSession);

  const updated = await Order.findOneAndUpdate(
    {
      _id: orderId,
      paymentStatus: { $in: ["Pending", "Failed"] },
      orderStatus: { $ne: "Cancelled" },
    },
    {
      $set: {
        paymentStatus: "Paid",
        paidAt: new Date(),
        stripePaymentIntentId: paymentIntentId,
      },
    },
    { new: true }
  );
   if (updated) {
    sendOrderConfirmation(updated._id); // card order confirmation goes out once payment is received
    return updated;
  }

  // The order was cancelled but the customer still paid, so refund the money
  const fresh = await Order.findById(orderId);
  if (fresh && fresh.orderStatus === "Cancelled" && fresh.paymentStatus !== "Refunded" && paymentIntentId) {
    await stripe.refunds.create(
      { payment_intent: paymentIntentId },
      { idempotencyKey: `refund-${paymentIntentId}` }
    );
    fresh.paymentStatus = "Refunded";
    fresh.stripePaymentIntentId = paymentIntentId;
    await fresh.save();
  }
  return fresh;
};

// Cancels a Stripe order that was never paid (expired, abandoned, or failed to start)
export const cancelUnpaidStripeOrder = async (orderId) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOneAndUpdate(
        {
          _id: orderId,
          paymentMethod: "Stripe",
          paymentStatus: "Pending",
          orderStatus: "Pending",
        },
        { $set: { orderStatus: "Cancelled", paymentStatus: "Failed", cancelledAt: new Date() } },
        { new: true, session }
      );

      if (!order) return;

      await restoreStock(order.items, session);
      await restoreCoupon(order, session);
    });
  } finally {
    await session.endSession();
  }
};

// Call this AFTER a Stripe order was cancelled:
// paid -> refund, unpaid -> close the payment page. Returns the fresh order.
export const settleStripeOnCancel = async (orderId) => {
  const order = await Order.findById(orderId);
  if (!order || order.paymentMethod !== "Stripe") return order;

  try {
    if (order.paymentStatus === "Paid" && order.stripePaymentIntentId) {
      await stripe.refunds.create(
        { payment_intent: order.stripePaymentIntentId },
        { idempotencyKey: `refund-${order.stripePaymentIntentId}` }
      );
      order.paymentStatus = "Refunded";
      await order.save();
    } else if (order.paymentStatus === "Pending" && order.stripeSessionId) {
      await stripe.checkout.sessions.expire(order.stripeSessionId);
      order.paymentStatus = "Failed";
      await order.save();
    }
  } catch (error) {
    console.error(`Stripe settle error for order ${order.orderNumber}:`, error.message);
  }

  return Order.findById(orderId);
};