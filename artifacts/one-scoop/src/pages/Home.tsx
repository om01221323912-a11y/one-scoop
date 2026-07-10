import { useEffect, useRef, useState, Component, ReactNode } from "react";
import { Page } from "@/App";
import * as THREE from "three";
import { api, Product } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useSiteContent } from "@/context/SiteContentContext";
import { Link } from "wouter";
import { slugify } from "@/lib/slug";
import Footer from "@/components/Footer";

class WebGLErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function SupplementFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="float-animation relative" style={{ width: 180, height: 280 }}>
        {/* Container body */}
        <div
          className="absolute inset-0 rounded-[16px]"
          style={{
            background: "linear-gradient(135deg, #FF1E42 0%, #8B0000 50%, #FF1E42 100%)",
            boxShadow: "0 0 60px rgba(255,30,66,0.5), inset -8px 0 20px rgba(0,0,0,0.3), inset 8px 0 20px rgba(255,255,255,0.1)",
          }}
        />
        {/* Lid */}
        <div
          className="absolute left-0 right-0 top-0 rounded-t-[16px]"
          style={{
            height: 52,
            background: "linear-gradient(180deg, #222 0%, #111 100%)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
          }}
        />
        {/* Label area */}
        <div
          className="absolute left-4 right-4"
          style={{
            top: 80,
            bottom: 40,
            background: "rgba(0,0,0,0.2)",
            borderRadius: 4,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#FF1E42", boxShadow: "0 0 8px #FF1E42" }} />
          <span className="text-white font-black italic text-lg tracking-tighter">ONE</span>
          <span className="text-white font-black italic text-lg tracking-tighter">SCOOP</span>
          <div style={{ width: "100%", height: 1, backgroundColor: "rgba(255,255,255,0.2)", margin: "4px 0" }} />
          <span className="font-bold text-[10px] tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.6)" }}>PERFORMANCE</span>
        </div>
        {/* Bottom cap */}
        <div
          className="absolute left-0 right-0 bottom-0"
          style={{
            height: 24,
            borderRadius: "0 0 16px 16px",
            background: "linear-gradient(0deg, #8B0000 0%, transparent 100%)",
          }}
        />
        {/* Shine */}
        <div
          className="absolute left-3 top-8 bottom-8"
          style={{
            width: 12,
            borderRadius: 8,
            background: "linear-gradient(180deg, rgba(255,255,255,0.3) 0%, transparent 100%)",
          }}
        />
      </div>
    </div>
  );
}


interface HomeProps {
  setPage: (page: Page) => void;
}

function ThreeScene({ onError }: { onError: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || 400;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(window.devicePixelRatio);
      container.appendChild(renderer.domElement);

      const brandRed = 0xff1e42;

      const geometry = new THREE.CylinderGeometry(1, 1, 2.5, 64);
      const material = new THREE.MeshPhongMaterial({ color: brandRed, shininess: 100, specular: 0x444444 });
      const scoopContainer = new THREE.Mesh(geometry, material);
      scene.add(scoopContainer);

      const lidGeometry = new THREE.CylinderGeometry(1.05, 1.05, 0.4, 64);
      const lidMaterial = new THREE.MeshPhongMaterial({ color: 0x1a1a1a, shininess: 50 });
      const lid = new THREE.Mesh(lidGeometry, lidMaterial);
      lid.position.y = 1.35;
      scoopContainer.add(lid);

      const labelGeometry = new THREE.CylinderGeometry(1.01, 1.01, 1.5, 64, 1, true);
      const labelMaterial = new THREE.MeshPhongMaterial({ color: brandRed, side: THREE.DoubleSide, shininess: 120 });
      const label = new THREE.Mesh(labelGeometry, labelMaterial);
      scoopContainer.add(label);

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambientLight);
      const spotLight = new THREE.SpotLight(0xffffff, 1);
      spotLight.position.set(5, 10, 5);
      scene.add(spotLight);
      const pointLight = new THREE.PointLight(brandRed, 0.8);
      pointLight.position.set(-5, -5, 5);
      scene.add(pointLight);

      camera.position.z = 4.5;

      let animId: number;
      function animate() {
        animId = requestAnimationFrame(animate);
        scoopContainer.rotation.y += 0.005;
        scoopContainer.position.y = Math.sin(Date.now() * 0.001) * 0.1;
        renderer.render(scene, camera);
      }

      function handleResize() {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || 400;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }

      window.addEventListener("resize", handleResize);
      animate();

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener("resize", handleResize);
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      onError();
      return undefined;
    }
  }, [onError]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}

