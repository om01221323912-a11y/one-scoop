import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, usersTable, productsTable, siteContentTable, couponsTable, categoriesTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";
import { logger } from "../lib/logger";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();
router.use(requireAdmin);

// Multer Disk Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(process.cwd(), "uploads"));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `img-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mime = allowedTypes.test(file.mimetype);
    if (ext && mime) {
      cb(null, true);
    } else {
      cb(new Error("Only images (jpeg, jpg, png, gif, webp) are allowed"));
    }
  }
});

// Helper: Clean up orphaned local uploaded images
async function cleanupImageIfOrphaned(imageUrl: string | null) {
  if (!imageUrl) return;
  if (!imageUrl.startsWith("/api/uploads/")) return;

  try {
    const filename = imageUrl.replace("/api/uploads/", "");
    const filePath = path.join(process.cwd(), "uploads", filename);

    // Check if any other products reference this image URL
    const referenced = await db.select().from(productsTable).where(eq(productsTable.img, imageUrl));
    if (referenced.length === 0) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info({ filePath }, "Deleted unused uploaded product image file");
      }
    }
  } catch (err) {
    logger.error({ err, imageUrl }, "Failed to clean up orphaned image");
  }
}

router.get("/admin/orders", async (req, res) => {
  try {
    const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
    res.json({ orders });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

const ALLOWED_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];

router.patch("/admin/orders/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    if (!status || !ALLOWED_STATUSES.includes(status)) {
      res.status(400).json({ error: "Invalid order status" });
      return;
    }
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

    if (!key || typeof key !== "string" || /['";\\<>{}()\|`$]/.test(key)) {
      res.status(400).json({ error: "Invalid content key" });
      return;
    }

    if (value && typeof value !== "string") {
      res.status(400).json({ error: "Content value must be a string" });
      return;
    }

    // Clean any potential HTML script tags to prevent XSS
    const sanitizedValue = value ? value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") : "";

    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, key)).limit(1);
    let row;
    if (existing.length > 0) {
      [row] = await db.update(siteContentTable)
        .set({ value: sanitizedValue, type: type || "text", updatedAt: new Date() })
        .where(eq(siteContentTable.key, key))
        .returning();
    } else {
      [row] = await db.insert(siteContentTable).values({ key, value: sanitizedValue, type: type || "text" }).returning();
    }
    res.json({ content: row });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update content" });
  }
});

// Admin: manage offers (stored in site_content under key 'offers' as JSON)
router.get("/admin/offers", async (req, res) => {
  try {
    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, "offers")).limit(1);
    if (existing.length === 0) {
      return res.json({ offers: [], meta: {} });
    }
    const row = existing[0];
    let parsed: any = null;
    try {
      parsed = row.value ? JSON.parse(row.value) : null;
    } catch (e) {
      parsed = null;
    }

    if (!parsed) {
      return res.json({ offers: [], meta: {} });
    }

    // Support both legacy array and new object shape
    if (Array.isArray(parsed)) {
      return res.json({ offers: parsed, meta: {} });
    }

    const offers = parsed.offers || [];
    const meta = parsed.meta || {};
    return res.json({ offers, meta });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Failed to fetch offers" });
  }
});

// Admin: manage shipping settings (stored in site_content under key 'shipping_settings' as JSON)
router.get("/admin/shipping-settings", async (req, res) => {
  try {
    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, "shipping_settings")).limit(1);
    if (existing.length === 0) {
      // return defaults
      const defaults = {
        shippingCost: 50,
        freeShippingEnabled: false,
        freeShippingThreshold: 500,
        deliveryLabel: "2–3 Business Days",
      };
      return res.json({ settings: defaults });
    }
    const row = existing[0];
    let parsed = null;
    try { parsed = row.value ? JSON.parse(row.value) : null; } catch { parsed = null; }
    if (!parsed) {
      return res.json({ settings: { shippingCost: 50, freeShippingEnabled: false, freeShippingThreshold: 500, deliveryLabel: "2–3 Business Days" } });
    }
    return res.json({ settings: parsed });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Failed to fetch shipping settings" });
  }
});

