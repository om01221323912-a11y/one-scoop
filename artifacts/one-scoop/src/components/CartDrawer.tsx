import { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { Page } from "@/App";

interface CartDrawerProps {
  setPage: (page: Page) => void;
}

export default function CartDrawer({ setPage }: CartDrawerProps) {
  const { items, isOpen, closeCart, removeItem, updateQty, total, clearCart } = useCart();
  const [promo, setPromo] = useState("");
  const [shippingSettings, setShippingSettings] = useState<{ shippingCost: number; freeShippingEnabled: boolean; freeShippingThreshold: number; deliveryLabel: string; } | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/shipping-settings');
        if (!res.ok) return;
        const d = await res.json();
        if (mounted) setShippingSettings(d.settings || null);
      } catch {}
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  function goCheckout() {
    document.body.style.overflow = "";
    closeCart();
    setPage("checkout");
  }

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          style={{ backgroundColor: "rgba(0,0,0,0.7)" }}
          onClick={closeCart}
        />
      )}

      {/* Drawer */}
      <div
        className="fixed top-0 right-0 h-full z-50 flex flex-col transition-transform duration-300"
        style={{
          width: 400,
          maxWidth: "100vw",
          backgroundColor: "#0e0e0e",
          borderLeft: "2px solid #e31837",
          transform: isOpen ? "translateX(0)" : "translateX(100%)",
          boxShadow: "-8px 0 32px rgba(0,0,0,0.5)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b-2"
          style={{ borderColor: "#e31837" }}
        >
          <div>
            <h2
              className="font-black uppercase text-white"
              style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.8rem" }}
            >
              YOUR CART
            </h2>
            <p className="font-bold text-xs uppercase" style={{ color: "#ad8886" }}>
              {items.length === 0 ? "Empty" : `${items.reduce((s, i) => s + i.quantity, 0)} items`}
            </p>
          </div>
          <button
            onClick={closeCart}
            className="text-white hover:text-[#e31837] transition-colors font-black text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Items */}
        <div className="flex-grow overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="text-5xl mb-4">🛒</div>
              <p
                className="font-black uppercase text-white text-xl"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
              >
                YOUR CART IS EMPTY
              </p>
              <p className="font-bold text-xs uppercase mt-2" style={{ color: "#ad8886" }}>
                ADD PRODUCTS TO GET STARTED
              </p>
              <button
                onClick={() => { closeCart(); setPage("shop"); }}
                className="mt-6 font-black uppercase px-8 py-3 transition-all duration-200"
                style={{
                  fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                  fontSize: "1.2rem",
                  backgroundColor: "#e31837",
                  color: "#fff",
                }}
              >
                SHOP NOW →
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 border p-3"
                style={{ borderColor: "#353535", backgroundColor: "#131313" }}
              >
                <img
                  src={item.img}
                  alt={item.name}
                  className="w-16 h-16 object-cover shrink-0"
                  style={{ backgroundColor: "#2a2a2a" }}
                />
                <div className="flex-grow min-w-0">
                  <p
                    className="font-black uppercase text-white text-sm leading-tight"
                    style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                  >
                    {item.name}
                  </p>
                  <p className="font-bold text-xs mt-0.5" style={{ color: "#e31837" }}>
                    ${item.price.toFixed(2)}
                  </p>
                  {/* Qty controls */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      className="w-6 h-6 font-black text-white flex items-center justify-center border"
                      style={{ borderColor: "#353535", backgroundColor: "#1f2020" }}
                    >
                      −
                    </button>
                    <span className="font-bold text-sm text-white w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                      className="w-6 h-6 font-black text-white flex items-center justify-center border"
                      style={{ borderColor: "#353535", backgroundColor: "#1f2020" }}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <p className="font-black text-white text-sm">
                    ${(item.price * item.quantity).toFixed(2)}
                  </p>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-xs font-bold uppercase hover:text-[#e31837] transition-colors"
                    style={{ color: "#6b7280" }}
                  >
                    REMOVE
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-4 border-t-2" style={{ borderColor: "#e31837" }}>
            {/* Free shipping progress */}
            {shippingSettings && total < (shippingSettings.freeShippingThreshold || Infinity) && (
              <div className="mb-4">
                <div className="flex justify-between font-bold text-[10px] uppercase mb-1" style={{ color: "#6b7280" }}>
                  <span>FREE SHIPPING AT ${Number(shippingSettings.freeShippingThreshold).toFixed(0)}</span>
                  <span style={{ color: "#e31837" }}>${Math.max(0, (Number(shippingSettings.freeShippingThreshold) - total)).toFixed(2)} away</span>
                </div>
                <div className="h-1 rounded-full" style={{ backgroundColor: "#1f2020" }}>
                  <div
                    className="h-1 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((total / (Number(shippingSettings.freeShippingThreshold) || 1)) * 100, 100)}%`, backgroundColor: "#e31837" }}
                  />
                </div>
              </div>
            )}
            {shippingSettings && total >= (shippingSettings.freeShippingThreshold || Infinity) && (
              <div className="mb-4 flex items-center gap-2 px-3 py-2 border-l-2" style={{ borderColor: "#e31837" }}>
                <span>🚚</span>
                <p className="font-bold text-[10px] uppercase" style={{ color: "#e31837" }}>FREE SHIPPING UNLOCKED!</p>
              </div>
            )}

            <div className="flex justify-between items-center mb-4">
              <span className="font-bold uppercase text-sm" style={{ color: "#ad8886" }}>SUBTOTAL</span>
              <span
                className="font-black text-2xl"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", color: "#e31837" }}
              >
                ${total.toFixed(2)}
              </span>
            </div>
            <button
              className="w-full font-black uppercase py-4 mb-3 transition-all duration-200"
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "1.5rem",
                backgroundColor: "#e31837",
                color: "#fff",
                boxShadow: "4px 4px 0 0 rgba(0,0,0,1)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "6px 6px 0 0 rgba(0,0,0,1)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "4px 4px 0 0 rgba(0,0,0,1)";
              }}
              onClick={goCheckout}
            >
              CHECKOUT →
            </button>
            <button
              onClick={clearCart}
              className="w-full font-bold uppercase text-xs py-2 hover:text-white transition-colors"
              style={{ color: "#6b7280" }}
            >
              CLEAR CART
            </button>
          </div>
        )}
      </div>
    </>
  );
}
