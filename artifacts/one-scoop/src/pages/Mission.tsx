import { Page } from "@/App";
import { useSiteContent } from "@/context/SiteContentContext";
import Footer from "@/components/Footer";

interface MissionProps {
  setPage: (page: Page) => void;
}

export default function Mission({ setPage }: MissionProps) {
  const missionTitle1 = useSiteContent("mission_title1", "WHY TAKE MORE");
  const missionTitle2 = useSiteContent("mission_title2", "WHEN ONE IS ENOUGH?");
  const missionBody = useSiteContent("mission_body", "We don't do \"filler.\" We don't do \"proprietary blends.\" We do pure, unadulterated efficiency. One Scoop is a testament to the power of concentration. If you need more, you're not training hard enough.");
  const missionCta = useSiteContent("mission_cta", "GET THE EDGE");
  const missionHeroImage = useSiteContent("mission_hero_image", "https://lh3.googleusercontent.com/aida-public/AB6AXuDBa4IWv_kZerE6-yegxyrK0GmdMBpAclmedfWBUWmEdpyVsa5KemQqoTs4DeRfu408tD_PiuO2WtG6t6bdY-AHfXW9mPcttV7d4ewAVhTZzTdd_8MgGJq_ZbvAksMRbY6n0Qdyv8dWFYc_92MwF3kMH4cOS5WjAl6j9tyPNkQ3-reOFjZ0OKYL_R0CxEMmczokrdQ2FeQ_99ccfyHAOO76STKINZy889XCGbymF_tPW5ep3synf7MOhYAQYujcLCb0wjz4v0jzHlKH");

  const qualityTitle = useSiteContent("quality_title", "BIO-ENGINEERED ");
  const qualityAccent = useSiteContent("quality_accent", "PRECISION");
  const quality1Title = useSiteContent("quality1_title", "Zero Fillers");
  const quality1Desc = useSiteContent("quality1_desc", "Every milligram is active. We've eliminated the fluff that plagues the industry, delivering only what fuels your muscle fibers and cognitive focus.");
  const quality2Title = useSiteContent("quality2_title", "Lab Verified");
  const quality2Desc = useSiteContent("quality2_desc", "Third-party tested for purity and potency. We don't ask for trust; we provide the data. Every batch is analyzed for 100% label accuracy.");
  const quality3Title = useSiteContent("quality3_title", "Rapid Kinetic");
  const quality3Desc = useSiteContent("quality3_desc", "Optimized absorption rates ensure nutrients hit your bloodstream when you need them most. No lag, no crash, just sustained power.");

  const athletesTitle = useSiteContent("athletes_title", "THE ONE SCOOP ELITE");
  const athleteName = useSiteContent("athlete_name", "ALEX \"THE UNIT\" VANCE");
  const athleteTag = useSiteContent("athlete_tag", "Pro Division");
  
  // Athlete Card dynamic content & images
  const athlete1Image = useSiteContent("athlete1_image", "https://lh3.googleusercontent.com/aida-public/AB6AXuCh9YdPRJr-Pi9aZgFVd48UKMbj1l9L-2MbazLRpUOfOBnIJ4sgiEhu2nvHOWQ3INlFqZTfgVamb0-H1oPWUgJ08vZ12XwYQNqb4rf3M4hNxrGdMOAmWKGsVv2IfXsg2QOJZhOHPFdOPgyuxto706qADAwPjU7Jks-mpbs5eQtbdvvuU1kHgWGIEpDb1WkimYjNQJrF1ARU7WdHd-92UufOHssYM1ACAdk03gW5BavIMTfGcclt8lc5rDY_d_Ul9DxbIx-O1fQrZUue");
  const athlete2Image = useSiteContent("athlete2_image", "https://lh3.googleusercontent.com/aida-public/AB6AXuCxBXBGlKBeNmUAE2ELvg1k6zvHfgMkR63YMonGoK1lvts86H5iRL0UJ1dikOMdveR28NvHS72VS_B3HJFjXzg--NPShPcCBvRgVNezxtVME6BowY94-ncz-D6lTOAnJjILH5W1Yi_0_msG-189aUz5mCZBMchbH0_K7rYwUzdDyTDUFi0ijprdJ9bHQ9VJ_fBTnj_zNJlGxC0waHteK0y4Kp-BJmPS5mZ8h2CUbam5qWIGrOXL7_Zp8ogsZ1PxEgXQPvDO8fYbg_N_");
  const athlete3Text = useSiteContent("athlete3_text", "LIMITLESS");
  const athlete3Image = useSiteContent("athlete3_image", "https://lh3.googleusercontent.com/aida-public/AB6AXuDpcC8tuch20N2hZr3hlmhy6B3uFvX_chxH4I09991A74titvndiUDqfX-Ajesida0f4rkVDTIwVDa26-kSxgXy0udKgX8v7aW_b68DdqhmMQ7WlCSIeeedF_aMNwCFC0F0SbLXOC00yCUAXeEThO5l4_tOeHzkSTFvFVMVmXYxPvA9wFQ2Q8A28rr-MCX4Jmb9Kfd97O5XJHthSBV2aT1JWjHjkgbG0P4DGNQPAOSGNe8lyjfC8elwU1ZPC8Mqw750s0VRtSclMBzY");
  const athlete4Image = useSiteContent("athlete4_image", "https://lh3.googleusercontent.com/aida-public/AB6AXuCIMQHeHpIB2qKO9_gLWnrMIoPGJLxAEPUuJOpsWOBOwLsmwEeroyl82tarAYVtDrfq0Rfs3ldUsWaQKPvN0tlk2Xt_4DmBDAG_Y75X1-is90OyyThg10vygrPSXfwea1kARfCDpEdMmLV1i8OjzTBFOckoO1mh9G0lCtaXkRqVMMrD2xvwN5yWIk7wuv5DcvTx7UtDhKJLTMy4hi24kxIHXijfBfizWATs0yRAK3D1sDslp2iNE4UUKJJ453cpejvyy8ElTEdTSG");

  const missionBannerTitle = useSiteContent("mission_banner_title", "JOIN THE ELITE");
  const missionBannerSub = useSiteContent("mission_banner_sub", "NO WEAKNESS. NO EXCUSES.");

  return (
    <main className="relative overflow-x-hidden" style={{ backgroundColor: "#131313" }}>
      {/* Hero Section */}
      <section
        className="relative min-h-screen flex items-center px-6 md:px-16 py-12 overflow-hidden"
        style={{
          background: "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(227,24,55,0.07) 10px, rgba(227,24,55,0.07) 20px)",
        }}
      >
        {/* Grit overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: "url('https://www.transparenttextures.com/patterns/carbon-fibre.png')",
            opacity: 0.04,
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full relative z-10 max-w-7xl mx-auto">
          {/* Left content */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <h1
              className="uppercase italic mb-6 leading-none"
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "clamp(48px, 8vw, 96px)",
                lineHeight: "0.95",
                color: "#e4e2e1",
              }}
            >
              {missionTitle1}
              <br />
              <span style={{ color: "#e31837" }}>{missionTitle2}</span>
            </h1>
            <p
              className="max-w-xl mb-8 text-lg leading-relaxed"
              style={{ color: "#ad8886", fontFamily: "'Montserrat', sans-serif", fontWeight: 500 }}
            >
              {missionBody}
            </p>
            <div className="flex gap-4">
              <button
                className="font-black uppercase tracking-wider px-10 py-3 transition-all duration-200"
                style={{
                  backgroundColor: "#e31837",
                  color: "#fff",
                  fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                  fontSize: "1.75rem",
                  boxShadow: "0 0 0 0 rgba(0,0,0,1)",
                }}
                onClick={() => setPage("shop")}
                onMouseEnter={(e) => {
                  const el = e.currentTarget;
                  el.style.transform = "translate(-4px,-4px)";
                  el.style.boxShadow = "4px 4px 0px 0px rgba(0,0,0,1)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget;
                  el.style.transform = "translate(0,0)";
                  el.style.boxShadow = "0 0 0 0 rgba(0,0,0,1)";
                }}
              >
                {missionCta}
              </button>
            </div>
          </div>

          {/* Right image card */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <div
              className="border-2 p-2 transition-transform duration-500 w-full"
              style={{
                borderColor: "#e31837",
                boxShadow: "8px 8px 0px 0px rgba(0,0,0,1)",
                transform: "rotate(3deg)",
                maxWidth: 480,
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.transform = "rotate(0deg)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.transform = "rotate(3deg)")}
            >
              <div
                className="w-full bg-cover bg-center"
                style={{
                  height: 500,
                  backgroundImage: `url('${missionHeroImage}')`,
                  backgroundPosition: "center",
                  backgroundSize: "cover",
                }}
              />
            </div>
            {/* Watermark text */}
            <div
              className="absolute -bottom-8 -left-4 select-none pointer-events-none font-black italic uppercase text-[60px] sm:text-[90px] md:text-[120px]"
              style={{
                color: "transparent",
                WebkitTextStroke: "1px rgba(255,255,255,0.15)",
                opacity: 0.2,
                lineHeight: 1,
                zIndex: 0,
              }}
            >
              EFFICIENCY
            </div>
          </div>
        </div>
      </section>

      {/* Quality Standards */}
      <section className="px-6 md:px-16 py-16" style={{ backgroundColor: "#0e0e0e" }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-baseline gap-6 mb-12">
            <h2
              className="uppercase font-black shrink-0"
              style={{
                fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                fontSize: "clamp(40px, 6vw, 80px)",
                lineHeight: 1,
                color: "#e4e2e1",
              }}
            >
              {qualityTitle}
              <span style={{ color: "#e31837" }}>{qualityAccent}</span>
            </h2>
            <div className="h-1 flex-grow hidden md:block" style={{ backgroundColor: "rgba(227,24,55,0.2)" }}>
              <div className="h-full w-1/3" style={{ backgroundColor: "#e31837" }} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: "⚗️",
                title: quality1Title,
                desc: quality1Desc,
              },
              {
                icon: "🔬",
                title: quality2Title,
                desc: quality2Desc,
              },
              {
                icon: "⚡",
                title: quality3Title,
                desc: quality3Desc,
              },
            ].map((card) => (
              <div
                key={card.title}
                className="p-6 border-t-4 transition-transform duration-300 hover:-translate-y-2"
                style={{
                  backgroundColor: "#131313",
                  borderColor: "#e31837",
                  boxShadow: "8px 8px 0px 0px rgba(0,0,0,1)",
                }}
              >
                <div className="text-5xl mb-4">{card.icon}</div>
                <h3
                  className="uppercase mb-4 text-white"
                  style={{
                    fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                    fontSize: "2rem",
                    lineHeight: 1,
                  }}
                >
                  {card.title}
                </h3>
                <p style={{ color: "#ad8886", lineHeight: 1.6 }}>{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Athletes Grid */}
      <section className="py-12 overflow-hidden">
        <div className="px-6 md:px-16 mb-8 max-w-7xl mx-auto">
          <h2
            className="uppercase italic border-l-8 pl-6 font-black"
            style={{
              fontFamily: "'Bebas Neue', 'Inter', sans-serif",
              fontSize: "clamp(28px, 4vw, 48px)",
              borderColor: "#e31837",
              color: "#e4e2e1",
            }}
          >
            {athletesTitle}
          </h2>
        </div>

        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-4 px-4 h-[400px] sm:h-[550px] md:h-[700px]"
        >
          {/* Large card - col-span-2, row-span-2 */}
          <div className="col-span-2 row-span-2 relative group overflow-hidden">
            <div
              className="absolute inset-0 z-10 transition-colors duration-500"
              style={{ backgroundColor: "rgba(227,24,55,0.15)" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "rgba(227,24,55,0.15)")}
            />
            <div
              className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
              style={{
                backgroundImage: `url('${athlete1Image}')`,
              }}
            />
            <div className="absolute bottom-6 left-6 z-20">
              <span
                className="px-3 py-1 font-bold uppercase text-xs text-white"
                style={{ backgroundColor: "#e31837" }}
              >
                {athleteTag}
              </span>
              <p
                className="text-white uppercase mt-2"
                style={{ fontFamily: "'Bebas Neue', 'Inter', sans-serif", fontSize: "1.75rem" }}
              >
                {athleteName}
              </p>
            </div>
          </div>

          {/* Top-right small */}
          <div className="col-span-1 row-span-1 relative group overflow-hidden">
            <div
              className="absolute inset-0 z-10 transition-colors duration-500"
              style={{ backgroundColor: "rgba(227,24,55,0.15)" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "rgba(227,24,55,0.15)")}
            />
            <div
              className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
              style={{
                backgroundImage: `url('${athlete2Image}')`,
              }}
            />
          </div>

          {/* Tall right card */}
          <div className="col-span-1 row-span-2 relative group overflow-hidden">
            <div
              className="absolute inset-0 z-10 transition-colors duration-500"
              style={{ backgroundColor: "rgba(227,24,55,0.15)" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "rgba(227,24,55,0.15)")}
            />
            <div
              className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
              style={{
                backgroundImage: `url('${athlete3Image}')`,
              }}
            />
            <div className="absolute top-6 right-6 z-20" style={{ transform: "rotate(90deg)", transformOrigin: "right" }}>
              <p
                className="uppercase tracking-widest"
                style={{
                  fontFamily: "'Bebas Neue', 'Inter', sans-serif",
                  fontSize: "1.5rem",
                  color: "#e31837",
                }}
              >
                {athlete3Text}
              </p>
            </div>
          </div>

          {/* Bottom-right small */}
          <div className="col-span-1 row-span-1 relative group overflow-hidden">
            <div
              className="absolute inset-0 z-10 transition-colors duration-500"
              style={{ backgroundColor: "rgba(227,24,55,0.15)" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "rgba(227,24,55,0.15)")}
            />
            <div
              className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
              style={{
                backgroundImage: `url('${athlete4Image}')`,
              }}
            />
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section
        className="py-20 relative overflow-hidden cursor-pointer group"
        style={{ backgroundColor: "#e31837" }}
      >
        <div
          className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity"
          style={{
            background: "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(0,0,0,0.15) 10px, rgba(0,0,0,0.15) 20px)",
          }}
        />
        <div className="flex flex-col items-center justify-center relative z-10 text-center px-4">
          <h2
            className="uppercase mb-6 transition-transform duration-300 group-hover:scale-105"
            style={{
              fontFamily: "'Bebas Neue', 'Inter', sans-serif",
              fontSize: "clamp(48px, 8vw, 96px)",
              color: "#fff",
              lineHeight: 1,
            }}
          >
            {missionBannerTitle}
          </h2>
          <p
            className="font-bold tracking-[0.5em] mb-10 opacity-80 uppercase"
            style={{ color: "#fff", fontSize: "1.1rem" }}
          >
            {missionBannerSub}
          </p>
          <div
            className="h-1 bg-white transition-all duration-500 group-hover:w-64"
            style={{ width: 128 }}
          />
        </div>
      </section>

      <Footer />
    </main>
  );
}
