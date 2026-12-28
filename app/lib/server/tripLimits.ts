import { NextResponse } from "next/server";
import { ALL_TRIALS_TRIPS_PER_DAY, PAID_TRIPS_PER_DAY, TRIAL_TRIPS } from "@/app/lib/plans";
import { adminClient } from "./paidPlan";
import type { PlannerUser } from "./requirePlannerAccess";

// Every planned trip costs us money, so the database counts them. The tables and
// functions are in supabase/planner-tables.sql.

/** How many times one planned trip may use each paid lookup. */
const PARTS = { stops: 1, food: 1, traffic: 1, ai: 5 };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const NOT_SET_UP = ["PGRST202", "PGRST205", "42P01", "42883"];

export interface StartedTrip { id: string | null; left: number | null }

/** One mailbox can be written in many ways. This gives the same text for all of them. */
export function samePerson(email: string): string {
  const [name, domain] = email.toLowerCase().split("@");
  const inbox = name.split("+")[0];
  return ["gmail.com", "googlemail.com"].includes(domain) ? `${inbox.replaceAll(".", "")}@gmail.com` : `${inbox}@${domain}`;
}

/** Until planner-tables.sql has been run there is nothing to count with, so the planner works without limits. */
function notSetUp(error: { code?: string }) {
  if (!NOT_SET_UP.includes(error.code ?? "")) return false;
  console.error("TRIP LIMITS ARE OFF: run supabase/planner-tables.sql in the Supabase SQL Editor.");
  return true;
}

const failed = (what: string, error: { message: string }) => {
  console.error(`${what}:`, error.message);
  return NextResponse.json({ error: "The planner could not be reached. Please try again." }, { status: 503 });
};

/** Counts a trip before anything paid is looked up. Returns a response to send back when a limit is reached. */
export async function startTrip(user: PlannerUser): Promise<StartedTrip | NextResponse> {
  const trial = user.access.plan === "trial";
  const { data, error } = await adminClient().rpc("start_trip", {
    p_user: user.id, p_person: samePerson(user.email), p_trial: trial,
    p_max: trial ? TRIAL_TRIPS : PAID_TRIPS_PER_DAY, p_site_max: ALL_TRIALS_TRIPS_PER_DAY,
  }).single<{ trip_id: string | null; trips_left: number; reached: "person" | "site" | null }>();
  if (error) return notSetUp(error) ? { id: null, left: null } : failed("Could not count a trip", error);

  const left = trial ? data.trips_left : null;
  if (data.trip_id) return { id: data.trip_id, left };
  const message = !trial
    ? "You have planned a lot of trips today. Please try again tomorrow, or email support@loadopsai.co if you need more."
    : data.reached === "site"
      ? "Today's free trips are all taken. Your own free trips are still here, so please come back tomorrow. A paid plan works right away."
      : `You have used your ${TRIAL_TRIPS} free trips. Choose a plan to keep planning.`;
  return NextResponse.json({ error: message, choosePlan: trial, tripsLeft: left }, { status: 429 });
}

export async function giveTripBack({ id }: StartedTrip) {
  if (!id) return;
  const { error } = await adminClient().from("planned_trips").update({ failed: true }).eq("id", id);
  if (error) console.error("Could not give a trip back:", error.message);
}

/** Ties each paid lookup to a trip that was counted. Returns a response to send back when it is refused. */
export async function claimTripPart(user: PlannerUser, tripId: unknown, part: keyof typeof PARTS): Promise<NextResponse | null> {
  const { data, error } = await adminClient().rpc("use_trip_part", {
    p_trip: typeof tripId === "string" && UUID.test(tripId) ? tripId : null,
    p_user: user.id, p_part: part, p_max: PARTS[part],
  });
  if (error) return notSetUp(error) ? null : failed("Could not check a trip", error);
  return data ? null : NextResponse.json({ error: "Plan this trip again to load this part." }, { status: 403 });
}

/** Free trips a person on a trial can still plan. null when that is not known. */
export async function trialTripsLeft(user: PlannerUser): Promise<number | null> {
  const { count, error } = await adminClient().from("planned_trips").select("id", { count: "exact", head: true })
    .eq("person", samePerson(user.email)).eq("trial", true).eq("failed", false);
  if (error || count == null) return null;
  return Math.max(0, TRIAL_TRIPS - count);
}
