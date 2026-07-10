import "dotenv/config";
import app from "./app";
import { logger } from "./lib/logger";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function ensureSessionTable() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "user_sessions" (
      "sid" varchar NOT NULL COLLATE "default",
      "sess" json NOT NULL,
      "expire" timestamp(6) NOT NULL,
      CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE
    ) WITH (OIDS=FALSE)
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "user_sessions" ("expire")
  `);
}

async function seedAdmin() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (process.env.NODE_ENV === "production" && (!adminEmail || !adminPassword)) {
      logger.error("CRITICAL SECURITY WARNING: ADMIN_EMAIL and ADMIN_PASSWORD are not set in production. Admin account seed will not execute.");
      return;
    }

    const email = adminEmail || "admin@onescoop.com";
    const password = adminPassword || "Admin@OneScoop2024";

    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    const passwordHash = await bcrypt.hash(password, 12);
    if (existing.length === 0) {
      await db.insert(usersTable).values({
        email,
        passwordHash,
        name: "Admin",
        role: "admin",
        isVerified: true,
      });
      logger.info({ adminEmail: email }, "Admin account created");
    } else {
      await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.email, email));
      logger.info({ adminEmail: email }, "Admin password updated during seed");
    }
  } catch (err) {
    logger.error({ err }, "Failed to seed admin account");
  }
}

async function bootstrap() {
  await ensureSessionTable();
  await seedAdmin();

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }
    logger.info({ port }, "Server listening");
  });
}

bootstrap().catch((err) => {
  logger.error({ err }, "Bootstrap failed");
  process.exit(1);
});
