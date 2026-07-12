import nodemailer from "nodemailer";

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.warn("EMAIL_USER / EMAIL_PASS not set — emails will not be sent.");
}

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || "gmail",
  auth: {
    user: process.env.EMAIL_USER || "",
    pass: process.env.EMAIL_PASS || "",
  },
});

export async function sendOTPEmail(to: string, name: string, otp: string) {
  if (!process.env.EMAIL_USER) {
    console.log(`[DEV] OTP for ${to}: ${otp}`);
    return;
  }
  await transporter.sendMail({
    from: `"Kifayat" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Your Kifayat Verification Code",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:10px;">
        <h2 style="color:#111827;margin-top:0;">Verify your Kifayat account</h2>
        <p style="color:#374151;">Hi <strong>${name}</strong>,</p>
        <p style="color:#374151;">Use the code below to complete your sign-up. It expires in <strong>10 minutes</strong>.</p>
        <div style="background:#f3f4f6;border-radius:8px;padding:28px;text-align:center;margin:24px 0;">
          <span style="font-size:42px;font-weight:bold;letter-spacing:14px;color:#111827;">${otp}</span>
        </div>
        <p style="color:#6b7280;font-size:14px;">If you didn't request this, you can safely ignore this email.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;"/>
        <p style="color:#9ca3af;font-size:12px;margin:0;">Kifayat &mdash; Quality you can afford</p>
      </div>
    `,
  });
}

export async function sendOrderConfirmationEmail(
  to: string,
  name: string,
  order: { _id: unknown; items: Array<{ name: string; price: number; quantity: number }>; totalAmount: number; createdAt: Date },
  shippingDetails: { name: string; phoneNumber: string; phoneNumber2?: string; address: string; courierCity: string; shpType: string; courierCompany: string; shipping: string }
) {
  if (!process.env.EMAIL_USER) return;
  const orderItemsHtml = order.items.map(item => `
    <tr>
      <td style="padding:12px 0;font-size:14px;color:#111827;">${item.name} x ${item.quantity}</td>
      <td style="padding:12px 0;font-size:14px;color:#111827;text-align:right;">PKR ${Number(item.price * item.quantity).toLocaleString("en-PK")}</td>
    </tr>
  `).join("");

  await transporter.sendMail({
    from: `"Kifayat" <${process.env.EMAIL_USER}>`,
    to,
    subject: `Order Confirmation #${String(order._id).slice(-8).toUpperCase()}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:10px;">
        <h2 style="color:#111827;margin-top:0;">Order Placed Successfully!</h2>
        <p>Hi <strong>${name}</strong>, thank you for your order!</p>
        <table style="width:100%;margin-bottom:24px;"><tbody>${orderItemsHtml}</tbody></table>
        <p><strong>Total:</strong> PKR ${Number(order.totalAmount).toLocaleString("en-PK")}</p>
        <p><strong>Shipping to:</strong> ${shippingDetails.name}, ${shippingDetails.address}, ${shippingDetails.courierCity}</p>
        <p><strong>Payment:</strong> ${shippingDetails.shipping === "cod" ? "Cash on Delivery" : "Advance Payment"}</p>
      </div>
    `,
  });
}
