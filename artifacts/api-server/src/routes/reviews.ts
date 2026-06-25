import { Router } from "express";
import { db, reviewsTable, insertReviewSchema } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

router.get("/reviews", async (req, res) => {
  try {
    const reviews = await db
      .select()
      .from(reviewsTable)
      .orderBy(desc(reviewsTable.createdAt));
    res.json(reviews);
  } catch {
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
});

router.post("/reviews", async (req, res) => {
  const parsed = insertReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid data", details: parsed.error.issues });
    return;
  }
  try {
    const [review] = await db
      .insert(reviewsTable)
      .values(parsed.data)
      .returning();
    res.status(201).json(review);
  } catch {
    res.status(500).json({ error: "Failed to save review" });
  }
});

export default router;
