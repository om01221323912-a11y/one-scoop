import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { sql } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { rateLimit } from "express-rate-limit";
import { generateOTP, sendOTPEmail } from "../lib/mailer";
import { requireAuth, getSession } from "../middlewares/auth";

const router = Router();

// Strict rate limiter for auth requests
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit each IP to 15 auth-related requests per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication requests. Please try again after 15 minutes." },
});

// In-memory store for OTP brute-force tracking
const failedOtpAttempts = new Map<string, { count: number; lockUntil: number }>();

// ── Input sanitization ──
const DANGEROUS_PATTERN = /['";\\<>{}()\|`$]/;
function sanitizeString(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.trim();
}
function hasDangerousChars(val: string): boolean {
  return DANGEROUS_PATTERN.test(val);
}

// ── Password strength ──
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_RULES = [
  { test: (p: string) => p.length >= PASSWORD_MIN_LENGTH, msg: "Password must be at least 8 characters" },
  { test: (p: string) => /[A-Z]/.test(p), msg: "Password must contain at least one uppercase letter" },
  { test: (p: string) => /[a-z]/.test(p), msg: "Password must contain at least one lowercase letter" },
  { test: (p: string) => /[0-9]/.test(p), msg: "Password must contain at least one number" },
  { test: (p: string) => /[!@#%^&*_+=~?/-]/.test(p), msg: "Password must contain at least one special character (!@#%^&*_+=~?/-)" },
];
function validatePassword(password: string): string | null {
  // Block dangerous characters that could be used for injection
  if (/['";\\<>{}()\|`$]/.test(password)) {
    return "Password contains forbidden characters: ' \" ; \\ < > { } ( ) | \` $";
  }
  for (const rule of PASSWORD_RULES) {
    if (!rule.test(password)) return rule.msg;
  }
  return null;
}

router.post("/auth/register", authLimiter, async (req, res) => {
  try {
    const email = sanitizeString(req.body.email);
    const password = sanitizeString(req.body.password);
    const name = sanitizeString(req.body.name);
    const phone = sanitizeString(req.body.phone);

    console.log("Registration request received");
    console.log("User email:", req.body.email);

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    // Sanitize name & phone — block injection characters
    if (name && hasDangerousChars(name)) {
      res.status(400).json({ error: "Name contains forbidden characters" });
      return;
    }
    if (phone && hasDangerousChars(phone)) {
      res.status(400).json({ error: "Phone contains forbidden characters" });
      return;
    }
    if (hasDangerousChars(email)) {
      res.status(400).json({ error: "Email contains forbidden characters" });
      return;
    }

    // Validate password strength
    const pwError = validatePassword(password);
    if (pwError) {
      res.status(400).json({ error: pwError });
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
      phone: phone || null,
      otp,
      otpExpires,
      isVerified: false,
      role: "user",
    }).returning();

    console.log("User created successfully");
    console.log("OTP generated:", otp);

    // Log OTP to console for easy local development testing (only in non-production)
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n🔑 [OTP Code for ${email}]: ${otp}\n`);
      req.log.info({ email, otp }, "Generated OTP code");
    } else {
      req.log.info({ email }, "Generated OTP code");
    }

    try {
      console.log("Calling sendOTPEmail()");
      await sendOTPEmail(email, otp, name);
    } catch (emailErr) {
      console.log("Failed to send OTP email:", emailErr);
      req.log.error({ emailErr }, "Failed to send OTP email");
      res.status(502).json({ error: "Failed to send OTP email. Please verify your email address or try again later." });
      return;
    }

    // Associate any previous guest orders placed with this email to the new user account
    try {
      const emailLower = email.toLowerCase().trim();
      await db.execute(sql`UPDATE orders SET user_id = ${user.id} WHERE LOWER(customer_email) = ${emailLower} AND user_id IS NULL`);
    } catch (assocErr) {
      req.log.error({ assocErr }, "Failed to associate past guest orders to new user");
    }

    console.log("Registration completed");
    res.status(201).json({ message: "Registered. Check your email for OTP.", userId: user.id });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/auth/verify-otp", authLimiter, async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      res.status(400).json({ error: "Email and OTP are required" });
      return;
    }

    const emailLower = email.toLowerCase().trim();
    const attempts = failedOtpAttempts.get(emailLower) || { count: 0, lockUntil: 0 };

    if (attempts.lockUntil > Date.now()) {
      res.status(429).json({ error: "Too many failed attempts. Account OTP verification locked for 15 minutes." });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, emailLower)).limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (user.isVerified) {
      res.status(400).json({ error: "Account already verified" });
      return;
    }
    if (!user.otp || !user.otpExpires || user.otp !== otp || user.otpExpires < new Date()) {
      const newAttemptsCount = attempts.count + 1;
      let lockUntil = 0;
      if (newAttemptsCount >= 5) {
        lockUntil = Date.now() + 15 * 60 * 1000; // lock for 15 mins
      }
      failedOtpAttempts.set(emailLower, { count: newAttemptsCount, lockUntil });

      res.status(400).json({
        error: newAttemptsCount >= 5
          ? "Too many failed attempts. Account OTP verification locked for 15 minutes."
          : `Invalid or expired OTP. ${5 - newAttemptsCount} attempts remaining.`
      });
      return;
    }

    // Success: Clear failed OTP tracking
    failedOtpAttempts.delete(emailLower);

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

router.post("/auth/resend-otp", authLimiter, async (req, res) => {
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

    // Log OTP to console for easy local development testing (only in non-production)
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n🔄 [Resent OTP Code for ${email}]: ${otp}\n`);
      req.log.info({ email, otp }, "Resent OTP code");
    } else {
      req.log.info({ email }, "Resent OTP code");
    }

    try {
      await sendOTPEmail(email, otp, user.name ?? undefined);
    } catch (emailErr) {
      req.log.error({ emailErr }, "Failed to resend OTP");
      res.status(502).json({ error: "Failed to resend OTP email. Please try again later." });
      return;
    }
    res.json({ message: "OTP resent" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to resend OTP" });
  }
});

router.post("/auth/login", authLimiter, async (req, res) => {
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

router.post("/auth/change-password", requireAuth, async (req, res) => {
  try {
    const sess = getSession(req);
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: "Current password and new password are required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, sess.userId as number)).limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid current password" });
      return;
    }

    const pwError = validatePassword(newPassword);
    if (pwError) {
      res.status(400).json({ error: pwError });
      return;
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);
    await db.update(usersTable).set({ passwordHash: newPasswordHash }).where(eq(usersTable.id, user.id));

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to change password" });
  }
});

export default router;

