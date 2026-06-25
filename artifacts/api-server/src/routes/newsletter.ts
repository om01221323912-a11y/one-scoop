import { Router } from "express";
import { db, newsletterTable, insertNewsletterSchema } from "@workspace/db";

const router = Router();

router.post("/newsletter", async (req, res) => {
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
