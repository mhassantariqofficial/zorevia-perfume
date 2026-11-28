const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const money = (n) => `Rs. ${Number(n).toLocaleString("en-US")}`;

const GOLD = "#c9a24b";

const button = (label, url) =>
  `<a href="${esc(url)}" style="display:inline-block;background:${GOLD};color:#111111;text-decoration:none;font-weight:bold;padding:12px 28px;border-radius:4px;margin-top:8px;">${esc(label)}</a>`;

const layout = (heading, content) => `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#0e0e0e;font-family:Arial,Helvetica,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0e0e0e;padding:24px 12px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
            <tr>
              <td align="center" style="padding:24px 0;">
                <div style="font-family:Georgia,serif;font-size:30px;letter-spacing:8px;color:${GOLD};">ZOREVIA</div>
                <div style="font-size:11px;letter-spacing:3px;color:#9a9a9a;margin-top:6px;">THE ESSENCE OF ELEGANCE</div>
              </td>
            </tr>
            <tr>
              <td style="background:#1a1a1a;border:1px solid #2c2c2c;border-radius:6px;padding:32px;color:#e6e6e6;font-size:15px;line-height:1.6;">
                <h2 style="font-family:Georgia,serif;color:${GOLD};margin:0 0 16px 0;font-weight:normal;">${esc(heading)}</h2>
                ${content}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px;color:#777777;font-size:12px;">
                &copy; ${new Date().getFullYear()} Zorevia Perfume. All rights reserved.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

export const welcomeEmail = (user) => ({
  subject: "Welcome to Zorevia",
  text: `Welcome to Zorevia, ${user.name}! Explore our collection: ${process.env.CLIENT_URL}/shop`,
  html: layout(
    `Welcome, ${user.name}`,
    `<p>Your Zorevia account is ready. Discover our collection of premium men's fragrances and find your signature scent.</p>
     ${button("Shop now", `${process.env.CLIENT_URL}/shop`)}`
  ),
});

export const resetPasswordEmail = (user, resetUrl) => ({
  subject: "Reset your Zorevia password",
  text: `Reset your password using this link (valid for 15 minutes): ${resetUrl}`,
  html: layout(
    "Reset your password",
    `<p>Hi ${esc(user.name)}, we received a request to reset your password. This link is valid for <strong>15 minutes</strong>.</p>
     ${button("Reset password", resetUrl)}
     <p style="color:#9a9a9a;font-size:13px;margin-top:24px;">If you did not request this, you can safely ignore this email.</p>`
  ),
});

const orderTable = (order) => {
  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #2c2c2c;">${esc(i.name)} (${i.size}ml) x ${i.quantity}</td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #2c2c2c;">${money(i.price * i.quantity)}</td>
      </tr>`
    )
    .join("");

  const line = (label, value) =>
    `<tr><td style="padding:4px 0;color:#9a9a9a;">${label}</td><td align="right" style="padding:4px 0;">${value}</td></tr>`;

  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px;">
    ${rows}
    ${line("Items total", money(order.itemsTotal))}
    ${order.discountAmount > 0 ? line(`Discount (${esc(order.couponCode)})`, `- ${money(order.discountAmount)}`) : ""}
    ${line("Delivery", order.deliveryCharge === 0 ? "Free" : money(order.deliveryCharge))}
    <tr><td style="padding:10px 0;color:${GOLD};font-weight:bold;">Total</td><td align="right" style="padding:10px 0;color:${GOLD};font-weight:bold;">${money(order.totalAmount)}</td></tr>
  </table>`;
};

export const orderConfirmationEmail = (order) => {
  const a = order.shippingAddress;
  const paymentLine =
    order.paymentMethod === "COD"
      ? "Cash on Delivery (pay when your order arrives)"
      : "Card payment (paid)";

  return {
    subject: `Order confirmed: ${order.orderNumber}`,
    text: `Thank you for your order ${order.orderNumber}. Total: ${money(order.totalAmount)}.`,
    html: layout(
      "Thank you for your order",
      `<p>Hi ${esc(order.user.name)}, we have received your order <strong>${esc(order.orderNumber)}</strong>.</p>
       ${orderTable(order)}
       <p style="margin:0;"><strong>Payment:</strong> ${paymentLine}</p>
       <p style="margin:12px 0 0 0;"><strong>Delivering to:</strong><br/>
         ${esc(a.fullName)}, ${esc(a.phone)}<br/>
         ${esc(a.street)}, ${esc(a.city)} ${esc(a.postalCode)}</p>
       ${button("View order", `${process.env.CLIENT_URL}/orders/${order._id}`)}`
    ),
  };
};

const STATUS_COPY = {
  Shipped: {
    subject: "is on its way",
    heading: "Your order has shipped",
    message: "Good news! Your order has been shipped and is on its way to you.",
  },
  Delivered: {
    subject: "has been delivered",
    heading: "Your order was delivered",
    message: "Your order has been delivered. We hope you love it! You can now leave a review for the perfumes you bought.",
  },
  Cancelled: {
    subject: "has been cancelled",
    heading: "Your order was cancelled",
    message:
      "Your order has been cancelled. If you paid by card, the refund goes back to your original payment method.",
  },
};

export const orderStatusEmail = (order) => {
  const copy = STATUS_COPY[order.orderStatus];
  if (!copy) return null;

  return {
    subject: `Order ${order.orderNumber} ${copy.subject}`,
    text: `${copy.heading}. Order ${order.orderNumber}.`,
    html: layout(
      copy.heading,
      `<p>Hi ${esc(order.user.name)},</p>
       <p>${copy.message}</p>
       <p style="color:#9a9a9a;">Order number: <strong style="color:#e6e6e6;">${esc(order.orderNumber)}</strong></p>
       ${button("View order", `${process.env.CLIENT_URL}/orders/${order._id}`)}`
    ),
  };
};