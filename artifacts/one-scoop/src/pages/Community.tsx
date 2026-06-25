import { useState, useEffect } from "react";
import { api, Review } from "@/lib/api";

const initialTestimonials = [
  {
    name: "MARCUS T.",
    role: "Powerlifter · 3x National Champion",
    quote: "One Scoop changed the game for me. No bloat, no crash — just pure output. I PR'd my deadlift within 6 weeks of switching.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCh9YdPRJr-Pi9aZgFVd48UKMbj1l9L-2MbazLRpUOfOBnIJ4sgiEhu2nvHOWQ3INlFqZTfgVamb0-H1oPWUgJ08vZ12XwYQNqb4rf3M4hNxrGdMOAmWKGsVv2IfXsg2QOJZhOHPFdOPgyuxto706qADAwPjU7Jks-mpbs5eQtbdvvuU1kHgWGIEpDb1WkimYjNQJrF1ARU7WdHd-92UufOHssYM1ACAdk03gW5BavIMTfGcclt8lc5rDY_d_Ul9DxbIx-O1fQrZUue",
    stat: "+18kg", statLabel: "Deadlift PR",
  },
  {
    name: "SARA K.",
    role: "CrossFit Athlete · Level 3 Coach",
    quote: "I've tried every pre-workout on the market. Nothing compares. The focus is razor-sharp and I don't feel like I'm going to explode.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCxBXBGlKBeNmUAE2ELvg1k6zvHfgMkR63YMonGoK1lvts86H5iRL0UJ1dikOMdveR28NvHS72VS_B3HJFjXzg--NPShPcCBvRgVNezxtVME6BowY94-ncz-D6lTOAnJjILH5W1Yi_0_msG-189aUz5mCZBMchbH0_K7rYwUzdDyTDUFi0ijprdJ9bHQ9VJ_fBTnj_zNJlGxC0waHteK0y4Kp-BJmPS5mZ8h2CUbam5qWIGrOXL7_Zp8ogsZ1PxEgXQPvDO8fYbg_N_",
    stat: "12 WODs", statLabel: "Per Week",
  },
  {
    name: "DANY R.",
    role: "Marathon Runner · IRONMAN Finisher",
    quote: "As an endurance athlete I was skeptical. But the BCAA Fuel kept my legs from dying in mile 20. I'll never race without it.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDpcC8tuch20N2hZr3hlmhy6B3uFvX_chxH4I09991A74titvndiUDqfX-Ajesida0f4rkVDTIwVDa26-kSxgXy0udKgX8v7aW_b68DdqhmMQ7WlCSIeeedF_aMNwCFC0F0SbLXOC00yCUAXeEThO5l4_tOeHzkSTFvFVMVmXYxPvA9wFQ2Q8A28rr-MCX4Jmb9Kfd97O5XJHthSBV2aT1JWjHjkgbG0P4DGNQPAOSGNe8lyjfC8elwU1ZPC8Mqw750s0VRtSclMBzY",
    stat: "3:41", statLabel: "Marathon PB",
  },
];

const stats = [
  { value: "50K+", label: "Athletes Fueled" },
  { value: "120+", label: "Countries" },
  { value: "4.9★", label: "Avg. Rating" },
  { value: "98%", label: "Would Recommend" },
];

