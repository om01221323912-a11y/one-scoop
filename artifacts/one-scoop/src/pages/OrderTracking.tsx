import { useState } from "react";
import { Page } from "@/App";

interface OrderTrackingProps {
  setPage: (page: Page) => void;
}

const STATUS_STEPS = ["pending", "processing", "shipped", "delivered"];
const STATUS_LABELS: Record<string, string> = {
  pending: "ORDER PLACED",
  processing: "BEING PREPARED",
  shipped: "SHIPPED",
  delivered: "DELIVERED",
  cancelled: "CANCELLED",
};
const STATUS_DESC: Record<string, string> = {
  pending: "Your order has been received and is awaiting processing.",
  processing: "Our team is preparing your order.",
  shipped: "Your order is on its way!",
  delivered: "Your order has been delivered. Enjoy!",
  cancelled: "This order has been cancelled.",
};
const STATUS_ICONS: Record<string, string> = {
  pending: "📋",
  processing: "⚙️",
  shipped: "🚚",
  delivered: "✅",
  cancelled: "❌",
};

interface Order {
  id: number;
  customerName: string;
  customerEmail: string;
  items: { name: string; quantity: number; price: number; img?: string }[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  status: string;
  paymentMethod: string;
  couponCode?: string | null;
  createdAt: string;
  shippingAddress?: { address?: string; city?: string; zip?: string; country?: string } | null;
}

export default function OrderTracking({ setPage }: OrderTrackingProps) {
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOrder(null);
    if (!orderId.trim() || !email.trim()) {
      setError("Please enter both Order ID and email.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/track/${orderId.trim()}?email=${encodeURIComponent(email.trim())}`, {
        credentials: "include",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError((d as any).error || "Order not found. Check your Order ID and email.");
        setLoading(false);
        return;
      }
      const d = await res.json();
      setOrder(d.order);
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  }

  const inputStyle: React.CSSProperties = {
    backgroundColor: "#1f2020",
    border: "1px solid #353535",
    color: "#e4e2e1",
    width: "100%",
    padding: "12px 16px",
    fontWeight: 700,
    fontSize: 14,
    outline: "none",
  };

  const isCancelled = order?.status === "cancelled";
  const currentStep = isCancelled ? -1 : STATUS_STEPS.indexOf(order?.status || "pending");

  return (
    <main className="min-h-screen" style={{ backgroundColor: "#131313" }}>
      <header className="border-b-2 px-6 md:px-16 py-5 flex items-center gap-4" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
        <button
          onClick={() => setPage("home")}
          className="font-bold uppercase text-xs hover:text-white transition-colors flex items-center gap-2"
          style={{ color: "#ad8886" }}
        >
          ← BACK
        </button>
        <div className="w-px h-5 mx-2" style={{ backgroundColor: "#353535" }} />
        <h1 className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.6rem" }}>
          📦 ORDER TRACKING
        </h1>
      </header>

      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="border-2 p-8 mb-8" style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e" }}>
          <h2 className="font-black uppercase text-white mb-2" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.8rem" }}>
            TRACK YOUR ORDER
          </h2>
          <p className="font-bold text-xs uppercase mb-6" style={{ color: "#6b7280" }}>
            Enter your order ID and email to see the latest status
          </p>
          <form onSubmit={handleTrack} className="space-y-4">
            <div>
              <label className="block font-bold uppercase text-[10px] tracking-widest mb-2" style={{ color: "#ad8886" }}>Order ID *</label>
              <input
                style={inputStyle}
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="e.g. 42"
                type="number"
                min="1"
              />
            </div>
            <div>
              <label className="block font-bold uppercase text-[10px] tracking-widest mb-2" style={{ color: "#ad8886" }}>Email Address *</label>
              <input
                style={inputStyle}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                type="email"
              />
            </div>
            {error && (
              <p className="font-bold text-xs uppercase px-3 py-2 border-l-4" style={{ color: "#e31837", borderColor: "#e31837", backgroundColor: "rgba(227,24,55,0.08)" }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full font-black uppercase py-4 transition-all duration-200 disabled:opacity-60"
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "1.5rem",
                backgroundColor: "#e31837",
                color: "#fff",
                boxShadow: "4px 4px 0 0 rgba(0,0,0,1)",
              }}
              onMouseEnter={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = ""; }}
            >
              {loading ? "SEARCHING..." : "TRACK ORDER →"}
            </button>
          </form>
        </div>

        {order && (
          <div>
            <div className="border-2 p-6 mb-6" style={{ borderColor: "#e31837", backgroundColor: "#0e0e0e" }}>
              <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
                <div>
                  <p className="font-black uppercase text-white text-xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                    ORDER #{order.id}
                  </p>
                  <p className="font-bold text-xs uppercase mt-1" style={{ color: "#ad8886" }}>
                    {new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                  </p>
                </div>
                <div
                  className="px-4 py-2 font-black uppercase text-sm flex items-center gap-2"
                  style={{
                    backgroundColor: isCancelled ? "rgba(227,24,55,0.15)" : "rgba(34,197,94,0.1)",
                    border: `1px solid ${isCancelled ? "#e31837" : "#22c55e"}`,
                    color: isCancelled ? "#e31837" : "#22c55e",
                    fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                    fontSize: "1rem",
                  }}
                >
                  {STATUS_ICONS[order.status] || "📦"} {STATUS_LABELS[order.status] || order.status.toUpperCase()}
                </div>
              </div>

              <p className="font-bold text-sm mb-6" style={{ color: "#ad8886" }}>
                {STATUS_DESC[order.status] || ""}
              </p>

              {!isCancelled && (
                <div className="mb-6">
                  <div className="flex items-center gap-0">
                    {STATUS_STEPS.map((step, i) => {
                      const done = i <= currentStep;
                      const active = i === currentStep;
                      return (
                        <div key={step} className="flex items-center flex-1 last:flex-none">
                          <div className="flex flex-col items-center">
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center font-black text-xs transition-all"
                              style={{
                                backgroundColor: done ? "#e31837" : "#1f2020",
                                border: `2px solid ${done ? "#e31837" : "#353535"}`,
                                color: "#fff",
                                boxShadow: active ? "0 0 12px rgba(227,24,55,0.5)" : "none",
                              }}
                            >
                              {done ? (active ? "●" : "✓") : (i + 1)}
                            </div>
                            <span
                              className="font-bold uppercase text-[9px] text-center mt-2 w-16"
                              style={{ color: done ? "#e31837" : "#6b7280" }}
                            >
                              {STATUS_LABELS[step]}
                            </span>
                          </div>
                          {i < STATUS_STEPS.length - 1 && (
                            <div
                              className="h-0.5 flex-1 mb-5"
                              style={{ backgroundColor: i < currentStep ? "#e31837" : "#353535" }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-3 mb-5">
                {(order.items as { name: string; quantity: number; price: number }[]).map((item, i) => (
                  <div key={i} className="flex justify-between items-center py-2 border-b" style={{ borderColor: "#1f2020" }}>
                    <div>
                      <p className="font-bold text-sm text-white">{item.name}</p>
                      <p className="font-bold text-xs" style={{ color: "#6b7280" }}>×{item.quantity}</p>
                    </div>
                    <p className="font-black text-sm" style={{ color: "#e31837" }}>
                      ${(Number(item.price) * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-3 border-t" style={{ borderColor: "#353535" }}>
                <div className="flex justify-between font-bold text-sm" style={{ color: "#ad8886" }}>
                  <span>Subtotal</span><span>${Number(order.subtotal).toFixed(2)}</span>
                </div>
                {Number(order.discount) > 0 && (
                  <div className="flex justify-between font-bold text-sm" style={{ color: "#22c55e" }}>
                    <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                    <span>-${Number(order.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm" style={{ color: "#ad8886" }}>
                  <span>Shipping</span><span>{Number(order.shipping) === 0 ? "FREE" : `$${Number(order.shipping).toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between font-bold text-sm" style={{ color: "#ad8886" }}>
                  <span>Tax</span><span>${Number(order.tax).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-black text-lg pt-2 border-t" style={{ borderColor: "#353535", color: "#e31837" }}>
                  <span>TOTAL</span><span>${Number(order.total).toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t flex flex-wrap gap-6" style={{ borderColor: "#353535" }}>
                <div>
                  <p className="font-bold text-[10px] uppercase mb-1" style={{ color: "#6b7280" }}>Payment</p>
                  <p className="font-bold text-sm text-white">
                    {order.paymentMethod === "cod" ? "💵 Cash on Delivery" : "💳 Online Payment"}
                  </p>
                </div>
                {order.shippingAddress && (
                  <div>
                    <p className="font-bold text-[10px] uppercase mb-1" style={{ color: "#6b7280" }}>Ship To</p>
                    <p className="font-bold text-sm text-white">
                      {[order.shippingAddress.address, order.shippingAddress.city, order.shippingAddress.country].filter(Boolean).join(", ")}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <p className="text-center font-bold text-xs uppercase" style={{ color: "#6b7280" }}>
              Questions?{" "}
              <a
                href={`https://wa.me/201221323912?text=${encodeURIComponent(`Hi! I have a question about Order #${order.id}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-black uppercase"
                style={{ color: "#25D366" }}
              >
                CHAT ON WHATSAPP →
              </a>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
