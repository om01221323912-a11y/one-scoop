import { useState, useEffect } from "react";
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
import ProductDetail from "@/pages/ProductDetail";
import OfferDetail from "@/pages/OfferDetail";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { SiteContentProvider, useSiteContent } from "@/context/SiteContentContext";
import { Route, Switch, useLocation } from "wouter";
import { api } from "@/lib/api";

export type Page = "home" | "shop" | "mission" | "offers" | "community" | "checkout" | "admin" | "tracking";

function FloatingWhatsApp() {
  const whatsappNumber = useSiteContent("whatsapp_number", "201221323912");
  const msg = encodeURIComponent("Hello ONE SCOOP! I have a question about my order.");
  return (
    <a
      href={`https://wa.me/${whatsappNumber}?text=${msg}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-12 h-12 md:w-14 md:h-14 rounded-full shadow-2xl transition-transform hover:scale-110"
      style={{ backgroundColor: "#25D366" }}
      title="Chat on WhatsApp"
      aria-label="Chat on WhatsApp"
    >
      <svg viewBox="0 0 32 32" className="w-6 h-6 md:w-8 md:h-8" fill="white">
        <path d="M16 0C7.163 0 0 7.163 0 16c0 2.823.736 5.475 2.024 7.785L0 32l8.437-2.012A15.93 15.93 0 0016 32c8.837 0 16-7.163 16-16S24.837 0 16 0zm0 29.333a13.267 13.267 0 01-6.742-1.837l-.483-.286-4.993 1.19 1.254-4.858-.314-.5A13.231 13.231 0 012.667 16C2.667 8.637 8.637 2.667 16 2.667S29.333 8.637 29.333 16 23.363 29.333 16 29.333zm7.273-9.932c-.398-.199-2.356-1.162-2.72-1.294-.365-.133-.63-.199-.896.199s-1.028 1.294-1.26 1.56c-.232.267-.464.3-.862.1-.398-.2-1.68-.62-3.2-1.98-1.183-1.056-1.98-2.36-2.213-2.758-.232-.398-.025-.614.174-.813.18-.178.398-.465.597-.697.2-.233.266-.399.399-.665.133-.266.066-.499-.033-.697-.1-.2-.896-2.162-1.228-2.96-.323-.777-.65-.672-.896-.684l-.764-.013c-.266 0-.697.1-1.062.499s-1.394 1.362-1.394 3.323 1.427 3.854 1.626 4.12c.2.266 2.81 4.292 6.812 6.02.952.41 1.695.655 2.274.839.955.304 1.825.261 2.513.158.766-.114 2.356-.963 2.688-1.894.332-.93.332-1.728.232-1.894-.1-.166-.365-.266-.764-.465z" />
      </svg>
    </a>
  );
}

function App() {
  const [location, setLocation] = useLocation();

  // Prefetch core data on app mount so page transitions are instant
  useEffect(() => {
    api.products.list().catch(() => {});
    api.categories.list().catch(() => {});
    api.offers.list().catch(() => {});
  }, []);

  // Backward compatibility helper to translate setPage(pageName) to URLs
  const setPage = (targetPage: Page) => {
    if (targetPage === "home") setLocation("/");
    else if (targetPage === "admin") setLocation("/admin");
    else setLocation(`/${targetPage}`);
  };

  // Convert current path to Page type for active checks (Navbar, etc.)
  const page = (() => {
    if (location === "/") return "home";
    const cleanPath = location.substring(1);
    if (cleanPath.startsWith("products/")) return "shop";
    if (cleanPath.startsWith("offers/")) return "offers";
    return cleanPath as Page;
  })();

  // Deep-link redirects: auto-migrate ?product=slug and ?category=cat to routes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prod = params.get("product");
    const cat = params.get("category");
    if (prod) {
      // Clear query params and go to route
      window.history.replaceState({}, "", window.location.pathname);
      setLocation(`/products/${prod}`);
    } else if (cat) {
      window.history.replaceState({}, "", window.location.pathname);
      setLocation(`/shop`);
    }
  }, [location, setLocation]);

  const isCheckout = location === "/checkout";
  const isAdmin = location === "/admin";

  return (
    <AuthProvider>
      <SiteContentProvider>
      <CartProvider>
        <div className="min-h-screen" style={{ backgroundColor: "#131313", color: "#fff" }}>
          {!isCheckout && !isAdmin && <Navbar page={page} setPage={setPage} />}
          {!isCheckout && !isAdmin && <CartDrawer setPage={setPage} />}
          
          <Switch>
            <Route path="/">
              <Home setPage={setPage} />
            </Route>
            <Route path="/shop">
              <Shop />
            </Route>
            <Route path="/mission">
              <Mission setPage={setPage} />
            </Route>
            <Route path="/offers/:slug">
              {(params) => <OfferDetail slug={params.slug} setPage={setPage} />}
            </Route>
            <Route path="/offers">
              <Offers />
            </Route>
            <Route path="/community">
              <Community />
            </Route>
            <Route path="/checkout">
              <Checkout setPage={setPage} />
            </Route>
            <Route path="/admin">
              <AdminDashboard setPage={setPage} />
            </Route>
            <Route path="/tracking">
              <OrderTracking setPage={setPage} />
            </Route>
            <Route path="/products/:idOrSlug">
              {(params) => <ProductDetail idOrSlug={params.idOrSlug} setPage={setPage} />}
            </Route>
            <Route>
              <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#131313] px-4 text-center">
                <div className="w-16 h-16 rounded-full border-2 border-[#e31837] flex items-center justify-center mb-6">
                  <span className="text-2xl" style={{ color: "#e31837" }}>⚠️</span>
                </div>
                <h1 className="font-black uppercase text-white mb-2" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "3rem" }}>
                  404 - PAGE NOT FOUND
                </h1>
                <p className="text-sm uppercase tracking-wider mb-8 max-w-md" style={{ color: "#ad8886" }}>
                  The page you are looking for does not exist.
                </p>
                <button
                  onClick={() => setLocation("/")}
                  className="px-8 py-3 font-black uppercase transition-colors"
                  style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                >
                  RETURN TO HOME
                </button>
              </div>
            </Route>
          </Switch>
          
          <FloatingWhatsApp />
        </div>
      </CartProvider>
      </SiteContentProvider>
    </AuthProvider>
  );
}

export default App;