export default function Community() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", role: "", text: "", rating: 5 });
  const [error, setError] = useState("");

  useEffect(() => {
    api.reviews.list().then((data) => {
      setReviews(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.text.trim()) {
      setError("Please fill in your name and review.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const newReview = await api.reviews.create({
        name: form.name.toUpperCase(),
        role: form.role || "ONE SCOOP ATHLETE",
        text: form.text,
        rating: form.rating,
      });
      setReviews((prev) => [newReview, ...prev]);
      setForm({ name: "", role: "", text: "", rating: 5 });
      setSubmitted(true);
      setShowForm(false);
      setTimeout(() => setSubmitted(false), 3000);
    } catch {
      setError("Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden" style={{ backgroundColor: "#131313" }}>

      {/* Hero */}
      <header
        className="relative w-full py-20 px-6 md:px-16 overflow-hidden border-b-4"
        style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}
      >
        <div className="absolute inset-0 pointer-events-none" style={{ background: "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(227,24,55,0.06) 10px, rgba(227,24,55,0.06) 20px)" }} />
        <div className="relative z-10 max-w-7xl mx-auto">
          <span className="inline-block px-4 py-1 font-bold uppercase text-xs tracking-widest mb-6" style={{ backgroundColor: "#e31837", color: "#fff" }}>
            THE COMMUNITY
          </span>
          <h1
            className="uppercase italic font-black leading-none text-white mb-4"
            style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(48px, 8vw, 96px)", lineHeight: 0.9 }}
          >
            ONE SCOOP.<br />
            <span style={{ color: "#e31837" }}>ONE NATION.</span>
          </h1>
          <p className="font-bold max-w-xl mt-4" style={{ color: "#ad8886" }}>
            THOUSANDS OF ATHLETES. ONE STANDARD. NO EXCUSES, NO SHORTCUTS — JUST RESULTS.
          </p>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="border-b-2 px-6 md:px-16 py-8" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-black text-4xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", color: "#e31837" }}>{s.value}</div>
              <div className="font-bold text-xs uppercase tracking-widest mt-1" style={{ color: "#ad8886" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Athlete Stories */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 py-16">
        <h2
          className="uppercase italic font-black text-white border-l-8 pl-6 mb-12"
          style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(28px, 4vw, 48px)", borderColor: "#e31837" }}
        >
          ATHLETE STORIES
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {initialTestimonials.map((t) => (
            <div
              key={t.name}
              className="relative border-2 overflow-hidden group transition-all duration-300 hover:-translate-y-2 flex flex-col"
              style={{ borderColor: "#e31837", backgroundColor: "#1f2020", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
            >
              <div className="relative overflow-hidden" style={{ height: 220 }}>
                <div
                  className="absolute inset-0 z-10 transition-colors duration-500"
                  style={{ backgroundColor: "rgba(227,24,55,0.15)" }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "rgba(227,24,55,0.15)")}
                />
                <img src={t.img} alt={t.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute bottom-4 right-4 z-20 text-center px-4 py-2" style={{ backgroundColor: "#e31837" }}>
                  <div className="font-black text-2xl text-white leading-none" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>{t.stat}</div>
                  <div className="font-bold text-[9px] uppercase tracking-widest text-white opacity-80">{t.statLabel}</div>
                </div>
              </div>
              <div className="p-6 flex flex-col flex-grow">
                <p className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.4rem" }}>{t.name}</p>
                <p className="font-bold text-xs uppercase tracking-wider mb-3" style={{ color: "#e31837" }}>{t.role}</p>
                <div className="text-4xl font-black leading-none mb-2" style={{ color: "#e31837" }}>"</div>
                <p className="text-sm italic flex-grow" style={{ color: "#9ca3af", lineHeight: 1.7 }}>{t.quote}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* COMMUNITY REVIEWS SECTION */}
      <section className="px-6 md:px-16 py-16 border-t-2" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
        <div className="max-w-7xl mx-auto">

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-12">
            <h2
              className="uppercase italic font-black text-white border-l-8 pl-6"
              style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(28px, 4vw, 48px)", borderColor: "#e31837" }}
            >
              WHAT THE <span style={{ color: "#e31837" }}>NATION SAYS</span>
            </h2>

            <button
              onClick={() => { setShowForm((v) => !v); setSubmitted(false); setError(""); }}
              className="font-black uppercase px-8 py-3 transition-all duration-200 shrink-0"
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "1.3rem",
                backgroundColor: showForm ? "#131313" : "#e31837",
                color: "#fff",
                border: "2px solid #e31837",
                boxShadow: "4px 4px 0 0 rgba(0,0,0,1)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "translate(-2px,-2px)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "6px 6px 0 0 rgba(0,0,0,1)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = "translate(0,0)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "4px 4px 0 0 rgba(0,0,0,1)";
              }}
            >
              {showForm ? "✕ CANCEL" : "+ LEAVE A REVIEW"}
            </button>
          </div>

          {/* Success toast */}
          {submitted && (
            <div className="mb-8 flex items-center gap-3 px-6 py-4 border-l-4 font-bold uppercase text-sm" style={{ backgroundColor: "#131313", borderColor: "#e31837", color: "#e4e2e1" }}>
              <span className="text-xl">✅</span> YOUR REVIEW IS LIVE — THANKS FOR FUELING THE NATION!
            </div>
          )}

          {/* Review form */}
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="mb-12 border-2 p-8"
              style={{ borderColor: "#e31837", backgroundColor: "#131313", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
            >
              <h3
                className="font-black uppercase text-white mb-6"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.8rem" }}
              >
                YOUR REVIEW
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block font-bold uppercase text-xs tracking-widest mb-2" style={{ color: "#ad8886" }}>YOUR NAME *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="E.g. ALEX V."
                    className="w-full px-4 py-3 font-bold uppercase text-sm focus:outline-none"
                    style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1" }}
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-xs tracking-widest mb-2" style={{ color: "#ad8886" }}>YOUR SPORT / ROLE</label>
                  <input
                    type="text"
                    value={form.role}
                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                    placeholder="E.g. Powerlifter"
                    className="w-full px-4 py-3 font-bold uppercase text-sm focus:outline-none"
                    style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1" }}
                  />
                </div>
              </div>

              <div className="mb-6">
                <label className="block font-bold uppercase text-xs tracking-widest mb-3" style={{ color: "#ad8886" }}>RATING</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, rating: star }))}
                      className="text-3xl transition-transform hover:scale-125"
                      style={{ color: star <= form.rating ? "#e31837" : "#353535" }}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <label className="block font-bold uppercase text-xs tracking-widest mb-2" style={{ color: "#ad8886" }}>YOUR REVIEW *</label>
                <textarea
                  value={form.text}
                  onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
                  placeholder="Tell the nation what One Scoop did for you..."
                  rows={4}
                  className="w-full px-4 py-3 font-bold text-sm focus:outline-none resize-none"
                  style={{ backgroundColor: "#1f2020", border: "1px solid #353535", color: "#e4e2e1" }}
                />
              </div>

              {error && <p className="font-bold text-xs uppercase mb-4" style={{ color: "#e31837" }}>{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="font-black uppercase px-10 py-4 transition-all duration-200 disabled:opacity-60"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem", backgroundColor: "#e31837", color: "#fff" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.transform = "translate(-3px,-3px)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "6px 6px 0 0 rgba(0,0,0,1)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.transform = "translate(0,0)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "none";
                }}
              >
                {submitting ? "SUBMITTING..." : "SUBMIT REVIEW →"}
              </button>
            </form>
          )}

          {/* Reviews list */}
          {loading ? (
            <div className="text-center py-16">
              <div className="font-black uppercase text-white text-xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>LOADING REVIEWS...</div>
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">💬</div>
              <p className="font-black uppercase text-white text-2xl mb-2" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>
                BE THE FIRST TO REVIEW
              </p>
              <p className="font-bold text-sm uppercase" style={{ color: "#ad8886" }}>
                Your opinion fuels the nation. Hit the button above and share your story.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="border-2 p-6 transition-all duration-300 hover:-translate-y-1"
                  style={{ borderColor: "#e31837", backgroundColor: "#131313", boxShadow: "4px 4px 0 0 rgba(0,0,0,1)" }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="font-black uppercase text-white" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.3rem" }}>
                        {r.name}
                      </p>
                      <p className="font-bold text-xs uppercase tracking-wider" style={{ color: "#e31837" }}>{r.role}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg" style={{ color: "#e31837" }}>
                        {"★".repeat(r.rating)}
                        <span style={{ color: "#353535" }}>{"★".repeat(5 - r.rating)}</span>
                      </div>
                      <p className="text-[10px] font-bold uppercase mt-1" style={{ color: "#6b7280" }}>
                        {new Date(r.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <div className="text-2xl font-black leading-none mb-2" style={{ color: "#e31837" }}>"</div>
                  <p className="text-sm italic" style={{ color: "#9ca3af", lineHeight: 1.7 }}>{r.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 relative overflow-hidden cursor-pointer group" style={{ backgroundColor: "#e31837" }}>
        <div
          className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity"
          style={{ background: "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(0,0,0,0.15) 10px, rgba(0,0,0,0.15) 20px)" }}
        />
        <div className="flex flex-col items-center justify-center relative z-10 text-center px-4">
          <h2
            className="uppercase mb-4 transition-transform duration-300 group-hover:scale-105"
            style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "clamp(48px, 8vw, 96px)", color: "#fff", lineHeight: 1 }}
          >
            JOIN THE NATION
          </h2>
          <p className="font-bold uppercase tracking-[0.4em] mb-10 opacity-80" style={{ color: "#fff" }}>
            SHARE YOUR JOURNEY. INSPIRE THE ELITE.
          </p>
          <a
            href="https://instagram.com/explore/tags/onescoop"
            target="_blank"
            rel="noopener noreferrer"
            className="font-black uppercase px-10 py-4 transition-all duration-200 inline-block"
            style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.5rem", backgroundColor: "#131313", color: "#fff", textDecoration: "none" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#fff"; (e.currentTarget as HTMLAnchorElement).style.color = "#e31837"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#131313"; (e.currentTarget as HTMLAnchorElement).style.color = "#fff"; }}
          >
            TAG #ONESCOOP →
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-4 grid grid-cols-1 md:grid-cols-4 gap-6 px-6 md:px-16 py-12 w-full" style={{ backgroundColor: "#0e0e0e", borderColor: "#e31837" }}>
        <div className="md:col-span-1">
          <h4 className="font-black uppercase text-white mb-4 text-2xl" style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif" }}>ONE SCOOP</h4>
          <p className="text-sm max-w-xs" style={{ color: "#ad8886" }}>Engineering the next generation of performance fuels. Designed in the gym, proven on the field.</p>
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
