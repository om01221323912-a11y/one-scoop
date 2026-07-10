import { useState, useRef, useEffect } from "react";
import { Page } from "@/App";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import AuthModal from "./AuthModal";

import { useSiteContent } from "@/context/SiteContentContext";

interface NavbarProps {
  page: Page;
  setPage: (page: Page) => void;
}

export default function Navbar({ page, setPage }: NavbarProps) {
  const { count, openCart } = useCart();
  const { user, logout } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const brandName = useSiteContent("brand_name", "ONE SCOOP.");
  const navHome = useSiteContent("nav_home", "HOME");
  const navShop = useSiteContent("nav_shop", "SHOP");
  const navMission = useSiteContent("nav_mission", "MISSION");
  const navOffers = useSiteContent("nav_offers", "OFFERS");
  const navCommunity = useSiteContent("nav_community", "COMMUNITY");

  const links: { label: string; page: Page }[] = [
    { label: navHome,      page: "home" },
    { label: navShop,      page: "shop" },
    { label: navMission,   page: "mission" },
    { label: navOffers,    page: "offers" },
    { label: navCommunity, page: "community" },
    { label: "TRACK ORDER", page: "tracking" },
  ];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} setPage={setPage} />

      <header
        className="sticky top-0 z-50 backdrop-blur-md border-b border-white/10"
        style={{ backgroundColor: "rgba(19,19,19,0.95)" }}
      >
        <nav className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => setPage("home")}>
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#FF1E42" }} />
            <span className="text-xl font-black tracking-tighter text-white italic">{brandName}</span>
          </div>

          <ul className="hidden lg:flex items-center gap-5 text-[10px] font-bold tracking-[0.2em]">
            {links.map(({ label, page: targetPage }) => {
              const isActive = page === targetPage;
              return (
                <li key={label}>
                  <button
                    onClick={() => setPage(targetPage)}
                    style={{
                      color: isActive ? "#FF1E42" : targetPage === "tracking" ? "#25D366" : "#9ca3af",
                      paddingBottom: 2,
                      cursor: "pointer",
                      background: "none",
                      border: "none",
                      borderBottom: isActive ? "2px solid #FF1E42" : "2px solid transparent",
                      transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = "#FF1E42"; }}
                    onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = targetPage === "tracking" ? "#25D366" : "#9ca3af"; }}
                    className="uppercase"
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-4 shrink-0">
            <button
              onClick={openCart}
              className="relative text-white hover:text-[#FF1E42] transition-colors"
              title="Open cart"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
              {count > 0 && (
                <span className="absolute -top-2 -right-2 w-4 h-4 flex items-center justify-center text-[9px] font-black text-white rounded-full" style={{ backgroundColor: "#e31837" }}>
                  {count > 9 ? "9+" : count}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen((v) => !v)}
                  className="flex items-center gap-2 transition-colors"
                  style={{ color: dropdownOpen ? "#FF1E42" : "#fff" }}
                  title={user.email}
                >
                  <div className="w-7 h-7 flex items-center justify-center font-black text-xs" style={{ backgroundColor: "#e31837", color: "#fff", fontFamily: "'Bebas Neue', sans-serif" }}>
                    {(user.name || user.email)[0].toUpperCase()}
                  </div>
                  {user.role === "admin" && (
                    <span className="hidden sm:inline font-black text-[10px] px-2 py-0.5 uppercase" style={{ backgroundColor: "#e31837", color: "#fff" }}>ADMIN</span>
                  )}
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 top-10 w-56 border-2 z-50" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}>
                    <div className="px-5 py-3 border-b" style={{ borderColor: "#1f2020" }}>
                      <p className="font-black uppercase text-white text-sm leading-none" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>{user.name || "ATHLETE"}</p>
                      <p className="font-bold text-[10px] mt-1 truncate" style={{ color: "#ad8886" }}>{user.email}</p>
                    </div>
                    <div className="py-2">
                      {user.role === "admin" && (
                        <button onClick={() => { setPage("admin"); setDropdownOpen(false); }} className="w-full text-left px-5 py-2 font-black uppercase text-xs flex items-center gap-3 transition-colors hover:bg-white/5" style={{ color: "#e31837" }}>
                          🛡️ ADMIN PANEL
                        </button>
                      )}
                      <button onClick={() => { setPage("tracking"); setDropdownOpen(false); }} className="w-full text-left px-5 py-2 font-bold uppercase text-xs flex items-center gap-3 transition-colors hover:bg-white/5" style={{ color: "#25D366" }}>
                        📦 Track My Order
                      </button>
                      <button onClick={() => { setPage("community"); setDropdownOpen(false); }} className="w-full text-left px-5 py-2 font-bold uppercase text-xs flex items-center gap-3 transition-colors hover:bg-white/5" style={{ color: "#9ca3af" }}>
                        ⭐ My Reviews
                      </button>
                      <button onClick={() => { setPage("offers"); setDropdownOpen(false); }} className="w-full text-left px-5 py-2 font-bold uppercase text-xs flex items-center gap-3 transition-colors hover:bg-white/5" style={{ color: "#9ca3af" }}>
                        🎁 Current Offers
                      </button>
                    </div>
                    <div className="px-5 py-3 border-t" style={{ borderColor: "#1f2020" }}>
                      <button onClick={async () => { await logout(); setDropdownOpen(false); }} className="w-full font-black uppercase py-2 text-white transition-colors" style={{ backgroundColor: "#e31837", fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                        SIGN OUT
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => setAuthOpen(true)} className="transition-colors hover:text-[#FF1E42]" style={{ color: "#fff" }} title="Sign in / Register">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden text-white hover:text-[#FF1E42] transition-colors"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                }
              </svg>
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t" style={{ backgroundColor: "#0e0e0e", borderColor: "#1f2020" }}>
            {links.map(({ label, page: targetPage }) => (
              <button
                key={label}
                onClick={() => { setPage(targetPage); setMobileMenuOpen(false); }}
                className="w-full text-left px-6 py-4 font-black uppercase text-sm border-b hover:bg-white/5 transition-colors"
                style={{
                  fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                  color: page === targetPage ? "#e31837" : targetPage === "tracking" ? "#25D366" : "#9ca3af",
                  borderColor: "#1f2020",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
    </>
  );
}
