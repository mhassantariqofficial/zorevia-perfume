import nodemailer from "nodemailer";

let transporterPromise = null;

// Turns  "Zorevia <me@example.com>"  into  { name: "Zorevia", email: "me@example.com" }
const parseSender = (value = "") => {
  const match = value.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);

  if (match) {
    return { name: match[1].trim() || "Zorevia", email: match[2].trim() };
  }

  // If there is no name, use the whole text as the email
  return { name: "Zorevia", email: value.trim() };
};

// Option 1: send the email with the Brevo API 
const sendWithBrevo = async ({ to, subject, html, text }) => {
  const sender = parseSender(process.env.EMAIL_FROM);

  if (!sender.email) {
    throw new Error("EMAIL_FROM is missing");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(15000), // stop waiting after 15 seconds
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Brevo error ${response.status}: ${details}`);
  }
};

// Option 2: send with SMTP (Gmail) or a free Ethereal test inbox (local only)
const getTransporter = () => {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      // Gmail or any SMTP server
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        const port = Number(process.env.EMAIL_PORT) || 587;

        return nodemailer.createTransport({
          host: process.env.EMAIL_HOST || "smtp.gmail.com",
          port,
          secure: port === 465,
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        });
      }

      // No settings at all: create a fake test inbox (emails are not really delivered)
      const account = await nodemailer.createTestAccount();
      console.log("No email settings found, using the Ethereal test inbox");

      return nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: { user: account.user, pass: account.pass },
      });
    })().catch((error) => {
      transporterPromise = null; // try again next time
      throw error;
    });
  }

  return transporterPromise;
};

// Main function. It never throws, so a failed email can never break signup or an order.
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    // Use Brevo when the API key is set
    if (process.env.BREVO_API_KEY) {
      await sendWithBrevo({ to, subject, html, text });
      return true;
    }

    // On the live site, do not use the fake test inbox
    if (process.env.NODE_ENV === "production" && !process.env.EMAIL_USER) {
      console.warn(`Email skipped, no email provider is set: ${subject}`);
      return false;
    }

    // Local development: SMTP or Ethereal
    const transporter = await getTransporter();

    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Zorevia" <no-reply@zorevia.com>',
      to,
      subject,
      html,
      text,
    });

    // Ethereal gives a link where you can read the test email in the browser
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`Email preview (${subject}): ${previewUrl}`);
    }

    return true;
  } catch (error) {
    console.error(`Email error (${subject}):`, error.message);
    return false;
  }
};

export default sendEmail;