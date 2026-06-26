import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { Page } from "@/App";

type ModalView = "login" | "register" | "otp";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  setPage: (page: Page) => void;
  initialView?: ModalView;
  pendingEmail?: string;
}

export default function AuthModal({ open, onClose, setPage, initialView = "login", pendingEmail = "" }: AuthModalProps) {
  const { login, register, verifyOtp, resendOtp, user, logout } = useAuth();
  const [view, setView] = useState<ModalView>(initialView);
  const [email, setEmail] = useState(pendingEmail);
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (open) {
      setView(user ? "login" : initialView);
      setError("");
      setSuccess("");
      if (pendingEmail) setEmail(pendingEmail);
    }
  }, [open, initialView, pendingEmail]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  if (!open) return null;

  const inputStyle = (hasError?: boolean) => ({
    backgroundColor: "#1f2020",
    border: `1px solid ${hasError ? "#e31837" : "#353535"}`,
    color: "#e4e2e1",
  });
  const inputClass = "w-full px-4 py-3 font-bold text-sm focus:outline-none focus:border-red-600 transition-colors";
  const labelClass = "block font-bold uppercase text-[10px] tracking-widest mb-2";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.error) {
      if (result.needsVerification) {
        setView("otp");
      } else {
        setError(result.error);
      }
      return;
    }
    onClose();
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    const result = await register(email, password, name);
    setLoading(false);
    if (result.error) { setError(result.error); return; }
    setSuccess("Account created! Check your email for the verification code.");
    setResendCooldown(60);
    setView("otp");
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) { setError("Enter the full 6-digit code"); return; }
    setError(""); setLoading(true);
    const result = await verifyOtp(email, code);
    setLoading(false);
    if (result.error) { setError(result.error); return; }
    onClose();
  }

  async function handleResend() {
    if (resendCooldown > 0) return;
    await resendOtp(email);
    setResendCooldown(60);
    setSuccess("OTP resent! Check your email.");
  }

  function handleOtpInput(i: number, val: string) {
    const d = val.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[i] = d;
    setOtp(next);
    if (d && i < 5) otpRefs.current[i + 1]?.focus();
    if (!d && i > 0) otpRefs.current[i - 1]?.focus();
  }

  function handleOtpKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  }

  const BtnRed = ({ children, onClick, type = "button", disabled }: { children: React.ReactNode; onClick?: () => void; type?: "button" | "submit"; disabled?: boolean }) => (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className="w-full font-black uppercase py-4 transition-all duration-200 disabled:opacity-60"
      style={{
        fontFamily: "'Bebas Neue', 'Inter', sans-serif",
        fontSize: "1.5rem",
        backgroundColor: "#e31837",
        color: "#fff",
        boxShadow: "3px 3px 0 0 rgba(0,0,0,1)",
      }}
      onMouseEnter={(e) => { if (!disabled && !loading) (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = ""; }}
    >
      {loading ? "PLEASE WAIT..." : children}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4" style={{ backgroundColor: "rgba(0,0,0,0.85)" }} onClick={onClose}>
      <div
        className="w-full max-w-md border-2 relative"
        style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837", boxShadow: "6px 6px 0 0 rgba(0,0,0,1)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b-2 px-8 py-5 flex items-center justify-between" style={{ borderColor: "#e31837" }}>
          <div>
            <p className="font-black uppercase text-white text-2xl leading-none" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
              {user ? "MY ACCOUNT" : view === "login" ? "SIGN IN" : view === "register" ? "JOIN THE NATION" : "VERIFY EMAIL"}
            </p>
            <p className="font-bold text-[10px] uppercase mt-1" style={{ color: "#ad8886" }}>ONE SCOOP</p>
          </div>
          <button onClick={onClose} className="text-white hover:text-[#e31837] transition-colors font-black text-2xl">✕</button>
        </div>

        <div className="px-8 py-6">
          {/* ── LOGGED IN VIEW ── */}
          {user && (
            <div>
              <div className="flex items-center gap-4 mb-6 p-4" style={{ backgroundColor: "#1f2020" }}>
                <div className="w-12 h-12 flex items-center justify-center font-black text-xl" style={{ backgroundColor: "#e31837", color: "#fff" }}>
                  {(user.name || user.email)[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-black text-white uppercase" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>{user.name || "ATHLETE"}</p>
                  <p className="font-bold text-xs" style={{ color: "#ad8886" }}>{user.email}</p>
                  {user.role === "admin" && (
                    <span className="font-black text-[10px] px-2 py-0.5 uppercase" style={{ backgroundColor: "#e31837", color: "#fff" }}>ADMIN</span>
                  )}
                </div>
              </div>
              <div className="space-y-2 mb-6">
                {user.role === "admin" && (
                  <button
                    onClick={() => { setPage("admin"); onClose(); }}
                    className="w-full text-left px-4 py-3 font-black uppercase text-sm flex items-center gap-3 transition-all border-l-4 hover:bg-white/5"
                    style={{ color: "#e31837", borderColor: "#e31837" }}
                  >
                    🛡️ ADMIN DASHBOARD
                  </button>
                )}
                <button
                  onClick={() => { setPage("community"); onClose(); }}
                  className="w-full text-left px-4 py-3 font-bold uppercase text-xs flex items-center gap-3 transition-all border-l-4 hover:bg-white/5"
                  style={{ color: "#9ca3af", borderColor: "#353535" }}
                >
                  ⭐ My Reviews
                </button>
                <button
                  onClick={() => { setPage("offers"); onClose(); }}
                  className="w-full text-left px-4 py-3 font-bold uppercase text-xs flex items-center gap-3 transition-all border-l-4 hover:bg-white/5"
                  style={{ color: "#9ca3af", borderColor: "#353535" }}
                >
                  🎁 Current Offers
                </button>
              </div>
              <button
                onClick={async () => { await logout(); onClose(); }}
                className="w-full py-3 font-black uppercase transition-colors border-2"
                style={{ borderColor: "#353535", color: "#6b7280", fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem" }}
              >
                SIGN OUT
              </button>
            </div>
          )}

          {/* ── LOGIN ── */}
          {!user && view === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              {error && <p className="font-bold text-xs uppercase px-3 py-2 border-l-4" style={{ color: "#e31837", borderColor: "#e31837", backgroundColor: "rgba(227,24,55,0.08)" }}>{error}</p>}
              <div>
                <label className={labelClass} style={{ color: "#ad8886" }}>Email</label>
                <input className={inputClass} style={inputStyle()} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div>
                <label className={labelClass} style={{ color: "#ad8886" }}>Password</label>
                <input className={inputClass} style={inputStyle()} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              <BtnRed type="submit">SIGN IN →</BtnRed>
              <p className="text-center font-bold text-xs" style={{ color: "#6b7280" }}>
                Don't have an account?{" "}
                <button type="button" onClick={() => { setView("register"); setError(""); }} className="font-black uppercase hover:text-white transition-colors" style={{ color: "#e31837" }}>JOIN NOW</button>
              </p>
            </form>
          )}

          {/* ── REGISTER ── */}
          {!user && view === "register" && (
            <form onSubmit={handleRegister} className="space-y-4">
              {error && <p className="font-bold text-xs uppercase px-3 py-2 border-l-4" style={{ color: "#e31837", borderColor: "#e31837", backgroundColor: "rgba(227,24,55,0.08)" }}>{error}</p>}
              {success && <p className="font-bold text-xs uppercase px-3 py-2 border-l-4" style={{ color: "#22c55e", borderColor: "#22c55e", backgroundColor: "rgba(34,197,94,0.08)" }}>{success}</p>}
              <div>
                <label className={labelClass} style={{ color: "#ad8886" }}>Full Name</label>
                <input className={inputClass} style={inputStyle()} value={name} onChange={(e) => setName(e.target.value)} placeholder="ALEX SMITH" />
              </div>
              <div>
                <label className={labelClass} style={{ color: "#ad8886" }}>Email *</label>
                <input className={inputClass} style={inputStyle()} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div>
                <label className={labelClass} style={{ color: "#ad8886" }}>Password *</label>
                <input className={inputClass} style={inputStyle()} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min. 6 characters" required />
              </div>
              <BtnRed type="submit">CREATE ACCOUNT →</BtnRed>
              <p className="text-center font-bold text-xs" style={{ color: "#6b7280" }}>
                Already have an account?{" "}
                <button type="button" onClick={() => { setView("login"); setError(""); }} className="font-black uppercase hover:text-white transition-colors" style={{ color: "#e31837" }}>SIGN IN</button>
              </p>
            </form>
          )}

          {/* ── OTP VERIFICATION ── */}
          {!user && view === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="font-bold text-sm text-center" style={{ color: "#ad8886" }}>
                We sent a 6-digit code to<br />
                <span className="font-black text-white">{email}</span>
              </p>
              {error && <p className="font-bold text-xs uppercase px-3 py-2 border-l-4 text-center" style={{ color: "#e31837", borderColor: "#e31837", backgroundColor: "rgba(227,24,55,0.08)" }}>{error}</p>}
              {success && <p className="font-bold text-xs uppercase px-3 py-2 border-l-4 text-center" style={{ color: "#22c55e", borderColor: "#22c55e", backgroundColor: "rgba(34,197,94,0.08)" }}>{success}</p>}
              {/* OTP inputs */}
              <div className="flex gap-2 justify-center">
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => { otpRefs.current[i] = el; }}
                    className="w-12 h-14 text-center font-black text-2xl focus:outline-none transition-colors"
                    style={{
                      backgroundColor: "#1f2020",
                      border: `2px solid ${digit ? "#e31837" : "#353535"}`,
                      color: "#e4e2e1",
                      fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                    }}
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpInput(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    inputMode="numeric"
                  />
                ))}
              </div>
              <BtnRed type="submit">VERIFY →</BtnRed>
              <p className="text-center font-bold text-xs" style={{ color: "#6b7280" }}>
                Didn't receive it?{" "}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendCooldown > 0}
                  className="font-black uppercase transition-colors disabled:opacity-40"
                  style={{ color: "#e31837" }}
                >
                  {resendCooldown > 0 ? `RESEND (${resendCooldown}s)` : "RESEND CODE"}
                </button>
              </p>
              <p className="text-center font-bold text-xs" style={{ color: "#6b7280" }}>
                <button type="button" onClick={() => { setView("login"); setError(""); }} className="hover:text-white transition-colors">← Back to login</button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
