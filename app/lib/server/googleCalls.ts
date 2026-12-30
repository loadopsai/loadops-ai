import { createClient } from "@supabase/supabase-js";

/**
 * The most calls the site may make to Google in one day, for all visitors together.
 * The planner test site shares this count and may go up to 150, so together they stay
 * inside the 5,000 free calls of each kind that Google gives every month.
 */
const GOOGLE_CALLS_PER_DAY = { routes: 100, places: 100 };
/** Limits for our other paid services, kept by the same counter. */
const CALLS_PER_DAY = { ...GOOGLE_CALLS_PER_DAY, ai: 200, traffic: 200 };

/**
 * Counts calls to paid services before they are made. Returns false when the calls for the day
 * are used up, or when they cannot be counted, so we never pay by surprise.
 * The count is kept by take_google_calls in supabase/planner-tables.sql.
 */
export async function takeCalls(kind: keyof typeof CALLS_PER_DAY, count: number): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Supabase server settings are missing, so no paid calls were made.");
    return false;
  }
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc("take_google_calls", { p_kind: kind, p_count: count, p_max: CALLS_PER_DAY[kind] });
  if (error) console.error("Paid calls could not be counted, so none were made:", error.message);
  else if (!data) console.warn(`The daily limit for ${kind} is reached.`);
  return !error && data === true;
}
