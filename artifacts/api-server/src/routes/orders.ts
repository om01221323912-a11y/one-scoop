import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuth, getSession } from "../middlewares/auth";
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from "../lib/mailer";

const router = Router();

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
        await db.execute(sql`UPDATE coupons SET used_count = used_count + 1 WHERE code = ${couponCode}`);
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

router.get("/orders/track/:id", async (req, res) => {
  try {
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
