import { useState } from "react";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import Home from "@/pages/Home";
import Shop from "@/pages/Shop";
import Mission from "@/pages/Mission";
import Offers from "@/pages/Offers";
import Community from "@/pages/Community";
import Checkout from "@/pages/Checkout";
import AdminDashboard from "@/pages/AdminDashboard";
import OrderTracking from "@/pages/OrderTracking";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";

export type Page = "home" | "shop" | "mission" | "offers" | "community" | "checkout" | "admin" | "tracking";

const WHATSAPP_NUMBER = "201221323912";

function FloatingWhatsApp() {
  const msg = encodeURIComponent("Hello ONE SCOOP! I have a question about my order.");
  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-14 h-14 rounded-full shadow-2xl transition-transform hover:scale-110"
      style={{ backgroundColor: "#25D366" }}
      title="Chat on WhatsApp"
      aria-label="Chat on WhatsApp"
    >
      <svg viewBox="0 0 32 32" className="w-8 h-8" fill="white">
        <path d="M16 0C7.163 0 0 7.163 0 16c0 2.823.736 5.475 2.024 7.785L0 32l8.437-2.012A15.93 15.93 0 0016 32c8.837 0 16-7.163 16-16S24.837 0 16 0zm0 29.333a13.267 13.267 0 01-6.742-1.837l-.483-.286-4.993 1.19 1.254-4.858-.314-.5A13.231 13.231 0 012.667 16C2.667 8.637 8.637 2.667 16 2.667S29.333 8.637 29.333 16 23.363 29.333 16 29.333zm7.273-9.932c-.398-.199-2.356-1.162-2.72-1.294-.365-.133-.63-.199-.896.199s-1.028 1.294-1.26 1.56c-.232.267-.464.3-.862.1-.398-.2-1.68-.62-3.2-1.98-1.183-1.056-1.98-2.36-2.213-2.758-.232-.398-.025-.614.174-.813.18-.178.398-.465.597-.697.2-.233.266-.399.399-.665.133-.266.066-.499-.033-.697-.1-.2-.896-2.162-1.228-2.96-.323-.777-.65-.672-.896-.684l-.764-.013c-.266 0-.697.1-1.062.499s-1.394 1.362-1.394 3.323 1.427 3.854 1.626 4.12c.2.266 2.81 4.292 6.812 6.02.952.41 1.695.655 2.274.839.955.304 1.825.261 2.513.158.766-.114 2.356-.963 2.688-1.894.332-.93.332-1.728.232-1.894-.1-.166-.365-.266-.764-.465z" />
      </svg>
    </a>
  );
}

function App() {
  const [page, setPage] = useState<Page>("home");

  const isCheckout = page === "checkout";
  const isAdmin = page === "admin";

  return (
    <AuthProvider>
      <CartProvider>
        <div className="min-h-screen" style={{ backgroundColor: "#131313", color: "#fff" }}>
          {!isCheckout && !isAdmin && <Navbar page={page} setPage={setPage} />}
          {!isCheckout && !isAdmin && <CartDrawer setPage={setPage} />}
          {page === "home"      && <Home setPage={setPage} />}
          {page === "shop"      && <Shop />}
          {page === "mission"   && <Mission setPage={setPage} />}
          {page === "offers"    && <Offers />}
          {page === "community" && <Community />}
          {page === "checkout"  && <Checkout setPage={setPage} />}
          {page === "admin"     && <AdminDashboard setPage={setPage} />}
          {page === "tracking"  && <OrderTracking setPage={setPage} />}
          <FloatingWhatsApp />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
