import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { Page } from "@/App";

interface AdminDashboardProps {
  setPage: (page: Page) => void;
}

type Tab = "orders" | "users" | "products" | "content" | "coupons" | "offers" | "shipping" | "mission" | "settings";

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
  description: string;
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

interface OfferRow {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  oldPrice: number;
  newPrice: number;
  save: string;
  desc: string;
  img: string;
  products: string[];
  isActive?: boolean;
  displayOrder?: number;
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
  const [categories, setCategories] = useState<{ id: number; name: string; label: string }[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [offersJson, setOffersJson] = useState("");
  const [offersMeta, setOffersMeta] = useState<{ countdownSeconds?: number; countdownTargetDate?: string; heroImage?: string; heroTitle?: string; heroSubtitle?: string; heroBadge?: string; promo1?: string; promo2?: string; promo3?: string; }>({});
  const [shippingSettings, setShippingSettings] = useState<{ shippingCost: number; freeShippingEnabled: boolean; freeShippingThreshold: number; deliveryLabel: string } | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editFields, setEditFields] = useState<Partial<Product>>({});
  const [toast, setToast] = useState("");
  const [newCoupon, setNewCoupon] = useState({ code: "", discountType: "percentage", discountValue: "", minOrderAmount: "", usageLimit: "", expiresAt: "" });
  const [couponFormOpen, setCouponFormOpen] = useState(false);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: "", subtitle: "", price: "", badge: "", img: "", category: "protein", description: "" });
  const [newCategory, setNewCategory] = useState({ name: "", label: "" });

  // ── Offers Panel State ──
  const [editingOffer, setEditingOffer] = useState<OfferRow | null>(null);
  const [offerDraft, setOfferDraft] = useState<OfferRow | null>(null);
  const [originalOffersSnapshot, setOriginalOffersSnapshot] = useState<string>("");
  const [originalMetaSnapshot, setOriginalMetaSnapshot] = useState<string>("");
  const [offerProductSearch, setOfferProductSearch] = useState("");
  const [offerSaving, setOfferSaving] = useState(false);
  const [offerImgUploading, setOfferImgUploading] = useState(false);
  const [offerErrors, setOfferErrors] = useState<Record<string, string>>({});
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // ── Mission Panel State ──
  const [missionDraft, setMissionDraft] = useState<Record<string, string>>({});
  const [originalMissionSnapshot, setOriginalMissionSnapshot] = useState<string>("");
  const [missionSaving, setMissionSaving] = useState(false);
  const [missionImgUploading, setMissionImgUploading] = useState<Record<string, boolean>>({});

  // ── Settings Panel State ──
  const [settingsDraft, setSettingsDraft] = useState({ footer_instagram: "", footer_facebook: "" });
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordSaving, setPasswordSaving] = useState(false);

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

  const fetchCategories = useCallback(async () => {
    const res = await fetch("/api/admin/categories", { credentials: "include" });
    if (res.ok) {
      const d = await res.json();
      // api returns categories array directly: { categories } or array. Normalize:
      setCategories((d as any).categories ?? d);
    }
  }, []);


  const fetchCoupons = useCallback(async () => {
    const res = await fetch("/api/admin/coupons", { credentials: "include" });
    if (res.ok) { const d = await res.json(); setCoupons(d.coupons); }
  }, []);

  const fetchOffers = useCallback(async () => {
    const res = await fetch("/api/admin/offers", { credentials: "include" });
    if (res.ok) {
      const d = await res.json();
      const offersData = d.offers || [];
      const metaData = d.meta || {};
      setOffers(offersData);
      setOffersMeta(metaData);
      setOffersJson(JSON.stringify(offersData, null, 2));
      setOriginalOffersSnapshot(JSON.stringify(offersData));
      setOriginalMetaSnapshot(JSON.stringify(metaData));
    }
  }, []);

  const fetchShippingSettings = useCallback(async () => {
    const res = await fetch('/api/admin/shipping-settings', { credentials: 'include' });
    if (res.ok) {
      const d = await res.json();
      setShippingSettings(d.settings || null);
    }
  }, []);

  const fetchMission = useCallback(async () => {
    const res = await fetch("/api/admin/site-content", { credentials: "include" });
    if (res.ok) {
      const d = await res.json();
      const contentList = d.content || [];
      const missionKeys = [
        "mission_title1", "mission_title2", "mission_body", "mission_cta", "mission_hero_image",
        "quality_title", "quality_accent",
        "quality1_title", "quality1_desc",
        "quality2_title", "quality2_desc",
        "quality3_title", "quality3_desc",
        "athletes_title", "athlete_name", "athlete_tag",
        "athlete1_image", "athlete2_image", "athlete3_text", "athlete3_image", "athlete4_image",
        "mission_banner_title", "mission_banner_sub",
        "brand_name", "footer_tagline", "footer_copyright"
      ];
      const defaults: Record<string, string> = {
        mission_title1: "WHY TAKE MORE",
        mission_title2: "WHEN ONE IS ENOUGH?",
        mission_body: "We don't do \"filler.\" We don't do \"proprietary blends.\" We do pure, unadulterated efficiency. One Scoop is a testament to the power of concentration. If you need more, you're not training hard enough.",
        mission_cta: "GET THE EDGE",
        mission_hero_image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDBa4IWv_kZerE6-yegxyrK0GmdMBpAclmedfWBUWmEdpyVsa5KemQqoTs4DeRfu408tD_PiuO2WtG6t6bdY-AHfXW9mPcttV7d4ewAVhTZzTdd_8MgGJq_ZbvAksMRbY6n0Qdyv8dWFYc_92MwF3kMH4cOS5WjAl6j9tyPNkQ3-reOFjZ0OKYL_R0CxEMmczokrdQ2FeQ_99ccfyHAOO76STKINZy889XCGbymF_tPW5ep3synf7MOhYAQYujcLCb0wjz4v0jzHlKH",
        quality_title: "BIO-ENGINEERED ",
        quality_accent: "PRECISION",
        quality1_title: "Zero Fillers",
        quality1_desc: "Every milligram is active. We've eliminated the fluff that plagues the industry, delivering only what fuels your muscle fibers and cognitive focus.",
        quality2_title: "Lab Verified",
        quality2_desc: "Third-party tested for purity and potency. We don't ask for trust; we provide the data. Every batch is analyzed for 100% label accuracy.",
        quality3_title: "Rapid Kinetic",
        quality3_desc: "Optimized absorption rates ensure nutrients hit your bloodstream when you need them most. No lag, no crash, just sustained power.",
        athletes_title: "THE ONE SCOOP ELITE",
        athlete_name: "ALEX \"THE UNIT\" VANCE",
        athlete_tag: "Pro Division",
        athlete1_image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCh9YdPRJr-Pi9aZgFVd48UKMbj1l9L-2MbazLRpUOfOBnIJ4sgiEhu2nvHOWQ3INlFqZTfgVamb0-H1oPWUgJ08vZ12XwYQNqb4rf3M4hNxrGdMOAmWKGsVv2IfXsg2QOJZhOHPFdOPgyuxto706qADAwPjU7Jks-mpbs5eQtbdvvuU1kHgWGIEpDb1WkimYjNQJrF1ARU7WdHd-92UufOHssYM1ACAdk03gW5BavIMTfGcclt8lc5rDY_d_Ul9DxbIx-O1fQrZUue",
        athlete2_image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCxBXBGlKBeNmUAE2ELvg1k6zvHfgMkR63YMonGoK1lvts86H5iRL0UJ1dikOMdveR28NvHS72VS_B3HJFjXzg--NPShPcCBvRgVNezxtVME6BowY94-ncz-D6lTOAnJjILH5W1Yi_0_msG-189aUz5mCZBMchbH0_K7rYwUzdDyTDUFi0ijprdJ9bHQ9VJ_fBTnj_zNJlGxC0waHteK0y4Kp-BJmPS5mZ8h2CUbam5qWIGrOXL7_Zp8ogsZ1PxEgXQPvDO8fYbg_N_",
        athlete3_text: "LIMITLESS",
        athlete3_image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDpcC8tuch20N2hZr3hlmhy6B3uFvX_chxH4I09991A74titvndiUDqfX-Ajesida0f4rkVDTIwVDa26-kSxgXy0udKgX8v7aW_b68DdqhmMQ7WlCSIeeedF_aMNwCFC0F0SbLXOC00yCUAXeEThO5l4_tOeHzkSTFvFVMVmXYxPvA9wFQ2Q8A28rr-MCX4Jmb9Kfd97O5XJHthSBV2aT1JWjHjkgbG0P4DGNQPAOSGNe8lyjfC8elwU1ZPC8Mqw750s0VRtSclMBzY",
        athlete4_image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCIMQHeHpIB2qKO9_gLWnrMIoPGJLxAEPUuJOpsWOBOwLsmwEeroyl82tarAYVtDrfq0Rfs3ldUsWaQKPvN0tlk2Xt_4DmBDAG_Y75X1-is90OyyThg10vygrPSXfwea1kARfCDpEdMmLV1i8OjzTBFOckoO1mh9G0lCtaXkRqVMMrD2xvwN5yWIk7wuv5DcvTx7UtDhKJLTMy4hi24kxIHXijfBfizWATs0yRAK3D1sDslp2iNE4UUKJJ453cpejvyy8ElTEdTSG",
        mission_banner_title: "JOIN THE ELITE",
        mission_banner_sub: "NO WEAKNESS. NO EXCUSES.",
        brand_name: "ONE SCOOP",
        footer_tagline: "Efficiency is the only metric that matters. Fuel your performance with the most concentrated formulas on the planet.",
        footer_copyright: "© 2024 ONE SCOOP NUTRITION. NO WEAKNESS."
      };
      const currentVals: Record<string, string> = {};
      missionKeys.forEach(k => {
        const found = contentList.find((c: any) => c.key === k);
        currentVals[k] = found ? found.value : (defaults[k] || "");
      });
      setMissionDraft(currentVals);
      setOriginalMissionSnapshot(JSON.stringify(currentVals));
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    const res = await fetch("/api/admin/site-content", { credentials: "include" });
    if (res.ok) {
      const d = await res.json();
      const contentList = d.content || [];
      const ig = contentList.find((c: any) => c.key === "footer_instagram")?.value || "";
      const fb = contentList.find((c: any) => c.key === "footer_facebook")?.value || "";
      setSettingsDraft({ footer_instagram: ig, footer_facebook: fb });
    }
  }, []);

  async function saveSettings() {
    setSettingsSaving(true);
    try {
      await fetch("/api/admin/site-content/footer_instagram", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ value: settingsDraft.footer_instagram, type: "text" }),
      });
      await fetch("/api/admin/site-content/footer_facebook", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ value: settingsDraft.footer_facebook, type: "text" }),
      });
      showToast("Settings saved successfully!");
    } catch (err) {
      showToast("Failed to save settings");
    } finally {
      setSettingsSaving(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      showToast("All fields are required");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast("Passwords do not match");
      return;
    }
    setPasswordSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Password change failed");
      } else {
        showToast("Password changed successfully!");
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } catch (err) {
      showToast("Failed to change password");
    } finally {
      setPasswordSaving(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    const fetchers: Record<Tab, () => Promise<void>> = {
      orders: fetchOrders,
      users: fetchUsers,
      products: async () => {
        await Promise.all([fetchProducts(), fetchCategories()]);
      },
      content: async () => { },
      shipping: async () => { await fetchShippingSettings(); },
      coupons: fetchCoupons,
      offers: async () => {
        await Promise.all([fetchOffers(), fetchProducts()]);
      },
      mission: fetchMission,
      settings: fetchSettings,
    };
    fetchers[tab]().finally(() => setLoading(false));
  }, [tab, fetchOrders, fetchUsers, fetchProducts, fetchCategories, fetchCoupons, fetchOffers, fetchMission, fetchSettings]);

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#131313" }}>
        <p className="font-black text-white uppercase text-2xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>ACCESS DENIED</p>
      </div>
    );
  }

  async function uploadImageFile(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append("image", file);
    showToast("Uploading image...");
    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        showToast("Image uploaded successfully!");
        return data.url;
      } else {
        const data = await res.json();
        showToast(data.error || "Upload failed");
        return null;
      }
    } catch (err) {
      showToast("Error uploading image");
      return null;
    }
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

  async function createProduct() {
    if (!newProduct.name || !newProduct.price || !newProduct.img) {
      showToast("Name, price, and image are required");
      return;
    }
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        ...newProduct,
        price: Number(newProduct.price)
      })
    });
    if (res.ok) {
      const data = await res.json();
      setProducts((prev) => [...prev, data.product]);
      setNewProduct({ name: "", subtitle: "", price: "", badge: "", img: "", category: categories[0]?.name || "protein", description: "" });
      setProductFormOpen(false);
      showToast("Product created!");
    } else {
      const data = await res.json();
      showToast(data.error || "Failed to create product");
    }
  }

  async function createCategory() {
    if (!newCategory.name || !newCategory.label) {
      showToast("Name and label are required");
      return;
    }
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(newCategory)
    });
    if (res.ok) {
      const data = await res.json();
      setCategories((prev) => [...prev, data.category]);
      setNewCategory({ name: "", label: "" });
      setCategoryFormOpen(false);
      showToast("Category created!");
    } else {
      const data = await res.json();
      showToast(data.error || "Failed to create category");
    }
  }

  async function deleteCategory(id: number) {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "DELETE",
      credentials: "include"
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast("Category deleted");
    } else {
      const data = await res.json();
      alert(data.error || "Failed to delete category");
    }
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
    { id: "offers", label: "OFFERS", icon: "🔥" },
    { id: "mission", label: "MISSION", icon: "🎯" },
    { id: "shipping", label: "SHIPPING", icon: "🚚" },
    { id: "content", label: "CONTENT", icon: "✏️" },
    { id: "settings", label: "SETTINGS", icon: "⚙️" },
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
                          <div className="space-y-1.5 max-w-[240px]">
                            {order.items && Array.isArray(order.items) ? (
                              (order.items as any[]).map((item, idx) => (
                                <div key={idx} className="text-xs font-bold leading-tight uppercase" style={{ color: "#e4e2e1" }}>
                                  <span style={{ color: "#e31837" }}>{item.quantity}x</span> {item.name}
                                </div>
                              ))
                            ) : (
                              <p className="text-xs uppercase" style={{ color: "#6b7280" }}>No items</p>
                            )}
                          </div>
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

          {!loading && tab === "offers" && (() => {
            // ── Computed values ──
            const hasUnsavedChanges = JSON.stringify(offers) !== originalOffersSnapshot || JSON.stringify(offersMeta) !== originalMetaSnapshot;
            const sortedOffers = [...offers].sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));

            // ── Offer validation ──
            function validateOffer(draft: OfferRow): Record<string, string> {
              const errs: Record<string, string> = {};
              if (!draft.title.trim()) errs.title = "Title is required";
              if (!draft.newPrice || draft.newPrice <= 0) errs.newPrice = "New price must be greater than 0";
              if (draft.oldPrice > 0 && draft.newPrice > draft.oldPrice) errs.newPrice = "New price cannot exceed old price";
              if (draft.products.length === 0 && draft.tag?.toLowerCase().includes("bundle")) errs.products = "Bundle offers must have at least 1 linked product";
              return errs;
            }

            // ── Auto-compute savings ──
            function computeSave(oldP: number, newP: number): string {
              if (!oldP || oldP <= 0 || !newP || newP <= 0 || newP >= oldP) return "";
              const amt = (oldP - newP).toFixed(2);
              const pct = Math.round(((oldP - newP) / oldP) * 100);
              return `SAVE $${amt} (${pct}%)`;
            }

            function openOfferModal(offer: OfferRow | null) {
              if (offer) {
                setOfferDraft({ ...offer });
                setEditingOffer(offer);
              } else {
                const nextId = offers.length > 0 ? Math.max(...offers.map(o => o.id)) + 1 : 1;
                const newOffer: OfferRow = {
                  id: nextId, tag: "NEW", title: "", subtitle: "", oldPrice: 0, newPrice: 0,
                  save: "", desc: "", img: "", products: [], isActive: true, displayOrder: offers.length + 1
                };
                setOfferDraft(newOffer);
                setEditingOffer(null);
              }
              setOfferErrors({});
              setOfferProductSearch("");
            }

            function closeOfferModal() {
              setOfferDraft(null);
              setEditingOffer(null);
              setOfferErrors({});
              setOfferProductSearch("");
            }

            function saveOfferDraft() {
              if (!offerDraft) return;
              const errs = validateOffer(offerDraft);
              if (Object.keys(errs).length > 0) { setOfferErrors(errs); return; }
              setOfferErrors({});
              const updated = { ...offerDraft, save: computeSave(offerDraft.oldPrice, offerDraft.newPrice) || offerDraft.save };
              if (editingOffer) {
                setOffers(prev => prev.map(o => o.id === updated.id ? updated : o));
              } else {
                setOffers(prev => [...prev, updated]);
              }
              showToast(editingOffer ? "Offer updated" : "New offer created");
              closeOfferModal();
            }

            async function saveAllOffers() {
              setOfferSaving(true);
              try {
                const res = await fetch('/api/admin/offers', {
                  method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                  body: JSON.stringify({ offers, meta: offersMeta })
                });
                if (res.ok) {
                  const d = await res.json();
                  const offersData = d.offers || [];
                  const metaData = d.meta || {};
                  setOffers(offersData);
                  setOffersMeta(metaData);
                  setOffersJson(JSON.stringify(offersData, null, 2));
                  setOriginalOffersSnapshot(JSON.stringify(offersData));
                  setOriginalMetaSnapshot(JSON.stringify(metaData));
                  showToast("All offers saved successfully!");
                } else {
                  const err = await res.json();
                  showToast(err.error || "Failed to save offers");
                }
              } catch {
                showToast("Save failed - network error");
              } finally {
                setOfferSaving(false);
              }
            }

            function discardChanges() {
              try {
                setOffers(JSON.parse(originalOffersSnapshot || "[]"));
                setOffersMeta(JSON.parse(originalMetaSnapshot || "{}"));
                showToast("Changes discarded");
              } catch { showToast("Could not discard changes"); }
            }

            function confirmDeleteOffer(id: number) { setDeleteConfirmId(id); }

            function executeDeleteOffer() {
              if (deleteConfirmId === null) return;
              setOffers(prev => prev.filter(o => o.id !== deleteConfirmId));
              showToast("Offer deleted");
              setDeleteConfirmId(null);
            }

            function toggleOfferActive(id: number) {
              setOffers(prev => prev.map(o => o.id === id ? { ...o, isActive: !(o.isActive !== false) } : o));
            }

            function moveOffer(id: number, direction: "up" | "down") {
              const idx = sortedOffers.findIndex(o => o.id === id);
              if (idx < 0) return;
              const swapIdx = direction === "up" ? idx - 1 : idx + 1;
              if (swapIdx < 0 || swapIdx >= sortedOffers.length) return;
              const currentOrder = sortedOffers[idx].displayOrder ?? idx;
              const swapOrder = sortedOffers[swapIdx].displayOrder ?? swapIdx;
              setOffers(prev => prev.map(o => {
                if (o.id === sortedOffers[idx].id) return { ...o, displayOrder: swapOrder };
                if (o.id === sortedOffers[swapIdx].id) return { ...o, displayOrder: currentOrder };
                return o;
              }));
            }

            // ── Filtered products for checklist ──
            const filteredChecklistProducts = products.filter(p =>
              !offerProductSearch.trim() || p.name.toLowerCase().includes(offerProductSearch.trim().toLowerCase())
            );

            return (
            <div>
              {/* ── Unsaved Changes Banner ── */}
              {hasUnsavedChanges && (
                <div
                  style={{
                    position: "sticky", top: 60, zIndex: 30,
                    background: "linear-gradient(135deg, #1a1207 0%, #2d1f0a 100%)",
                    border: "1px solid #f59e0b", borderRadius: 8,
                    padding: "12px 20px", marginBottom: 16,
                    display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12,
                    animation: "fadeInDown 0.3s ease"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 20 }}>⚠️</span>
                    <div>
                      <p style={{ color: "#f59e0b", fontWeight: 800, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Unsaved Changes
                      </p>
                      <p style={{ color: "#d4a94a", fontSize: 11, fontWeight: 600 }}>
                        You have pending modifications. Save or discard before leaving.
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={discardChanges}
                      style={{
                        padding: "8px 20px", fontWeight: 800, fontSize: 12, textTransform: "uppercase",
                        backgroundColor: "transparent", border: "1px solid #6b7280", color: "#9ca3af",
                        cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.05em"
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = "#e31837"; e.currentTarget.style.color = "#e31837"; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = "#6b7280"; e.currentTarget.style.color = "#9ca3af"; }}
                    >
                      Discard
                    </button>
                    <button
                      onClick={saveAllOffers}
                      disabled={offerSaving}
                      style={{
                        padding: "8px 24px", fontWeight: 900, fontSize: 12, textTransform: "uppercase",
                        backgroundColor: "#22c55e", color: "#fff", border: "none",
                        cursor: offerSaving ? "not-allowed" : "pointer", opacity: offerSaving ? 0.6 : 1,
                        transition: "all 0.2s", letterSpacing: "0.05em"
                      }}
                    >
                      {offerSaving ? "Saving..." : "Save All Changes"}
                    </button>
                  </div>
                </div>
              )}

              {/* ── Header ── */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
                <div>
                  <h2
                    style={{
                      fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.8rem",
                      fontWeight: 900, color: "#fff", textTransform: "uppercase", lineHeight: 1, margin: 0
                    }}
                  >
                    🔥 Offers Campaign
                  </h2>
                  <p style={{ color: "#6b7280", fontSize: 12, fontWeight: 600, marginTop: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    {offers.length} offer{offers.length !== 1 ? "s" : ""} · {offers.filter(o => o.isActive !== false).length} active
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    onClick={() => { setLoading(true); fetchOffers().finally(() => setLoading(false)); }}
                    style={{
                      padding: "8px 16px", fontWeight: 800, fontSize: 11, textTransform: "uppercase",
                      backgroundColor: "#1f2020", border: "1px solid #353535", color: "#9ca3af",
                      cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.05em"
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = "#e31837"; e.currentTarget.style.color = "#fff"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "#353535"; e.currentTarget.style.color = "#9ca3af"; }}
                  >
                    ↻ Reload
                  </button>
                  <button
                    onClick={saveAllOffers}
                    disabled={offerSaving || !hasUnsavedChanges}
                    style={{
                      padding: "8px 20px", fontWeight: 900, fontSize: 11, textTransform: "uppercase",
                      backgroundColor: hasUnsavedChanges ? "#22c55e" : "#1f2020", color: "#fff", border: "none",
                      cursor: hasUnsavedChanges && !offerSaving ? "pointer" : "not-allowed",
                      opacity: hasUnsavedChanges ? 1 : 0.4, transition: "all 0.2s", letterSpacing: "0.05em"
                    }}
                  >
                    {offerSaving ? "⏳ Saving..." : "💾 Save"}
                  </button>
                  <button
                    onClick={() => openOfferModal(null)}
                    style={{
                      padding: "8px 20px", fontWeight: 900, fontSize: 11, textTransform: "uppercase",
                      backgroundColor: "#e31837", color: "#fff", border: "none",
                      cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.05em"
                    }}
                  >
                    + New Offer
                  </button>
                </div>
              </div>

              {/* ── Campaign Settings ── */}
              <div style={{
                backgroundColor: "#0e0e0e", border: "1px solid #1f2020", borderRadius: 8,
                padding: 20, marginBottom: 24
              }}>
                <h3 style={{
                  fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.1rem",
                  fontWeight: 900, color: "#fff", textTransform: "uppercase", marginBottom: 16,
                  display: "flex", alignItems: "center", gap: 8
                }}>
                  <span style={{ color: "#e31837" }}>⚙</span> Campaign Settings
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Hero Title</label>
                    <input value={offersMeta.heroTitle || ""} onChange={e => setOffersMeta(prev => ({ ...prev, heroTitle: e.target.value }))} className={inputCls} style={inputSt} placeholder="FUEL UP.\nPAY LESS." />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Hero Subtitle</label>
                    <input value={offersMeta.heroSubtitle || ""} onChange={e => setOffersMeta(prev => ({ ...prev, heroSubtitle: e.target.value }))} className={inputCls} style={inputSt} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Hero Badge</label>
                    <input value={offersMeta.heroBadge || ""} onChange={e => setOffersMeta(prev => ({ ...prev, heroBadge: e.target.value }))} className={inputCls} style={inputSt} placeholder="LIMITED TIME OFFERS" />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Countdown Target Date</label>
                    <input type="datetime-local" value={offersMeta.countdownTargetDate || ""} onChange={e => setOffersMeta(prev => ({ ...prev, countdownTargetDate: e.target.value }))} className={inputCls} style={inputSt} />
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Hero Image</label>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input value={offersMeta.heroImage || ""} onChange={e => setOffersMeta(prev => ({ ...prev, heroImage: e.target.value }))} className={inputCls} style={{ ...inputSt, flex: 1 }} placeholder="URL or upload" />
                      {offersMeta.heroImage && (
                        <img src={offersMeta.heroImage} alt="Hero" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 4, border: "1px solid #353535" }} />
                      )}
                    </div>
                    <input type="file" accept="image/*" onChange={async e => {
                      const file = e.target.files?.[0]; if (!file) return;
                      const url = await uploadImageFile(file);
                      if (url) setOffersMeta(prev => ({ ...prev, heroImage: url }));
                    }} style={{ marginTop: 6, fontSize: 11, color: "#ad8886", cursor: "pointer" }} />
                  </div>
                </div>

                {/* Promo Strip */}
                <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid #1f2020" }}>
                  <h4 style={{ fontSize: 11, fontWeight: 800, color: "#ad8886", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 12 }}>
                    Promo Strip Items
                  </h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
                    {(["promo1", "promo2", "promo3"] as const).map((key, i) => (
                      <div key={key}>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", marginBottom: 4 }}>Promo {i + 1}</label>
                        <input value={(offersMeta as any)[key] || ""} onChange={e => setOffersMeta(prev => ({ ...prev, [key]: e.target.value }))} className={inputCls} style={inputSt} placeholder={["🚚 FREE SHIPPING...", "🔬 100% LAB VERIFIED...", "🔄 30-DAY GUARANTEE..."][i]} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── Offers Grid ── */}
              {sortedOffers.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 20px" }}>
                  <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.3 }}>🔥</div>
                  <p style={{ color: "#6b7280", fontWeight: 700, fontSize: 14, textTransform: "uppercase" }}>No offers configured</p>
                  <p style={{ color: "#4b5563", fontSize: 12, marginTop: 4 }}>Create your first promotional offer above</p>
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                  {sortedOffers.map((of, idx) => {
                    const isActive = of.isActive !== false;
                    return (
                      <div
                        key={of.id}
                        style={{
                          backgroundColor: "#0e0e0e", border: `1px solid ${isActive ? "#1f2020" : "#2a1a1a"}`,
                          borderRadius: 10, overflow: "hidden", transition: "all 0.3s",
                          opacity: isActive ? 1 : 0.55, position: "relative"
                        }}
                      >
                        {/* Image */}
                        <div style={{ position: "relative", height: 160, backgroundColor: "#1f2020" }}>
                          {of.img ? (
                            <img src={of.img} alt={of.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#353535", fontSize: 36 }}>📷</div>
                          )}
                          {/* Tag badge */}
                          <span style={{
                            position: "absolute", top: 8, left: 8, padding: "3px 10px",
                            backgroundColor: "#e31837", color: "#fff", fontWeight: 900, fontSize: 10,
                            textTransform: "uppercase", letterSpacing: "0.05em"
                          }}>{of.tag}</span>
                          {/* Order badge */}
                          <span style={{
                            position: "absolute", top: 8, right: 8, width: 28, height: 28, borderRadius: "50%",
                            backgroundColor: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)", color: "#fff",
                            fontWeight: 900, fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center",
                            fontFamily: "'Bebas Neue', 'Inter', sans-serif"
                          }}>#{of.displayOrder ?? idx + 1}</span>
                          {/* Inactive overlay */}
                          {!isActive && (
                            <div style={{
                              position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.5)",
                              display: "flex", alignItems: "center", justifyContent: "center"
                            }}>
                              <span style={{ color: "#e31837", fontWeight: 900, fontSize: 14, textTransform: "uppercase", letterSpacing: "0.1em" }}>INACTIVE</span>
                            </div>
                          )}
                        </div>

                        {/* Content */}
                        <div style={{ padding: "14px 16px 16px" }}>
                          <h4 style={{
                            fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.3rem",
                            fontWeight: 900, color: "#fff", textTransform: "uppercase", lineHeight: 1.1,
                            margin: 0, marginBottom: 2
                          }}>{of.title || "Untitled"}</h4>
                          {of.subtitle && (
                            <p style={{ fontSize: 11, fontWeight: 700, color: "#ad8886", textTransform: "uppercase", marginBottom: 6 }}>{of.subtitle}</p>
                          )}
                          {of.desc && (
                            <p style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5, marginBottom: 8, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as any }}>{of.desc}</p>
                          )}

                          {/* Price row */}
                          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 10 }}>
                            <span style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem", fontWeight: 900, color: "#e31837" }}>${Number(of.newPrice).toFixed(2)}</span>
                            {of.oldPrice > 0 && <span style={{ fontSize: 13, fontWeight: 700, color: "#6b7280", textDecoration: "line-through" }}>${Number(of.oldPrice).toFixed(2)}</span>}
                            {of.save && <span style={{ fontSize: 10, fontWeight: 800, color: "#22c55e", textTransform: "uppercase" }}>{of.save}</span>}
                          </div>

                          {/* Products */}
                          {of.products.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 12 }}>
                              {of.products.slice(0, 3).map(p => (
                                <span key={p} style={{ padding: "2px 8px", fontSize: 10, fontWeight: 700, backgroundColor: "rgba(227,24,55,0.1)", color: "#e4e2e1", borderRadius: 3, textTransform: "uppercase" }}>
                                  {p}
                                </span>
                              ))}
                              {of.products.length > 3 && (
                                <span style={{ padding: "2px 8px", fontSize: 10, fontWeight: 700, color: "#6b7280" }}>+{of.products.length - 3} more</span>
                              )}
                            </div>
                          )}

                          {/* Actions */}
                          <div style={{ display: "flex", gap: 6, alignItems: "center", borderTop: "1px solid #1f2020", paddingTop: 12 }}>
                            {/* Active Toggle */}
                            <button
                              onClick={() => toggleOfferActive(of.id)}
                              style={{
                                width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer",
                                backgroundColor: isActive ? "#22c55e" : "#353535", position: "relative",
                                transition: "background-color 0.3s", flexShrink: 0
                              }}
                              title={isActive ? "Deactivate" : "Activate"}
                            >
                              <div style={{
                                width: 18, height: 18, borderRadius: "50%", backgroundColor: "#fff",
                                position: "absolute", top: 3, left: isActive ? 23 : 3,
                                transition: "left 0.3s", boxShadow: "0 1px 3px rgba(0,0,0,0.3)"
                              }} />
                            </button>
                            {/* Move Up/Down */}
                            <button onClick={() => moveOffer(of.id, "up")} disabled={idx === 0}
                              style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#1f2020", border: "1px solid #353535", color: idx === 0 ? "#353535" : "#9ca3af", cursor: idx === 0 ? "not-allowed" : "pointer", fontSize: 12, borderRadius: 4 }}
                              title="Move up">▲</button>
                            <button onClick={() => moveOffer(of.id, "down")} disabled={idx === sortedOffers.length - 1}
                              style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#1f2020", border: "1px solid #353535", color: idx === sortedOffers.length - 1 ? "#353535" : "#9ca3af", cursor: idx === sortedOffers.length - 1 ? "not-allowed" : "pointer", fontSize: 12, borderRadius: 4 }}
                              title="Move down">▼</button>
                            <div style={{ flex: 1 }} />
                            {/* Edit */}
                            <button onClick={() => openOfferModal(of)}
                              style={{
                                padding: "6px 14px", fontWeight: 800, fontSize: 10, textTransform: "uppercase",
                                backgroundColor: "#3b82f6", color: "#fff", border: "none", cursor: "pointer",
                                borderRadius: 4, transition: "all 0.2s", letterSpacing: "0.05em"
                              }}>Edit</button>
                            {/* Delete */}
                            <button onClick={() => confirmDeleteOffer(of.id)}
                              style={{
                                padding: "6px 14px", fontWeight: 800, fontSize: 10, textTransform: "uppercase",
                                backgroundColor: "rgba(227,24,55,0.15)", color: "#e31837", border: "1px solid rgba(227,24,55,0.3)",
                                cursor: "pointer", borderRadius: 4, transition: "all 0.2s", letterSpacing: "0.05em"
                              }}>Del</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ── Delete Confirmation Dialog ── */}
              {deleteConfirmId !== null && (
                <div style={{
                  position: "fixed", inset: 0, zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center",
                  backgroundColor: "rgba(0,0,0,0.85)", backdropFilter: "blur(4px)"
                }} onClick={() => setDeleteConfirmId(null)}>
                  <div onClick={e => e.stopPropagation()} style={{
                    backgroundColor: "#0e0e0e", border: "2px solid #e31837", borderRadius: 12,
                    padding: "32px 28px", maxWidth: 400, width: "90%", textAlign: "center"
                  }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>🗑️</div>
                    <h3 style={{
                      fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.4rem", fontWeight: 900,
                      color: "#fff", textTransform: "uppercase", marginBottom: 8
                    }}>Delete This Offer?</h3>
                    <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 24, lineHeight: 1.5 }}>
                      This action cannot be undone. The offer will be permanently removed after you save.
                    </p>
                    <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                      <button onClick={() => setDeleteConfirmId(null)} style={{
                        padding: "10px 24px", fontWeight: 800, fontSize: 12, textTransform: "uppercase",
                        backgroundColor: "transparent", border: "1px solid #353535", color: "#9ca3af", cursor: "pointer"
                      }}>Cancel</button>
                      <button onClick={executeDeleteOffer} style={{
                        padding: "10px 24px", fontWeight: 900, fontSize: 12, textTransform: "uppercase",
                        backgroundColor: "#e31837", color: "#fff", border: "none", cursor: "pointer"
                      }}>Delete</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Edit / Create Offer Modal ── */}
              {offerDraft && (
                <div style={{
                  position: "fixed", inset: 0, zIndex: 55, display: "flex", alignItems: "center", justifyContent: "center",
                  backgroundColor: "rgba(0,0,0,0.85)", backdropFilter: "blur(4px)"
                }} onClick={closeOfferModal}>
                  <div onClick={e => e.stopPropagation()} style={{
                    backgroundColor: "#0e0e0e", border: "2px solid #e31837", borderRadius: 12,
                    width: "95%", maxWidth: 680, maxHeight: "90vh", overflowY: "auto", padding: 0
                  }}>
                    {/* Modal Header */}
                    <div style={{
                      padding: "20px 24px 16px", borderBottom: "1px solid #1f2020",
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      position: "sticky", top: 0, backgroundColor: "#0e0e0e", zIndex: 2
                    }}>
                      <h3 style={{
                        fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.4rem", fontWeight: 900,
                        color: "#fff", textTransform: "uppercase", margin: 0
                      }}>
                        {editingOffer ? "✏️ Edit Offer" : "🆕 Create Offer"}
                      </h3>
                      <button onClick={closeOfferModal} style={{
                        width: 32, height: 32, borderRadius: "50%", backgroundColor: "#1f2020", border: "none",
                        color: "#9ca3af", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
                      }}>✕</button>
                    </div>

                    {/* Modal Body */}
                    <div style={{ padding: "20px 24px 24px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
                        {/* Title */}
                        <div style={{ gridColumn: "span 2" }}>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Title *</label>
                          <input value={offerDraft.title} onChange={e => { setOfferDraft(d => d ? { ...d, title: e.target.value } : d); setOfferErrors(prev => { const c = { ...prev }; delete c.title; return c; }); }} className={inputCls} style={{ ...inputSt, borderColor: offerErrors.title ? "#e31837" : "#353535" }} placeholder="Summer Power Bundle" />
                          {offerErrors.title && <p style={{ color: "#e31837", fontSize: 11, fontWeight: 700, marginTop: 4 }}>{offerErrors.title}</p>}
                        </div>

                        {/* Tag */}
                        <div>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Tag / Badge</label>
                          <input value={offerDraft.tag} onChange={e => setOfferDraft(d => d ? { ...d, tag: e.target.value } : d)} className={inputCls} style={inputSt} placeholder="BUNDLE" />
                        </div>

                        {/* Subtitle */}
                        <div>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Subtitle</label>
                          <input value={offerDraft.subtitle} onChange={e => setOfferDraft(d => d ? { ...d, subtitle: e.target.value } : d)} className={inputCls} style={inputSt} placeholder="BEST VALUE DEAL" />
                        </div>

                        {/* Old Price */}
                        <div>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Old Price ($)</label>
                          <input type="number" min="0" step="0.01" value={offerDraft.oldPrice || ""} onChange={e => setOfferDraft(d => d ? { ...d, oldPrice: Number(e.target.value) || 0 } : d)} className={inputCls} style={inputSt} placeholder="99.99" />
                        </div>

                        {/* New Price */}
                        <div>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>New Price ($) *</label>
                          <input type="number" min="0" step="0.01" value={offerDraft.newPrice || ""} onChange={e => { setOfferDraft(d => d ? { ...d, newPrice: Number(e.target.value) || 0 } : d); setOfferErrors(prev => { const c = { ...prev }; delete c.newPrice; return c; }); }} className={inputCls} style={{ ...inputSt, borderColor: offerErrors.newPrice ? "#e31837" : "#353535" }} placeholder="69.99" />
                          {offerErrors.newPrice && <p style={{ color: "#e31837", fontSize: 11, fontWeight: 700, marginTop: 4 }}>{offerErrors.newPrice}</p>}
                        </div>

                        {/* Auto Savings Preview */}
                        {offerDraft.oldPrice > 0 && offerDraft.newPrice > 0 && offerDraft.newPrice < offerDraft.oldPrice && (
                          <div style={{ gridColumn: "span 2", padding: "8px 12px", backgroundColor: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 6 }}>
                            <p style={{ fontSize: 11, fontWeight: 800, color: "#22c55e", textTransform: "uppercase" }}>
                              💰 Auto Savings: {computeSave(offerDraft.oldPrice, offerDraft.newPrice)}
                            </p>
                          </div>
                        )}

                        {/* Display Order */}
                        <div>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Display Order</label>
                          <input type="number" min="1" value={offerDraft.displayOrder ?? ""} onChange={e => setOfferDraft(d => d ? { ...d, displayOrder: Number(e.target.value) || 1 } : d)} className={inputCls} style={inputSt} placeholder="1" />
                        </div>

                        {/* Active Toggle */}
                        <div style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 18 }}>
                          <button
                            onClick={() => setOfferDraft(d => d ? { ...d, isActive: !(d.isActive !== false) } : d)}
                            style={{
                              width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer",
                              backgroundColor: offerDraft.isActive !== false ? "#22c55e" : "#353535", position: "relative",
                              transition: "background-color 0.3s", flexShrink: 0
                            }}
                          >
                            <div style={{
                              width: 18, height: 18, borderRadius: "50%", backgroundColor: "#fff",
                              position: "absolute", top: 3, left: offerDraft.isActive !== false ? 23 : 3,
                              transition: "left 0.3s", boxShadow: "0 1px 3px rgba(0,0,0,0.3)"
                            }} />
                          </button>
                          <span style={{ fontSize: 12, fontWeight: 700, color: offerDraft.isActive !== false ? "#22c55e" : "#6b7280", textTransform: "uppercase" }}>
                            {offerDraft.isActive !== false ? "Active" : "Inactive"}
                          </span>
                        </div>

                        {/* Description */}
                        <div style={{ gridColumn: "span 2" }}>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Description</label>
                          <textarea rows={3} value={offerDraft.desc} onChange={e => setOfferDraft(d => d ? { ...d, desc: e.target.value } : d)} style={{ ...inputSt, width: "100%", padding: "8px 12px", fontSize: 13, fontWeight: 600, resize: "none", color: "#e4e2e1" }} placeholder="Describe the offer..." />
                        </div>

                        {/* Image */}
                        <div style={{ gridColumn: "span 2" }}>
                          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Offer Image</label>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <input value={offerDraft.img} onChange={e => setOfferDraft(d => d ? { ...d, img: e.target.value } : d)} className={inputCls} style={{ ...inputSt, flex: 1 }} placeholder="Image URL" />
                            {offerDraft.img && (
                              <img src={offerDraft.img} alt="Preview" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 4, border: "1px solid #353535" }} />
                            )}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                            <input type="file" accept="image/*" disabled={offerImgUploading} onChange={async e => {
                              const file = e.target.files?.[0]; if (!file) return;
                              setOfferImgUploading(true);
                              const url = await uploadImageFile(file);
                              if (url) setOfferDraft(d => d ? { ...d, img: url } : d);
                              setOfferImgUploading(false);
                            }} style={{ fontSize: 11, color: "#ad8886", cursor: offerImgUploading ? "not-allowed" : "pointer" }} />
                            {offerImgUploading && <span style={{ fontSize: 11, color: "#f59e0b", fontWeight: 700 }}>⏳ Uploading...</span>}
                          </div>
                        </div>

                        {/* ── Product Checklist Selector ── */}
                        <div style={{ gridColumn: "span 2", borderTop: "1px solid #1f2020", paddingTop: 16, marginTop: 4 }}>
                          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>
                            <span>Linked Products</span>
                            <span style={{ color: "#e31837", fontWeight: 900 }}>{offerDraft.products.length} selected</span>
                          </label>
                          {offerErrors.products && <p style={{ color: "#e31837", fontSize: 11, fontWeight: 700, marginBottom: 8 }}>{offerErrors.products}</p>}

                          {/* Search */}
                          <input
                            value={offerProductSearch}
                            onChange={e => setOfferProductSearch(e.target.value)}
                            className={inputCls}
                            style={{ ...inputSt, marginBottom: 8 }}
                            placeholder="🔍 Search products..."
                          />

                          {/* Checklist */}
                          <div style={{
                            maxHeight: 200, overflowY: "auto", border: "1px solid #1f2020",
                            borderRadius: 6, backgroundColor: "#131313"
                          }}>
                            {filteredChecklistProducts.length === 0 ? (
                              <p style={{ padding: 12, color: "#6b7280", fontSize: 12, textAlign: "center" }}>No products found</p>
                            ) : (
                              filteredChecklistProducts.map(p => {
                                const checked = offerDraft.products.includes(p.name);
                                return (
                                  <label
                                    key={p.id}
                                    style={{
                                      display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                                      cursor: "pointer", borderBottom: "1px solid #1a1a1a",
                                      backgroundColor: checked ? "rgba(227,24,55,0.05)" : "transparent",
                                      transition: "background-color 0.15s"
                                    }}
                                    onMouseEnter={e => { if (!checked) e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.02)"; }}
                                    onMouseLeave={e => { if (!checked) e.currentTarget.style.backgroundColor = "transparent"; }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        setOfferDraft(d => {
                                          if (!d) return d;
                                          const prods = checked ? d.products.filter(n => n !== p.name) : [...d.products, p.name];
                                          return { ...d, products: prods };
                                        });
                                        setOfferErrors(prev => { const c = { ...prev }; delete c.products; return c; });
                                      }}
                                      style={{ accentColor: "#e31837", width: 16, height: 16, cursor: "pointer", flexShrink: 0 }}
                                    />
                                    {p.img && <img src={p.img} alt="" style={{ width: 28, height: 28, borderRadius: 4, objectFit: "cover", flexShrink: 0 }} />}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <p style={{ fontSize: 12, fontWeight: 700, color: "#e4e2e1", margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</p>
                                      <p style={{ fontSize: 10, fontWeight: 600, color: "#6b7280", margin: 0 }}>${p.price.toFixed(2)}</p>
                                    </div>
                                  </label>
                                );
                              })
                            )}
                          </div>

                          {/* Selected chips */}
                          {offerDraft.products.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                              {offerDraft.products.map(name => (
                                <span key={name} style={{
                                  display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px",
                                  fontSize: 10, fontWeight: 700, backgroundColor: "rgba(227,24,55,0.15)",
                                  color: "#e4e2e1", borderRadius: 4, border: "1px solid rgba(227,24,55,0.3)"
                                }}>
                                  {name}
                                  <button onClick={() => setOfferDraft(d => d ? { ...d, products: d.products.filter(n => n !== name) } : d)} style={{
                                    background: "none", border: "none", color: "#e31837", cursor: "pointer",
                                    fontSize: 12, padding: 0, marginLeft: 2, fontWeight: 900, lineHeight: 1
                                  }}>×</button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Modal Footer */}
                      <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end", borderTop: "1px solid #1f2020", paddingTop: 16 }}>
                        <button onClick={closeOfferModal} style={{
                          padding: "10px 24px", fontWeight: 800, fontSize: 12, textTransform: "uppercase",
                          backgroundColor: "transparent", border: "1px solid #353535", color: "#9ca3af", cursor: "pointer"
                        }}>Cancel</button>
                        <button onClick={saveOfferDraft} style={{
                          padding: "10px 28px", fontWeight: 900, fontSize: 12, textTransform: "uppercase",
                          backgroundColor: "#e31837", color: "#fff", border: "none", cursor: "pointer",
                          transition: "all 0.2s"
                        }}>{editingOffer ? "Update Offer" : "Create Offer"}</button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            );
          })()}

          {!loading && tab === "shipping" && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>SHIPPING SETTINGS</h2>
                <div className="flex gap-2">
                  <button className="px-4 py-2 font-bold uppercase" onClick={() => { setLoading(true); fetchShippingSettings().finally(() => setLoading(false)); }} style={{ backgroundColor: "#e31837", color: "#fff" }}>Reload</button>
                  <button className="px-4 py-2 font-bold uppercase" onClick={async () => {
                    try {
                      const payload = {
                        shippingCost: Number(shippingSettings?.shippingCost || 0),
                        freeShippingEnabled: !!shippingSettings?.freeShippingEnabled,
                        freeShippingThreshold: Number(shippingSettings?.freeShippingThreshold || 0),
                        deliveryLabel: shippingSettings?.deliveryLabel || "",
                      };
                      const res = await fetch('/api/admin/shipping-settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) });
                      let data = null;
                      try { data = await res.json(); } catch (parseErr) { console.error('Failed to parse response JSON', parseErr); }
                      if (res.ok) {
                        setShippingSettings(data?.settings || null);
                        showToast('Shipping settings saved');
                      } else {
                        console.error('Save failed', res.status, data);
                        showToast(data?.error || `Save failed (${res.status})`);
                      }
                    } catch (e: any) {
                      console.error('Save exception', e);
                      showToast(e?.message || 'Save failed');
                    }
                  }} style={{ backgroundColor: "#fff", color: "#131313" }}>Save</button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs mb-1" style={{ color: "#6b7280" }}>Shipping Cost</label>
                  <input type="number" className={inputCls} style={inputSt} value={shippingSettings?.shippingCost ?? ""} onChange={(e) => setShippingSettings((s) => ({ ...(s || { shippingCost: 0, freeShippingEnabled: false, freeShippingThreshold: 0, deliveryLabel: '' }), shippingCost: Number(e.target.value) }))} />
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: "#6b7280" }}>Free Shipping Threshold</label>
                  <input type="number" className={inputCls} style={inputSt} value={shippingSettings?.freeShippingThreshold ?? ""} onChange={(e) => setShippingSettings((s) => ({ ...(s || { shippingCost: 0, freeShippingEnabled: false, freeShippingThreshold: 0, deliveryLabel: '' }), freeShippingThreshold: Number(e.target.value) }))} />
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: "#6b7280" }}>Enable Free Shipping</label>
                  <div className="mt-2">
                    <label className="inline-flex items-center gap-2">
                      <input type="checkbox" checked={!!shippingSettings?.freeShippingEnabled} onChange={(e) => setShippingSettings((s) => ({ ...(s || { shippingCost: 0, freeShippingEnabled: false, freeShippingThreshold: 0, deliveryLabel: '' }), freeShippingEnabled: e.target.checked }))} />
                      <span className="font-bold text-sm" style={{ color: "#e4e2e1" }}>Free shipping enabled</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: "#6b7280" }}>Delivery Label</label>
                  <input className={inputCls} style={inputSt} value={shippingSettings?.deliveryLabel ?? ""} onChange={(e) => setShippingSettings((s) => ({ ...(s || { shippingCost: 0, freeShippingEnabled: false, freeShippingThreshold: 0, deliveryLabel: '' }), deliveryLabel: e.target.value }))} />
                </div>
              </div>
            </div>
          )}

          {!loading && tab === "mission" && (() => {
            const hasUnsavedMission = JSON.stringify(missionDraft) !== originalMissionSnapshot;

            async function saveAllMission() {
              setMissionSaving(true);
              try {
                const keys = Object.keys(missionDraft);
                const original = JSON.parse(originalMissionSnapshot || "{}");
                const modifiedKeys = keys.filter(k => missionDraft[k] !== original[k]);
                
                await Promise.all(
                  modifiedKeys.map(async k => {
                    const type = k.includes("image") ? "image" : "text";
                    const res = await fetch(`/api/admin/site-content/${k}`, {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ value: missionDraft[k], type }),
                    });
                    if (!res.ok) throw new Error(`Failed to save key: ${k}`);
                  })
                );
                
                setOriginalMissionSnapshot(JSON.stringify(missionDraft));
                showToast("Mission settings saved successfully!");
              } catch (e) {
                showToast("Failed to save mission settings");
              } finally {
                setMissionSaving(false);
              }
            }

            function discardMissionChanges() {
              try {
                setMissionDraft(JSON.parse(originalMissionSnapshot || "{}"));
                showToast("Changes discarded");
              } catch {
                showToast("Could not discard changes");
              }
            }

            async function handleImageUpload(key: string, file: File) {
              setMissionImgUploading(prev => ({ ...prev, [key]: true }));
              try {
                const url = await uploadImageFile(file);
                if (url) {
                  setMissionDraft(prev => ({ ...prev, [key]: url }));
                }
              } catch {
                showToast("Upload failed");
              } finally {
                setMissionImgUploading(prev => ({ ...prev, [key]: false }));
              }
            }

            return (
              <div>
                {/* ── Unsaved Changes Banner ── */}
                {hasUnsavedMission && (
                  <div
                    style={{
                      position: "sticky", top: 60, zIndex: 30,
                      background: "linear-gradient(135deg, #1a1207 0%, #2d1f0a 100%)",
                      border: "1px solid #f59e0b", borderRadius: 8,
                      padding: "12px 20px", marginBottom: 20,
                      display: "flex", alignItems: "center", justifySelf: "space-between", justifyContent: "space-between", flexWrap: "wrap", gap: 12,
                      animation: "fadeInDown 0.3s ease"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 20 }}>⚠️</span>
                      <div>
                        <p style={{ color: "#f59e0b", fontWeight: 800, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                          Unsaved Mission Changes
                        </p>
                        <p style={{ color: "#d4a94a", fontSize: 11, fontWeight: 600 }}>
                          You have modified the Mission page contents. Save or discard before leaving.
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={discardMissionChanges}
                        style={{
                          padding: "8px 20px", fontWeight: 800, fontSize: 12, textTransform: "uppercase",
                          backgroundColor: "transparent", border: "1px solid #6b7280", color: "#9ca3af",
                          cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.05em"
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = "#e31837"; e.currentTarget.style.color = "#e31837"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = "#6b7280"; e.currentTarget.style.color = "#9ca3af"; }}
                      >
                        Discard
                      </button>
                      <button
                        onClick={saveAllMission}
                        disabled={missionSaving}
                        style={{
                          padding: "8px 24px", fontWeight: 900, fontSize: 12, textTransform: "uppercase",
                          backgroundColor: "#22c55e", color: "#fff", border: "none",
                          cursor: missionSaving ? "not-allowed" : "pointer", opacity: missionSaving ? 0.6 : 1,
                          transition: "all 0.2s", letterSpacing: "0.05em"
                        }}
                      >
                        {missionSaving ? "Saving..." : "Save Mission"}
                      </button>
                    </div>
                  </div>
                )}

                {/* ── Tab Header ── */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <h2
                      style={{
                        fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.8rem",
                        fontWeight: 900, color: "#fff", textTransform: "uppercase", lineHeight: 1, margin: 0
                      }}
                    >
                      🎯 Mission Page Customization
                    </h2>
                    <p style={{ color: "#6b7280", fontSize: 12, fontWeight: 600, marginTop: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Manage texts, tags, quality cards, and athlete layouts on the Mission page
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={discardMissionChanges}
                      disabled={!hasUnsavedMission}
                      style={{
                        padding: "8px 16px", fontWeight: 800, fontSize: 11, textTransform: "uppercase",
                        backgroundColor: "#1f2020", border: "1px solid #353535", color: "#9ca3af",
                        cursor: hasUnsavedMission ? "pointer" : "not-allowed", opacity: hasUnsavedMission ? 1 : 0.4,
                        transition: "all 0.2s", letterSpacing: "0.05em"
                      }}
                    >
                      Discard
                    </button>
                    <button
                      onClick={saveAllMission}
                      disabled={missionSaving || !hasUnsavedMission}
                      style={{
                        padding: "8px 20px", fontWeight: 900, fontSize: 11, textTransform: "uppercase",
                        backgroundColor: hasUnsavedMission ? "#22c55e" : "#1f2020", color: "#fff", border: "none",
                        cursor: hasUnsavedMission && !missionSaving ? "pointer" : "not-allowed",
                        opacity: hasUnsavedMission ? 1 : 0.4, transition: "all 0.2s", letterSpacing: "0.05em"
                      }}
                    >
                      {missionSaving ? "⏳ Saving..." : "💾 Save Changes"}
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  {/* ── Section 1: Hero Header ── */}
                  <div style={{ backgroundColor: "#0e0e0e", border: "1px solid #1f2020", borderRadius: 8, padding: 20 }}>
                    <h3 style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem", fontWeight: 900, color: "#e31837", textTransform: "uppercase", marginBottom: 16 }}>
                      ⚡ Hero Section
                    </h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Title Line 1 (White)</label>
                        <input value={missionDraft.mission_title1 || ""} onChange={e => setMissionDraft(prev => ({ ...prev, mission_title1: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Title Line 2 (Red Accent)</label>
                        <input value={missionDraft.mission_title2 || ""} onChange={e => setMissionDraft(prev => ({ ...prev, mission_title2: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                      <div style={{ gridColumn: "span 2" }}>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Hero Body Description</label>
                        <textarea rows={3} value={missionDraft.mission_body || ""} onChange={e => setMissionDraft(prev => ({ ...prev, mission_body: e.target.value }))} style={{ ...inputSt, width: "100%", padding: "8px 12px", fontSize: 13, fontWeight: 600, resize: "none", color: "#e4e2e1" }} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>CTA Button Text</label>
                        <input value={missionDraft.mission_cta || ""} onChange={e => setMissionDraft(prev => ({ ...prev, mission_cta: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Hero Card Image</label>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <input value={missionDraft.mission_hero_image || ""} onChange={e => setMissionDraft(prev => ({ ...prev, mission_hero_image: e.target.value }))} className={inputCls} style={{ ...inputSt, flex: 1 }} />
                          {missionDraft.mission_hero_image && (
                            <img src={missionDraft.mission_hero_image} alt="" style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 4, border: "1px solid #353535" }} />
                          )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                          <input type="file" accept="image/*" disabled={!!missionImgUploading.mission_hero_image} onChange={async e => {
                            const file = e.target.files?.[0]; if (file) await handleImageUpload("mission_hero_image", file);
                          }} style={{ fontSize: 11, color: "#ad8886" }} />
                          {missionImgUploading.mission_hero_image && <span style={{ fontSize: 10, color: "#f59e0b" }}>⏳ Uploading...</span>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── Section 2: Quality Section ── */}
                  <div style={{ backgroundColor: "#0e0e0e", border: "1px solid #1f2020", borderRadius: 8, padding: 20 }}>
                    <h3 style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem", fontWeight: 900, color: "#e31837", textTransform: "uppercase", marginBottom: 16 }}>
                      🔬 Quality & Standards Section
                    </h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 20 }}>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Section Main Title</label>
                        <input value={missionDraft.quality_title || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality_title: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Section Main Title Accent</label>
                        <input value={missionDraft.quality_accent || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality_accent: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                      {/* Quality Card 1 */}
                      <div style={{ backgroundColor: "#131313", border: "1px solid #1f2020", borderRadius: 6, padding: 12 }}>
                        <span style={{ fontSize: 24, display: "block", marginBottom: 6 }}>⚗️</span>
                        <div style={{ marginBottom: 10 }}>
                          <label style={{ display: "block", fontSize: 9, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: 4 }}>Card 1 Title</label>
                          <input value={missionDraft.quality1_title || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality1_title: e.target.value }))} className={inputCls} style={inputSt} />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 9, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: 4 }}>Card 1 Description</label>
                          <textarea rows={3} value={missionDraft.quality1_desc || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality1_desc: e.target.value }))} style={{ ...inputSt, width: "100%", padding: 6, fontSize: 12, resize: "none", color: "#e4e2e1" }} />
                        </div>
                      </div>

                      {/* Quality Card 2 */}
                      <div style={{ backgroundColor: "#131313", border: "1px solid #1f2020", borderRadius: 6, padding: 12 }}>
                        <span style={{ fontSize: 24, display: "block", marginBottom: 6 }}>🔬</span>
                        <div style={{ marginBottom: 10 }}>
                          <label style={{ display: "block", fontSize: 9, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: 4 }}>Card 2 Title</label>
                          <input value={missionDraft.quality2_title || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality2_title: e.target.value }))} className={inputCls} style={inputSt} />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 9, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: 4 }}>Card 2 Description</label>
                          <textarea rows={3} value={missionDraft.quality2_desc || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality2_desc: e.target.value }))} style={{ ...inputSt, width: "100%", padding: 6, fontSize: 12, resize: "none", color: "#e4e2e1" }} />
                        </div>
                      </div>

                      {/* Quality Card 3 */}
                      <div style={{ backgroundColor: "#131313", border: "1px solid #1f2020", borderRadius: 6, padding: 12 }}>
                        <span style={{ fontSize: 24, display: "block", marginBottom: 6 }}>⚡</span>
                        <div style={{ marginBottom: 10 }}>
                          <label style={{ display: "block", fontSize: 9, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: 4 }}>Card 3 Title</label>
                          <input value={missionDraft.quality3_title || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality3_title: e.target.value }))} className={inputCls} style={inputSt} />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 9, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: 4 }}>Card 3 Description</label>
                          <textarea rows={3} value={missionDraft.quality3_desc || ""} onChange={e => setMissionDraft(prev => ({ ...prev, quality3_desc: e.target.value }))} style={{ ...inputSt, width: "100%", padding: 6, fontSize: 12, resize: "none", color: "#e4e2e1" }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── Section 3: Athletes Grid Section ── */}
                  <div style={{ backgroundColor: "#0e0e0e", border: "1px solid #1f2020", borderRadius: 8, padding: 20 }}>
                    <h3 style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem", fontWeight: 900, color: "#e31837", textTransform: "uppercase", marginBottom: 16 }}>
                      👥 Athletes Section
                    </h3>
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Section Main Title</label>
                      <input value={missionDraft.athletes_title || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athletes_title: e.target.value }))} className={inputCls} style={inputSt} />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                      {/* Athlete 1 */}
                      <div style={{ backgroundColor: "#131313", border: "1px solid #1f2020", borderRadius: 6, padding: 12 }}>
                        <h4 style={{ fontSize: 11, fontWeight: 800, color: "#fff", textTransform: "uppercase", marginBottom: 12 }}>Athlete Card 1 (Large)</h4>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 9, color: "#6b7280" }}>Name</label>
                            <input value={missionDraft.athlete_name || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athlete_name: e.target.value }))} className={inputCls} style={inputSt} />
                          </div>
                          <div>
                            <label style={{ display: "block", fontSize: 9, color: "#6b7280" }}>Tag</label>
                            <input value={missionDraft.athlete_tag || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athlete_tag: e.target.value }))} className={inputCls} style={inputSt} />
                          </div>
                          <div>
                            <label style={{ display: "block", fontSize: 9, color: "#6b7280" }}>Card Image</label>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <input value={missionDraft.athlete1_image || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athlete1_image: e.target.value }))} className={inputCls} style={inputSt} />
                              {missionDraft.athlete1_image && <img src={missionDraft.athlete1_image} alt="" style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 4 }} />}
                            </div>
                            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                              <input type="file" accept="image/*" disabled={!!missionImgUploading.athlete1_image} onChange={async e => {
                                const file = e.target.files?.[0]; if (file) await handleImageUpload("athlete1_image", file);
                              }} style={{ fontSize: 10, color: "#ad8886" }} />
                              {missionImgUploading.athlete1_image && <span style={{ fontSize: 9, color: "#f59e0b" }}>⏳</span>}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Athlete 2 */}
                      <div style={{ backgroundColor: "#131313", border: "1px solid #1f2020", borderRadius: 6, padding: 12 }}>
                        <h4 style={{ fontSize: 11, fontWeight: 800, color: "#fff", textTransform: "uppercase", marginBottom: 12 }}>Athlete Card 2 (Top-Right)</h4>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 9, color: "#6b7280" }}>Card Image</label>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <input value={missionDraft.athlete2_image || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athlete2_image: e.target.value }))} className={inputCls} style={inputSt} />
                              {missionDraft.athlete2_image && <img src={missionDraft.athlete2_image} alt="" style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 4 }} />}
                            </div>
                            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                              <input type="file" accept="image/*" disabled={!!missionImgUploading.athlete2_image} onChange={async e => {
                                const file = e.target.files?.[0]; if (file) await handleImageUpload("athlete2_image", file);
                              }} style={{ fontSize: 10, color: "#ad8886" }} />
                              {missionImgUploading.athlete2_image && <span style={{ fontSize: 9, color: "#f59e0b" }}>⏳</span>}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Athlete 3 */}
                      <div style={{ backgroundColor: "#131313", border: "1px solid #1f2020", borderRadius: 6, padding: 12 }}>
                        <h4 style={{ fontSize: 11, fontWeight: 800, color: "#fff", textTransform: "uppercase", marginBottom: 12 }}>Athlete Card 3 (Tall Right)</h4>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 9, color: "#6b7280" }}>Vertical Text Accent</label>
                            <input value={missionDraft.athlete3_text || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athlete3_text: e.target.value }))} className={inputCls} style={inputSt} />
                          </div>
                          <div>
                            <label style={{ display: "block", fontSize: 9, color: "#6b7280" }}>Card Image</label>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <input value={missionDraft.athlete3_image || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athlete3_image: e.target.value }))} className={inputCls} style={inputSt} />
                              {missionDraft.athlete3_image && <img src={missionDraft.athlete3_image} alt="" style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 4 }} />}
                            </div>
                            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                              <input type="file" accept="image/*" disabled={!!missionImgUploading.athlete3_image} onChange={async e => {
                                const file = e.target.files?.[0]; if (file) await handleImageUpload("athlete3_image", file);
                              }} style={{ fontSize: 10, color: "#ad8886" }} />
                              {missionImgUploading.athlete3_image && <span style={{ fontSize: 9, color: "#f59e0b" }}>⏳</span>}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Athlete 4 */}
                      <div style={{ backgroundColor: "#131313", border: "1px solid #1f2020", borderRadius: 6, padding: 12 }}>
                        <h4 style={{ fontSize: 11, fontWeight: 800, color: "#fff", textTransform: "uppercase", marginBottom: 12 }}>Athlete Card 4 (Bottom-Right)</h4>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 9, color: "#6b7280" }}>Card Image</label>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <input value={missionDraft.athlete4_image || ""} onChange={e => setMissionDraft(prev => ({ ...prev, athlete4_image: e.target.value }))} className={inputCls} style={inputSt} />
                              {missionDraft.athlete4_image && <img src={missionDraft.athlete4_image} alt="" style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 4 }} />}
                            </div>
                            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                              <input type="file" accept="image/*" disabled={!!missionImgUploading.athlete4_image} onChange={async e => {
                                const file = e.target.files?.[0]; if (file) await handleImageUpload("athlete4_image", file);
                              }} style={{ fontSize: 10, color: "#ad8886" }} />
                              {missionImgUploading.athlete4_image && <span style={{ fontSize: 9, color: "#f59e0b" }}>⏳</span>}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── Section 4: Banner & Footer branding ── */}
                  <div style={{ backgroundColor: "#0e0e0e", border: "1px solid #1f2020", borderRadius: 8, padding: 20 }}>
                    <h3 style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem", fontWeight: 900, color: "#e31837", textTransform: "uppercase", marginBottom: 16 }}>
                      📢 CTA Banner & Footer branding
                    </h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 16 }}>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>CTA Banner Title</label>
                        <input value={missionDraft.mission_banner_title || ""} onChange={e => setMissionDraft(prev => ({ ...prev, mission_banner_title: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>CTA Banner Subtitle</label>
                        <input value={missionDraft.mission_banner_sub || ""} onChange={e => setMissionDraft(prev => ({ ...prev, mission_banner_sub: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Brand Name (e.g. ONE SCOOP)</label>
                        <input value={missionDraft.brand_name || ""} onChange={e => setMissionDraft(prev => ({ ...prev, brand_name: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Footer Copyright text</label>
                        <input value={missionDraft.footer_copyright || ""} onChange={e => setMissionDraft(prev => ({ ...prev, footer_copyright: e.target.value }))} className={inputCls} style={inputSt} />
                      </div>
                      <div style={{ gridColumn: "span 2" }}>
                        <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Footer Brand Tagline description</label>
                        <textarea rows={2} value={missionDraft.footer_tagline || ""} onChange={e => setMissionDraft(prev => ({ ...prev, footer_tagline: e.target.value }))} style={{ ...inputSt, width: "100%", padding: "8px 12px", fontSize: 13, fontWeight: 600, resize: "none", color: "#e4e2e1" }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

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
                    <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
                      {/* Name */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Name</label>
                        <input className={inputCls} style={inputSt} value={editFields.name !== undefined ? editFields.name : editingProduct.name} onChange={(e) => setEditFields({ ...editFields, name: e.target.value })} />
                      </div>
                      {/* Subtitle */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Subtitle</label>
                        <input className={inputCls} style={inputSt} value={editFields.subtitle !== undefined ? editFields.subtitle : editingProduct.subtitle} onChange={(e) => setEditFields({ ...editFields, subtitle: e.target.value })} />
                      </div>
                      {/* Description */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Description</label>
                        <textarea rows={3} className={inputCls} style={{ ...inputSt, resize: "none" }} value={editFields.description !== undefined ? editFields.description : editingProduct.description || ""} onChange={(e) => setEditFields({ ...editFields, description: e.target.value })} />
                      </div>
                      {/* Price */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Price</label>
                        <input type="number" className={inputCls} style={inputSt} value={editFields.price !== undefined ? editFields.price : editingProduct.price} onChange={(e) => setEditFields({ ...editFields, price: Number(e.target.value) })} />
                      </div>
                      {/* Badge */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Badge</label>
                        <input className={inputCls} style={inputSt} value={(editFields.badge !== undefined ? editFields.badge : editingProduct.badge) || ""} onChange={(e) => setEditFields({ ...editFields, badge: e.target.value || null })} />
                      </div>
                      {/* Category */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Category</label>
                        <select className={inputCls} style={{ ...inputSt, cursor: "pointer" }} value={editFields.category !== undefined ? editFields.category : editingProduct.category} onChange={(e) => setEditFields({ ...editFields, category: e.target.value })}>
                          {categories.map((cat) => (
                            <option key={cat.name} value={cat.name} style={{ backgroundColor: "#131313" }}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {/* Image URL */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Image URL</label>
                        <input className={inputCls} style={inputSt} value={editFields.img !== undefined ? editFields.img : editingProduct.img} onChange={(e) => setEditFields({ ...editFields, img: e.target.value })} />
                      </div>
                      {/* File Uploader */}
                      <div>
                        <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Or Upload Image File</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const formData = new FormData();
                            formData.append("image", file);
                            showToast("Uploading image...");
                            try {
                              const res = await fetch("/api/admin/upload", {
                                method: "POST",
                                body: formData,
                                credentials: "include",
                              });
                              if (res.ok) {
                                const data = await res.json();
                                setEditFields({ ...editFields, img: data.url });
                                showToast("Image uploaded successfully!");
                              } else {
                                const data = await res.json();
                                showToast(data.error || "Upload failed");
                              }
                            } catch (err) {
                              showToast("Error uploading image");
                            }
                          }}
                          className={inputCls}
                          style={inputSt}
                        />
                      </div>
                    </div>
                    <div className="flex gap-4 mt-6">
                      <button onClick={saveProduct} className="flex-grow font-black uppercase py-3 text-white" style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>SAVE</button>
                      <button onClick={() => setEditingProduct(null)} className="px-6 py-3 font-black uppercase border-2" style={{ borderColor: "#353535", color: "#6b7280" }}>CANCEL</button>
                    </div>
                  </div>
                </div>
              )}

              {/* Products Header Controls */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 border-b pb-6" style={{ borderColor: "#1f2020" }}>
                <div>
                  <h2 className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem" }}>🏋️ PRODUCT & CATEGORY MANAGEMENT</h2>
                  <p className="font-bold text-xs uppercase" style={{ color: "#ad8886" }}>Manage your store catalogue and categories</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCategoryFormOpen((v) => !v)}
                    className="px-4 py-2 font-black uppercase text-white text-xs transition-colors"
                    style={{ backgroundColor: "#3b82f6", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                  >
                    {categoryFormOpen ? "✕ CLOSE CATEGORIES" : "📁 MANAGE CATEGORIES"}
                  </button>
                  <button
                    onClick={() => setProductFormOpen((v) => !v)}
                    className="px-4 py-2 font-black uppercase text-white text-xs transition-colors"
                    style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                  >
                    {productFormOpen ? "✕ CANCEL" : "+ NEW PRODUCT"}
                  </button>
                </div>
              </div>

              {/* Collapsible Category Manager */}
              {categoryFormOpen && (
                <div className="border-2 p-6 mb-6" style={{ borderColor: "#3b82f6", backgroundColor: "#0e0e0e" }}>
                  <h3 className="font-black uppercase text-white mb-4" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>MANAGE CATEGORIES</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Category Label (e.g. Protein Bars)</label>
                      <input className={inputCls} style={inputSt} value={newCategory.label} onChange={(e) => setNewCategory({ ...newCategory, label: e.target.value })} placeholder="Protein Bars" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Category Name / Slug (lowercase unique code, e.g. bars)</label>
                      <input className={inputCls} style={inputSt} value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, "") })} placeholder="bars" />
                    </div>
                  </div>
                  <button onClick={createCategory} className="px-6 py-2 font-black uppercase text-white text-xs mb-6" style={{ backgroundColor: "#3b82f6", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                    CREATE CATEGORY
                  </button>

                  <div className="border-t pt-4" style={{ borderColor: "#1f2020" }}>
                    <h4 className="font-black uppercase text-white text-xs mb-3" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>Existing Categories</h4>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((cat) => (
                        <div key={cat.id} className="flex items-center gap-2 px-3 py-1.5 border" style={{ borderColor: "#353535", backgroundColor: "#131313" }}>
                          <span className="text-white text-xs font-bold">{cat.label} <code className="text-gray-500">({cat.name})</code></span>
                          <button onClick={() => deleteCategory(cat.id)} className="text-[#e31837] hover:text-white font-bold text-[10px] ml-2" title="Delete Category">✕</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Product Creator Panel */}
              {productFormOpen && (
                <div className="border-2 p-6 mb-6" style={{ borderColor: "#e31837", backgroundColor: "#0e0e0e" }}>
                  <h3 className="font-black uppercase text-white mb-4" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>CREATE NEW PRODUCT</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Product Name *</label>
                      <input className={inputCls} style={inputSt} value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} placeholder="RAW ISOLATE" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Subtitle</label>
                      <input className={inputCls} style={inputSt} value={newProduct.subtitle} onChange={(e) => setNewProduct({ ...newProduct, subtitle: e.target.value })} placeholder="25G Protein / 0 Sugar" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Price ($) *</label>
                      <input type="number" className={inputCls} style={inputSt} value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} placeholder="54.99" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Badge</label>
                      <input className={inputCls} style={inputSt} value={newProduct.badge} onChange={(e) => setNewProduct({ ...newProduct, badge: e.target.value })} placeholder="BEST SELLER" />
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Category</label>
                      <select className={inputCls} style={{ ...inputSt, cursor: "pointer" }} value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}>
                        {categories.map((cat) => (
                          <option key={cat.name} value={cat.name} style={{ backgroundColor: "#131313" }}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Image URL *</label>
                      <input className={inputCls} style={inputSt} value={newProduct.img} onChange={(e) => setNewProduct({ ...newProduct, img: e.target.value })} placeholder="/api/uploads/... or https://..." />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Description</label>
                      <textarea rows={3} className={inputCls} style={{ ...inputSt, resize: "none" }} value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} placeholder="Enter detailed description of the product..." />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>Or Upload Image File</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const formData = new FormData();
                          formData.append("image", file);
                          showToast("Uploading image...");
                          try {
                            const res = await fetch("/api/admin/upload", {
                              method: "POST",
                              body: formData,
                              credentials: "include",
                            });
                            if (res.ok) {
                              const data = await res.json();
                              setNewProduct({ ...newProduct, img: data.url });
                              showToast("Image uploaded successfully!");
                            } else {
                              const data = await res.json();
                              showToast(data.error || "Upload failed");
                            }
                          } catch (err) {
                            showToast("Error uploading image");
                          }
                        }}
                        className={inputCls}
                        style={inputSt}
                      />
                    </div>
                  </div>
                  <button onClick={createProduct} className="mt-4 px-8 py-3 font-black uppercase text-white" style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                    CREATE PRODUCT →
                  </button>
                </div>
              )}

              {/* Product Grid Listing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="border p-4 flex flex-col justify-between" style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e" }}>
                    <div>
                      <img src={product.img} alt={product.name} className="w-full h-32 object-cover mb-3" style={{ backgroundColor: "#2a2a2a" }} />
                      <p className="font-black uppercase text-white leading-tight" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem" }}>{product.name}</p>
                      <p className="font-bold text-xs mb-1" style={{ color: "#6b7280" }}>{product.subtitle}</p>
                      {product.description && (
                        <p className="text-[10px] text-gray-500 line-clamp-2 mt-1 mb-2 leading-relaxed">{product.description}</p>
                      )}
                      <p className="font-black text-lg mb-1" style={{ color: "#e31837" }}>${Number(product.price).toFixed(2)}</p>
                      <p className="font-bold text-[10px] uppercase mb-3" style={{ color: "#ad8886" }}>
                        {categories.find((c) => c.name === product.category)?.label || product.category}
                        {product.badge ? ` · ${product.badge}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-2 mt-3">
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

          {!loading && tab === "settings" && (
            <div className="space-y-8">
              {/* Change Password Panel */}
              <div className="border-2 p-6" style={{ borderColor: "#e31837", backgroundColor: "#0e0e0e" }}>
                <h2 className="font-black uppercase text-white mb-6" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem" }}>
                  🛡️ SECURITY & PASSWORD
                </h2>
                <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                  <div>
                    <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>
                      Current Password
                    </label>
                    <input
                      type="password"
                      className={inputCls}
                      style={inputSt}
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>
                      New Password
                    </label>
                    <input
                      type="password"
                      className={inputCls}
                      style={inputSt}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      className={inputCls}
                      style={inputSt}
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="font-black uppercase px-6 py-2.5 text-white text-xs mt-2 transition-colors hover:bg-[#b91c2c]"
                    style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                  >
                    {passwordSaving ? "UPDATING..." : "UPDATE PASSWORD"}
                  </button>
                </form>
              </div>

              {/* Social Links Config Panel */}
              <div className="border-2 p-6" style={{ borderColor: "#e31837", backgroundColor: "#0e0e0e" }}>
                <h2 className="font-black uppercase text-white mb-6" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem" }}>
                  🌐 SOCIAL LINKS (FOOTER)
                </h2>
                <div className="space-y-4 max-w-lg">
                  <div>
                    <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>
                      Instagram Link URL
                    </label>
                    <input
                      type="text"
                      className={inputCls}
                      style={inputSt}
                      value={settingsDraft.footer_instagram}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, footer_instagram: e.target.value })}
                      placeholder="https://instagram.com/yourbrand"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-[10px] tracking-widest mb-1" style={{ color: "#ad8886" }}>
                      Facebook Link URL
                    </label>
                    <input
                      type="text"
                      className={inputCls}
                      style={inputSt}
                      value={settingsDraft.footer_facebook}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, footer_facebook: e.target.value })}
                      placeholder="https://facebook.com/yourbrand"
                    />
                  </div>
                  <button
                    onClick={saveSettings}
                    disabled={settingsSaving}
                    className="font-black uppercase px-6 py-2.5 text-white text-xs mt-2 transition-colors hover:bg-[#b91c2c]"
                    style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                  >
                    {settingsSaving ? "SAVING..." : "SAVE SOCIAL LINKS"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function ContentEditor({ showToast }: { showToast: (msg: string) => void }) {
  const sections = [
    {
      title: "🏠 HOME — Hero Section",
      items: [
        { key: "hero_headline", label: "Hero Headline (white text)", type: "text" as const, default: "ONE SCOOP. " },
        { key: "hero_subtext", label: "Hero Accent Text (red text)", type: "text" as const, default: "NO WEAKNESS." },
        { key: "hero_cta", label: "Hero Button Text", type: "text" as const, default: "SHOP NOW" },
      ],
    },
    {
      title: "🏠 HOME — Features",
      items: [
        { key: "feature1_title", label: "Feature 1 Title", type: "text" as const, default: "PURE POWER" },
        { key: "feature1_desc", label: "Feature 1 Description", type: "text" as const, default: "Explosive energy and intense force output for your heaviest sets." },
        { key: "feature2_title", label: "Feature 2 Title", type: "text" as const, default: "LAB TESTED" },
        { key: "feature2_desc", label: "Feature 2 Description", type: "text" as const, default: "Independently verified for purity. Zero banned substances. Ever." },
        { key: "feature3_title", label: "Feature 3 Title", type: "text" as const, default: "INSTANT MIX" },
        { key: "feature3_desc", label: "Feature 3 Description", type: "text" as const, default: "Engineered for perfection. No clumps, just smooth performance fuel." },
      ],
    },
    {
      title: "🏠 HOME — Products & Trust",
      items: [
        { key: "products_section_title", label: "Products Section Title (white)", type: "text" as const, default: "TOP SELLING " },
        { key: "products_section_accent", label: "Products Section Accent (red)", type: "text" as const, default: "FUEL" },
        { key: "view_all", label: "View All Button Text", type: "text" as const, default: "VIEW ALL" },
        { key: "trust_text", label: "Trust Bar Text", type: "text" as const, default: "TRUSTED BY THE WORLD'S MOST ELITE ATHLETES" },
      ],
    },
    {
      title: "🏠 HOME — Newsletter CTA",
      items: [
        { key: "cta_title", label: "CTA Section Title", type: "text" as const, default: "JOIN THE NATION." },
        { key: "cta_subtitle", label: "CTA Section Subtitle", type: "text" as const, default: "Sign up for exclusive early access to product drops and training blueprints from our team of professional athletes." },
        { key: "cta_button", label: "CTA Button Text", type: "text" as const, default: "SUBSCRIBE" },
        { key: "cta_placeholder", label: "Email Input Placeholder", type: "text" as const, default: "ENTER EMAIL" },
      ],
    },
    {
      title: "🎯 MISSION — Hero",
      items: [
        { key: "mission_title1", label: "Mission Title Line 1 (white)", type: "text" as const, default: "WHY TAKE MORE" },
        { key: "mission_title2", label: "Mission Title Line 2 (red)", type: "text" as const, default: "WHEN ONE IS ENOUGH?" },
        { key: "mission_body", label: "Mission Body Text", type: "text" as const, default: 'We don\'t do "filler." We don\'t do "proprietary blends." We do pure, unadulterated efficiency. One Scoop is a testament to the power of concentration. If you need more, you\'re not training hard enough.' },
        { key: "mission_cta", label: "Mission CTA Button", type: "text" as const, default: "GET THE EDGE" },
      ],
    },
    {
      title: "🎯 MISSION — Quality Section",
      items: [
        { key: "quality_title", label: "Quality Title (white)", type: "text" as const, default: "BIO-ENGINEERED " },
        { key: "quality_accent", label: "Quality Title Accent (red)", type: "text" as const, default: "PRECISION" },
        { key: "quality1_title", label: "Quality Card 1 Title", type: "text" as const, default: "Zero Fillers" },
        { key: "quality1_desc", label: "Quality Card 1 Description", type: "text" as const, default: "Every milligram is active. We've eliminated the fluff that plagues the industry, delivering only what fuels your muscle fibers and cognitive focus." },
        { key: "quality2_title", label: "Quality Card 2 Title", type: "text" as const, default: "Lab Verified" },
        { key: "quality2_desc", label: "Quality Card 2 Description", type: "text" as const, default: "Third-party tested for purity and potency. We don't ask for trust; we provide the data. Every batch is analyzed for 100% label accuracy." },
        { key: "quality3_title", label: "Quality Card 3 Title", type: "text" as const, default: "Rapid Kinetic" },
        { key: "quality3_desc", label: "Quality Card 3 Description", type: "text" as const, default: "Optimized absorption rates ensure nutrients hit your bloodstream when you need them most. No lag, no crash, just sustained power." },
      ],
    },
    {
      title: "🎯 MISSION — Athletes & CTA",
      items: [
        { key: "athletes_title", label: "Athletes Section Title", type: "text" as const, default: "THE ONE SCOOP ELITE" },
        { key: "athlete_name", label: "Featured Athlete Name", type: "text" as const, default: 'ALEX "THE UNIT" VANCE' },
        { key: "athlete_tag", label: "Featured Athlete Tag", type: "text" as const, default: "Pro Division" },
        { key: "mission_banner_title", label: "Banner CTA Title", type: "text" as const, default: "JOIN THE ELITE" },
        { key: "mission_banner_sub", label: "Banner CTA Subtitle", type: "text" as const, default: "NO WEAKNESS. NO EXCUSES." },
      ],
    },
    {
      title: "🧭 NAVBAR & BRAND",
      items: [
        { key: "brand_name", label: "Brand Name", type: "text" as const, default: "ONE SCOOP." },
        { key: "nav_home", label: "Nav Link: Home", type: "text" as const, default: "HOME" },
        { key: "nav_shop", label: "Nav Link: Shop", type: "text" as const, default: "SHOP" },
        { key: "nav_mission", label: "Nav Link: Mission", type: "text" as const, default: "MISSION" },
        { key: "nav_offers", label: "Nav Link: Offers", type: "text" as const, default: "OFFERS" },
        { key: "nav_community", label: "Nav Link: Community", type: "text" as const, default: "COMMUNITY" },
      ],
    },
    {
      title: "📱 WHATSAPP SETTINGS",
      items: [
        { key: "whatsapp_number", label: "WhatsApp Phone Number (with country code, e.g. 201221323912)", type: "text" as const, default: "201221323912" },
      ],
    },
    {
      title: "📦 FOOTER",
      items: [
        { key: "footer_tagline", label: "Footer Tagline", type: "text" as const, default: "Built for those who refuse to settle. High-performance nutrition for the modern gladiator." },
        { key: "footer_copyright", label: "Footer Copyright", type: "text" as const, default: "© 2024 ONE SCOOP NUTRITION. NO WEAKNESS." },
      ],
    },
    {
      title: "🖼️ IMAGES",
      items: [
        { key: "hero_image", label: "Hero Product Image URL", type: "image" as const, default: "https://lh3.googleusercontent.com/aida-public/AB6AXuBLYFmEfyDIJVgVJKNpeArPGYXUAWyAnnr4rY38WZwY5EBKz8gnk8EjRWj0C4GXA2SYKJQYebZKBoVwB5QeMa-6wOhHULG9Tt3w4tqL-u6uNFcX0LOz2Mb4juu8SJTZ38jMdn-Csielkuw4SOyWXGgIbl3Sp3L5mFErHipt5W6mGwQBBzXEDikJXljJo79J-xDJhcoXJ_zlZWxMgY1IRaBMrKcnLAZZQ-uO3SVwU3sqwCLRtpHTcEWcC7WhEPQ2LK8E5-3Vu7m7stk" },
        { key: "mission_hero_image", label: "Mission Hero Image URL", type: "image" as const, default: "https://lh3.googleusercontent.com/aida-public/AB6AXuDBa4IWv_kZerE6-yegxyrK0GmdMBpAclmedfWBUWmEdpyVsa5KemQqoTs4DeRfu408tD_PiuO2WtG6t6bdY-AHfXW9mPcttV7d4ewAVhTZzTdd_8MgGJq_ZbvAksMRbY6n0Qdyv8dWFYc_92MwF3kMH4cOS5WjAl6j9tyPNkQ3-reOFjZ0OKYL_R0CxEMmczokrdQ2FeQ_99ccfyHAOO76STKINZy889XCGbymF_tPW5ep3synf7MOhYAQYujcLCb0wjz4v0jzHlKH" },
      ],
    },
  ];

  const allItems = sections.flatMap((s) =>
    s.items.map((item) => ({ ...item, value: item.default }))
  );

  const [items, setItems] = useState(allItems);
  const [loading, setLoading] = useState(true);
  const [openSection, setOpenSection] = useState<string | null>(sections[0].title);

  useEffect(() => {
    fetch("/api/admin/site-content", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.content) {
          setItems((prev) =>
            prev.map((item) => {
              const found = d.content.find((c: { key: string; value: string }) => c.key === item.key);
              return found && found.value ? { ...item, value: found.value } : item;
            })
          );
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
    <div className="space-y-4">
      <div className="mb-6 p-4 border-l-4" style={{ borderColor: "#e31837", backgroundColor: "#1f2020" }}>
        <p className="font-black uppercase text-sm text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>✏️ SITE CONTENT EDITOR</p>
        <p className="font-bold text-xs mt-1" style={{ color: "#9ca3af" }}>Edit any text on the website. Changes appear instantly after saving & refreshing the page.</p>
      </div>
      {sections.map((section) => {
        const isOpen = openSection === section.title;
        const sectionItems = items.filter((item) =>
          section.items.some((si) => si.key === item.key)
        );
        return (
          <div key={section.title} className="border" style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e" }}>
            <button
              onClick={() => setOpenSection(isOpen ? null : section.title)}
              className="w-full flex items-center justify-between p-4 text-left"
            >
              <span className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.1rem" }}>
                {section.title}
              </span>
              <span className="font-black text-lg" style={{ color: "#e31837" }}>{isOpen ? "▲" : "▼"}</span>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 space-y-4 border-t" style={{ borderColor: "#1f2020" }}>
                {sectionItems.map((item) => (
                  <div key={item.key} className="pt-4">
                    <label className="block font-bold uppercase text-[10px] tracking-widest mb-2" style={{ color: "#ad8886" }}>
                      {item.label}
                      <span className="ml-2 font-normal text-[9px]" style={{ color: "#6b7280" }}>({item.key})</span>
                    </label>
                    {item.type === "image" ? (
                      <div className="flex flex-col sm:flex-row gap-3 items-start">
                        <input
                          className="flex-grow px-4 py-3 font-bold text-sm focus:outline-none"
                          style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1" }}
                          value={item.value}
                          onChange={(e) => setItems((prev) => prev.map((i) => i.key === item.key ? { ...i, value: e.target.value } : i))}
                          placeholder="https://example.com/image.jpg"
                        />
                        {item.value && <img src={item.value} alt={item.label} className="w-20 h-20 object-contain border" style={{ borderColor: "#353535", backgroundColor: "#131313" }} />}
                      </div>
                    ) : (
                      <textarea
                        className="w-full px-4 py-3 font-bold text-sm focus:outline-none resize-none"
                        style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1", minHeight: 60 }}
                        value={item.value}
                        onChange={(e) => setItems((prev) => prev.map((i) => i.key === item.key ? { ...i, value: e.target.value } : i))}
                        placeholder={`Enter ${item.label}...`}
                        rows={item.key.includes("desc") || item.key.includes("body") || item.key.includes("tagline") || item.key.includes("subtitle") ? 3 : 1}
                      />
                    )}
                    <button
                      onClick={() => save(item.key, item.value, item.type)}
                      className="mt-2 px-5 py-1.5 font-black uppercase text-white text-xs transition-colors"
                      style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                    >
                      SAVE
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

