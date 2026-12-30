import { NextResponse } from "next/server";
import { SOLO_TRUCK_CHANGE_DAYS, SOLO_TRUCK_CHANGES } from "@/app/lib/plans";
import { TRUCK_TYPES } from "@/app/lib/trucks";
import { adminClient } from "./paidPlan";
import type { PlannerUser } from "./requirePlannerAccess";

/** The truck a Solo plan is used for. Kept in app_metadata, which only our server can write. */
export interface SoloTruck { name: string; type: string; changes: string[] }

const DAY_MS = 24 * 60 * 60 * 1000;
const tidy = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Solo is for one truck. The first planned trip sets it. The name or type can be changed a
 * few times a month, which is enough for a new truck or a typing mistake, but not for
 * running two trucks in turn. Returns a response to send back when the truck is refused.
 */
export async function checkSoloTruck(user: PlannerUser, truck: unknown): Promise<NextResponse | null> {
  if (user.access.hasFleet) return null;

  const { name, type } = (truck ?? {}) as { name?: unknown; type?: unknown };
  if (typeof name !== "string" || !name.trim() || name.length > 40 || typeof type !== "string" || !TRUCK_TYPES.includes(type)) {
    return NextResponse.json({ error: "Enter your truck name and type." }, { status: 400 });
  }

  const saved = user.soloTruck;
  if (saved && tidy(saved.name) === tidy(name) && saved.type === type) return null;

  const now = Date.now();
  const recent = (saved?.changes ?? []).filter((at) => now - Date.parse(at) < SOLO_TRUCK_CHANGE_DAYS * DAY_MS);
  if (saved && recent.length >= SOLO_TRUCK_CHANGES) {
    const next = new Date(Date.parse(recent[0]) + SOLO_TRUCK_CHANGE_DAYS * DAY_MS).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
    return NextResponse.json({
      error: `Solo is for one truck, and yours is ${saved.name} (${saved.type}). You can change it again after ${next}. To plan for more trucks now, choose Fleet.`,
      choosePlan: true,
      keepTruck: { name: saved.name, type: saved.type },
    }, { status: 403 });
  }

  const solo_truck: SoloTruck = { name: name.trim(), type, changes: saved ? [...recent, new Date(now).toISOString()] : [] };
  const { error } = await adminClient().auth.admin.updateUserById(user.id, { app_metadata: { solo_truck } });
  if (!error) return null;
  console.error("Could not save the Solo truck:", error.message);
  return NextResponse.json({ error: "The planner could not be reached. Please try again." }, { status: 503 });
}
