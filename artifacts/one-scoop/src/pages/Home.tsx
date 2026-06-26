import { useEffect, useRef, useState, Component, ReactNode } from "react";
import { Page } from "@/App";
import * as THREE from "three";
import { api } from "@/lib/api";
import { useCart } from "@/context/CartContext";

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

const homeProducts = [
  { id: 1, name: "RAW ISOLATE", subtitle: "25G Protein / 0 Sugar", price: 54.99, badge: "BEST SELLER", category: "protein", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBLYFmEfyDIJVgVJKNpeArPGYXUAWyAnnr4rY38WZwY5EBKz8gnk8EjRWj0C4GXA2SYKJQYebZKBoVwB5QeMa-6wOhHULG9Tt3w4tqL-u6uNFcX0LOz2Mb4juu8SJTZ38jMdn-Csielkuw4SOyWXGgIbl3Sp3L5mFErHipt5W6mGwQBBzXEDikJXljJo79J-xDJhcoXJ_zlZWxMgY1IRaBMrKcnLAZZQ-uO3SVwU3sqwCLRtpHTcEWcC7WhEPQ2LK8E5-3Vu7m7stk" },
  { id: 2, name: "PRE-IGNITE 2.0", subtitle: "Focus / Pump / Energy", price: 44.99, badge: null, category: "energy", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCyjWq0e8QUuXQZQYxP2BVVEARK_Uafz3OlMmmqQt-c-AajVw-G57704xfH6_mvQGBTsomEYabeV7H11NEJANF6I_TebnSDncMjur570PR5xkalegD_WS2fNH7jZ3RRIXM6ME1F2EYKtKDIM9cWvQAiNvyvomuqnFlt13tDqrRGDCzkipdIx2kz-XqP6X7uSOBQVokLytw-frTp1jf2ELWabWhMmBc-TUcK-ghFHxZ_biz2ItneHpJkVKAn_92tP2-6ilYwrYpR7FI" },
  { id: 3, name: "CREATINE PURE", subtitle: "5G Micronized Monohydrate", price: 29.99, badge: null, category: "recovery", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDhXCDafp1HXAWBWT8zARSiK-Fn1A-ntULOUAVJRFlvVsPggqrmVue84mZHxpGbm1E4Rg4aL4HZoz7g74WRhFQMeqSwt-a-WB07GgsIIFUPnuWM-my72gdY3Niqvm-AOPItu07CJmC5CGo14hh1mKuOqLqIhzB-igI4skiBktq9UV7rXTDXyNEOru1eSJWT91HeaIcKAj0bcv29c_R7ho--Dc413lBdB0qk7wv2j58Z2qXQlMf4RSdqmErmja3LKX7zPc2YFbFgRj8" },
  { id: 5, name: "STEEL SHAKER", subtitle: "Premium 700ml Shaker", price: 19.99, badge: null, category: "gear", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBRPkwUg7NXNprZF76Nsgk8u14CqyCUo6Vj-LzFaNm8JZtcQwG23H0qqw7xGorSjxgaN-9tEJM8-HNw79qnm_AdxFlIZMy9JaTItnCrNCunBrZZbgJhUXp9lYU0yNvTAUBLJ3TVksiUhJQzr2njxo2x70xccSOGFzCCvas1lG_LuDWwrJhkcqIgDm2T970LjMUp_WCwdo67Xpqu2Ioxrg-sw617sxBDLdn-UWmlIReNT8FQRwuZ8HilPSSC7WIyKfOznnOk34hMgJw" },
];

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
  const [addedId, setAddedId] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [newsletterMsg, setNewsletterMsg] = useState("");
  const [newsletterSending, setNewsletterSending] = useState(false);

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
            className="relative w-full mb-12"
            style={{ height: 400, filter: "drop-shadow(0 35px 35px rgba(255,30,66,0.2))" }}
          >
            {webglFailed ? (
              <SupplementFallback />
            ) : (
              <ThreeScene onError={() => setWebglFailed(true)} />
            )}
          </div>

          {/* Headline */}
          <h1 className="hero-title text-5xl md:text-7xl mb-8 text-white">
            ONE SCOOP. <span style={{ color: "#FF1E42" }}>NO WEAKNESS.</span>
          </h1>

          {/* CTA */}
          <button
            className="inline-block text-white font-black italic px-10 py-4 text-lg tracking-widest transition-all transform hover:scale-105"
            style={{ backgroundColor: "#FF1E42" }}
            onClick={() => setPage("shop")}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "#b91c2c")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "#FF1E42")}
          >
            SHOP NOW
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
            <h3 className="section-title text-xl mb-4 text-white">PURE POWER</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#9ca3af" }}>
              Explosive energy and intense force output for your heaviest sets.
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
            <h3 className="section-title text-xl mb-4 text-white">LAB TESTED</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#9ca3af" }}>
              Independently verified for purity. Zero banned substances. Ever.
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
            <h3 className="section-title text-xl mb-4 text-white">INSTANT MIX</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#9ca3af" }}>
              Engineered for perfection. No clumps, just smooth performance fuel.
            </p>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-20" style={{ backgroundColor: "#131313" }}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-end mb-12">
            <h2 className="section-title text-3xl text-white">
              TOP SELLING <span style={{ color: "#FF1E42" }}>FUEL</span>
            </h2>
            <button
              className="text-[10px] font-bold tracking-widest border-b border-gray-500 hover:text-white transition-colors"
              style={{ color: "#6b7280" }}
              onClick={() => setPage("shop")}
            >
              VIEW ALL
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {homeProducts.map((product) => (
              <div key={product.id} className="product-card flex flex-col group">
                <div className="relative overflow-hidden" style={{ height: 288, backgroundColor: "#222" }}>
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
                <div className="p-4 border-x border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
                  <h4 className="font-black italic text-sm tracking-tight mb-1 uppercase text-white">{product.name}</h4>
                  <p className="text-xs font-bold mb-4" style={{ color: "#FF1E42" }}>${product.price.toFixed(2)}</p>
                  <button
                    className="w-full py-3 text-[10px] font-black italic tracking-widest uppercase transition-colors"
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
            TRUSTED BY THE WORLD'S MOST ELITE ATHLETES
          </p>
          <div className="flex flex-wrap justify-center items-center gap-12" style={{ opacity: 0.4, filter: "grayscale(100%) contrast(125%)" }}>
            {["IRON DYNASTY", "TITAN GYMS", "PEAK BOX", "FORGE ELITE", "VELOCITY HQ"].map((name) => (
              <span key={name} className="font-black italic text-lg uppercase text-white">{name}</span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24" style={{ backgroundColor: "#FF1E42" }}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="hero-title text-4xl md:text-6xl mb-4 text-white">JOIN THE NATION.</h2>
          <p className="font-bold mb-10 text-sm md:text-base max-w-xl mx-auto" style={{ color: "rgba(255,255,255,0.8)" }}>
            Sign up for exclusive early access to product drops and training blueprints from our team of professional athletes.
          </p>
          <form
            className="flex flex-col md:flex-row gap-4 max-w-2xl mx-auto"
            onSubmit={handleNewsletter}
          >
            <input
              className="flex-grow border-2 border-white text-white placeholder:text-white/60 font-black italic px-6 py-4 uppercase focus:outline-none"
              style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
              placeholder="ENTER EMAIL"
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

      {/* Footer */}
      <footer className="pt-20 pb-10 border-t" style={{ backgroundColor: "#131313", borderColor: "rgba(255,255,255,0.05)" }}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-2 mb-6">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#FF1E42" }}></div>
                <span className="text-xl font-black tracking-tighter text-white italic">ONE SCOOP.</span>
              </div>
              <p className="text-xs leading-relaxed max-w-xs uppercase font-medium" style={{ color: "#9ca3af" }}>
                Built for those who refuse to settle. High-performance nutrition for the modern gladiator.
              </p>
            </div>

            {/* Explore */}
            <div>
              <h5 className="font-black italic text-xs mb-6 uppercase tracking-widest text-white">EXPLORE</h5>
              <ul className="text-xs space-y-4 font-bold" style={{ color: "#6b7280" }}>
                {["Products", "Bundle & Save", "Our Story", "Athlete Program"].map((link) => (
                  <li key={link}>
                    <a className="hover:text-[#FF1E42] transition-colors" href="#">{link}</a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div>
              <h5 className="font-black italic text-xs mb-6 uppercase tracking-widest text-white">SUPPORT</h5>
              <ul className="text-xs space-y-4 font-bold" style={{ color: "#6b7280" }}>
                {["Lab Reports", "Shipping & Returns", "Terms of Service", "Privacy Policy"].map((link) => (
                  <li key={link}>
                    <a className="hover:text-[#FF1E42] transition-colors" href="#">{link}</a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Connect */}
            <div>
              <h5 className="font-black italic text-xs mb-6 uppercase tracking-widest text-white">CONNECT</h5>
              <div className="flex gap-4">
                {[
                  <path key="tw" d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" />,
                  <path key="ig" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />,
                ].map((path, i) => (
                  <a
                    key={i}
                    className="w-8 h-8 rounded-full border flex items-center justify-center transition-all"
                    style={{ borderColor: "rgba(255,255,255,0.1)" }}
                    href="#"
                    onMouseEnter={(e) => {
                      const el = e.currentTarget;
                      el.style.backgroundColor = "#FF1E42";
                      el.style.borderColor = "#FF1E42";
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget;
                      el.style.backgroundColor = "transparent";
                      el.style.borderColor = "rgba(255,255,255,0.1)";
                    }}
                  >
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                      {path}
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t pt-10 text-center" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
            <p className="text-[9px] font-bold tracking-widest uppercase" style={{ color: "#374151" }}>
              © 2024 ONE SCOOP NUTRITION. NO WEAKNESS.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
