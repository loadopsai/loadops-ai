import { NextResponse } from "next/server";
import { requirePlannerAccess } from "@/app/lib/server/requirePlannerAccess";
import { trialTripsLeft } from "@/app/lib/server/tripLimits";

/** How many free trips the trial has left. null for paid plans. */
export async function GET(req: Request) {
  const user = await requirePlannerAccess(req);
  if (user instanceof NextResponse) return user;
  return NextResponse.json({ tripsLeft: user.access.plan === "trial" ? await trialTripsLeft(user) : null });
}
