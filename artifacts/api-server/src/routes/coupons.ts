import { Router } from "express";
import { db } from "@workspace/db";
import { couponsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

router.post("/coupons/validate", async (req, res) => {
  try {
    const { code, orderTotal } = req.body;
    if (!code) {
      res.status(400).json({ error: "Coupon code required" });
      return;
    }

    const [coupon] = await db.select().from(couponsTable)
      .where(eq(couponsTable.code, code.toUpperCase().trim()))
      .limit(1);

    if (!coupon) {
      res.status(404).json({ error: "Invalid coupon code" });
      return;
    }
    if (!coupon.isActive) {
      res.status(400).json({ error: "This coupon is no longer active" });
      return;
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      res.status(400).json({ error: "This coupon has expired" });
      return;
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      res.status(400).json({ error: "This coupon has reached its usage limit" });
      return;
    }
    const minOrder = Number(coupon.minOrderAmount);
    const discountValue = Number(coupon.discountValue);
    if (orderTotal !== undefined && orderTotal < minOrder) {
      res.status(400).json({ error: `Minimum order of $${minOrder.toFixed(2)} required` });
      return;
    }

    let discountAmount = 0;
    if (coupon.discountType === "percentage") {
      discountAmount = (orderTotal || 0) * (discountValue / 100);
    } else {
      discountAmount = discountValue;
    }

    res.json({
      valid: true,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountAmount: Math.min(discountAmount, orderTotal || discountAmount),
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to validate coupon" });
  }
});

export default router;
