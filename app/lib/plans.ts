// The two plans we sell. Prices here are what the website shows, so they must
// match the prices set on Gumroad for the same products.
export const TRIAL_DAYS = 7;
export const TRIAL_TRIPS = 3;
export const TRIAL_OFFER = `Plan ${TRIAL_TRIPS} trips free in your first ${TRIAL_DAYS} days`;

/**
 * The most calls the whole site may make to Google in one day, for everyone together.
 * Google gives 5,000 of each kind free every month, so 150 a day (4,650 in 31 days) stays
 * inside that. Raise these only when sales can pay for the extra calls.
 */
export const GOOGLE_CALLS_PER_DAY = { routes: 150, places: 150 };

// One trip can use 6 place searches, so free trips can take at most 120 of the 150.
// The rest are kept for people who pay.
export const ALL_TRIALS_TRIPS_PER_DAY = 20;
/** Far more than normal use. It stops one account from running up our costs. */
export const PAID_TRIPS_PER_DAY = 50;

export type Billing = "monthly" | "yearly";

export const PLANS = [
  {
    id: "solo",
    name: "Solo",
    trucks: "Best for one truck.",
    monthly: { price: 15, url: "https://loadops.gumroad.com/l/xobcwo" },
    yearly: { price: 120, url: "https://loadops.gumroad.com/l/xnfpl" },
  },
  {
    id: "fleet",
    name: "Fleet and dispatcher",
    trucks: "Best for 2 to 5 trucks and dispatchers.",
    monthly: { price: 39, url: "https://loadops.gumroad.com/l/hladv" },
    yearly: { price: 312, url: "https://loadops.gumroad.com/l/espzjn" },
  },
] as const;