router.put("/admin/shipping-settings", async (req, res) => {
  try {
    const { shippingCost, freeShippingEnabled, freeShippingThreshold, deliveryLabel } = req.body;
    // Basic validation
    const sc = Number(shippingCost || 0);
    const fsEnabled = !!freeShippingEnabled;
    const fst = Number(freeShippingThreshold || 0);
    const dl = typeof deliveryLabel === "string" ? deliveryLabel : "";

    if (isNaN(sc) || sc < 0) {
      res.status(400).json({ error: "Invalid shippingCost" });
      return;
    }
    if (fsEnabled && (isNaN(fst) || fst < 0)) {
      res.status(400).json({ error: "Invalid freeShippingThreshold" });
      return;
    }

    const payload = JSON.stringify({ shippingCost: sc, freeShippingEnabled: fsEnabled, freeShippingThreshold: fst, deliveryLabel: dl });
    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, "shipping_settings")).limit(1);
    let row;
    if (existing.length > 0) {
      [row] = await db.update(siteContentTable).set({ value: payload, type: "json", updatedAt: new Date() }).where(eq(siteContentTable.key, "shipping_settings")).returning();
    } else {
      [row] = await db.insert(siteContentTable).values({ key: "shipping_settings", value: payload, type: "json" }).returning();
    }
    let parsed = null;
    try { parsed = JSON.parse(row.value); } catch { parsed = { shippingCost: sc, freeShippingEnabled: fsEnabled, freeShippingThreshold: fst, deliveryLabel: dl }; }
    res.json({ settings: parsed });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to save shipping settings" });
  }
});

// Accept POST and PATCH as aliases for compatibility
async function saveShippingSettingsHandler(req: any, res: any) {
  try {
    const { shippingCost, freeShippingEnabled, freeShippingThreshold, deliveryLabel } = req.body;
    const sc = Number(shippingCost || 0);
    const fsEnabled = !!freeShippingEnabled;
    const fst = Number(freeShippingThreshold || 0);
    const dl = typeof deliveryLabel === "string" ? deliveryLabel : "";

    if (isNaN(sc) || sc < 0) {
      res.status(400).json({ error: "Invalid shippingCost" });
      return;
    }
    if (fsEnabled && (isNaN(fst) || fst < 0)) {
      res.status(400).json({ error: "Invalid freeShippingThreshold" });
      return;
    }

    const payload = JSON.stringify({ shippingCost: sc, freeShippingEnabled: fsEnabled, freeShippingThreshold: fst, deliveryLabel: dl });
    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, "shipping_settings")).limit(1);
    let row;
    if (existing.length > 0) {
      [row] = await db.update(siteContentTable).set({ value: payload, type: "json", updatedAt: new Date() }).where(eq(siteContentTable.key, "shipping_settings")).returning();
    } else {
      [row] = await db.insert(siteContentTable).values({ key: "shipping_settings", value: payload, type: "json" }).returning();
    }
    let parsed = null;
    try { parsed = JSON.parse(row.value); } catch { parsed = { shippingCost: sc, freeShippingEnabled: fsEnabled, freeShippingThreshold: fst, deliveryLabel: dl }; }
    res.json({ settings: parsed });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to save shipping settings" });
  }
}

router.post("/admin/shipping-settings", saveShippingSettingsHandler as any);
router.patch("/admin/shipping-settings", saveShippingSettingsHandler as any);

router.put("/admin/offers", async (req, res) => {
  try {
    const { offers, meta } = req.body;
    if (!Array.isArray(offers)) {
      res.status(400).json({ error: "Offers must be an array" });
      return;
    }
    const payload = JSON.stringify({ offers, meta: meta || {} });
    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, "offers")).limit(1);
    let row;
    if (existing.length > 0) {
      [row] = await db.update(siteContentTable).set({ value: payload, type: "json", updatedAt: new Date() }).where(eq(siteContentTable.key, "offers")).returning();
    } else {
      [row] = await db.insert(siteContentTable).values({ key: "offers", value: payload, type: "json" }).returning();
    }
    let parsed = null;
    try { parsed = JSON.parse(row.value); } catch { parsed = { offers, meta: meta || {} }; }
    res.json({ offers: parsed.offers || [], meta: parsed.meta || {} });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to save offers" });
  }
});

