import { NextResponse } from "next/server";
import { requirePlannerAccess } from "@/app/lib/server/requirePlannerAccess";
import { tripsLeft } from "@/app/lib/server/tripLimits";

/** How many trips the person can still plan. null when it cannot be read. */
export async function GET(req: Request) {
  const user = await requirePlannerAccess(req);
  if (user instanceof NextResponse) return user;
  const now = await tripsLeft(user);
  if ("error" in now) console.error("Could not read the trips left:", now.error!.message);
  return NextResponse.json({ tripsLeft: "error" in now ? null : now.left });
}
