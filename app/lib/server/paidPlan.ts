import { createClient } from "@supabase/supabase-js";
import { findRunningSale, getSale, planRank, type Sale } from "./gumroad";

const CHECK_EVERY_MS = 60 * 60 * 1000;
const RETRY_AFTER_ERROR_MS = 5 * 60 * 1000;
const MAX_REMEMBERED = 1000;

/** Can change every row, so it must never reach the browser. */
export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server settings are missing");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Turns on the plan that was bought, unless a bigger plan is still running. */
export async function startPlan(sale: Sale) {
  const db = adminClient();
  const { data: now, error: readError } = await db.from("user_plans").select("plan, expires_at, gumroad_sale_id").eq("email", sale.email).maybeSingle();
  if (readError) throw new Error(`Could not read the plan: ${readError.message}`);

  // Someone who moved from Solo to Fleet may still get a Solo renewal.
  const running = now && (!now.expires_at || new Date(now.expires_at) > new Date());
  if (running && planRank(now.plan) > planRank(sale.plan)) {
    const bigger = now.gumroad_sale_id ? await getSale(now.gumroad_sale_id) : null;
    if (!bigger?.over) return;
  }

  const { error } = await db
    .from("user_plans")
    .upsert({ email: sale.email, plan: sale.plan, expires_at: null, gumroad_sale_id: sale.id }, { onConflict: "email" });
  if (error) throw new Error(`Could not save the plan: ${error.message}`);
}

/** Turns off the plan this sale paid for. A plan from a newer sale is left alone. */
async function endPlan(sale: Sale) {
  const { error } = await adminClient()
    .from("user_plans")
    .update({ plan: "free", expires_at: new Date().toISOString() })
    .eq("gumroad_sale_id", sale.id);
  if (error) throw new Error(`Could not end the plan: ${error.message}`);
}

/** Call when a sale is over. Moves to another paid sale if the person has one, or ends the plan. Returns true if it ended. */
export async function settleEndedSale(sale: Sale): Promise<boolean> {
  const other = await findRunningSale(sale.email, sale);
  if (other) await startPlan(other);
  else await endPlan(sale);
  return !other;
}

/** Turns on a plan this person has paid for, in case Gumroad's own message never came. Returns true when there is one. */
export async function startPaidPlan(email: string): Promise<boolean> {
  const sale = await findRunningSale(email.toLowerCase());
  if (sale) await startPlan(sale);
  return Boolean(sale);
}

const checks = new Map<string, { until: number; ended: Promise<boolean> }>();

/**
 * Asks Gumroad, at most once an hour for each sale, if a paid plan has been
 * refunded or has run out after a cancel. If Gumroad cannot answer, the person
 * keeps their plan.
 */
export function paidPlanEnded(saleId: string): Promise<boolean> {
  const known = checks.get(saleId);
  if (known && known.until > Date.now()) return known.ended;

  const check = {
    until: Date.now() + CHECK_EVERY_MS,
    ended: getSale(saleId)
      .then((sale) => (sale?.over ? settleEndedSale(sale) : false))
      .catch((err) => {
        console.error("Could not check a paid plan:", err instanceof Error ? err.message : err);
        check.until = Date.now() + RETRY_AFTER_ERROR_MS;
        return false;
      }),
  };
  if (checks.size >= MAX_REMEMBERED) checks.clear();
  checks.set(saleId, check);
  return check.ended;
}
