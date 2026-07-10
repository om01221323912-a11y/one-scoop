import { Router } from "express";
import { db, productsTable, categoriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const SEED_CATEGORIES = [
  { name: "protein", label: "Protein" },
  { name: "energy", label: "Energy" },
  { name: "recovery", label: "Recovery" },
  { name: "gear", label: "Gear" }
];

const SEED_PRODUCTS = [
  {
    name: "RAW ISOLATE",
    subtitle: "25G Protein / 0 Sugar",
    price: 54.99,
    badge: "BEST SELLER",
    category: "protein",
    description: "100% pure whey protein isolate designed for maximum absorption, muscle building, and ultra-fast recovery. ZERO sugar, low carb, and clinically filtered for high purity.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBLYFmEfyDIJVgVJKNpeArPGYXUAWyAnnr4rY38WZwY5EBKz8gnk8EjRWj0C4GXA2SYKJQYebZKBoVwB5QeMa-6wOhHULG9Tt3w4tqL-u6uNFcX0LOz2Mb4juu8SJTZ38jMdn-Csielkuw4SOyWXGgIbl3Sp3L5mFErHipt5W6mGwQBBzXEDikJXljJo79J-xDJhcoXJ_zlZWxMgY1IRaBMrKcnLAZZQ-uO3SVwU3sqwCLRtpHTcEWcC7WhEPQ2LK8E5-3Vu7m7stk"
  },
  {
    name: "PRE-IGNITE 2.0",
    subtitle: "Focus / Pump / Energy",
    price: 44.99,
    badge: null,
    category: "energy",
    description: "Explosive pre-workout matrix engineered to boost focus, power output, and muscle pumps during high-intensity training. Clinically dosed active ingredients.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCyjWq0e8QUuXQZQYxP2BVVEARK_Uafz3OlMmmqQt-c-AajVw-G57704xfH6_mvQGBTsomEYabeV7H11NEJANF6I_TebnSDncMjur570PR5xkalegD_WS2fNH7jZ3RRIXM6ME1F2EYKtKDIM9cWvQAiNvyvomuqnFlt13tDqrRGDCzkipdIx2kz-XqP6X7uSOBQVokLytw-frTp1jf2ELWabWhMmBc-TUcK-ghFHxZ_biz2ItneHpJkVKAn_92tP2-6ilYwrYpR7FI"
  },
  {
    name: "CREATINE PURE",
    subtitle: "5G Micronized Monohydrate",
    price: 29.99,
    badge: null,
    category: "recovery",
    description: "Pure micronized creatine monohydrate to enhance muscle volume, boost ATP production, and accelerate strength gains. 100% unflavored and easily mixes.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDhXCDafp1HXAWBWT8zARSiK-Fn1A-ntULOUAVJRFlvVsPggqrmVue84mZHxpGbm1E4Rg4aL4HZoz7g74WRhFQMeqSwt-a-WB07GgsIIFUPnuWM-my72gdY3Niqvm-AOPItu07CJmC5CGo14hh1mKuOqLqIhzB-igI4skiBktq9UV7rXTDXyNEOru1eSJWT91HeaIcKAj0bcv29c_R7ho--Dc413lBdB0qk7wv2j58Z2qXQlMf4RSdqmErmja3LKX7zPc2YFbFgRj8"
  },
  {
    name: "BCAA FUEL",
    subtitle: "Recovery / Endurance",
    price: 34.99,
    badge: null,
    category: "recovery",
    description: "Intra-workout formulation featuring standard BCAA ratios to sustain endurance, prevent muscle breakdown, and enhance recovery during training sessions.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDBa4IWv_kZerE6-yegxyrK0GmdMBpAclmedfWBUWmEdpyVsa5KemQqoTs4DeRfu408tD_PiuO2WtG6t6bdY-AHfXW9mPcttV7d4ewAVhTZzTdd_8MgGJq_ZbvAksMRbY6n0Qdyv8dWFYc_92MwF3kMH4cOS5WjAl6j9tyPNkQ3-reOFjZ0OKYL_R0CxEMmczokrdQ2FeQ_99ccfyHAOO76STKINZy889XCGbymF_tPW5ep3synf7MOhYAQYujcLCb0wjz4v0jzHlKH"
  },
  {
    name: "STEEL SHAKER",
    subtitle: "Premium 700ml Shaker",
    price: 19.99,
    badge: null,
    category: "gear",
    description: "Premium steel construction shaker with leak-proof technology and durable finish. Ideal for mixing your pre-workout, BCAAs, and proteins.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBRPkwUg7NXNprZF76Nsgk8u14CqyCUo6Vj-LzFaNm8JZtcQwG23H0qqw7xGorSjxgaN-9tEJM8-HNw79qnm_AdxFlIZMy9JaTItnCrNCunBrZZbgJhUXp9lYU0yNvTAUBLJ3TVksiUhJQzr2njxo2x70xccSOGFzCCvas1lG_LuDWwrJhkcqIgDm2T970LjMUp_WCwdo67Xpqu2Ioxrg-sw617sxBDLdn-UWmlIReNT8FQRwuZ8HilPSSC7WIyKfOznnOk34hMgJw"
  },
];

async function seedIfEmpty() {
  try {
    // 1. Seed categories
    const existingCats = await db.select().from(categoriesTable);
    if (existingCats.length === 0) {
      await db.insert(categoriesTable).values(SEED_CATEGORIES);
    }

    // 2. Seed products
    const existingProds = await db.select().from(productsTable);
    if (existingProds.length === 0) {
      await db.insert(productsTable).values(SEED_PRODUCTS);
    } else {
      // Set description for existing seed products if it's empty
      for (const sp of SEED_PRODUCTS) {
        await db.update(productsTable)
          .set({ description: sp.description })
          .where(eq(productsTable.name, sp.name));
      }
    }
  } catch (err) {
    // DB not ready yet
  }
}

seedIfEmpty();

router.get("/categories", async (req, res) => {
  try {
    const categories = await db.select().from(categoriesTable);
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.get("/products", async (req, res) => {
  try {
    const products = await db.select().from(productsTable);
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.get("/offers", async (req, res) => {
  try {
    const products = await db.select().from(productsTable);
    const byName = (name: string) => products.find((p) => p.name === name);

    // Try to read stored offers from site_content key 'offers'
    try {
      const { siteContentTable } = await import("@workspace/db");
      const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, "offers")).limit(1);
      if (existing.length > 0) {
        const row = existing[0];
        try {
          const parsed = row.value ? JSON.parse(row.value) : null;
          if (parsed) {
            const payload = Array.isArray(parsed) ? parsed : parsed.offers || [];
            // If offers reference product names, ensure img fallback
            const normalized = (payload as any[]).map((o, i) => ({ id: o.id ?? i + 1, tag: o.tag ?? "", title: o.title ?? "", subtitle: o.subtitle ?? "", oldPrice: Number(o.oldPrice) || 0, newPrice: Number(o.newPrice) || 0, save: o.save ?? "", desc: o.desc ?? "", img: o.img || (byName((o.products && o.products[0]) || "")?.img ?? ""), products: o.products || [], isActive: o.isActive !== false, displayOrder: Number(o.displayOrder) || 0 }));
            return res.json({ offers: normalized, meta: parsed.meta || {} });
          }
        } catch (e) {
          // fallthrough to default offers
        }
      }
    } catch (e) {
      // ignore, fall back to default
    }

    const offers = [
      {
        id: 1,
        tag: "BEST DEAL",
        title: "STARTER BUNDLE",
        subtitle: "Raw Isolate + Pre-Ignite 2.0",
        oldPrice: 99.98,
        newPrice: 74.99,
        save: "SAVE 25%",
        desc: "The perfect entry point. Build your foundation with our cleanest protein and most explosive pre-workout.",
        img: byName("RAW ISOLATE")?.img ?? "",
        products: ["RAW ISOLATE", "PRE-IGNITE 2.0"],
        isActive: true,
        displayOrder: 1,
      },
      {
        id: 2,
        tag: "LIMITED TIME",
        title: "ELITE STACK",
        subtitle: "Raw Isolate + Pre-Ignite + Creatine Pure",
        oldPrice: 129.97,
        newPrice: 89.99,
        save: "SAVE 31%",
        desc: "The complete arsenal. Dominate every session with the holy trinity of performance nutrition.",
        img: byName("PRE-IGNITE 2.0")?.img ?? "",
        products: ["RAW ISOLATE", "PRE-IGNITE 2.0", "CREATINE PURE"],
        isActive: true,
        displayOrder: 2,
      },
      {
        id: 3,
        tag: "FLASH SALE",
        title: "CREATINE PURE",
        subtitle: "5G Micronized Monohydrate — Single Unit",
        oldPrice: 29.99,
        newPrice: 19.99,
        save: "SAVE 33%",
        desc: "Clinically dosed creatine monohydrate. No flavors, no fillers. Just pure strength gains.",
        img: byName("CREATINE PURE")?.img ?? "",
        products: ["CREATINE PURE"],
        isActive: true,
        displayOrder: 3,
      },
      {
        id: 4,
        tag: "BUNDLE & SAVE",
        title: "RECOVERY PACK",
        subtitle: "BCAA Fuel + Creatine Pure + Steel Shaker",
        oldPrice: 84.97,
        newPrice: 59.99,
        save: "SAVE 29%",
        desc: "Everything you need post-session. Recover faster, come back stronger. The shaker's on us.",
        img: byName("BCAA FUEL")?.img ?? "",
        products: ["BCAA FUEL", "CREATINE PURE", "STEEL SHAKER"],
        isActive: true,
        displayOrder: 4,
      },
    ];

    return res.json({ offers, meta: {} });
  } catch {
    return res.status(500).json({ error: "Failed to fetch offers" });
  }
});

router.get("/site-content", async (req, res) => {
  try {
    const { siteContentTable } = await import("@workspace/db");
    const content = await db.select().from(siteContentTable);
    res.json({ content });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch site content" });
  }
});

// Public API: shipping settings
router.get("/shipping-settings", async (req, res) => {
  try {
    const { siteContentTable } = await import("@workspace/db");
    const existing = await db.select().from(siteContentTable).where(eq(siteContentTable.key, "shipping_settings")).limit(1);
    if (existing.length === 0) {
      const defaults = {
        shippingCost: 50,
        freeShippingEnabled: false,
        freeShippingThreshold: 500,
        deliveryLabel: "2–3 Business Days",
      };
      // Seed defaults into DB for future
      await db.insert(siteContentTable).values({ key: "shipping_settings", value: JSON.stringify(defaults), type: "json" });
      return res.json({ settings: defaults });
    }
    const row = existing[0];
    let parsed = null;
    try { parsed = row.value ? JSON.parse(row.value) : null; } catch { parsed = null; }
    if (!parsed) {
      const defaults = { shippingCost: 50, freeShippingEnabled: false, freeShippingThreshold: 500, deliveryLabel: "2–3 Business Days" };
      return res.json({ settings: defaults });
    }
    return res.json({ settings: parsed });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Failed to fetch shipping settings" });
  }
});

export default router;
