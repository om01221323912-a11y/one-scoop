import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { rateLimit } from "express-rate-limit";
import { requireAuth, getSession } from "../middlewares/auth";
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from "../lib/mailer";

const router = Router();

const DANGEROUS_PATTERN = /['";\\<>{}()\|`$]/;
function hasDangerousChars(val: string): boolean {
  return DANGEROUS_PATTERN.test(val);
}

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length < 255;
}

router.post("/orders", async (req, res) => {
  try {
    const {
      customerName, customerEmail, customerPhone,
      shippingAddress, items, subtotal, shipping, tax, total,
      paymentMethod, couponCode, discount,
    } = req.body;

    if (!customerEmail || !items || !total) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    if (typeof customerEmail !== "string" || !validateEmail(customerEmail) || hasDangerousChars(customerEmail)) {
      res.status(400).json({ error: "Invalid email address format" });
      return;
    }

    if (customerName && (typeof customerName !== "string" || hasDangerousChars(customerName) || customerName.length > 100)) {
      res.status(400).json({ error: "Invalid customer name" });
      return;
    }

    if (customerPhone && (typeof customerPhone !== "string" || hasDangerousChars(customerPhone) || customerPhone.length > 30)) {
      res.status(400).json({ error: "Invalid customer phone" });
      return;
    }

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "Invalid or empty order items" });
      return;
    }

    // Validate each item object structure
    for (const item of items) {
      if (!item || typeof item !== "object" || typeof item.name !== "string" || hasDangerousChars(item.name) || isNaN(Number(item.price)) || Number(item.price) <= 0 || isNaN(Number(item.quantity)) || Number(item.quantity) <= 0) {
        res.status(400).json({ error: "Invalid items structure or price/quantity values" });
        return;
      }
    }

    // Validate coupon code if provided
    if (couponCode && (typeof couponCode !== "string" || hasDangerousChars(couponCode) || couponCode.length > 50)) {
      res.status(400).json({ error: "Invalid coupon code format" });
      return;
    }

    // Validate payment method
    if (paymentMethod && paymentMethod !== "card" && paymentMethod !== "cod") {
      res.status(400).json({ error: "Invalid payment method" });
      return;
    }

    // Validate monetary values
    const numSubtotal = Number(subtotal);
    const numShipping = Number(shipping);
    const numTax = Number(tax);
    const numTotal = Number(total);
    const numDiscount = Number(discount || 0);

    if (
      isNaN(numSubtotal) || numSubtotal < 0 ||
      isNaN(numShipping) || numShipping < 0 ||
      isNaN(numTax) || numTax < 0 ||
      isNaN(numTotal) || numTotal < 0 ||
      isNaN(numDiscount) || numDiscount < 0
    ) {
      res.status(400).json({ error: "Invalid monetary values" });
      return;
    }

    const sess = getSession(req);

    const [order] = await db.insert(ordersTable).values({
      userId: (sess.userId as number) ?? null,
      customerName,
      customerEmail,
      customerPhone: customerPhone || null,
      shippingAddress,
      items,
      subtotal,
      shipping,
      tax,
      total,
      status: "pending",
      paymentMethod: paymentMethod || "card",
      couponCode: couponCode || null,
      discount: discount || 0,
    }).returning();

    if (couponCode) {
      try {
        const normalizedCode = couponCode.toUpperCase().trim();
        await db.execute(sql`UPDATE coupons SET used_count = used_count + 1 WHERE code = ${normalizedCode}`);
      } catch {}
    }

    const orderForEmail = {
      id: order.id,
      customerName: order.customerName,
      items: order.items as { name: string; quantity: number; price: number }[],
      subtotal: order.subtotal,
      shipping: order.shipping,
      tax: order.tax,
      discount: order.discount,
      total: order.total,
      paymentMethod: order.paymentMethod,
      shippingAddress: order.shippingAddress as { address?: string; city?: string; country?: string } | null,
    };

    sendOrderConfirmationEmail(order.customerEmail, orderForEmail).catch(() => {});
    sendAdminOrderNotification({
      id: order.id,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      items: orderForEmail.items,
      total: order.total,
      paymentMethod: order.paymentMethod,
    }).catch(() => {});

    res.status(201).json({ order });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to place order" });
  }
});

router.get("/orders/my", requireAuth, async (req, res) => {
  try {
    const sess = getSession(req);
    const orders = await db.select().from(ordersTable).where(eq(ordersTable.userId, sess.userId as number));
    res.json({ orders });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // Max 30 attempts per IP per 15 mins
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many tracking requests. Please try again after 15 minutes." }
});

router.get("/orders/track/:id", trackLimiter, async (req, res) => {
  try {
    const sess = getSession(req);
    // If authenticated, return all orders for the user (ignore numeric id)
    if (sess.userId) {
      const orders = await db.select().from(ordersTable).where(eq(ordersTable.userId, sess.userId as number));
      res.json({ orders });
      return;
    }

    // Fallback: legacy anonymous tracking by id + email
    const id = Number(req.params.id);
    const email = req.query.email as string;
    if (!id || !email) {
      res.status(400).json({ error: "Order ID and email required" });
      return;
    }
    const [order] = await db.select().from(ordersTable)
      .where(eq(ordersTable.id, id))
      .limit(1);
    if (!order || order.customerEmail.toLowerCase() !== email.toLowerCase()) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json({ order });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to track order" });
  }
});

export default router;
