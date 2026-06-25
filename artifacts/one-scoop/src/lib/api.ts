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

export type Product = {
  id: number;
  name: string;
  subtitle: string;
  price: number;
  badge: string | null;
  img: string;
  category: string;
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
    list: () => request<Product[]>("/products"),
  },
  offers: {
    list: () => request<Offer[]>("/offers"),
  },
  reviews: {
    list: () => request<Review[]>("/reviews"),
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
