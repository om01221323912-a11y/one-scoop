import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { generateOTP, sendOTPEmail } from "../lib/mailer";
import { requireAuth, getSession } from "../middlewares/auth";

const router = Router();

router.post("/auth/register", async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: "Email already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    const [user] = await db.insert(usersTable).values({
      email: email.toLowerCase(),
      passwordHash,
      name: name || null,
      otp,
      otpExpires,
      isVerified: false,
      role: "user",
    }).returning();

    try {
      await sendOTPEmail(email, otp, name);
    } catch (emailErr) {
      req.log.error({ emailErr }, "Failed to send OTP email");
    }

    res.status(201).json({ message: "Registered. Check your email for OTP.", userId: user.id });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/auth/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      res.status(400).json({ error: "Email and OTP are required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (user.isVerified) {
      res.status(400).json({ error: "Account already verified" });
      return;
    }
    if (!user.otp || !user.otpExpires || user.otp !== otp || user.otpExpires < new Date()) {
      res.status(400).json({ error: "Invalid or expired OTP" });
      return;
    }

    await db.update(usersTable).set({ isVerified: true, otp: null, otpExpires: null }).where(eq(usersTable.id, user.id));

    const sess = getSession(req);
    sess.userId = user.id;
    sess.role = user.role;
    sess.email = user.email;

    req.session.save((saveErr) => {
      if (saveErr) {
        req.log.error({ saveErr }, "Session save failed on verify");
      }
      res.json({ message: "Account verified", user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    });
    return;
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Verification failed" });
  }
});

router.post("/auth/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (!user || user.isVerified) {
      res.status(400).json({ error: "Cannot resend OTP" });
      return;
    }
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await db.update(usersTable).set({ otp, otpExpires }).where(eq(usersTable.id, user.id));
    try {
      await sendOTPEmail(email, otp, user.name ?? undefined);
    } catch {
      req.log.error("Failed to resend OTP");
    }
    res.json({ message: "OTP resent" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to resend OTP" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    if (!user.isVerified) {
      res.status(403).json({ error: "Please verify your email first", needsVerification: true, email: user.email });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const sess = getSession(req);
    sess.userId = user.id;
    sess.role = user.role;
    sess.email = user.email;

    req.session.save((err) => {
      if (err) {
        req.log.error({ err }, "Session save failed");
        res.status(500).json({ error: "Session error" });
        return;
      }
      res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

router.get("/auth/me", requireAuth, async (req, res) => {
  try {
    const sess = getSession(req);
    const [user] = await db.select({
      id: usersTable.id,
      email: usersTable.email,
      name: usersTable.name,
      role: usersTable.role,
      phone: usersTable.phone,
      createdAt: usersTable.createdAt,
    }).from(usersTable).where(eq(usersTable.id, sess.userId as number)).limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ user });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get user" });
  }
});

export default router;
