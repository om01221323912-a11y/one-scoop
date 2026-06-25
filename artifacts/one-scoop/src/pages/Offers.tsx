import { useState, useEffect } from "react";
import { api, Offer, Product } from "@/lib/api";
import { useCart } from "@/context/CartContext";

function useCountdown(targetSeconds: number) {
  const [timeLeft, setTimeLeft] = useState(targetSeconds);
  useEffect(() => {
    const t = setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const h = String(Math.floor(timeLeft / 3600)).padStart(2, "0");
  const m = String(Math.floor((timeLeft % 3600) / 60)).padStart(2, "0");
  const s = String(timeLeft % 60).padStart(2, "0");
  return { h, m, s };
}

export default function Offers() {
  const { addItem } = useCart();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState<number | null>(null);
  const { h, m, s } = useCountdown(11 * 3600 + 47 * 60 + 33);

  useEffect(() => {
    Promise.all([api.offers.list(), api.products.list()]).then(([ofrs, prods]) => {
      setOffers(ofrs);
      setAllProducts(prods);
      setLoading(false);
    }).catch(() => setLoading(false));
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
        style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(227,24,55,0.06) 10px, rgba(227,24,55,0.06) 20px)" }}
        />
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
            <div>
              <span className="inline-block px-4 py-1 font-bold uppercase text-xs tracking-widest mb-4" style={{ backgroundColor: "#e31837", color: "#fff" }}>
                LIMITED TIME OFFERS
              </span>
              <h1
                className="uppercase italic font-black leading-none text-white"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(48px, 8vw, 96px)", lineHeight: 0.9 }}
              >
                FUEL UP.<br />
                <span style={{ color: "#e31837" }}>PAY LESS.</span>
              </h1>
              <p className="mt-4 font-bold max-w-lg" style={{ color: "#ad8886" }}>
                UNBEATABLE BUNDLES BUILT FOR SERIOUS ATHLETES. STACK YOUR SAVINGS BEFORE THEY'RE GONE.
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
            {offers.map((deal) => (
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
                <div className="w-full overflow-hidden" style={{ height: 240, backgroundColor: "#2a2a2a" }}>
                  <img
                    src={deal.img}
                    alt={deal.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                {/* Content */}
                <div className="p-6 flex flex-col flex-grow">
                  <h2
                    className="uppercase font-black text-white leading-none mb-1"
                    style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "2rem" }}
                  >
                    {deal.title}
                  </h2>
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "#ad8886" }}>
                    {deal.subtitle}
                  </p>
                  <p className="text-sm mb-6 flex-grow" style={{ color: "#9ca3af", lineHeight: 1.6 }}>
                    {deal.desc}
                  </p>

                  {/* Price row */}
                  <div className="flex items-end justify-between">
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
            { icon: "🚚", text: "FREE SHIPPING ON ORDERS OVER $75" },
            { icon: "🔬", text: "100% LAB VERIFIED PRODUCTS" },
            { icon: "🔄", text: "30-DAY MONEY-BACK GUARANTEE" },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-3">
              <span className="text-2xl">{item.icon}</span>
              <span className="font-bold text-xs uppercase tracking-widest" style={{ color: "#e4e2e1" }}>{item.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-4 grid grid-cols-1 md:grid-cols-4 gap-6 px-6 md:px-16 py-12 w-full" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
        <div className="md:col-span-1">
          <h4 className="font-black uppercase text-white mb-4 text-2xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>ONE SCOOP</h4>
          <p className="text-sm max-w-xs" style={{ color: "#ad8886" }}>Engineering the next generation of performance fuels.</p>
        </div>
        {[
          { heading: "Shop", links: ["All Products", "Bundles", "Gear"] },
          { heading: "Support", links: ["Shipping & Returns", "Lab Reports", "Contact Us"] },
          { heading: "Legal", links: ["Privacy Policy", "Terms of Service"] },
        ].map((col) => (
          <div key={col.heading} className="flex flex-col gap-3">
            <h5 className="font-bold uppercase mb-2 text-sm" style={{ color: "#e31837" }}>{col.heading}</h5>
            {col.links.map((link) => (
              <a key={link} className="font-bold uppercase text-xs hover:text-white transition-colors" style={{ color: "#ad8886" }} href="#">{link}</a>
            ))}
          </div>
        ))}
        <div className="md:col-span-4 mt-4">
          <p className="font-bold uppercase text-xs" style={{ color: "#5d3f3e" }}>© 2024 ONE SCOOP NUTRITION. NO WEAKNESS.</p>
        </div>
      </footer>
    </main>
  );
}