router.post("/admin/upload", (req, res) => {
  const uploadSingle = upload.single("image");
  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: `Upload error: ${err.message}` });
      return;
    } else if (err) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    const fileUrl = `/api/uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
  });
});

router.post("/admin/categories", async (req, res) => {
  try {
    const { name, label } = req.body;
    if (!name || !label) {
      res.status(400).json({ error: "Name and label are required" });
      return;
    }
    if (typeof name !== "string" || typeof label !== "string") {
      res.status(400).json({ error: "Invalid data types" });
      return;
    }
    const normalizedName = name.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
    if (!normalizedName) {
      res.status(400).json({ error: "Invalid category name. Use alphanumeric characters, hyphens or underscores." });
      return;
    }

    const existing = await db.select().from(categoriesTable).where(eq(categoriesTable.name, normalizedName)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Category name already exists" });
      return;
    }

    const [category] = await db.insert(categoriesTable).values({
      name: normalizedName,
      label: label.trim(),
    }).returning();

    res.status(201).json({ category });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create category" });
  }
});

router.delete("/admin/categories/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid category ID" });
      return;
    }

    const [category] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id)).limit(1);
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const assignedProducts = await db.select().from(productsTable).where(eq(productsTable.category, category.name));
    if (assignedProducts.length > 0) {
      res.status(400).json({
        error: `Cannot delete category "${category.label}" because ${assignedProducts.length} product(s) are still assigned to it.`
      });
      return;
    }

    await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
    res.json({ message: "Category deleted successfully" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete category" });
  }
});

router.get("/admin/categories", async (req, res) => {
  try {
    const categories = await db.select().from(categoriesTable);
    res.json({ categories });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch categories" });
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

const VALID_CATEGORIES = ["protein", "energy", "recovery", "gear", "bundle"];



router.patch("/admin/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, subtitle, price, badge, img, category, description } = req.body;
    const update: Record<string, unknown> = {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim() === "" || /['";\\<>{}()\|`$]/.test(name)) {
        res.status(400).json({ error: "Invalid product name" });
        return;
      }
      update.name = name.trim();
    }

    if (subtitle !== undefined) {
      if (typeof subtitle !== "string" || /['";\\<>{}()\|`$]/.test(subtitle)) {
        res.status(400).json({ error: "Invalid product subtitle" });
        return;
      }
      update.subtitle = subtitle.trim();
    }

    if (price !== undefined) {
      const numPrice = Number(price);
      if (isNaN(numPrice) || numPrice < 0) {
        res.status(400).json({ error: "Price must be a valid positive number" });
        return;
      }
      update.price = numPrice;
    }

    if (badge !== undefined) {
      if (badge !== null && (typeof badge !== "string" || /['";\\<>{}()\|`$]/.test(badge))) {
        res.status(400).json({ error: "Invalid badge content" });
        return;
      }
      update.badge = badge;
    }

    // Keep track of the original product for image cleanup
    const [originalProduct] = await db.select().from(productsTable).where(eq(productsTable.id, id)).limit(1);
    if (!originalProduct) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    if (img !== undefined) {
      if (typeof img !== "string" || (!img.startsWith("http://") && !img.startsWith("https://") && !img.startsWith("/"))) {
        res.status(400).json({ error: "Product image must be a valid URL" });
        return;
      }
      update.img = img;
    }

    if (category !== undefined) {
      const catExists = await db.select().from(categoriesTable).where(eq(categoriesTable.name, category)).limit(1);
      if (catExists.length === 0) {
        res.status(400).json({ error: "Invalid product category" });
        return;
      }
      update.category = category;
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        res.status(400).json({ error: "Invalid product description" });
        return;
      }
      update.description = description.trim();
    }

    const [product] = await db.update(productsTable).set(update).where(eq(productsTable.id, id)).returning();

    // Cleanup old image if replaced and no longer referenced
    if (img !== undefined && originalProduct.img !== img) {
      await cleanupImageIfOrphaned(originalProduct.img);
    }

    res.json({ product });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

router.post("/admin/products", async (req, res) => {
  try {
    const { name, subtitle, price, badge, img, category, description } = req.body;
    if (!name || price === undefined || !img) {
      res.status(400).json({ error: "Name, price, and image are required" });
      return;
    }

    if (typeof name !== "string" || name.trim() === "" || /['";\\<>{}()\|`$]/.test(name)) {
      res.status(400).json({ error: "Invalid product name" });
      return;
    }

    if (subtitle && (typeof subtitle !== "string" || /['";\\<>{}()\|`$]/.test(subtitle))) {
      res.status(400).json({ error: "Invalid product subtitle" });
      return;
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice < 0) {
      res.status(400).json({ error: "Price must be a valid positive number" });
      return;
    }

    if (badge && (typeof badge !== "string" || /['";\\<>{}()\|`$]/.test(badge))) {
      res.status(400).json({ error: "Invalid badge content" });
      return;
    }

    if (typeof img !== "string" || (!img.startsWith("http://") && !img.startsWith("https://") && !img.startsWith("/"))) {
      res.status(400).json({ error: "Product image must be a valid URL" });
      return;
    }

    const prodCategory = category || "protein";
    const catExists = await db.select().from(categoriesTable).where(eq(categoriesTable.name, prodCategory)).limit(1);
    if (catExists.length === 0) {
      res.status(400).json({ error: "Invalid product category" });
      return;
    }

    const [product] = await db.insert(productsTable).values({
      name: name.trim(),
      subtitle: subtitle ? subtitle.trim() : "",
      price: numPrice,
      badge: badge || null,
      img,
      category: prodCategory,
      description: description ? description.trim() : "",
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
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id)).limit(1);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    await db.delete(productsTable).where(eq(productsTable.id, id));

    // Clean up local image if orphaned
    await cleanupImageIfOrphaned(product.img);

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
