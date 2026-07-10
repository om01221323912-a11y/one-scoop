import { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Page } from "@/App";

interface CheckoutProps {
  setPage: (page: Page) => void;
}

type Step = "info" | "payment" | "confirm";
type PaymentMethod = "card" | "cod";

export default function Checkout({ setPage }: CheckoutProps) {
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();
  const [step, setStep] = useState<Step>("info");
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [couponCode, setCouponCode] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [discount, setDiscount] = useState(0);
  const [confirmedOrderId, setConfirmedOrderId] = useState<number | null>(null);

  const [info, setInfo] = useState({
    firstName: "", lastName: "", phone: "",
    email: "",
    address: "", city: "", country: "Egypt",
  });

  useEffect(() => {
    if (user && user.email) {
      setInfo((prev) => ({ ...prev, email: user.email }));
    }
  }, [user]);
  const [savedSummary, setSavedSummary] = useState<{
    items: typeof items; total: number; discount: number; couponCode: string;
    shipping: number; tax: number; orderTotal: number;
  } | null>(null);
  const [payment, setPayment] = useState({
    cardName: "", cardNumber: "", expiry: "", cvv: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [shippingSettings, setShippingSettings] = useState<{
    shippingCost: number;
    freeShippingEnabled: boolean;
    freeShippingThreshold: number;
    deliveryLabel: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/shipping-settings");
        if (!res.ok) return;
        const d = await res.json();
        if (mounted) setShippingSettings(d.settings || null);
      } catch {
        // ignore
      }
    })();
    return () => { mounted = false; };
  }, []);

  const shipping = ((): number => {
    if (!shippingSettings) return 0;
    const sc = Number(shippingSettings.shippingCost || 0);
    if (shippingSettings.freeShippingEnabled && Number(total) >= Number(shippingSettings.freeShippingThreshold || 0)) return 0;
    return sc;
  })();

  const tax = 0;
  const orderTotal = total - discount + shipping;

  function validateInfo() {
    const e: Record<string, string> = {};
    if (!info.firstName.trim()) e.firstName = "Required";
    if (!info.lastName.trim()) e.lastName = "Required";
    if (!info.address.trim()) e.address = "Required";
    if (!info.city.trim()) e.city = "Required";
    if (!info.email.trim()) {
      e.email = "Required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(info.email)) {
      e.email = "Invalid email format";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function validateCardPayment() {
    const e: Record<string, string> = {};
    if (!payment.cardName.trim()) e.cardName = "Required";
    if (payment.cardNumber.replace(/\s/g, "").length < 16) e.cardNumber = "Enter valid 16-digit card";
    if (!payment.expiry.match(/^\d{2}\/\d{2}$/)) e.expiry = "Format: MM/YY";
    if (payment.cvv.length < 3) e.cvv = "Enter 3-4 digit CVV";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function applyCoupon() {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: couponInput.trim(), orderTotal: total }),
      });
      const d = await res.json();
      if (!res.ok) {
        setCouponError(d.error || "Invalid coupon");
        setDiscount(0);
        setCouponCode("");
      } else {
        setDiscount(d.coupon.discountAmount);
        setCouponCode(d.coupon.code);
        setCouponError("");
      }
    } catch {
      setCouponError("Failed to validate coupon");
    }
    setCouponLoading(false);
  }

  function removeCoupon() {
    setCouponCode("");
    setCouponInput("");
    setDiscount(0);
    setCouponError("");
  }

  async function handlePlaceOrder() {
    if (paymentMethod === "card" && !validateCardPayment()) return;
    setSubmitting(true);
    // Save summary BEFORE clearing cart
    setSavedSummary({ items: [...items], total, discount, couponCode, shipping, tax, orderTotal });
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          customerName: `${info.firstName} ${info.lastName}`.trim(),
          customerEmail: info.email.trim(),
          customerPhone: info.phone || null,
          shippingAddress: { address: info.address, city: info.city, country: info.country },
          items: items.map((i) => ({ id: i.id, name: i.name, subtitle: i.subtitle, quantity: i.quantity, price: i.price, img: i.img })),
          subtotal: total,
          shipping,
          tax,
          total: orderTotal,
          paymentMethod,
          couponCode: couponCode || null,
          discount,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setConfirmedOrderId(d.order?.id ?? null);
      }
    } catch { }
    clearCart();
    setStep("confirm");
    setSubmitting(false);
  }

  // Use saved summary for confirmation page (cart is cleared by then)
  const s = savedSummary;

  if (step === "confirm" && s) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#131313" }}>
        <div className="max-w-lg w-full text-center">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8"
            style={{ backgroundColor: "#e31837", boxShadow: "0 0 40px rgba(227,24,55,0.4)" }}
          >
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1
            className="font-black uppercase text-white mb-4"
            style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(40px, 6vw, 72px)", lineHeight: 1 }}
          >
            ORDER <span style={{ color: "#e31837" }}>CONFIRMED!</span>
          </h1>
          <p className="font-bold uppercase text-sm mb-2" style={{ color: "#ad8886" }}>
            THANK YOU, {info.firstName.toUpperCase() || "ATHLETE"}!
          </p>
          {paymentMethod === "cod" && (
            <div className="mb-4 px-4 py-3 border-l-4 text-left" style={{ borderColor: "#f59e0b", backgroundColor: "rgba(245,158,11,0.08)" }}>
              <p className="font-black uppercase text-sm" style={{ color: "#f59e0b" }}>💵 CASH ON DELIVERY</p>
              <p className="font-bold text-xs mt-1" style={{ color: "#9ca3af" }}>Please have the exact amount ready when your order arrives.</p>
            </div>
          )}
          {confirmedOrderId && (
            <p className="text-sm mb-6" style={{ color: "#6b7280" }}>
              Your order ID is <span className="font-black" style={{ color: "#e31837" }}>#{confirmedOrderId}</span> — save it to track your order.
            </p>
          )}

          <div className="border-2 p-6 mb-8 text-left" style={{ borderColor: "#e31837", backgroundColor: "#1f2020" }}>
            <p className="font-black uppercase text-xs mb-4" style={{ color: "#ad8886", letterSpacing: "0.2em" }}>ORDER SUMMARY</p>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between font-bold text-sm" style={{ color: "#e4e2e1" }}>
                <span>Subtotal</span><span>${s.total.toFixed(2)}</span>
              </div>
              {s.discount > 0 && (
                <div className="flex justify-between font-bold text-sm" style={{ color: "#22c55e" }}>
                  <span>Discount ({s.couponCode})</span><span>-${s.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm" style={{ color: "#e4e2e1" }}>
                <span>Shipping</span><span>{s.shipping === 0 ? "FREE" : `$${s.shipping.toFixed(2)}`}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-black text-lg" style={{ borderColor: "#353535", color: "#e31837" }}>
                <span>TOTAL</span><span>${s.orderTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {!user && (
            <div className="mb-6 px-4 py-4 border-l-4 text-left" style={{ borderColor: "#3b82f6", backgroundColor: "rgba(59,130,246,0.04)" }}>
              <p className="font-bold text-sm" style={{ color: "#93c5fd" }}>
                Create an account to track your orders, view your order history, and receive order updates.
              </p>
              <div className="mt-3 flex gap-3">
                <button onClick={() => setPage("home")} className="px-4 py-2 font-bold" style={{ backgroundColor: "#1f2020", color: "#e4e2e1", border: "1px solid #353535" }}>Sign In</button>
                <button onClick={() => setPage("home")} className="px-4 py-2 font-bold" style={{ backgroundColor: "#3b82f6", color: "#fff" }}>Create Account</button>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => { if (confirmedOrderId) setPage("tracking"); else setPage("shop"); }}
              className="font-black uppercase px-8 py-4 transition-all duration-200"
              style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem", backgroundColor: "#1f2020", color: "#e4e2e1", border: "2px solid #353535" }}
              onMouseEnter={(e) => (e.currentTarget as HTMLButtonElement).style.borderColor = "#e31837"}
              onMouseLeave={(e) => (e.currentTarget as HTMLButtonElement).style.borderColor = "#353535"}
            >
              📦 TRACK ORDER
            </button>
            <button
              onClick={() => setPage("shop")}
              className="font-black uppercase px-8 py-4 transition-all duration-200"
              style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem", backgroundColor: "#e31837", color: "#fff", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)"; (e.currentTarget as HTMLButtonElement).style.boxShadow = "6px 6px 0 0 rgba(0,0,0,1)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = ""; (e.currentTarget as HTMLButtonElement).style.boxShadow = "4px 4px 0 0 rgba(0,0,0,1)"; }}
            >
              KEEP SHOPPING →
            </button>
          </div>
        </div>
      </main>
    );
  }

  const inputClass = "w-full px-4 py-3 font-bold text-sm focus:outline-none";
  const inputStyle = (field: string) => ({
    backgroundColor: "#1f2020",
    border: `1px solid ${errors[field] ? "#e31837" : "#353535"}`,
    color: "#e4e2e1",
  });
  const labelClass = "block font-bold uppercase text-[10px] tracking-widest mb-2";
  const labelStyle = { color: "#ad8886" };
  const errorStyle = { color: "#e31837", fontSize: "10px", fontWeight: 700, textTransform: "uppercase" as const, marginTop: 4 };

  return (
    <main className="min-h-screen" style={{ backgroundColor: "#131313" }}>
      <header className="border-b-2 px-4 md:px-16 py-4 flex items-center gap-4" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
        <button onClick={() => setPage("shop")} className="font-bold uppercase text-xs hover:text-white transition-colors flex items-center gap-2" style={{ color: "#ad8886" }}>
          ← BACK TO SHOP
        </button>
        <div className="w-px h-5 mx-2" style={{ backgroundColor: "#353535" }} />
        <h1 className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.6rem" }}>
          CHECKOUT
        </h1>
      </header>

      <div className="px-4 md:px-16 py-3 border-b" style={{ borderColor: "#1f2020" }}>
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          {(["info", "payment"] as Step[]).map((s, i) => {
            const labels = ["SHIPPING INFO", "PAYMENT"];
            const isActive = step === s;
            const isDone = step === "payment" && s === "info";
            return (
              <div key={s} className="flex items-center gap-4">
                {i > 0 && <div className="h-px w-8" style={{ backgroundColor: isDone ? "#e31837" : "#353535" }} />}
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 flex items-center justify-center font-black text-xs" style={{ backgroundColor: isActive ? "#e31837" : isDone ? "#e31837" : "#1f2020", color: "#fff" }}>
                    {isDone ? "✓" : i + 1}
                  </div>
                  <span className="font-bold uppercase text-[10px] tracking-widest hidden sm:block" style={{ color: isActive ? "#fff" : isDone ? "#e31837" : "#6b7280" }}>{labels[i]}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-16 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">

          {step === "info" && (
            <div>
              <h2 className="font-black uppercase text-white mb-6 border-l-4 pl-4" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "2rem", borderColor: "#e31837" }}>
                SHIPPING INFORMATION
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className={labelClass} style={labelStyle}>First Name *</label>
                  <input className={inputClass} style={inputStyle("firstName")} value={info.firstName} onChange={(e) => setInfo({ ...info, firstName: e.target.value })} placeholder="ALEX" />
                  {errors.firstName && <p style={errorStyle}>{errors.firstName}</p>}
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>Last Name *</label>
                  <input className={inputClass} style={inputStyle("lastName")} value={info.lastName} onChange={(e) => setInfo({ ...info, lastName: e.target.value })} placeholder="SMITH" />
                  {errors.lastName && <p style={errorStyle}>{errors.lastName}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className={labelClass} style={labelStyle}>Phone</label>
                  <input className={inputClass} style={inputStyle("phone")} type="tel" value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} placeholder="+20 100 000 0000" />
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>Email Address *</label>
                  <input className={inputClass} style={inputStyle("email")} type="email" value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} placeholder="you@example.com" />
                  {errors.email && <p style={errorStyle}>{errors.email}</p>}
                </div>
              </div>
              <div className="mb-4">
                <label className={labelClass} style={labelStyle}>Street Address *</label>
                <input className={inputClass} style={inputStyle("address")} value={info.address} onChange={(e) => setInfo({ ...info, address: e.target.value })} placeholder="123 MAIN STREET, APT 4B" />
                {errors.address && <p style={errorStyle}>{errors.address}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className={labelClass} style={labelStyle}>City *</label>
                  <input className={inputClass} style={inputStyle("city")} value={info.city} onChange={(e) => setInfo({ ...info, city: e.target.value })} placeholder="CAIRO" />
                  {errors.city && <p style={errorStyle}>{errors.city}</p>}
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>Country</label>
                  <select className={inputClass} style={{ ...inputStyle("country"), cursor: "pointer" }} value={info.country} onChange={(e) => setInfo({ ...info, country: e.target.value })}>
                    {["Egypt", "Saudi Arabia", "UAE", "Jordan", "Kuwait", "Qatar", "Bahrain", "Oman", "United States", "United Kingdom", "Other"].map((c) => (
                      <option key={c} value={c} style={{ backgroundColor: "#1f2020" }}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <label className={labelClass} style={labelStyle}>Shipping Method</label>
                <div className="space-y-3">
                  <label className="flex items-center justify-between p-4 cursor-pointer border" style={{ borderColor: "#e31837", backgroundColor: "rgba(227,24,55,0.05)" }}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 rounded-full flex items-center justify-center" style={{ borderColor: "#e31837" }}>
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#e31837" }} />
                      </div>
                      <div>
                        <p className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1rem" }}>STANDARD DELIVERY</p>
                        <p className="font-bold text-[10px] uppercase" style={{ color: "#6b7280" }}>{shippingSettings ? shippingSettings.deliveryLabel : "—"}</p>
                      </div>
                    </div>
                    <span className="font-black text-sm" style={{ color: "#e31837" }}>{shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`}</span>
                  </label>
                </div>
              </div>

              <button
                onClick={() => validateInfo() && setStep("payment")}
                className="w-full font-black uppercase py-5 transition-all duration-200"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.8rem", backgroundColor: "#e31837", color: "#fff", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)"; (e.currentTarget as HTMLButtonElement).style.boxShadow = "6px 6px 0 0 rgba(0,0,0,1)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = ""; (e.currentTarget as HTMLButtonElement).style.boxShadow = "4px 4px 0 0 rgba(0,0,0,1)"; }}
              >
                CONTINUE TO PAYMENT →
              </button>
            </div>
          )}

          {step === "payment" && (
            <div>
              <h2 className="font-black uppercase text-white mb-6 border-l-4 pl-4" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "2rem", borderColor: "#e31837" }}>
                PAYMENT METHOD
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {([
                  { id: "cod" as PaymentMethod, icon: "💵", label: "CASH ON DELIVERY", desc: "Pay when your order arrives" },
                ] as { id: PaymentMethod; icon: string; label: string; desc: string }[]).map((method) => (
                  <button
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id)}
                    className="p-5 border-2 text-left transition-all"
                    style={{
                      borderColor: paymentMethod === method.id ? "#e31837" : "#353535",
                      backgroundColor: paymentMethod === method.id ? "rgba(227,24,55,0.08)" : "#1f2020",
                    }}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-5 h-5 border-2 rounded-full flex items-center justify-center" style={{ borderColor: paymentMethod === method.id ? "#e31837" : "#6b7280" }}>
                        {paymentMethod === method.id && <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#e31837" }} />}
                      </div>
                      <span className="text-2xl">{method.icon}</span>
                      <p className="font-black uppercase text-white text-sm" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.1rem" }}>{method.label}</p>
                    </div>
                    <p className="font-bold text-xs pl-8" style={{ color: "#6b7280" }}>{method.desc}</p>
                  </button>
                ))}
              </div>

              {paymentMethod === "card" && (
                <div>
                  <div className="flex gap-3 mb-6">
                    {[{ symbol: "VISA" }, { symbol: "MC" }, { symbol: "AMEX" }].map((card, i) => (
                      <div key={card.symbol} className="px-5 py-2 border-2 font-black text-sm" style={{ borderColor: i === 0 ? "#e31837" : "#353535", color: i === 0 ? "#fff" : "#6b7280", backgroundColor: i === 0 ? "rgba(227,24,55,0.1)" : "#1f2020", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                        {card.symbol}
                      </div>
                    ))}
                  </div>
                  <div className="mb-4">
                    <label className={labelClass} style={labelStyle}>Name on Card *</label>
                    <input className={inputClass} style={inputStyle("cardName")} value={payment.cardName} onChange={(e) => setPayment({ ...payment, cardName: e.target.value })} placeholder="ALEX SMITH" />
                    {errors.cardName && <p style={errorStyle}>{errors.cardName}</p>}
                  </div>
                  <div className="mb-4">
                    <label className={labelClass} style={labelStyle}>Card Number *</label>
                    <div className="relative">
                      <input
                        className={inputClass}
                        style={{ ...inputStyle("cardNumber"), paddingRight: 48 }}
                        value={payment.cardNumber}
                        onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 16); setPayment({ ...payment, cardNumber: v.replace(/(.{4})/g, "$1 ").trim() }); }}
                        placeholder="0000 0000 0000 0000"
                        maxLength={19}
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 font-black text-xs" style={{ color: "#6b7280" }}>💳</div>
                    </div>
                    {errors.cardNumber && <p style={errorStyle}>{errors.cardNumber}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className={labelClass} style={labelStyle}>Expiry *</label>
                      <input className={inputClass} style={inputStyle("expiry")} value={payment.expiry} onChange={(e) => { let v = e.target.value.replace(/\D/g, "").slice(0, 4); if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2); setPayment({ ...payment, expiry: v }); }} placeholder="MM/YY" maxLength={5} />
                      {errors.expiry && <p style={errorStyle}>{errors.expiry}</p>}
                    </div>
                    <div>
                      <label className={labelClass} style={labelStyle}>CVV *</label>
                      <input className={inputClass} style={inputStyle("cvv")} type="password" value={payment.cvv} onChange={(e) => setPayment({ ...payment, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="•••" maxLength={4} />
                      {errors.cvv && <p style={errorStyle}>{errors.cvv}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mb-8 px-4 py-3 border-l-2" style={{ borderColor: "#e31837", backgroundColor: "#1f2020" }}>
                    <span className="text-lg">🔒</span>
                    <p className="font-bold text-xs uppercase" style={{ color: "#6b7280" }}>Your payment data is encrypted and 100% secure.</p>
                  </div>
                </div>
              )}

              {paymentMethod === "cod" && (
                <div className="mb-8 p-5 border-l-4" style={{ borderColor: "#f59e0b", backgroundColor: "rgba(245,158,11,0.05)" }}>
                  <p className="font-black uppercase text-sm mb-2" style={{ color: "#f59e0b", fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.1rem" }}>💵 CASH ON DELIVERY SELECTED</p>
                  <p className="font-bold text-xs" style={{ color: "#9ca3af" }}>
                    You will pay <strong style={{ color: "#e4e2e1" }}>${orderTotal.toFixed(2)}</strong> in cash when your order is delivered. Please have the exact amount ready.
                  </p>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  onClick={() => { setStep("info"); setErrors({}); }}
                  className="px-8 py-4 font-black uppercase transition-all duration-200 border-2"
                  style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem", borderColor: "#353535", color: "#6b7280" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = "#e31837"; (e.currentTarget as HTMLButtonElement).style.color = "#fff"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = "#353535"; (e.currentTarget as HTMLButtonElement).style.color = "#6b7280"; }}
                >
                  ← BACK
                </button>
                <button
                  onClick={handlePlaceOrder}
                  disabled={submitting}
                  className="flex-grow font-black uppercase py-4 transition-all duration-200 disabled:opacity-60"
                  style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem", backgroundColor: "#e31837", color: "#fff", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
                  onMouseEnter={(e) => { if (!submitting) (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = ""; }}
                >
                  {submitting ? "PLACING ORDER..." : "PLACE ORDER →"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT — Order Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 border-2 p-6" style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e" }}>
            <h3 className="font-black uppercase text-white mb-4 text-lg" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>ORDER SUMMARY</h3>
            <div className="space-y-3 mb-4">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <img src={item.img} alt={item.name} className="w-12 h-12 object-cover shrink-0" style={{ backgroundColor: "#2a2a2a" }} />
                  <div className="flex-grow min-w-0">
                    <p className="font-black uppercase text-white text-xs leading-tight truncate" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>{item.name}</p>
                    <p className="font-bold text-[10px]" style={{ color: "#6b7280" }}>×{item.quantity}</p>
                  </div>
                  <p className="font-black text-sm shrink-0" style={{ color: "#e31837" }}>${(item.price * item.quantity).toFixed(2)}</p>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 mb-4" style={{ borderColor: "#353535" }}>
              {couponCode ? (
                <div className="flex items-center justify-between px-3 py-2 mb-3 border" style={{ borderColor: "#22c55e", backgroundColor: "rgba(34,197,94,0.05)" }}>
                  <div>
                    <p className="font-black uppercase text-xs" style={{ color: "#22c55e" }}>✓ {couponCode}</p>
                    <p className="font-bold text-[10px]" style={{ color: "#22c55e" }}>-${discount.toFixed(2)} off</p>
                  </div>
                  <button onClick={removeCoupon} className="font-bold text-xs uppercase" style={{ color: "#6b7280" }}>✕ REMOVE</button>
                </div>
              ) : (
                <div className="mb-3">
                  <label className={labelClass} style={labelStyle}>Coupon Code</label>
                  <div className="flex gap-2">
                    <input
                      className="flex-grow px-3 py-2 font-bold text-sm focus:outline-none"
                      style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1" }}
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="ENTER CODE"
                      onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                    />
                    <button
                      onClick={applyCoupon}
                      disabled={couponLoading || !couponInput.trim()}
                      className="px-4 py-2 font-black uppercase text-xs transition-colors disabled:opacity-50"
                      style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                    >
                      {couponLoading ? "..." : "APPLY"}
                    </button>
                  </div>
                  {couponError && <p className="font-bold text-[10px] uppercase mt-1" style={{ color: "#e31837" }}>{couponError}</p>}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex justify-between font-bold text-sm" style={{ color: "#ad8886" }}>
                  <span>Subtotal</span><span>${total.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between font-bold text-sm" style={{ color: "#22c55e" }}>
                    <span>Discount</span><span>-${discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm" style={{ color: "#ad8886" }}>
                  <span>Shipping</span><span>{shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="border-t pt-2 flex justify-between font-black text-xl" style={{ borderColor: "#353535", color: "#e31837" }}>
                  <span>TOTAL</span><span>${orderTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {shippingSettings && total < (shippingSettings.freeShippingThreshold || Infinity) && (
              <div>
                <div className="flex justify-between font-bold text-[10px] uppercase mb-1" style={{ color: "#6b7280" }}>
                  <span>FREE SHIPPING AT ${Number(shippingSettings.freeShippingThreshold).toFixed(0)}</span>
                  <span style={{ color: "#e31837" }}>${Math.max(0, (Number(shippingSettings.freeShippingThreshold) - total)).toFixed(2)} away</span>
                </div>
                <div className="h-1 rounded-full" style={{ backgroundColor: "#1f2020" }}>
                  <div className="h-1 rounded-full" style={{ width: `${Math.min((total / (Number(shippingSettings.freeShippingThreshold) || 1)) * 100, 100)}%`, backgroundColor: "#e31837" }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
