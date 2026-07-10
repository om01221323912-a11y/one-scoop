import { Router } from "express";
import { db, newsletterTable, insertNewsletterSchema } from "@workspace/db";
import { rateLimit } from "express-rate-limit";

const router = Router();

const newsletterLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // Limit each IP to 5 newsletter signups per hour
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many subscription attempts. Please try again later." }
});

router.post("/newsletter", newsletterLimiter, async (req, res) => {
  const parsed = insertNewsletterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid email" });
    return;
  }
  try {
    await db.insert(newsletterTable).values(parsed.data);
    res.status(201).json({ success: true, message: "Subscribed successfully!" });
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: "Already subscribed!" });
      return;
    }
    res.status(500).json({ error: "Failed to subscribe" });
  }
});

export default router;
