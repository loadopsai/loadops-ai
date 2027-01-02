import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getAccess, type Access } from "@/app/lib/access";
import { paidPlanEnded } from "./paidPlan";
import type { SoloTruck } from "./soloTruck";

export interface PlannerUser { id: string; email: string; access: Access; soloTruck?: SoloTruck }

/** Finds out who is calling. Returns a response to send back when they are not logged in. */
export async function requireLogin(req: Request): Promise<NextResponse | { user: User & { email: string }; supabase: SupabaseClient }> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Please log in to plan a trip." }, { status: 401 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    console.error("Supabase environment variables are missing.");
    return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
  }

  // Acts as the caller, so the database's own access rules apply.
  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user?.email) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  return { user: { ...user, email: user.email }, supabase };
}

/**
 * Stops anyone who is not on a trial or paid plan from using the planner's
 * services. Returns a response to send back, or the caller when they are allowed.
 */
export async function requirePlannerAccess(req: Request): Promise<NextResponse | PlannerUser> {
  const login = await requireLogin(req);
  if (login instanceof NextResponse) return login;
  const { user, supabase } = login;

  const { data, error } = await supabase
    .from("user_plans")
    .select("plan, expires_at, gumroad_sale_id")
    .eq("email", user.email)
    .maybeSingle();
  if (error) {
    // Without the plan, a paying customer would be told that it has ended.
    console.error("Could not read plan:", error.message);
    return NextResponse.json({ error: "Your plan could not be checked. Please try again in a minute." }, { status: 503 });
  }

  let access = getAccess(data, user.created_at);
  // Plans given by hand have no sale number, so there is nothing to check.
  if (data?.gumroad_sale_id && access.canUseRoutePlanner && access.plan !== "trial" && await paidPlanEnded(data.gumroad_sale_id)) {
    access = getAccess(null, user.created_at);
  }
  if (!access.canUseRoutePlanner) {
    return NextResponse.json({ error: "Your trial or plan has ended. Choose a plan on the pricing page to keep planning trips.", choosePlan: true }, { status: 403 });
  }
  return { id: user.id, email: user.email, access, soloTruck: user.app_metadata?.solo_truck };
}
