import { useState, useEffect } from "react";
import { api, Product } from "@/lib/api";
import { useCart } from "@/context/CartContext";

const categories = ["protein", "energy", "recovery", "gear"];
const categoryLabels: Record<string, string> = { protein: "Protein", energy: "Energy", recovery: "Recovery", gear: "Gear" };

export default function Shop() {
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkedCats, setCheckedCats] = useState<string[]>([]);
  const [added, setAdded] = useState<number | null>(null);

  useEffect(() => {
    api.products.list().then((data) => {
      setProducts(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  function handleAdd(product: Product) {
    addItem(product);
    setAdded(product.id);
    setTimeout(() => setAdded(null), 1200);
  }

  const filtered =
    checkedCats.length === 0
      ? products
      : products.filter((p) => checkedCats.includes(p.category));

  return (
    <main className="grit-overlay relative min-h-screen" style={{ backgroundColor: "#131313" }}>
      {/* Hero Header */}
      <header className="relative w-full py-20 px-6 md:px-16 overflow-hidden border-b" style={{ backgroundColor: "#131313", borderColor: "#2a2a2a" }}>
        <div className="absolute right-0 top-0 w-1/2 h-full opacity-10 pointer-events-none" style={{ background: "repeating-linear-gradient(-45deg, #e31837 0px, #e31837 1px, transparent 1px, transparent 12px)" }} />
        <div className="relative z-10 max-w-7xl mx-auto">
          <h1
            className="font-black text-5xl md:text-7xl lg:text-8xl uppercase italic text-white leading-none"
            style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", letterSpacing: "0.02em", transform: "skewX(-6deg)" }}
          >
            FUEL YOUR <span style={{ color: "#e31837" }}>AMBITION</span>
          </h1>
          <p className="font-bold text-xs uppercase tracking-tighter mt-4 max-w-xl" style={{ color: "#ad8886" }}>
            UNCOMPROMISING PURITY. AGGRESSIVE RESULTS. THE ULTIMATE ARSENAL FOR THE DISCIPLINED ATHLETE.
          </p>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-6 md:px-16 py-12 flex flex-col md:flex-row gap-6">
        {/* Filters Sidebar */}
        <aside className="w-full md:w-64 flex-shrink-0">
          <div className="md:sticky md:top-24 space-y-8">
            <div>
              <h3
                className="font-black uppercase text-white border-b-4 inline-block mb-6 text-2xl"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", borderColor: "#e31837" }}
              >
                Category
              </h3>
              <div className="space-y-4">
                {categories.map((cat) => (
                  <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      className="w-5 h-5"
                      style={{ accentColor: "#e31837" }}
                      checked={checkedCats.includes(cat)}
                      onChange={() =>
                        setCheckedCats((prev) =>
                          prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                        )
                      }
                    />
                    <span className="font-bold text-sm uppercase group-hover:text-[#e31837] transition-colors" style={{ color: "#e4e2e1" }}>
                      {categoryLabels[cat] ?? cat}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <button
              className="w-full text-white font-black uppercase py-4 transition-all duration-200"
              style={{
                backgroundColor: "#e31837",
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "1.5rem",
                boxShadow: "4px 4px 0 0 rgba(0,0,0,1)",
              }}
              onClick={() => setCheckedCats([])}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "6px 6px 0 0 rgba(0,0,0,1)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "4px 4px 0 0 rgba(0,0,0,1)";
              }}
            >
              CLEAR FILTERS
            </button>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-grow">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="font-black uppercase text-2xl text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                LOADING PRODUCTS...
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filtered.map((product) => (
                <div
                  key={product.id}
                  className="group relative p-6 border-2 transition-all duration-300 hover:-translate-y-2"
                  style={{ backgroundColor: "#1f2020", borderColor: "#e31837", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
                >
                  {product.badge && (
                    <div
                      className="absolute top-0 right-0 text-white px-4 py-1 font-bold uppercase text-xs z-10 italic"
                      style={{ backgroundColor: "#e31837" }}
                    >
                      {product.badge}
                    </div>
                  )}
                  <div
                    className="aspect-square mb-6 overflow-hidden flex items-center justify-center relative"
                    style={{ backgroundColor: "#2a2a2a" }}
                  >
                    <img
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      src={product.img}
                      alt={product.name}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <h2
                      className="font-black uppercase text-white leading-none text-3xl"
                      style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                    >
                      {product.name}
                    </h2>
                    <p className="font-bold text-xs uppercase tracking-wider" style={{ color: "#ad8886" }}>
                      {product.subtitle}
                    </p>
                    <div className="flex items-center justify-between mt-4">
                      <span
                        className="font-black text-2xl"
                        style={{ color: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}
                      >
                        ${product.price.toFixed(2)}
                      </span>
                      <button
                        className="px-6 py-2 font-black uppercase text-xl transition-all duration-200"
                        style={{
                          backgroundColor: added === product.id ? "#e31837" : "#ffffff",
                          color: added === product.id ? "#ffffff" : "#131313",
                          fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                          boxShadow: "3px 3px 0 0 rgba(0,0,0,1)",
                        }}
                        onClick={() => handleAdd(product)}
                        onMouseEnter={(e) => {
                          if (added !== product.id) {
                            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#e31837";
                            (e.currentTarget as HTMLButtonElement).style.color = "#fff";
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (added !== product.id) {
                            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#fff";
                            (e.currentTarget as HTMLButtonElement).style.color = "#131313";
                          }
                        }}
                      >
                        {added === product.id ? "ADDED! ✓" : "ADD TO CART"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {filtered.length === 0 && !loading && (
                <div className="col-span-2 text-center py-20">
                  <p className="font-black uppercase text-white text-2xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                    NO PRODUCTS FOUND
                  </p>
                  <p className="font-bold text-sm uppercase mt-2" style={{ color: "#ad8886" }}>
                    Try clearing your filters.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer
        className="border-t-4 grid grid-cols-1 md:grid-cols-4 gap-6 px-6 md:px-16 py-12 w-full mt-8"
        style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}
      >
        <div className="md:col-span-1">
          <h4 className="font-black uppercase text-white mb-4 text-2xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>ONE SCOOP</h4>
          <p className="text-sm max-w-xs" style={{ color: "#ad8886" }}>
            Engineering the next generation of performance fuels. Designed in the gym, proven on the field.
          </p>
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
