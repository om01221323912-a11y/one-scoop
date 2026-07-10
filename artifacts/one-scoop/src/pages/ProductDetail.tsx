import { useEffect, useState, useMemo, useRef } from "react";
import { api, Product } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { slugify } from "@/lib/slug";
import { useLocation } from "wouter";

interface ProductDetailProps {
  idOrSlug: string;
  setPage: (page: any) => void;
}

export default function ProductDetail({ idOrSlug, setPage }: ProductDetailProps) {
  const { addItem, count } = useCart();
  const [, setLocation] = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    api.products.list()
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Find target product by ID or Slugified name
  const product = useMemo(() => {
    if (products.length === 0) return null;
    return products.find(
      (p) => String(p.id) === idOrSlug || slugify(p.name) === idOrSlug
    ) || null;
  }, [products, idOrSlug]);

  // Recommendations: same category first, then others
  const recommendations = useMemo(() => {
    if (!product || products.length === 0) return [];
    const others = products.filter((p) => p.id !== product.id);
    const sameCat = others.filter((p) => p.category === product.category);
    const diffCat = others.filter((p) => p.category !== product.category);
    return [...sameCat, ...diffCat];
  }, [products, product]);

  // Autoscroll recommendations
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || recommendations.length === 0) return;

    let isPaused = false;
    const step = 0.5;
    let direction = 1;

    const scrollFn = () => {
      if (isPaused || !container) return;
      const maxScroll = container.scrollWidth - container.clientWidth;
      if (maxScroll <= 0) return;

      container.scrollLeft += step * direction;

      if (container.scrollLeft >= maxScroll - 1) {
        direction = -1;
      } else if (container.scrollLeft <= 1) {
        direction = 1;
      }
    };

    const timer = setInterval(scrollFn, 20);

    const onMouseEnter = () => { isPaused = true; };
    const onMouseLeave = () => { isPaused = false; };

    container.addEventListener("mouseenter", onMouseEnter);
    container.addEventListener("mouseleave", onMouseLeave);

    return () => {
      clearInterval(timer);
      if (container) {
        container.removeEventListener("mouseenter", onMouseEnter);
        container.removeEventListener("mouseleave", onMouseLeave);
      }
    };
  }, [recommendations]);

  function handleAdd() {
    if (!product) return;
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ backgroundColor: "#131313" }}>
        <p className="font-black uppercase text-2xl text-white animate-pulse" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
          LOADING PRODUCT DETAILS...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center px-4 text-center" style={{ backgroundColor: "#131313" }}>
        <div className="w-16 h-16 rounded-full border-2 border-[#e31837] flex items-center justify-center mb-6">
          <span className="text-2xl" style={{ color: "#e31837" }}>⚠️</span>
        </div>
        <h1 className="font-black uppercase text-white mb-2" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "3rem" }}>
          404 - PRODUCT NOT FOUND
        </h1>
        <p className="text-sm uppercase tracking-wider mb-8 max-w-md" style={{ color: "#ad8886" }}>
          The product you are looking for does not exist or has been removed from our catalog.
        </p>
        <button
          onClick={() => setLocation("/shop")}
          className="px-8 py-3 font-black uppercase transition-colors"
          style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
        >
          RETURN TO SHOP
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen py-12 px-4 md:px-8" style={{ backgroundColor: "#131313" }}>
      <div className="max-w-7xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => setLocation("/shop")}
          className="mb-8 font-black uppercase text-xs tracking-widest flex items-center gap-2 hover:text-white transition-colors"
          style={{ color: "#ad8886" }}
        >
          ← BACK TO SHOP
        </button>

        {/* Product Details Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start mb-16">
          {/* Product Media (Zoom on Hover) */}
          <div className="relative overflow-hidden border-2 rounded-lg aspect-square group" style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e" }}>
            {product.badge && (
              <span className="absolute top-4 left-4 z-10 text-white text-[10px] font-black italic px-3 py-1.5 uppercase" style={{ backgroundColor: "#e31837" }}>
                {product.badge}
              </span>
            )}
            <img
              src={product.img}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          </div>

          {/* Product Info */}
          <div className="flex flex-col h-full justify-between py-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "#e31837" }}>
                {product.category}
              </span>
              <h1 className="font-black uppercase text-white leading-none mt-2 mb-3" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(2.2rem, 6vw, 3.5rem)" }}>
                {product.name}
              </h1>
              {product.subtitle && (
                <p className="text-sm font-bold uppercase tracking-wider mb-6" style={{ color: "#ad8886" }}>
                  {product.subtitle}
                </p>
              )}
              <div className="w-full h-0.5 my-6" style={{ backgroundColor: "#1f2020" }} />
              
              <h3 className="font-black text-[11px] uppercase tracking-[0.15em] mb-3" style={{ color: "#ad8886" }}>
                Product Blueprint
              </h3>
              <p className="text-sm leading-relaxed mb-8" style={{ color: "#e4e2e1" }}>
                {product.description || "No description provided for this premium formula."}
              </p>
            </div>

            <div>
              <div className="flex items-end justify-between gap-6 flex-wrap">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: "#6b7280" }}>
                    Price / Unit
                  </p>
                  <span className="font-black text-4xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", color: "#e31837" }}>
                    ${product.price.toFixed(2)}
                  </span>
                </div>

                <button
                  onClick={handleAdd}
                  disabled={added}
                  className="px-10 py-4 font-black uppercase transition-all duration-300 text-lg flex-grow sm:flex-grow-0"
                  style={{
                    fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                    backgroundColor: added ? "#e31837" : "#fff",
                    color: added ? "#fff" : "#131313",
                    boxShadow: "4px 4px 0 0 rgba(0,0,0,1)",
                  }}
                >
                  {added ? "✓ ADDED TO CART" : "ADD TO CART"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Recommendations Section */}
        {recommendations.length > 0 && (
          <div className="border-t pt-12" style={{ borderColor: "#1f2020" }}>
            <h2 className="font-black uppercase text-white mb-6" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "2rem" }}>
              RECOMMENDED FOR YOU
            </h2>
            <div
              ref={scrollRef}
              className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  onClick={() => setLocation(`/products/${slugify(rec.name)}`)}
                  className="flex-shrink-0 w-64 border rounded-lg overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-[#e31837]"
                  style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e" }}
                >
                  <img
                    src={rec.img}
                    alt={rec.name}
                    className="w-full h-40 object-cover"
                  />
                  <div className="p-4">
                    <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#e31837" }}>
                      {rec.category}
                    </span>
                    <h3 className="font-black uppercase text-white text-md mt-1 truncate" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                      {rec.name}
                    </h3>
                    <p className="text-xs text-gray-500 truncate">{rec.subtitle}</p>
                    <div className="flex items-center justify-between mt-4">
                      <span className="font-black" style={{ color: "#e31837" }}>
                        ${rec.price.toFixed(2)}
                      </span>
                      <span className="text-[10px] font-bold text-gray-400 uppercase">
                        View Details →
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
