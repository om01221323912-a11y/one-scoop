import { useEffect, useState, useMemo } from "react";
import { api, Offer, Product } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { slugify } from "@/lib/slug";
import { useLocation, Link } from "wouter";
import Footer from "@/components/Footer";

interface OfferDetailProps {
  slug: string;
  setPage: (page: any) => void;
}

export default function OfferDetail({ slug, setPage }: OfferDetailProps) {
  const { addItem, count } = useCart();
  const [, setLocation] = useLocation();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.offers.list(),
      api.products.list(),
    ])
      .then(([offersData, productsData]) => {
        setOffers(offersData.offers || []);
        setProducts(productsData);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const offer = useMemo(() => {
    if (offers.length === 0) return null;
    return offers.find(
      (o) => slugify(o.title) === slug
    ) || null;
  }, [offers, slug]);

  // Get full product objects that are in this bundle
  const bundleProducts = useMemo(() => {
    if (!offer || products.length === 0) return [];
    return offer.products
      .map((name) => products.find((p) => p.name === name))
      .filter(Boolean) as Product[];
  }, [offer, products]);

  function handleGrabDeal() {
    if (!offer) return;
    addItem({
      id: offer.id * -1,
      name: offer.title,
      price: offer.newPrice,
      img: offer.img,
      category: "bundle",
      description: offer.desc,
      subtitle: offer.subtitle,
    } as any);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ backgroundColor: "#131313" }}>
        <p className="font-black uppercase text-2xl text-white animate-pulse" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
          LOADING BUNDLE DETAILS...
        </p>
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center px-4 text-center" style={{ backgroundColor: "#131313" }}>
        <div className="w-16 h-16 rounded-full border-2 border-[#e31837] flex items-center justify-center mb-6">
          <span className="text-2xl" style={{ color: "#e31837" }}>⚠️</span>
        </div>
        <h1 className="font-black uppercase text-white mb-2" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "3rem" }}>
          404 - BUNDLE NOT FOUND
        </h1>
        <p className="text-sm uppercase tracking-wider mb-8 max-w-md" style={{ color: "#ad8886" }}>
          This bundle doesn't exist or has been removed from our catalog.
        </p>
        <button
          onClick={() => setLocation("/offers")}
          className="px-8 py-3 font-black uppercase transition-colors"
          style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
        >
          RETURN TO OFFERS
        </button>
      </div>
    );
  }

  const discountPercent = Math.round(((offer.oldPrice - offer.newPrice) / offer.oldPrice) * 100);

  return (
    <main className="min-h-screen" style={{ backgroundColor: "#131313" }}>
      <div className="max-w-7xl mx-auto py-12 px-4 md:px-8">
        {/* Back Button */}
        <button
          onClick={() => setLocation("/offers")}
          className="mb-8 font-black uppercase text-xs tracking-widest flex items-center gap-2 hover:text-white transition-colors"
          style={{ color: "#ad8886" }}
        >
          ← BACK TO OFFERS
        </button>

        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start mb-16">
          {/* Bundle Image */}
          <div className="relative overflow-hidden border-2 aspect-square group" style={{ borderColor: "#e31837", backgroundColor: "#0e0e0e" }}>
            {/* Badge */}
            <span className="absolute top-0 left-0 z-10 text-white text-[10px] font-black italic px-4 py-2 uppercase" style={{ backgroundColor: "#e31837" }}>
              {offer.tag}
            </span>
            {/* Discount Badge */}
            <span className="absolute top-0 right-0 z-10 font-black text-white px-4 py-2 uppercase" style={{ backgroundColor: "#000", fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.2rem" }}>
              -{discountPercent}%
            </span>
            <img
              src={offer.img}
              alt={offer.title}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          </div>

          {/* Bundle Info */}
          <div className="flex flex-col h-full justify-between py-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "#e31837" }}>
                BUNDLE DEAL
              </span>
              <h1 className="font-black uppercase text-white leading-none mt-2 mb-3" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(2.2rem, 6vw, 3.5rem)" }}>
                {offer.title}
              </h1>
              {offer.subtitle && (
                <p className="text-sm font-bold uppercase tracking-wider mb-4" style={{ color: "#ad8886" }}>
                  {offer.subtitle}
                </p>
              )}

              <div className="w-full h-0.5 my-6" style={{ backgroundColor: "#1f2020" }} />

              <h3 className="font-black text-[11px] uppercase tracking-[0.15em] mb-3" style={{ color: "#ad8886" }}>
                Bundle Description
              </h3>
              <p className="text-sm leading-relaxed mb-6" style={{ color: "#e4e2e1" }}>
                {offer.desc}
              </p>

              {/* What's Included */}
              {offer.products && offer.products.length > 0 && (
                <div className="mb-8">
                  <h3 className="font-black text-[11px] uppercase tracking-[0.15em] mb-4" style={{ color: "#ad8886" }}>
                    What's Included
                  </h3>
                  <div className="space-y-3">
                    {offer.products.map((prodName, idx) => {
                      const matchedProduct = bundleProducts.find((p) => p.name === prodName);
                      return (
                        <Link
                          key={prodName}
                          href={`/products/${slugify(prodName)}`}
                          className="flex items-center gap-4 p-3 border transition-all duration-200 hover:border-[#e31837] hover:-translate-x-1 group/item"
                          style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e", textDecoration: "none" }}
                        >
                          {matchedProduct?.img && (
                            <img
                              src={matchedProduct.img}
                              alt={prodName}
                              className="w-14 h-14 object-cover flex-shrink-0"
                              style={{ borderRadius: 4 }}
                            />
                          )}
                          <div className="flex-grow min-w-0">
                            <p className="font-black uppercase text-white text-sm truncate" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                              {prodName}
                            </p>
                            {matchedProduct?.subtitle && (
                              <p className="text-[10px] uppercase tracking-wider truncate" style={{ color: "#6b7280" }}>
                                {matchedProduct.subtitle}
                              </p>
                            )}
                          </div>
                          {matchedProduct && (
                            <span className="text-xs font-bold flex-shrink-0" style={{ color: "#6b7280" }}>
                              ${matchedProduct.price.toFixed(2)}
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-gray-500 uppercase flex-shrink-0 group-hover/item:text-[#e31837] transition-colors">
                            View →
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing & CTA */}
            <div>
              <div className="flex items-end justify-between gap-6 flex-wrap">
                <div>
                  <div className="mb-2">
                    <span className="inline-block px-3 py-1 text-xs font-black uppercase" style={{ backgroundColor: "#e31837", color: "#fff" }}>
                      {offer.save}
                    </span>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: "#6b7280" }}>
                    Bundle Price
                  </p>
                  <div className="flex items-baseline gap-3">
                    <span className="font-black text-4xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", color: "#e31837" }}>
                      ${offer.newPrice.toFixed(2)}
                    </span>
                    <span className="font-bold text-sm line-through" style={{ color: "#6b7280" }}>
                      ${offer.oldPrice.toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleGrabDeal}
                  disabled={added}
                  className="px-10 py-4 font-black uppercase transition-all duration-300 text-lg flex-grow sm:flex-grow-0"
                  style={{
                    fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                    backgroundColor: added ? "#e31837" : "#fff",
                    color: added ? "#fff" : "#131313",
                    boxShadow: "4px 4px 0 0 rgba(0,0,0,1)",
                  }}
                >
                  {added ? "✓ ADDED TO CART" : "GRAB DEAL"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Promo strip */}
        <div
          className="flex flex-col md:flex-row items-center justify-between gap-4 px-8 py-6 border-l-4 mb-16"
          style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}
        >
          {[
            "🚚 FREE SHIPPING ON BUNDLES",
            "🔬 100% LAB VERIFIED PRODUCTS",
            "🔄 30-DAY MONEY-BACK GUARANTEE",
          ].map((text, idx) => {
            const firstSpace = text.indexOf(" ");
            const icon = firstSpace > 0 ? text.substring(0, firstSpace) : "";
            const textLabel = firstSpace > 0 ? text.substring(firstSpace + 1) : text;
            return (
              <div key={idx} className="flex items-center gap-3">
                {icon && <span className="text-2xl">{icon}</span>}
                <span className="font-bold text-xs uppercase tracking-widest" style={{ color: "#e4e2e1" }}>{textLabel}</span>
              </div>
            );
          })}
        </div>

        {/* Other Bundles */}
        {offers.filter((o) => o.id !== offer.id && o.isActive !== false).length > 0 && (
          <div className="border-t pt-12" style={{ borderColor: "#1f2020" }}>
            <h2 className="font-black uppercase text-white mb-6" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "2rem" }}>
              MORE BUNDLES
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {offers
                .filter((o) => o.id !== offer.id && o.isActive !== false)
                .slice(0, 3)
                .map((rec) => (
                  <Link
                    key={rec.id}
                    href={`/offers/${slugify(rec.title)}`}
                    className="border-2 overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-[#e31837] block"
                    style={{ borderColor: "#1f2020", backgroundColor: "#0e0e0e", textDecoration: "none" }}
                  >
                    <img
                      src={rec.img}
                      alt={rec.title}
                      className="w-full h-40 object-cover"
                    />
                    <div className="p-4">
                      <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#e31837" }}>
                        {rec.tag}
                      </span>
                      <h3 className="font-black uppercase text-white text-md mt-1 truncate" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                        {rec.title}
                      </h3>
                      <p className="text-xs truncate" style={{ color: "#6b7280" }}>{rec.subtitle}</p>
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-baseline gap-2">
                          <span className="font-black" style={{ color: "#e31837" }}>
                            ${rec.newPrice.toFixed(2)}
                          </span>
                          <span className="text-xs line-through" style={{ color: "#6b7280" }}>
                            ${rec.oldPrice.toFixed(2)}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">
                          View Details →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
