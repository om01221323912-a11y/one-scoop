import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, usersTable, productsTable, siteContentTable, couponsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";

const router = Router();
router.use(requireAdmin);

router.get("/admin/orders", async (req, res) => {
  try {
    const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
    res.json({ orders });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

router.patch("/admin/orders/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    const [order] = await db.update(ordersTable).set({ status }).where(eq(ordersTable.id, id)).returning();
    res.json({ order });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update order" });
  }
});

router.delete("/admin/orders/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(ordersTable).where(eq(ordersTable.id, id));
    res.json({ message: "Order deleted" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete order" });
  }
});

router.get("/admin/users", async (req, res) => {
  try {
    const users = await db.select({
      id: usersTable.id,
      email: usersTable.email,
      name: usersTable.name,
      role: usersTable.role,
      isVerified: usersTable.isVerified,
      phone: usersTable.phone,
      createdAt: usersTable.createdAt,
    }).from(usersTable).orderBy(desc(usersTable.createdAt));
    res.json({ users });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.delete("/admin/users/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(usersTable).where(eq(usersTable.id, id));
    res.json({ message: "User deleted" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

router.get("/admin/site-content", async (req, res) => {
  try {
    const content = await db.select().from(siteContentTable);
    res.json({ content });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch content" });
  }
});

router.put("/admin/site-content/:key", async (req, res) => {
  try {
    const { key } = req.params;
    const { value, type } = req.body;
    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, key)).limit(1);
    let row;
    if (existing.length > 0) {
      [row] = await db.update(siteContentTable)
        .set({ value, type: type || "text", updatedAt: new Date() })
        .where(eq(siteContentTable.key, key))
        .returning();
    } else {
      [row] = await db.insert(siteContentTable).values({ key, value, type: type || "text" }).returning();
    }
    res.json({ content: row });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update content" });
  }
});

router.get("/admin/products", async (req, res) => {
  try {
    const products = await db.select().from(productsTable);
    res.json({ products });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.patch("/admin/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, subtitle, price, badge, img, category } = req.body;
    const update: Record<string, unknown> = {};
    if (name !== undefined) update.name = name;
    if (subtitle !== undefined) update.subtitle = subtitle;
    if (price !== undefined) update.price = Number(price);
    if (badge !== undefined) update.badge = badge;
    if (img !== undefined) update.img = img;
    if (category !== undefined) update.category = category;
    const [product] = await db.update(productsTable).set(update).where(eq(productsTable.id, id)).returning();
    res.json({ product });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

router.post("/admin/products", async (req, res) => {
  try {
    const { name, subtitle, price, badge, img, category } = req.body;
    if (!name || !price || !img) {
      res.status(400).json({ error: "Name, price, and image are required" });
      return;
    }
    const [product] = await db.insert(productsTable).values({
      name,
      subtitle: subtitle || "",
      price: Number(price),
      badge: badge || null,
      img,
      category: category || "protein",
    }).returning();
    res.status(201).json({ product });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create product" });
  }
});

router.delete("/admin/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.json({ message: "Product deleted" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

router.get("/admin/coupons", async (req, res) => {
  try {
    const coupons = await db.select().from(couponsTable).orderBy(desc(couponsTable.createdAt));
    res.json({ coupons });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch coupons" });
  }
});

router.post("/admin/coupons", async (req, res) => {
  try {
    const { code, discountType, discountValue, minOrderAmount, usageLimit, expiresAt } = req.body;
    if (!code || !discountValue) {
      res.status(400).json({ error: "Code and discount value required" });
      return;
    }
    const [coupon] = await db.insert(couponsTable).values({
      code: code.toUpperCase().trim(),
      discountType: discountType || "percentage",
      discountValue: Number(discountValue),
      minOrderAmount: Number(minOrderAmount) || 0,
      usageLimit: usageLimit ? Number(usageLimit) : null,
      isActive: true,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    }).returning();
    res.status(201).json({ coupon });
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: "Coupon code already exists" });
      return;
    }
    req.log.error(err);
    res.status(500).json({ error: "Failed to create coupon" });
  }
});

router.patch("/admin/coupons/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { isActive, usageLimit, expiresAt } = req.body;
    const update: Record<string, unknown> = {};
    if (isActive !== undefined) update.isActive = isActive;
    if (usageLimit !== undefined) update.usageLimit = usageLimit ? Number(usageLimit) : null;
    if (expiresAt !== undefined) update.expiresAt = expiresAt ? new Date(expiresAt) : null;
    const [coupon] = await db.update(couponsTable).set(update).where(eq(couponsTable.id, id)).returning();
    res.json({ coupon });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update coupon" });
  }
});

router.delete("/admin/coupons/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(couponsTable).where(eq(couponsTable.id, id));
    res.json({ message: "Coupon deleted" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete coupon" });
  }
});

export default router;