export default function Home({ setPage }: HomeProps) {
  const [webglFailed, setWebglFailed] = useState(false);
  const { addItem } = useCart();
  const heroHeadline = useSiteContent("hero_headline", "ONE SCOOP. ");
  const heroSubtext = useSiteContent("hero_subtext", "NO WEAKNESS.");
  const heroCta = useSiteContent("hero_cta", "SHOP NOW");
  const viewAllText = useSiteContent("view_all", "VIEW ALL");

  const feature1Title = useSiteContent("feature1_title", "PURE POWER");
  const feature1Desc = useSiteContent("feature1_desc", "Explosive energy and intense force output for your heaviest sets.");
  const feature2Title = useSiteContent("feature2_title", "LAB TESTED");
  const feature2Desc = useSiteContent("feature2_desc", "Independently verified for purity. Zero banned substances. Ever.");
  const feature3Title = useSiteContent("feature3_title", "INSTANT MIX");
  const feature3Desc = useSiteContent("feature3_desc", "Engineered for perfection. No clumps, just smooth performance fuel.");

  const productsSectionTitle = useSiteContent("products_section_title", "TOP SELLING ");
  const productsSectionAccent = useSiteContent("products_section_accent", "FUEL");
  const trustText = useSiteContent("trust_text", "TRUSTED BY THE WORLD'S MOST ELITE ATHLETES");

  const ctaTitle = useSiteContent("cta_title", "JOIN THE NATION.");
  const ctaSubtitle = useSiteContent("cta_subtitle", "Sign up for exclusive early access to product drops and training blueprints from our team of professional athletes.");
  const ctaButton = useSiteContent("cta_button", "SUBSCRIBE");
  const ctaPlaceholder = useSiteContent("cta_placeholder", "ENTER EMAIL");


  const [addedId, setAddedId] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [newsletterMsg, setNewsletterMsg] = useState("");
  const [newsletterSending, setNewsletterSending] = useState(false);
  const [homeProducts, setHomeProducts] = useState<Product[]>([]);

  useEffect(() => {
    api.products.list().then((data) => {
      setHomeProducts(data.slice(0, 4));
    }).catch(() => {});
  }, []);

  function handleHomeAdd(product: typeof homeProducts[0]) {
    addItem(product);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1200);
  }

  async function handleNewsletter(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setNewsletterSending(true);
    try {
      const res = await api.newsletter.subscribe(email.trim());
      setNewsletterMsg(res.message);
      setEmail("");
    } catch (err: any) {
      setNewsletterMsg(err.message || "Something went wrong.");
    } finally {
      setNewsletterSending(false);
      setTimeout(() => setNewsletterMsg(""), 4000);
    }
  }

  return (
    <>
      {/* Hero Section */}
      <section className="hero-gradient relative overflow-hidden pt-12 pb-24">
        <div className="max-w-7xl mx-auto px-4 text-center">
          {/* 3D Scene */}
          <div
            className="relative w-full mb-12 h-[250px] sm:h-[320px] md:h-[400px]"
            style={{ filter: "drop-shadow(0 35px 35px rgba(255,30,66,0.2))" }}
          >
            {webglFailed ? (
              <SupplementFallback />
            ) : (
              <ThreeScene onError={() => setWebglFailed(true)} />
            )}
          </div>

          {/* Headline */}
          <h1 className="hero-title text-5xl md:text-7xl mb-8 text-white">
            {heroHeadline}<span style={{ color: "#FF1E42" }}>{heroSubtext}</span>
          </h1>

          {/* CTA */}
          <button
            className="inline-block text-white font-black italic px-10 py-4 text-lg tracking-widest transition-all transform hover:scale-105 cursor-pointer"
            style={{ backgroundColor: "#FF1E42" }}
            onClick={() => setPage("shop")}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "#b91c2c")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "#FF1E42")}
          >
            {heroCta}
          </button>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20" style={{ backgroundColor: "#131313" }}>
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Pure Power */}
          <div className="feature-box p-8 text-center flex flex-col items-center">
            <div className="mb-6" style={{ color: "#FF1E42" }}>
              <svg className="h-10 w-10" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="section-title text-xl mb-4 text-white uppercase">{feature1Title}</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#9ca3af" }}>
              {feature1Desc}
            </p>
          </div>

          {/* Lab Tested */}
          <div className="feature-box p-8 text-center flex flex-col items-center">
            <div className="mb-6" style={{ color: "#FF1E42" }}>
              <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <h3 className="section-title text-xl mb-4 text-white uppercase">{feature2Title}</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#9ca3af" }}>
              {feature2Desc}
            </p>
          </div>

          {/* Instant Mix */}
          <div className="feature-box p-8 text-center flex flex-col items-center">
            <div className="mb-6" style={{ color: "#FF1E42" }}>
              <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <h3 className="section-title text-xl mb-4 text-white uppercase">{feature3Title}</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#9ca3af" }}>
              {feature3Desc}
            </p>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-20" style={{ backgroundColor: "#131313" }}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-end mb-12">
            <h2 className="section-title text-3xl text-white">
              {productsSectionTitle}<span style={{ color: "#FF1E42" }}>{productsSectionAccent}</span>
            </h2>
            <button
              className="text-[10px] font-bold tracking-widest border-b border-gray-500 hover:text-white transition-colors cursor-pointer"
              style={{ color: "#6b7280" }}
              onClick={() => setPage("shop")}
            >
              {viewAllText}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {homeProducts.map((product) => (
              <div key={product.id} className="product-card flex flex-col group">
                <Link href={`/products/${slugify(product.name)}`}>
                  <div className="relative overflow-hidden cursor-pointer" style={{ height: 288, backgroundColor: "#222" }}>
                    {product.badge && (
                      <span
                        className="absolute top-2 left-2 text-white text-[8px] font-black italic px-2 py-1 z-10"
                        style={{ backgroundColor: "#FF1E42" }}
                      >
                        {product.badge}
                      </span>
                    )}
                    <img
                      alt={product.name}
                      className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                      src={product.img}
                    />
                  </div>
                </Link>
                <div className="p-4 border-x border-b flex-grow flex flex-col justify-between" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
                  <div>
                    <Link href={`/products/${slugify(product.name)}`}>
                      <h4 className="font-black italic text-sm tracking-tight mb-1 uppercase text-white hover:text-[#FF1E42] cursor-pointer transition-colors">{product.name}</h4>
                    </Link>
                    <p className="text-xs font-bold mb-4" style={{ color: "#FF1E42" }}>${Number(product.price).toFixed(2)}</p>
                  </div>
                  <button
                    className="w-full py-3 text-[10px] font-black italic tracking-widest uppercase transition-colors cursor-pointer"
                    style={{
                      backgroundColor: addedId === product.id ? "#FF1E42" : "#fff",
                      color: addedId === product.id ? "#fff" : "#000",
                    }}
                    onClick={() => handleHomeAdd(product)}
                    onMouseEnter={(e) => {
                      if (addedId !== product.id) {
                        const el = e.currentTarget;
                        el.style.backgroundColor = "#FF1E42";
                        el.style.color = "#fff";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (addedId !== product.id) {
                        const el = e.currentTarget;
                        el.style.backgroundColor = "#fff";
                        el.style.color = "#000";
                      }
                    }}
                  >
                    {addedId === product.id ? "ADDED! ✓" : "ADD TO CART"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="py-12 border-y" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
        <div className="max-w-7xl mx-auto px-4">
          <p className="text-center text-[10px] font-bold tracking-[0.3em] mb-8 uppercase" style={{ color: "#6b7280" }}>
            {trustText}
          </p>
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-12" style={{ opacity: 0.4, filter: "grayscale(100%) contrast(125%)" }}>
            {["IRON DYNASTY", "TITAN GYMS", "PEAK BOX", "FORGE ELITE", "VELOCITY HQ"].map((name) => (
              <span key={name} className="font-black italic text-lg uppercase text-white">{name}</span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24" style={{ backgroundColor: "#FF1E42" }}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="hero-title text-4xl md:text-6xl mb-4 text-white">{ctaTitle}</h2>
          <p className="font-bold mb-10 text-sm md:text-base max-w-xl mx-auto" style={{ color: "rgba(255,255,255,0.8)" }}>
            {ctaSubtitle}
          </p>
          <form
            className="flex flex-col md:flex-row gap-4 max-w-2xl mx-auto"
            onSubmit={handleNewsletter}
          >
            <input
              className="flex-grow border-2 border-white text-white placeholder:text-white/60 font-black italic px-6 py-4 uppercase focus:outline-none"
              style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
              placeholder={ctaPlaceholder}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button
              type="submit"
              disabled={newsletterSending}
              className="font-black italic px-10 py-4 tracking-widest uppercase transition-all disabled:opacity-60"
              style={{ backgroundColor: "#fff", color: "#FF1E42" }}
              onMouseEnter={(e) => {
                const el = e.currentTarget;
                el.style.backgroundColor = "#131313";
                el.style.color = "#fff";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget;
                el.style.backgroundColor = "#fff";
                el.style.color = "#FF1E42";
              }}
            >
              {newsletterSending ? "..." : "SUBSCRIBE"}
            </button>
          </form>
          {newsletterMsg && (
            <p className="mt-4 font-bold text-sm uppercase" style={{ color: newsletterMsg.includes("Already") ? "#fbbf24" : "#fff" }}>
              {newsletterMsg.includes("Already") ? "⚡ " : "✅ "}{newsletterMsg}
            </p>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}
