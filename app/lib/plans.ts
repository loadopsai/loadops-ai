// The two plans we sell. Prices here are what the website shows, so they must
// match the prices set on Gumroad for the same products.
export const TRIAL_DAYS = 7;

export type Billing = "monthly" | "yearly";

export const PLANS = [
  {
    id: "solo",
    name: "Solo",
    trucks: "For one truck.",
    monthly: { price: 15, url: "https://loadops.gumroad.com/l/xobcwo" },
    yearly: { price: 120, url: "https://loadops.gumroad.com/l/xnfpl" },
  },
  {
    id: "fleet",
    name: "Fleet and dispatcher",
    trucks: "For up to 5 trucks.",
    monthly: { price: 39, url: "https://loadops.gumroad.com/l/hladv" },
    yearly: { price: 312, url: "https://loadops.gumroad.com/l/espzjn" },
  },
] as const;
