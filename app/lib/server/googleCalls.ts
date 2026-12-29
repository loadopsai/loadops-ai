import { GOOGLE_CALLS_PER_DAY } from "@/app/lib/plans";
import { adminClient } from "./paidPlan";

/** Error codes for a table or function that planner-tables.sql has not made yet. */
export const NOT_SET_UP = ["PGRST202", "PGRST205", "42P01", "42883"];

/**
 * Counts calls to Google before they are made. Returns false when the site has used up
 * its calls for the day, or when they cannot be counted, so we never pay by surprise.
 * Every call to Google that can cost money must ask here first.
 */
export async function takeGoogleCalls(kind: keyof typeof GOOGLE_CALLS_PER_DAY, count: number): Promise<boolean> {
  const { data, error } = await adminClient().rpc("take_google_calls", { p_kind: kind, p_count: count, p_max: GOOGLE_CALLS_PER_DAY[kind] });
  if (error) console.error("Google calls could not be counted, so none were made:", error.message);
  else if (!data) console.warn(`The daily limit for Google ${kind} is reached.`);
  return !error && data === true;
}
