import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { Page } from "@/App";

interface AdminDashboardProps {
  setPage: (page: Page) => void;
}

type Tab = "orders" | "users" | "products" | "content" | "coupons";

interface Order {
  id: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  items: { name: string; quantity: number; price: number }[];
  total: number;
  subtotal: number;
  discount: number;
  status: string;
  paymentMethod: string;
  couponCode?: string | null;
  createdAt: string;
  shippingAddress: { address?: string; city?: string; country?: string } | null;
}

interface UserRow {
  id: number;
  email: string;
  name: string | null;
  role: string;
  isVerified: boolean;
  phone: string | null;
  createdAt: string;
}

interface Product {
  id: number;
  name: string;
  subtitle: string;
  price: number;
  badge: string | null;
  img: string;
  category: string;
}

interface Coupon {
  id: number;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  processing: "#3b82f6",
  shipped: "#8b5cf6",
  delivered: "#22c55e",
  cancelled: "#e31837",
};

export default function AdminDashboard({ setPage }: AdminDashboardProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editFields, setEditFields] = useState<Partial<Product>>({});
  const [toast, setToast] = useState("");
  const [newCoupon, setNewCoupon] = useState({ code: "", discountType: "percentage", discountValue: "", minOrderAmount: "", usageLimit: "", expiresAt: "" });
  const [couponFormOpen, setCouponFormOpen] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  const fetchOrders = useCallback(async () => {
    const res = await fetch("/api/admin/orders", { credentials: "include" });
    if (res.ok) { const d = await res.json(); setOrders(d.orders); }
  }, []);

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/admin/users", { credentials: "include" });
    if (res.ok) { const d = await res.json(); setUsers(d.users); }
  }, []);

  const fetchProducts = useCallback(async () => {
    const res = await fetch("/api/admin/products", { credentials: "include" });
    if (res.ok) { const d = await res.json(); setProducts(d.products); }
  }, []);

  const fetchCoupons = useCallback(async () => {
    const res = await fetch("/api/admin/coupons", { credentials: "include" });
    if (res.ok) { const d = await res.json(); setCoupons(d.coupons); }
  }, []);

  useEffect(() => {
    setLoading(true);
    const fetchers: Record<Tab, () => Promise<void>> = {
      orders: fetchOrders,
      users: fetchUsers,
      products: fetchProducts,
      content: async () => {},
      coupons: fetchCoupons,
    };
    fetchers[tab]().finally(() => setLoading(false));
  }, [tab, fetchOrders, fetchUsers, fetchProducts, fetchCoupons]);

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#131313" }}>
        <p className="font-black text-white uppercase text-2xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>ACCESS DENIED</p>
      </div>
    );
  }

  async function updateOrderStatus(id: number, status: string) {
    await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ status }) });
    setOrders((prev) => prev.map((o) => o.id === id ? { ...o, status } : o));
    showToast("Order status updated");
  }

  async function deleteOrder(id: number) {
    if (!confirm("Delete this order?")) return;
    await fetch(`/api/admin/orders/${id}`, { method: "DELETE", credentials: "include" });
    setOrders((prev) => prev.filter((o) => o.id !== id));
    showToast("Order deleted");
  }

  async function deleteUser(id: number) {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    await fetch(`/api/admin/users/${id}`, { method: "DELETE", credentials: "include" });
    setUsers((prev) => prev.filter((u) => u.id !== id));
    showToast("User deleted");
  }

  async function saveProduct() {
    if (!editingProduct) return;
    await fetch(`/api/admin/products/${editingProduct.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(editFields) });
    setProducts((prev) => prev.map((p) => p.id === editingProduct.id ? { ...p, ...editFields } : p));
    setEditingProduct(null);
    showToast("Product updated!");
  }

  async function deleteProduct(id: number) {
    if (!confirm("Delete this product?")) return;
    await fetch(`/api/admin/products/${id}`, { method: "DELETE", credentials: "include" });
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast("Product deleted");
  }

  function openWhatsApp(order: Order) {
    if (!order.customerPhone) { alert("No phone number for this customer"); return; }
    const phone = order.customerPhone.replace(/\D/g, "");
    const msg = encodeURIComponent(`Hello ${order.customerName || ""}! 👋\n\nYour ONE SCOOP order #${order.id} status: *${order.status.toUpperCase()}*\n\nTotal: $${Number(order.total).toFixed(2)}\n\nThank you for choosing ONE SCOOP! 💪`);
    window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
  }

  async function createCoupon() {
    if (!newCoupon.code || !newCoupon.discountValue) { showToast("Code and discount value required"); return; }
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        code: newCoupon.code,
        discountType: newCoupon.discountType,
        discountValue: Number(newCoupon.discountValue),
        minOrderAmount: Number(newCoupon.minOrderAmount) || 0,
        usageLimit: newCoupon.usageLimit ? Number(newCoupon.usageLimit) : null,
        expiresAt: newCoupon.expiresAt || null,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setCoupons((prev) => [d.coupon, ...prev]);
      setNewCoupon({ code: "", discountType: "percentage", discountValue: "", minOrderAmount: "", usageLimit: "", expiresAt: "" });
      setCouponFormOpen(false);
      showToast("Coupon created!");
    } else {
      const d = await res.json();
      showToast(d.error || "Failed to create coupon");
    }
  }

  async function toggleCoupon(id: number, isActive: boolean) {
    await fetch(`/api/admin/coupons/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ isActive }) });
    setCoupons((prev) => prev.map((c) => c.id === id ? { ...c, isActive } : c));
    showToast(isActive ? "Coupon activated" : "Coupon deactivated");
  }

  async function deleteCoupon(id: number) {
    if (!confirm("Delete this coupon?")) return;
    await fetch(`/api/admin/coupons/${id}`, { method: "DELETE", credentials: "include" });
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    showToast("Coupon deleted");
  }

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "orders", label: "ORDERS", icon: "📦" },
    { id: "users", label: "USERS", icon: "👥" },
    { id: "products", label: "PRODUCTS", icon: "🏋️" },
    { id: "coupons", label: "COUPONS", icon: "🎟️" },
    { id: "content", label: "CONTENT", icon: "✏️" },
  ];

  const cellStyle: React.CSSProperties = { color: "#e4e2e1", fontSize: 13, padding: "10px 12px" };
  const thStyle: React.CSSProperties = { color: "#ad8886", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", padding: "10px 12px", textAlign: "left" };
  const inputCls = "px-3 py-2 font-bold text-sm focus:outline-none w-full";
  const inputSt: React.CSSProperties = { backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1" };

  return (
    <main className="min-h-screen" style={{ backgroundColor: "#131313" }}>
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-6 py-3 font-black uppercase text-white border-l-4" style={{ backgroundColor: "#1f2020", borderColor: "#22c55e", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
          ✓ {toast}
        </div>
      )}

      <header className="border-b-2 px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-10" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
        <div className="flex items-center gap-4">
          <button onClick={() => setPage("home")} className="font-bold uppercase text-xs transition-colors hover:text-white flex items-center gap-2" style={{ color: "#6b7280" }}>
            ← BACK
          </button>
          <div className="w-px h-5" style={{ backgroundColor: "#353535" }} />
          <div>
            <h1 className="font-black uppercase text-white leading-none" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.6rem" }}>
              🛡️ ADMIN DASHBOARD
            </h1>
            <p className="font-bold text-[10px] uppercase hidden sm:block" style={{ color: "#ad8886" }}>ONE SCOOP CONTROL CENTER</p>
          </div>
        </div>
        <div className="font-black text-xs uppercase hidden md:block" style={{ color: "#e31837" }}>{user.email}</div>
      </header>

      <div className="px-4 md:px-8 py-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "TOTAL ORDERS", value: orders.length, icon: "📦", color: "#e31837" },
          { label: "TOTAL USERS", value: users.length, icon: "👥", color: "#3b82f6" },
          { label: "TOTAL PRODUCTS", value: products.length, icon: "🏋️", color: "#8b5cf6" },
          { label: "ACTIVE COUPONS", value: coupons.filter((c) => c.isActive).length, icon: "🎟️", color: "#22c55e" },
        ].map((stat) => (
          <div key={stat.label} className="p-4 border" style={{ backgroundColor: "#0e0e0e", borderColor: "#1f2020" }}>
            <p className="font-bold text-[10px] uppercase mb-2" style={{ color: "#6b7280" }}>{stat.icon} {stat.label}</p>
            <p className="font-black text-3xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="px-4 md:px-8">
        <div className="flex border-b overflow-x-auto" style={{ borderColor: "#353535" }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="px-4 py-3 font-black uppercase text-xs whitespace-nowrap transition-colors border-b-2"
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "0.9rem",
                color: tab === t.id ? "#fff" : "#6b7280",
                borderColor: tab === t.id ? "#e31837" : "transparent",
                backgroundColor: "transparent",
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="py-6">
          {loading && (
            <div className="text-center py-12">
              <p className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>LOADING...</p>
            </div>
          )}

          {!loading && tab === "orders" && (
            <div className="overflow-x-auto">
              {orders.length === 0 ? (
                <p className="font-bold uppercase text-center py-12" style={{ color: "#6b7280" }}>No orders yet</p>
              ) : (
                <table className="w-full border-collapse" style={{ minWidth: 700 }}>
                  <thead>
                    <tr style={{ backgroundColor: "#0e0e0e" }}>
                      {["#", "Customer", "Items", "Total", "Payment", "Status", "Date", "Actions"].map((h) => (
                        <th key={h} style={thStyle}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id} style={{ borderBottom: "1px solid #1f2020" }}>
                        <td style={cellStyle}>
                          <span className="font-black" style={{ color: "#e31837" }}>#{order.id}</span>
                        </td>
                        <td style={cellStyle}>
                          <p className="font-bold text-white text-sm">{order.customerName}</p>
                          <p className="font-bold text-[11px]" style={{ color: "#6b7280" }}>{order.customerEmail}</p>
                          {order.customerPhone && <p className="font-bold text-[11px]" style={{ color: "#6b7280" }}>{order.customerPhone}</p>}
                        </td>
                        <td style={cellStyle}>
                          <p className="font-bold text-xs" style={{ color: "#9ca3af" }}>{order.items?.length || 0} item(s)</p>
                        </td>
                        <td style={cellStyle}>
                          <p className="font-black text-sm" style={{ color: "#e31837" }}>${Number(order.total).toFixed(2)}</p>
                          {Number(order.discount) > 0 && <p className="font-bold text-[10px]" style={{ color: "#22c55e" }}>-${Number(order.discount).toFixed(2)}</p>}
                        </td>
                        <td style={cellStyle}>
                          <span className="font-bold text-xs uppercase px-2 py-1" style={{ backgroundColor: order.paymentMethod === "cod" ? "rgba(245,158,11,0.1)" : "rgba(59,130,246,0.1)", color: order.paymentMethod === "cod" ? "#f59e0b" : "#3b82f6" }}>
                            {order.paymentMethod === "cod" ? "💵 COD" : "💳 Card"}
                          </span>
                        </td>
                        <td style={cellStyle}>
                          <select
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                            className="px-2 py-1 font-black uppercase text-xs border focus:outline-none"
                            style={{ backgroundColor: "#1f2020", borderColor: STATUS_COLORS[order.status] || "#353535", color: STATUS_COLORS[order.status] || "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                          >
                            {["pending", "processing", "shipped", "delivered", "cancelled"].map((s) => (
                              <option key={s} value={s} style={{ backgroundColor: "#131313" }}>{s.toUpperCase()}</option>
                            ))}
                          </select>
                        </td>
                        <td style={cellStyle}>
                          <p className="font-bold text-xs" style={{ color: "#6b7280" }}>{new Date(order.createdAt).toLocaleDateString()}</p>
                        </td>
                        <td style={cellStyle}>
                          <div className="flex gap-2 flex-wrap">
                            <button onClick={() => openWhatsApp(order)} className="px-2 py-1 font-black uppercase text-[10px] transition-colors" style={{ backgroundColor: "#25D366", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }} title="Send WhatsApp">
                              WA
                            </button>
                            <button onClick={() => deleteOrder(order.id)} className="px-2 py-1 font-black uppercase text-[10px] transition-colors hover:opacity-80" style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                              DEL
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {!loading && tab === "users" && (
            <div className="overflow-x-auto">
              {users.length === 0 ? (
                <p className="font-bold uppercase text-center py-12" style={{ color: "#6b7280" }}>No users yet</p>
              ) : (
                <table className="w-full border-collapse" style={{ minWidth: 600 }}>
                  <thead>
                    <tr style={{ backgroundColor: "#0e0e0e" }}>
                      {["#", "Email", "Name", "Role", "Verified", "Phone", "Joined", "Actions"].map((h) => (
                        <th key={h} style={thStyle}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} style={{ borderBottom: "1px solid #1f2020" }}>
                        <td style={cellStyle}><span className="font-black" style={{ color: "#e31837" }}>#{u.id}</span></td>
                        <td style={cellStyle}><p className="font-bold text-sm text-white">{u.email}</p></td>
                        <td style={cellStyle}><p className="font-bold text-sm" style={{ color: "#9ca3af" }}>{u.name || "—"}</p></td>
                        <td style={cellStyle}>
                          <span className="font-black uppercase text-[10px] px-2 py-1" style={{ backgroundColor: u.role === "admin" ? "rgba(227,24,55,0.15)" : "rgba(30,30,30,1)", color: u.role === "admin" ? "#e31837" : "#6b7280" }}>
                            {u.role}
                          </span>
                        </td>
                        <td style={cellStyle}><span style={{ color: u.isVerified ? "#22c55e" : "#e31837" }}>{u.isVerified ? "✓" : "✗"}</span></td>
                        <td style={cellStyle}><p className="font-bold text-xs" style={{ color: "#6b7280" }}>{u.phone || "—"}</p></td>
                        <td style={cellStyle}><p className="font-bold text-xs" style={{ color: "#6b7280" }}>{new Date(u.createdAt).toLocaleDateString()}</p></td>
                        <td style={cellStyle}>
                          {u.role !== "admin" && (
                            <button onClick={() => deleteUser(u.id)} className="px-2 py-1 font-black uppercase text-[10px] hover:opacity-80" style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>DEL</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {!loading && tab === "products" && (
            <div>
              {editingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ backgroundColor: "rgba(0,0,0,0.85)" }}>
                  <div className="w-full max-w-lg border-2 p-6" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
                    <h3 className="font-black uppercase text-white mb-4" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem" }}>EDIT PRODUCT</h3>
                    <div className="space-y-3">
                      {(["name", "subtitle", "price", "badge", "img", "category"] as const).map((field) => (
                        <div key={field}>
                          <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>{field}</label>
                          <input
                            className={inputCls}
                            style={inputSt}
                            value={String(editFields[field] ?? editingProduct[field] ?? "")}
                            onChange={(e) => setEditFields({ ...editFields, [field]: e.target.value })}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-4 mt-6">
                      <button onClick={saveProduct} className="flex-grow font-black uppercase py-3 text-white" style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>SAVE</button>
                      <button onClick={() => setEditingProduct(null)} className="px-6 py-3 font-black uppercase border-2" style={{ borderColor: "#353535", color: "#6b7280" }}>CANCEL</button>
                    </div>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="border p-4" style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e" }}>
                    <img src={product.img} alt={product.name} className="w-full h-32 object-cover mb-3" style={{ backgroundColor: "#2a2a2a" }} />
                    <p className="font-black uppercase text-white leading-tight" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>{product.name}</p>
                    <p className="font-bold text-xs mb-1" style={{ color: "#6b7280" }}>{product.subtitle}</p>
                    <p className="font-black text-lg mb-1" style={{ color: "#e31837" }}>${Number(product.price).toFixed(2)}</p>
                    <p className="font-bold text-[10px] uppercase mb-3" style={{ color: "#ad8886" }}>{product.category}{product.badge ? ` · ${product.badge}` : ""}</p>
                    <div className="flex gap-2">
                      <button onClick={() => { setEditingProduct(product); setEditFields({}); }} className="flex-grow font-black uppercase py-2 text-white text-xs" style={{ backgroundColor: "#3b82f6", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>EDIT</button>
                      <button onClick={() => deleteProduct(product.id)} className="px-4 py-2 font-black uppercase text-white text-xs hover:opacity-80" style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>DEL</button>
                    </div>
                  </div>
                ))}
                {products.length === 0 && <p className="font-bold uppercase col-span-3 text-center py-12" style={{ color: "#6b7280" }}>No products yet</p>}
              </div>
            </div>
          )}

          {!loading && tab === "coupons" && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem" }}>🎟️ COUPON MANAGEMENT</h2>
                <button
                  onClick={() => setCouponFormOpen((v) => !v)}
                  className="px-6 py-2 font-black uppercase text-white text-sm transition-colors"
                  style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                >
                  {couponFormOpen ? "✕ CANCEL" : "+ NEW COUPON"}
                </button>
              </div>

              {couponFormOpen && (
                <div className="border-2 p-6 mb-6" style={{ borderColor: "#e31837", backgroundColor: "#0e0e0e" }}>
                  <h3 className="font-black uppercase text-white mb-4" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>CREATE NEW COUPON</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Code *</label>
                      <input className={inputCls} style={inputSt} value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} placeholder="SAVE20" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Discount Type</label>
                      <select className={inputCls} style={{ ...inputSt, cursor: "pointer" }} value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}>
                        <option value="percentage" style={{ backgroundColor: "#131313" }}>Percentage (%)</option>
                        <option value="fixed" style={{ backgroundColor: "#131313" }}>Fixed Amount ($)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Discount Value *</label>
                      <input className={inputCls} style={inputSt} type="number" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })} placeholder={newCoupon.discountType === "percentage" ? "20" : "10.00"} min="0" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Min Order Amount ($)</label>
                      <input className={inputCls} style={inputSt} type="number" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })} placeholder="0" min="0" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Usage Limit (blank = unlimited)</label>
                      <input className={inputCls} style={inputSt} type="number" value={newCoupon.usageLimit} onChange={(e) => setNewCoupon({ ...newCoupon, usageLimit: e.target.value })} placeholder="100" min="1" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Expiry Date (blank = no expiry)</label>
                      <input className={inputCls} style={inputSt} type="date" value={newCoupon.expiresAt} onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })} />
                    </div>
                  </div>
                  <button onClick={createCoupon} className="mt-4 px-8 py-3 font-black uppercase text-white" style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                    CREATE COUPON →
                  </button>
                </div>
              )}

              <div className="overflow-x-auto">
                {coupons.length === 0 ? (
                  <p className="font-bold uppercase text-center py-12" style={{ color: "#6b7280" }}>No coupons yet. Create one above!</p>
                ) : (
                  <table className="w-full border-collapse" style={{ minWidth: 700 }}>
                    <thead>
                      <tr style={{ backgroundColor: "#0e0e0e" }}>
                        {["Code", "Discount", "Min Order", "Usage", "Expires", "Status", "Actions"].map((h) => (
                          <th key={h} style={thStyle}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {coupons.map((coupon) => (
                        <tr key={coupon.id} style={{ borderBottom: "1px solid #1f2020" }}>
                          <td style={cellStyle}>
                            <span className="font-black uppercase text-sm px-2 py-1" style={{ backgroundColor: "#1f2020", color: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>{coupon.code}</span>
                          </td>
                          <td style={cellStyle}>
                            <p className="font-black text-white">
                              {coupon.discountType === "percentage" ? `${Number(coupon.discountValue)}%` : `$${Number(coupon.discountValue).toFixed(2)}`}
                            </p>
                            <p className="font-bold text-[10px]" style={{ color: "#6b7280" }}>{coupon.discountType}</p>
                          </td>
                          <td style={cellStyle}>
                            <p className="font-bold text-sm" style={{ color: "#9ca3af" }}>{Number(coupon.minOrderAmount) > 0 ? `$${Number(coupon.minOrderAmount).toFixed(2)}` : "None"}</p>
                          </td>
                          <td style={cellStyle}>
                            <p className="font-bold text-sm text-white">{coupon.usedCount} / {coupon.usageLimit ?? "∞"}</p>
                          </td>
                          <td style={cellStyle}>
                            <p className="font-bold text-sm" style={{ color: "#9ca3af" }}>
                              {coupon.expiresAt ? new Date(coupon.expiresAt).toLocaleDateString() : "No expiry"}
                            </p>
                          </td>
                          <td style={cellStyle}>
                            <button
                              onClick={() => toggleCoupon(coupon.id, !coupon.isActive)}
                              className="px-3 py-1 font-black uppercase text-[10px]"
                              style={{
                                backgroundColor: coupon.isActive ? "rgba(34,197,94,0.15)" : "rgba(107,114,128,0.15)",
                                color: coupon.isActive ? "#22c55e" : "#6b7280",
                                border: `1px solid ${coupon.isActive ? "#22c55e" : "#6b7280"}`,
                                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                              }}
                            >
                              {coupon.isActive ? "ACTIVE" : "INACTIVE"}
                            </button>
                          </td>
                          <td style={cellStyle}>
                            <button onClick={() => deleteCoupon(coupon.id)} className="px-3 py-1 font-black uppercase text-[10px] hover:opacity-80" style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>DEL</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {!loading && tab === "content" && (
            <ContentEditor showToast={showToast} />
          )}
        </div>
      </div>
    </main>
  );
}

function ContentEditor({ showToast }: { showToast: (msg: string) => void }) {
  const [items, setItems] = useState<{ key: string; label: string; type: "text" | "image"; value: string }[]>([
    { key: "hero_headline", label: "Hero Headline", type: "text", value: "" },
    { key: "hero_subtext", label: "Hero Subtext", type: "text", value: "" },
    { key: "mission_headline", label: "Mission Headline", type: "text", value: "" },
    { key: "mission_body", label: "Mission Body Text", type: "text", value: "" },
    { key: "hero_image", label: "Hero Product Image URL", type: "image", value: "" },
  ]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/site-content", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.content) {
          setItems((prev) => prev.map((item) => {
            const found = d.content.find((c: { key: string; value: string }) => c.key === item.key);
            return found ? { ...item, value: found.value } : item;
          }));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function save(key: string, value: string, type: "text" | "image") {
    await fetch(`/api/admin/site-content/${key}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ value, type }),
    });
    showToast(`"${key}" saved!`);
  }

  if (loading) return <p className="font-bold uppercase" style={{ color: "#6b7280" }}>Loading content...</p>;

  return (
    <div className="space-y-6">
      {items.map((item) => (
        <div key={item.key} className="border p-6" style={{ backgroundColor: "#0e0e0e", borderColor: "#1f2020" }}>
          <label className="block font-black uppercase mb-3" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", color: "#fff", fontSize: "1rem" }}>
            {item.label}
            <span className="ml-3 font-bold text-[10px] tracking-widest" style={{ color: "#6b7280" }}>KEY: {item.key}</span>
          </label>
          {item.type === "image" ? (
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <input
                className="flex-grow px-4 py-3 font-bold text-sm focus:outline-none"
                style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1" }}
                value={item.value}
                onChange={(e) => setItems((prev) => prev.map((i) => i.key === item.key ? { ...i, value: e.target.value } : i))}
                placeholder="https://example.com/image.jpg"
              />
              {item.value && <img src={item.value} alt={item.label} className="w-24 h-24 object-contain border" style={{ borderColor: "#353535", backgroundColor: "#131313" }} />}
            </div>
          ) : (
            <textarea
              className="w-full px-4 py-3 font-bold text-sm focus:outline-none resize-none"
              style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1", minHeight: 80 }}
              value={item.value}
              onChange={(e) => setItems((prev) => prev.map((i) => i.key === item.key ? { ...i, value: e.target.value } : i))}
              placeholder={`Enter ${item.label}...`}
            />
          )}
          <button
            onClick={() => save(item.key, item.value, item.type)}
            className="mt-3 px-6 py-2 font-black uppercase text-white transition-colors"
            style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
          >
            SAVE
          </button>
        </div>
      ))}
    </div>
  );
}
