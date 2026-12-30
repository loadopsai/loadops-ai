import { NextResponse } from "next/server";
import { requirePlannerAccess } from "@/app/lib/server/requirePlannerAccess";
import { checkSoloTruck } from "@/app/lib/server/soloTruck";

/** Asked when a plan on screen is used again for a different truck, so no new route is looked up. */
export async function POST(req: Request) {
  const user = await requirePlannerAccess(req);
  if (user instanceof NextResponse) return user;
  const body = await req.json().catch(() => null);
  return (await checkSoloTruck(user, body?.truck)) ?? NextResponse.json({ ok: true });
}
