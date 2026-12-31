// The two plans we sell. Prices here are what the website shows, so they must
// match the prices set on Gumroad for the same products.
export const TRIAL_DAYS = 7;
export const TRIAL_TRIPS = 3;
/** A full refund, for any reason, this many days after a customer's first payment. */
export const REFUND_DAYS = 7;
export const TRIAL_OFFER = `Plan ${TRIAL_TRIPS} trips free in your first ${TRIAL_DAYS} days`;

/**
 * The most calls the whole site may make to Google in one day, for everyone together.
 * Google gives 5,000 of each kind free every month, so 150 a day (4,650 in 31 days) stays
 * inside that. Raise these only when sales can pay for the extra calls.
 */
export const GOOGLE_CALLS_PER_DAY = { routes: 150, places: 150 };

/**
 * The same for TomTom. It gives 2,500 free searches a month and no card is on file, so it
 * stops answering instead of charging. This keeps one busy day from using a month of them.
 * Free trials share 150 of the 250 searches, so the rest are always there for people who pay.
 */
export const TOMTOM_CALLS_PER_DAY = { "tomtom routes": 300, "tomtom searches": 250, "tomtom trial searches": 150 };

// One trip can use 5 place searches, so free trips can take at most 100 of the 150.
// The rest are kept for people who pay.
export const ALL_TRIALS_TRIPS_PER_DAY = 20;
/** Stops one account from using most of the site's daily Google calls. */
export const PAID_TRIPS_PER_DAY = 50;
export const PAID_TRIPS_DAYS = 30;

/** How often a Solo customer can change the name or type of their one truck. */
export const SOLO_TRUCK_CHANGES = 2;
export const SOLO_TRUCK_CHANGE_DAYS = 30;

export type Billing = "monthly" | "yearly";

// tripsPerMonth keeps every plan above its costs, even if each trip is a long one. Such a
// trip costs about $0.17: 1 route at $0.01, 5 place searches at $0.032 and the AI advice.
// After Gumroad and card fees a month earns about $12.27 (Solo) and $33.17 (Fleet), or
// $8.64 and $22.58 when paid yearly. 50 trips cost $8.50 and 130 trips $22.10.
export const PLANS = [
  {
    id: "solo",
    name: "Solo",
    trucks: "Best for one truck.",
    tripsPerMonth: 50,
    monthly: { price: 15, url: "https://loadops.gumroad.com/l/xobcwo" },
    yearly: { price: 120, url: "https://loadops.gumroad.com/l/xnfpl" },
  },
  {
    id: "fleet",
    name: "Fleet and dispatcher",
    trucks: "Best for 2 to 5 trucks and dispatchers.",
    tripsPerMonth: 130,
    monthly: { price: 39, url: "https://loadops.gumroad.com/l/hladv" },
    yearly: { price: 312, url: "https://loadops.gumroad.com/l/espzjn" },
  },
] as const;
