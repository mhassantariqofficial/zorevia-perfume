import Order from "../models/Order.js";
import stripe from "../config/stripe.js";
import { markOrderPaid, cancelUnpaidStripeOrder } from "./orderHelpers.js";

const STALE_AFTER_MS = 35 * 60 * 1000; // payment link lives 31 minutes
const RUN_EVERY_MS = 10 * 60 * 1000;

const cleanup = async () => {
  const cutoff = new Date(Date.now() - STALE_AFTER_MS);

  const staleOrders = await Order.find({
    paymentMethod: "Stripe",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    createdAt: { $lt: cutoff },
  }).select("_id stripeSessionId");

  for (const order of staleOrders) {
    try {
      if (order.stripeSessionId) {
        const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
        if (session.payment_status === "paid") {
          await markOrderPaid(session); // webhook was missed, so fix it now
          continue;
        }
      }
      await cancelUnpaidStripeOrder(order._id);
    } catch (error) {
      console.error(`Cleanup error for order ${order._id}:`, error.message);
    }
  }
};

export const startStripeCleanup = () => {
  setInterval(() => cleanup().catch((e) => console.error("Cleanup error:", e.message)), RUN_EVERY_MS);
};