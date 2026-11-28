import mongoose from "mongoose";
import Order from "../models/Order.js";
import stripe from "../config/stripe.js";
import asyncHandler from "../utils/asyncHandler.js";
import { markOrderPaid, cancelUnpaidStripeOrder } from "../utils/orderHelpers.js";

const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

// Creates the Stripe payment page for an order (used by createOrder)
export const createCheckoutSession = async (order, user) => {
  const currency = (process.env.STRIPE_CURRENCY || "pkr").toLowerCase();

  const summary = order.items.map((i) => `${i.name} ${i.size}ml x${i.quantity}`).join(", ");

  return stripe.checkout.sessions.create({
    mode: "payment",
    client_reference_id: order._id.toString(),
    customer_email: user.email,
    metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
    payment_intent_data: {
      metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency,
          unit_amount: Math.round(order.totalAmount * 100), // smallest unit (paisa / cents)
          product_data: {
            name: `Zorevia order ${order.orderNumber}`,
            description: summary.slice(0, 400),
          },
        },
      },
    ],
    success_url: `${process.env.CLIENT_URL}/order-success/${order._id}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.CLIENT_URL}/orders/${order._id}?payment=cancelled`,
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60, // Stripe needs at least 30 minutes
  });
};

// @route   POST /api/payments/checkout/:orderId
// @access  Private
// Gives the payment link again if the customer closed the page before paying
export const payForOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.isValidObjectId(orderId)) fail(res, "Invalid order id");

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) fail(res, "Order not found", 404);

  if (order.paymentMethod !== "Stripe") fail(res, "This order is not a card payment order");
  if (order.paymentStatus === "Paid") fail(res, "This order is already paid");
  if (order.orderStatus !== "Pending" || !order.stripeSessionId) {
    fail(res, "This order can no longer be paid");
  }

  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);

  if (session.payment_status === "paid") {
    await markOrderPaid(session);
    fail(res, "This order is already paid");
  }
  if (session.status !== "open") fail(res, "The payment link has expired, please place the order again");

  res.json({ success: true, checkoutUrl: session.url });
});

// @route   POST /api/payments/confirm
// @access  Private
// Body: { orderId }  - the success page calls this after Stripe redirects back
export const confirmPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!mongoose.isValidObjectId(orderId)) fail(res, "A valid orderId is required");

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) fail(res, "Order not found", 404);

  if (order.paymentMethod !== "Stripe" || !order.stripeSessionId) {
    fail(res, "This order is not a card payment order");
  }

  // We ask Stripe directly, we never trust what the browser says
  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  await markOrderPaid(session);

  const fresh = await Order.findById(order._id);
  res.json({ success: true, paymentStatus: fresh.paymentStatus, order: fresh });
});

// @route   POST /api/payments/webhook
// @access  Stripe only (verified with the signature)
export const stripeWebhook = async (req, res) => {
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body, // raw body (see server.js)
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    return res.status(400).send(`Webhook error: ${error.message}`);
  }

  try {
    if (event.type === "checkout.session.completed") {
      await markOrderPaid(event.data.object);
    }

    if (event.type === "checkout.session.expired") {
      const orderId = event.data.object.metadata?.orderId;
      if (orderId) await cancelUnpaidStripeOrder(orderId);
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Webhook handling error:", error.message);
    res.status(500).json({ received: false }); // Stripe will retry
  }
};