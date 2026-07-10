const BASE = "/api";

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Simple in-memory cache ──
// Prevents redundant fetches when navigating between pages.
// Cache entries expire after CACHE_TTL ms.
const CACHE_TTL = 60_000; // 60 seconds
const cache = new Map<string, { data: any; ts: number; promise?: Promise<any> }>();

function cachedRequest<T>(path: string, opts?: RequestInit): Promise<T> {
  const key = path;
  const now = Date.now();
  const entry = cache.get(key);

  // Return cached data if still fresh
  if (entry && (now - entry.ts) < CACHE_TTL && entry.data !== undefined) {
    return Promise.resolve(entry.data as T);
  }

  // Deduplicate in-flight requests (if navigating fast)
  if (entry?.promise) {
    return entry.promise as Promise<T>;
  }

  const promise = request<T>(path, opts).then((data) => {
    cache.set(key, { data, ts: Date.now() });
    return data;
  }).catch((err) => {
    cache.delete(key);
    throw err;
  });

  cache.set(key, { data: undefined, ts: 0, promise });
  return promise;
}

/** Force-refresh a specific cache key (e.g. after admin edits) */
export function invalidateCache(path?: string) {
  if (path) {
    cache.delete(path);
  } else {
    cache.clear();
  }
}

export type Product = {
  id: number;
  name: string;
  subtitle: string;
  price: number;
  badge: string | null;
  img: string;
  category: string;
  description: string;
};

export type Category = {
  id: number;
  name: string;
  label: string;
};

export type Offer = {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  oldPrice: number;
  newPrice: number;
  save: string;
  desc: string;
  img: string;
  products: string[];
  isActive?: boolean;
  displayOrder?: number;
};

export type Review = {
  id: number;
  name: string;
  role: string;
  text: string;
  rating: number;
  createdAt: string;
};

export type CouponResult = {
  valid: boolean;
  coupon: {
    code: string;
    discountType: string;
    discountValue: number;
    discountAmount: number;
  };
};

export const api = {
  products: {
    list: () => cachedRequest<Product[]>("/products"),
  },
  categories: {
    list: () => cachedRequest<Category[]>("/categories"),
  },
  offers: {
    list: () => cachedRequest<{ offers: Offer[]; meta: any }>("/offers"),
  },
  reviews: {
    list: () => cachedRequest<Review[]>("/reviews"),
    create: (data: { name: string; role: string; text: string; rating: number }) =>
      request<Review>("/reviews", { method: "POST", body: JSON.stringify(data) }),
  },
  newsletter: {
    subscribe: (email: string) =>
      request<{ success: boolean; message: string }>("/newsletter", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
  },
  coupons: {
    validate: (code: string, orderTotal: number) =>
      request<CouponResult>("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code, orderTotal }),
        credentials: "include",
      }),
  },
};
