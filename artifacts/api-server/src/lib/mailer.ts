import nodemailer from "nodemailer";

export function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOTPEmail(to: string, otp: string, name?: string) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return;
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"ONE SCOOP" <${process.env.GMAIL_USER}>`,
      to,
      subject: "ONE SCOOP — Verify Your Account",
      html: `
        <div style="background:#131313;color:#fff;font-family:Arial,sans-serif;padding:40px;max-width:500px;margin:0 auto;">
          <div style="text-align:center;margin-bottom:32px;">
            <span style="color:#e31837;font-size:28px;font-weight:900;letter-spacing:2px;">ONE SCOOP.</span>
          </div>
          <h2 style="font-size:24px;font-weight:900;text-transform:uppercase;margin-bottom:8px;">VERIFY YOUR ACCOUNT</h2>
          ${name ? `<p style="color:#ad8886;margin-bottom:24px;">Welcome, ${name}!</p>` : ""}
          <p style="color:#9ca3af;margin-bottom:24px;">Your verification code is:</p>
          <div style="background:#1f2020;border:2px solid #e31837;text-align:center;padding:24px;margin-bottom:24px;">
            <span style="font-size:48px;font-weight:900;color:#e31837;letter-spacing:12px;">${otp}</span>
          </div>
          <p style="color:#6b7280;font-size:13px;">This code expires in <strong>10 minutes</strong>.</p>
          <p style="color:#6b7280;font-size:13px;">If you didn't request this, ignore this email.</p>
          <div style="border-top:1px solid #353535;margin-top:32px;padding-top:16px;text-align:center;">
            <span style="color:#353535;font-size:12px;">ONE SCOOP — NO WEAKNESS.</span>
          </div>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send OTP email:", err);
  }
}

export async function sendOrderConfirmationEmail(to: string, order: {
  id: number;
  customerName: string;
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: string;
  shippingAddress: { address?: string; city?: string; country?: string } | null;
}) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return;
  try {
    const transporter = createTransporter();
    const itemsHtml = (order.items as Array<{ name: string; quantity: number; price: number }>).map(item =>
      `<tr>
        <td style="padding:8px 0;color:#e4e2e1;border-bottom:1px solid #353535;">${item.name}</td>
        <td style="padding:8px 0;color:#ad8886;border-bottom:1px solid #353535;text-align:center;">×${item.quantity}</td>
        <td style="padding:8px 0;color:#e31837;border-bottom:1px solid #353535;text-align:right;">$${(item.price * item.quantity).toFixed(2)}</td>
      </tr>`
    ).join("");
    const paymentLabel = order.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment";
    const addr = order.shippingAddress;
    const addrStr = addr ? `${addr.address || ""}, ${addr.city || ""}, ${addr.country || ""}` : "";

    await transporter.sendMail({
      from: `"ONE SCOOP" <${process.env.GMAIL_USER}>`,
      to,
      subject: `ONE SCOOP — Order #${order.id} Confirmed!`,
      html: `
        <div style="background:#131313;color:#fff;font-family:Arial,sans-serif;padding:40px;max-width:600px;margin:0 auto;">
          <div style="text-align:center;margin-bottom:32px;">
            <span style="color:#e31837;font-size:28px;font-weight:900;letter-spacing:2px;">ONE SCOOP.</span>
          </div>
          <div style="background:#e31837;padding:20px;text-align:center;margin-bottom:32px;">
            <h1 style="color:#fff;font-size:28px;font-weight:900;text-transform:uppercase;margin:0;">ORDER CONFIRMED!</h1>
            <p style="color:rgba(255,255,255,0.8);margin:8px 0 0;font-size:14px;">Order #${order.id}</p>
          </div>
          <p style="color:#9ca3af;margin-bottom:24px;">Hi ${order.customerName || "Athlete"}! Your order has been received and is being processed.</p>
          <div style="background:#1f2020;border:1px solid #353535;padding:24px;margin-bottom:24px;">
            <h3 style="color:#ad8886;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 16px;">ORDER ITEMS</h3>
            <table style="width:100%;border-collapse:collapse;">${itemsHtml}</table>
            <div style="margin-top:16px;padding-top:16px;border-top:1px solid #353535;">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span style="color:#ad8886;">Subtotal</span><span style="color:#e4e2e1;">$${order.subtotal.toFixed(2)}</span>
              </div>
              ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span style="color:#22c55e;">Discount</span><span style="color:#22c55e;">-$${order.discount.toFixed(2)}</span>
              </div>` : ""}
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span style="color:#ad8886;">Shipping</span><span style="color:#e4e2e1;">${order.shipping === 0 ? "FREE" : "$" + order.shipping.toFixed(2)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span style="color:#ad8886;">Tax</span><span style="color:#e4e2e1;">$${order.tax.toFixed(2)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid #353535;">
                <span style="color:#fff;font-size:16px;font-weight:900;">TOTAL</span>
                <span style="color:#e31837;font-size:16px;font-weight:900;">$${order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div style="background:#1f2020;border:1px solid #353535;padding:20px;margin-bottom:24px;">
            <h3 style="color:#ad8886;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 8px;">PAYMENT METHOD</h3>
            <p style="color:#e4e2e1;margin:0;">${paymentLabel}</p>
            ${order.paymentMethod === "cod" ? '<p style="color:#f59e0b;font-size:12px;margin:4px 0 0;">Please have cash ready upon delivery.</p>' : ""}
          </div>
          ${addrStr ? `<div style="background:#1f2020;border:1px solid #353535;padding:20px;margin-bottom:24px;">
            <h3 style="color:#ad8886;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 8px;">SHIPPING TO</h3>
            <p style="color:#e4e2e1;margin:0;">${addrStr}</p>
          </div>` : ""}
          <div style="border-top:1px solid #353535;margin-top:32px;padding-top:16px;text-align:center;">
            <span style="color:#353535;font-size:12px;">ONE SCOOP — NO WEAKNESS.</span>
          </div>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send order confirmation email:", err);
  }
}

export async function sendAdminOrderNotification(order: {
  id: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  items: { name: string; quantity: number; price: number }[];
  total: number;
  paymentMethod: string;
}) {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.GMAIL_USER;
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD || !adminEmail) return;
  try {
    const transporter = createTransporter();
    const paymentLabel = order.paymentMethod === "cod" ? "💵 Cash on Delivery" : "💳 Online Payment";
    await transporter.sendMail({
      from: `"ONE SCOOP" <${process.env.GMAIL_USER}>`,
      to: adminEmail,
      subject: `🛒 New Order #${order.id} — $${order.total.toFixed(2)}`,
      html: `
        <div style="background:#131313;color:#fff;font-family:Arial,sans-serif;padding:32px;max-width:500px;margin:0 auto;">
          <span style="color:#e31837;font-size:22px;font-weight:900;">ONE SCOOP — NEW ORDER</span>
          <div style="background:#1f2020;border-left:4px solid #e31837;padding:16px;margin:20px 0;">
            <p style="margin:4px 0;color:#e4e2e1;"><strong>Order #${order.id}</strong></p>
            <p style="margin:4px 0;color:#ad8886;">Customer: ${order.customerName} (${order.customerEmail})</p>
            ${order.customerPhone ? `<p style="margin:4px 0;color:#ad8886;">Phone: ${order.customerPhone}</p>` : ""}
            <p style="margin:4px 0;color:#ad8886;">Payment: ${paymentLabel}</p>
            <p style="margin:8px 0 0;color:#e31837;font-size:18px;font-weight:900;">Total: $${order.total.toFixed(2)}</p>
          </div>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send admin notification:", err);
  }
}
