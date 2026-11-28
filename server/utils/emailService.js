import Order from "../models/Order.js";
import sendEmail from "./sendEmail.js";
import {
  welcomeEmail,
  resetPasswordEmail,
  orderConfirmationEmail,
  orderStatusEmail,
} from "./emailTemplates.js";

// All functions here catch their own errors, so they are safe to call without await

export const sendWelcomeEmail = async (user) => {
  try {
    await sendEmail({ to: user.email, ...welcomeEmail(user) });
  } catch (error) {
    console.error("Welcome email error:", error.message);
  }
};

export const sendPasswordResetEmail = async (user, resetUrl) => {
  try {
    await sendEmail({ to: user.email, ...resetPasswordEmail(user, resetUrl) });
  } catch (error) {
    console.error("Reset email error:", error.message);
  }
};

const loadOrder = (orderId) => Order.findById(orderId).populate("user", "name email");

export const sendOrderConfirmation = async (orderId) => {
  try {
    const order = await loadOrder(orderId);
    if (!order?.user?.email) return;
    await sendEmail({ to: order.user.email, ...orderConfirmationEmail(order) });
  } catch (error) {
    console.error("Order confirmation email error:", error.message);
  }
};

export const sendOrderStatusEmail = async (orderId) => {
  try {
    const order = await loadOrder(orderId);
    if (!order?.user?.email) return;

    const email = orderStatusEmail(order);
    if (!email) return;

    await sendEmail({ to: order.user.email, ...email });
  } catch (error) {
    console.error("Order status email error:", error.message);
  }
};