import { useState, useEffect, useMemo, useCallback } from "react";
import { api, Product, Category } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useLocation } from "wouter";
import { slugify } from "@/lib/slug";

/* ─────── Skeleton Card ─────── */
function SkeletonCard() {
  return (
    <div className="shop-card" style={{ border: "none" }}>
      <div className="shop-skeleton" style={{ height: 220 }} />
      <div style={{ padding: 16 }}>
        <div
          className="shop-skeleton"
          style={{ height: 12, width: "40%", marginBottom: 10 }}
        />
        <div
          className="shop-skeleton"
          style={{ height: 18, width: "75%", marginBottom: 8 }}
        />
        <div
          className="shop-skeleton"
          style={{ height: 12, width: "100%", marginBottom: 6 }}
        />
        <div
          className="shop-skeleton"
          style={{ height: 12, width: "60%", marginBottom: 16 }}
        />
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div
            className="shop-skeleton"
            style={{ height: 24, width: 70 }}
          />
          <div
            className="shop-skeleton"
            style={{ height: 36, width: 100 }}
          />
        </div>
      </div>
    </div>
  );
}

export default function Shop() {
  const { addItem } = useCart();
  const [, setLocation] = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [added, setAdded] = useState<number | null>(null);

  // Read initial category from URL query param
  const [selectedCat, setSelectedCat] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("category") || "";
  });

  // Sync URL when category changes
  const selectCategory = useCallback((catName: string) => {
    setSelectedCat(catName);
    const url = new URL(window.location.href);
    if (catName) {
      url.searchParams.set("category", catName);
    } else {
      url.searchParams.delete("category");
    }
    window.history.replaceState({}, "", url.toString());
  }, []);

  // Fetch data
  useEffect(() => {
    Promise.all([api.products.list(), api.categories.list()])
      .then(([productsData, categoriesData]) => {
        setProducts(productsData);
        setCategories(categoriesData);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  function handleAdd(product: Product) {
    addItem(product);
    setAdded(product.id);
    setTimeout(() => setAdded(null), 1200);
  }

  // Only categories that have at least one product
  const activeCats = useMemo(() => {
    const productCatNames = new Set(products.map((p) => p.category));
    return categories.filter((c) => productCatNames.has(c.name));
  }, [products, categories]);

  // Category label map
  const catLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[c.name] = c.label;
    });
    return map;
  }, [categories]);

  // Filtered products: category + search work together
  const filtered = useMemo(() => {
    let result = products;

    // Filter by category
    if (selectedCat) {
      result = result.filter((p) => p.category === selectedCat);
    }

    // Filter by search (within selected category)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }

    return result;
  }, [products, selectedCat, search]);

  // Product count per category (for pills)
  const catProductCount = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  return (
    <main
      className="min-h-screen"
      style={{ backgroundColor: "#131313", paddingBottom: 60 }}
    >
      {/* ── Compact Modern Header ── */}
      <header
        style={{
          backgroundColor: "#0e0e0e",
          borderBottom: "1px solid #1f2020",
          padding: "32px 0 0",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: "0 24px",
          }}
        >
          {/* Title + Subtitle */}
          <div style={{ marginBottom: 20 }}>
            <h1
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "2.4rem",
                fontWeight: 900,
                color: "#fff",
                lineHeight: 1,
                textTransform: "uppercase",
                letterSpacing: "0.02em",
              }}
            >
              Shop{" "}
              <span style={{ color: "#e31837" }}>All Products</span>
            </h1>
            <p
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#6b7280",
                marginTop: 6,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Browse our collection &amp; find what fuels you
            </p>
          </div>

          {/* Search Bar */}
          <div style={{ position: "relative", marginBottom: 20 }}>
            <svg
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                width: 18,
                height: 18,
                color: "#6b7280",
                pointerEvents: "none",
              }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              className="shop-search"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              id="shop-search-input"
            />
          </div>

          {/* Category Pills */}
          <div
            className="hide-scrollbar"
            style={{
              display: "flex",
              gap: 8,
              overflowX: "auto",
              paddingBottom: 16,
              WebkitOverflowScrolling: "touch",
            }}
          >
            {/* "All" pill */}
            <button
              className={`cat-pill ${selectedCat === "" ? "active" : ""}`}
              onClick={() => selectCategory("")}
              id="cat-pill-all"
            >
              All
              <span
                style={{
                  fontSize: 11,
                  opacity: 0.7,
                  fontWeight: 500,
                }}
              >
                ({products.length})
              </span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                className={`cat-pill ${selectedCat === cat.name ? "active" : ""}`}
                onClick={() => selectCategory(cat.name)}
                id={`cat-pill-${cat.name}`}
              >
                {cat.label}
                <span
                  style={{
                    fontSize: 11,
                    opacity: 0.7,
                    fontWeight: 500,
                  }}
                >
                  ({catProductCount[cat.name] || 0})
                </span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ── Product Grid ── */}
      <section
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "28px 24px 0",
        }}
      >
        {/* Result count */}
        {!loading && (
          <p
            style={{
              fontSize: 13,
              color: "#6b7280",
              fontWeight: 600,
              marginBottom: 20,
            }}
          >
            {filtered.length}{" "}
            {filtered.length === 1 ? "product" : "products"} found
            {selectedCat && (
              <> in <span style={{ color: "#e31837" }}>{catLabelMap[selectedCat] || selectedCat}</span></>
            )}
            {search.trim() && (
              <> matching "<span style={{ color: "#e4e2e1" }}>{search.trim()}</span>"</>
            )}
          </p>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fill, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* Products */}
        {!loading && filtered.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fill, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            {filtered.map((product) => (
              <div
                key={product.id}
                className="shop-card"
                onClick={() => setLocation(`/products/${slugify(product.name)}`)}
                style={{ cursor: "pointer" }}
              >
                {/* Image */}
                <div className="card-img-wrap" style={{ height: 220 }}>
                  {product.badge && (
                    <span className="shop-badge">{product.badge}</span>
                  )}
                  <img
                    src={product.img}
                    alt={product.name}
                    loading="lazy"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </div>

                {/* Card Body */}
                <div
                  style={{
                    padding: "14px 16px 16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  {/* Category tag */}
                  <p className="shop-cat-tag">
                    {catLabelMap[product.category] || product.category}
                  </p>

                  {/* Name */}
                  <h3
                    style={{
                      fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                      fontSize: "1.3rem",
                      fontWeight: 900,
                      color: "#fff",
                      lineHeight: 1.15,
                      textTransform: "uppercase",
                      margin: 0,
                    }}
                  >
                    {product.name}
                  </h3>

                  {/* Short description (2 lines) */}
                  {product.description && (
                    <p
                      className="line-clamp-2"
                      style={{
                        fontSize: 12,
                        lineHeight: 1.5,
                        color: "#8a8a8a",
                        margin: "2px 0 0",
                      }}
                    >
                      {product.description}
                    </p>
                  )}

                  {/* Price + Actions */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: 10,
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                        fontSize: "1.4rem",
                        fontWeight: 900,
                        color: "#e31837",
                      }}
                    >
                      ${product.price.toFixed(2)}
                    </span>

                    <button
                      className={`shop-atc-btn ${added === product.id ? "added" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAdd(product);
                      }}
                    >
                      {added === product.id ? "✓ Added" : "Add to Cart"}
                    </button>
                  </div>

                  {/* View Details */}
                  <button
                    className="shop-details-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLocation(`/products/${slugify(product.name)}`);
                    }}
                    style={{ textAlign: "left" }}
                  >
                    View Details →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "80px 20px",
            }}
          >
            <div
              style={{
                fontSize: 48,
                marginBottom: 16,
                opacity: 0.4,
              }}
            >
              🔍
            </div>
            <h3
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "1.6rem",
                fontWeight: 900,
                color: "#fff",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              No Products Found
            </h3>
            <p
              style={{
                fontSize: 14,
                color: "#6b7280",
                maxWidth: 360,
                margin: "0 auto 24px",
                lineHeight: 1.6,
              }}
            >
              {search.trim()
                ? `No results for "${search.trim()}"${selectedCat ? ` in ${catLabelMap[selectedCat] || selectedCat}` : ""}. Try a different search term.`
                : "This category is empty. Browse all products instead."}
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              {search.trim() && (
                <button
                  className="shop-atc-btn"
                  onClick={() => setSearch("")}
                  style={{ padding: "10px 24px" }}
                >
                  Clear Search
                </button>
              )}
              {selectedCat && (
                <button
                  className="shop-atc-btn"
                  onClick={() => selectCategory("")}
                  style={{ padding: "10px 24px" }}
                >
                  View All Products
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
