import { useState, useEffect, useMemo } from "react";
import { api, Offer, Product } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Link } from "wouter";
import { slugify } from "@/lib/slug";
import Footer from "@/components/Footer";

function useCountdown(targetDateStr?: string) {
  const [timeLeft, setTimeLeft] = useState(0);
  useEffect(() => {
    if (!targetDateStr) return;
    const targetDate = new Date(targetDateStr).getTime();
    const update = () => {
      const now = new Date().getTime();
      const diff = Math.max(0, Math.floor((targetDate - now) / 1000));
      setTimeLeft(diff);
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [targetDateStr]);
  const h = String(Math.floor(timeLeft / 3600)).padStart(2, "0");
  const m = String(Math.floor((timeLeft % 3600) / 60)).padStart(2, "0");
  const s = String(timeLeft % 60).padStart(2, "0");
  return { h, m, s };
}

export default function Offers() {
  const { addItem } = useCart();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [offersMeta, setOffersMeta] = useState<any>({});
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState<number | null>(null);
  const { h, m, s } = useCountdown(offersMeta.countdownTargetDate);
  const [shippingSettings, setShippingSettings] = useState<{ shippingCost: number; freeShippingEnabled: boolean; freeShippingThreshold: number; deliveryLabel: string; } | null>(null);

  useEffect(() => {
    Promise.all([api.offers.list(), api.products.list()]).then(([ofrsData, prods]) => {
      setOffers(ofrsData.offers || []);
      setOffersMeta(ofrsData.meta || {});
      setAllProducts(prods);
      setLoading(false);
    }).catch(() => setLoading(false));
    (async () => {
      try {
        const res = await fetch('/api/shipping-settings');
        if (!res.ok) return;
        const d = await res.json();
        setShippingSettings(d.settings || null);
      } catch {}
    })();
  }, []);

  function handleGrabDeal(offer: Offer) {
    const matchedProducts = offer.products
      .map((name) => allProducts.find((p) => p.name === name))
      .filter(Boolean) as Product[];

    if (matchedProducts.length > 0) {
      const bundleProduct: Product = {
        id: offer.id * -1,
        name: offer.title,
        subtitle: offer.subtitle,
        price: offer.newPrice,
        badge: offer.save,
        img: offer.img,
        category: "bundle",
        description: offer.desc,
      };
      addItem(bundleProduct);
    } else {
      const fallback: Product = {
        id: offer.id * -1,
        name: offer.title,
        subtitle: offer.subtitle,
        price: offer.newPrice,
        badge: offer.save,
        img: offer.img,
        category: "bundle",
        description: offer.desc,
      };
      addItem(fallback);
    }

    setAdded(offer.id);
    setTimeout(() => setAdded(null), 1500);
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden" style={{ backgroundColor: "#131313" }}>

      {/* Hero Banner */}
      <header
        className="relative w-full py-16 px-6 md:px-16 overflow-hidden border-b-4"
        style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837", backgroundImage: offersMeta.heroImage ? `url(${offersMeta.heroImage})` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        {offersMeta.heroImage && <div className="absolute inset-0 bg-black/70 pointer-events-none" />}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(227,24,55,0.06) 10px, rgba(227,24,55,0.06) 20px)" }}
        />
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
            <div>
              <span className="inline-block px-4 py-1 font-bold uppercase text-xs tracking-widest mb-4" style={{ backgroundColor: "#e31837", color: "#fff" }}>
                {offersMeta.heroBadge || "LIMITED TIME OFFERS"}
              </span>
              <h1
                className="uppercase italic font-black leading-none text-white whitespace-pre-line"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(48px, 8vw, 96px)", lineHeight: 0.9 }}
              >
                {offersMeta.heroTitle ? offersMeta.heroTitle : <>FUEL UP.<br /><span style={{ color: "#e31837" }}>PAY LESS.</span></>}
              </h1>
              <p className="mt-4 font-bold max-w-lg whitespace-pre-line" style={{ color: "#ad8886" }}>
                {offersMeta.heroSubtitle || "UNBEATABLE BUNDLES BUILT FOR SERIOUS ATHLETES. STACK YOUR SAVINGS BEFORE THEY'RE GONE."}
              </p>
            </div>

            {/* Live Countdown */}
            <div
              className="border-2 p-6 text-center shrink-0"
              style={{ borderColor: "#e31837", boxShadow: "4px 4px 0 0 rgba(227,24,55,0.5)" }}
            >
              <p className="font-bold text-xs uppercase tracking-widest mb-3" style={{ color: "#ad8886" }}>
                DEALS EXPIRE IN
              </p>
              <div className="flex items-center gap-3">
                {[{ val: h, unit: "HRS" }, { val: m, unit: "MIN" }, { val: s, unit: "SEC" }].reduce<React.ReactNode[]>((acc, el, i) => {
                  if (i > 0) acc.push(<span key={`sep-${i}`} className="text-2xl font-black" style={{ color: "#e31837" }}>:</span>);
                  acc.push(
                    <div key={el.unit} className="text-center">
                      <div className="font-black text-4xl leading-none text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>{el.val}</div>
                      <div className="text-[9px] font-bold uppercase tracking-widest mt-1" style={{ color: "#ad8886" }}>{el.unit}</div>
                    </div>
                  );
                  return acc;
                }, [])}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Deals Grid */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 py-16">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="font-black uppercase text-2xl text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>LOADING DEALS...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {offers
              .filter((deal: any) => deal.isActive !== false)
              .sort((a: any, b: any) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999))
              .map((deal) => (
              <div
                key={deal.id}
                className="group relative border-2 transition-all duration-300 hover:-translate-y-2 flex flex-col"
                style={{ borderColor: "#e31837", backgroundColor: "#1f2020", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
              >
                {/* Badge */}
                <div
                  className="absolute top-0 left-0 px-4 py-1 font-bold uppercase text-xs z-10 italic"
                  style={{ backgroundColor: "#e31837", color: "#fff" }}
                >
                  {deal.tag}
                </div>

                {/* Image */}
                <Link href={`/offers/${slugify(deal.title)}`} className="w-full overflow-hidden block" style={{ height: 240, backgroundColor: "#2a2a2a" }}>
                  <img
                    src={deal.img}
                    alt={deal.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>

                {/* Content */}
                <div className="p-6 flex flex-col flex-grow">
                  <Link
                    href={`/offers/${slugify(deal.title)}`}
                    className="uppercase font-black text-white leading-none mb-1 block hover:text-[#e31837] transition-colors"
                    style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "2rem", textDecoration: "none" }}
                  >
                    {deal.title}
                  </Link>
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "#ad8886" }}>
                    {deal.subtitle}
                  </p>
                  <p className="text-sm mb-4 flex-grow" style={{ color: "#9ca3af", lineHeight: 1.6 }}>
                    {deal.desc}
                  </p>

                  {/* Linked Product Badges */}
                  {deal.products && deal.products.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
                      {deal.products.map((prodName: string) => (
                        <Link
                          key={prodName}
                          href={`/products/${slugify(prodName)}`}
                          onClick={(e: React.MouseEvent) => e.stopPropagation()}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            padding: "4px 10px",
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#e4e2e1",
                            backgroundColor: "rgba(227,24,55,0.15)",
                            border: "1px solid rgba(227,24,55,0.3)",
                            borderRadius: 4,
                            textDecoration: "none",
                            textTransform: "uppercase",
                            letterSpacing: "0.03em",
                            transition: "all 0.2s",
                            cursor: "pointer",
                          }}
                          onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.currentTarget.style.backgroundColor = "rgba(227,24,55,0.35)";
                            e.currentTarget.style.borderColor = "#e31837";
                          }}
                          onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.currentTarget.style.backgroundColor = "rgba(227,24,55,0.15)";
                            e.currentTarget.style.borderColor = "rgba(227,24,55,0.3)";
                          }}
                        >
                          <span style={{ fontSize: 10, color: "#e31837" }}>●</span>
                          {prodName}
                          <span style={{ fontSize: 10, opacity: 0.5 }}>→</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Price row */}
                  <div className="flex flex-wrap gap-4 items-end justify-between">
                    <div>
                      <span className="inline-block px-2 py-0.5 text-xs font-black uppercase mb-1" style={{ backgroundColor: "#e31837", color: "#fff" }}>
                        {deal.save}
                      </span>
                      <div className="flex items-baseline gap-3">
                        <span className="font-black text-3xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", color: "#e31837" }}>
                          ${deal.newPrice.toFixed(2)}
                        </span>
                        <span className="font-bold text-sm line-through" style={{ color: "#6b7280" }}>
                          ${deal.oldPrice.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <button
                      className="px-8 py-3 font-black uppercase transition-all duration-200"
                      style={{
                        fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                        fontSize: "1.25rem",
                        backgroundColor: added === deal.id ? "#e31837" : "#fff",
                        color: added === deal.id ? "#fff" : "#131313",
                        boxShadow: "3px 3px 0 0 rgba(0,0,0,1)",
                      }}
                      onClick={() => handleGrabDeal(deal)}
                      onMouseEnter={(e) => {
                        if (added !== deal.id) {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#e31837";
                          (e.currentTarget as HTMLButtonElement).style.color = "#fff";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (added !== deal.id) {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#fff";
                          (e.currentTarget as HTMLButtonElement).style.color = "#131313";
                        }
                      }}
                    >
                      {added === deal.id ? "ADDED! ✓" : "GRAB DEAL"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Promo strip */}
          <div
          className="mt-16 flex flex-col md:flex-row items-center justify-between gap-4 px-8 py-6 border-l-4"
          style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}
        >
          {[
            offersMeta.promo1 || `🚚 FREE SHIPPING ON ORDERS OVER $${shippingSettings ? Number(shippingSettings.freeShippingThreshold).toFixed(0) : "—"}`,
            offersMeta.promo2 || "🔬 100% LAB VERIFIED PRODUCTS",
            offersMeta.promo3 || "🔄 30-DAY MONEY-BACK GUARANTEE",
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
      </section>

      <Footer />
    </main>
  );
}
