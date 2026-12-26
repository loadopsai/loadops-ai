import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getAccess } from "@/app/lib/access";

/**
 * Stops anyone who is not on a trial or paid plan from using the planner's
 * paid services (Google, AI, traffic). Returns a response to send back, or
 * null when the caller is allowed.
 */
export async function requirePlannerAccess(req: Request): Promise<NextResponse | null> {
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
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const { data, error } = await supabase
    .from("user_plans")
    .select("plan, expires_at")
    .eq("email", user.email)
    .maybeSingle();
  if (error) console.error("Could not read plan:", error.message);

  if (!getAccess(data, user.created_at).canUseRoutePlanner) {
    return NextResponse.json({ error: "Your free trial has ended. Choose a plan to keep planning trips." }, { status: 403 });
  }
  return null;
}
