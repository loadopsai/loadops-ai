import { NextResponse } from "next/server";
import { ALL_TRIALS_TRIPS_PER_DAY, PAID_TRIPS_DAYS, PAID_TRIPS_PER_DAY, PLANS, TRIAL_TRIPS } from "@/app/lib/plans";
import { NOT_SET_UP } from "./googleCalls";
import { adminClient } from "./paidPlan";
import type { PlannerUser } from "./requirePlannerAccess";

// Every planned trip costs us money, so the database counts them. The tables and
// functions are in supabase/planner-tables.sql.

/** How many times one planned trip may use each paid lookup. */
const PARTS = { stops: 1, food: 1, traffic: 1, ai: 5 };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export interface StartedTrip { id: string; left: number }

/** One mailbox can be written in many ways. This gives the same text for all of them. */
export function samePerson(email: string): string {
  const [name, domain] = email.toLowerCase().split("@");
  const inbox = name.split("+")[0];
  return ["gmail.com", "googlemail.com"].includes(domain) ? `${inbox.replaceAll(".", "")}@gmail.com` : `${inbox}@${domain}`;
}

/** When a trip cannot be counted, nothing paid is looked up. */
const failed = (what: string, error: { message: string; code?: string }) => {
  console.error(`${what}:`, error.message);
  if (NOT_SET_UP.includes(error.code ?? "")) {
    return NextResponse.json({ error: "The planner is not switched on yet. Run planner-tables.sql in the Supabase SQL Editor, then try again." }, { status: 503 });
  }
  return NextResponse.json({ error: "The planner could not be reached. Please try again." }, { status: 503 });
};

const DAY_MS = 24 * 60 * 60 * 1000;
const [SOLO, FLEET] = PLANS;

/** How many trips a person can plan and how many are left. null when that cannot be read. */
export async function tripsLeft(user: PlannerUser) {
  const trial = user.access.plan === "trial";
  const max = trial ? TRIAL_TRIPS : (user.access.hasFleet ? FLEET : SOLO).tripsPerMonth;
  // A trial counts every trip. A paid plan counts the last 30 days.
  const since = new Date(trial ? 0 : Date.now() - PAID_TRIPS_DAYS * DAY_MS).toISOString();
  const { data, count, error } = await adminClient().from("planned_trips").select("created_at", { count: "exact" })
    .eq("person", samePerson(user.email)).eq("trial", trial).eq("failed", false).gte("created_at", since)
    .order("created_at").limit(1);
  if (error || count == null) return { error: error ?? { message: "No count was given back" } };
  const oldest = data[0]?.created_at;
  return { max, left: Math.max(0, max - count), nextAt: oldest ? new Date(Date.parse(oldest) + PAID_TRIPS_DAYS * DAY_MS) : null };
}

/** Counts a trip before anything paid is looked up. Returns a response to send back when a limit is reached. */
export async function startTrip(user: PlannerUser): Promise<StartedTrip | NextResponse> {
  const trial = user.access.plan === "trial";
  const now = await tripsLeft(user);
  if ("error" in now) return failed("Could not read the trips left", now.error!);
  if (!trial && now.left === 0) {
    const solo = !user.access.hasFleet;
    const day = now.nextAt?.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
    const more = solo ? `Fleet gives you ${FLEET.tripsPerMonth}.` : "If you need more, email support@loadopsai.co.";
    return NextResponse.json({ error: `You have planned ${now.max} trips in ${PAID_TRIPS_DAYS} days, the most in your plan. You can plan again from ${day}. ${more}`, choosePlan: solo, tripsLeft: 0 }, { status: 429 });
  }

  const { data, error } = await adminClient().rpc("start_trip", {
    p_user: user.id, p_person: samePerson(user.email), p_trial: trial,
    p_max: trial ? TRIAL_TRIPS : PAID_TRIPS_PER_DAY, p_site_max: ALL_TRIALS_TRIPS_PER_DAY,
  }).single<{ trip_id: string | null; trips_left: number; reached: "person" | "site" | null }>();
  if (error) return failed("Could not count a trip", error);

  const left = trial ? data.trips_left : now.left - 1;
  if (data.trip_id) return { id: data.trip_id, left };
  const message = !trial
    ? "You have planned a lot of trips today. Please try again tomorrow, or email support@loadopsai.co if you need more."
    : data.reached === "site"
      ? "Today's free trips are all taken. Your own free trips are still here, so please come back tomorrow. A paid plan works right away."
      : `You have used your ${TRIAL_TRIPS} free trips. Choose a plan to keep planning.`;
  return NextResponse.json({ error: message, choosePlan: trial, tripsLeft: left }, { status: 429 });
}

export async function giveTripBack({ id }: StartedTrip) {
  const { error } = await adminClient().from("planned_trips").update({ failed: true }).eq("id", id);
  if (error) console.error("Could not give a trip back:", error.message);
}

/** Ties each paid lookup to a trip that was counted. Returns a response to send back when it is refused. */
export async function claimTripPart(user: PlannerUser, tripId: unknown, part: keyof typeof PARTS): Promise<NextResponse | null> {
  const { data, error } = await adminClient().rpc("use_trip_part", {
    p_trip: typeof tripId === "string" && UUID.test(tripId) ? tripId : null,
    p_user: user.id, p_part: part, p_max: PARTS[part],
  });
  if (error) return failed("Could not check a trip", error);
  return data ? null : NextResponse.json({ error: "Plan this trip again to load this part." }, { status: 403 });
}
