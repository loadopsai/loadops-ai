import { TRIAL_DAYS } from "./plans";

export type PlanName = "trial" | "free" | "basic" | "pro" | "enterprise";

export interface PlanRow {
  plan: string | null;
  expires_at: string | null;
}

export interface Access {
  plan: PlanName;
  canUseRoutePlanner: boolean;
  /** Set only while a trial is running. */
  trialEndsAt: Date | null;
}

const PAID = ["basic", "pro", "enterprise"];

/**
 * Decides what a signed-in person can use. Every paid plan includes the route
 * planner. Everyone else gets it for TRIAL_DAYS after creating their account.
 */
export function getAccess(row: PlanRow | null, accountCreatedAt: string, now = new Date()): Access {
  const expires = row?.expires_at ? new Date(row.expires_at) : null;

  if (row?.plan && PAID.includes(row.plan) && (!expires || expires > now)) {
    return { plan: row.plan as PlanName, canUseRoutePlanner: true, trialEndsAt: null };
  }

  const trialEnd = new Date(new Date(accountCreatedAt).getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
  const savedTrialEnd = row?.plan === "trial" ? expires : null;
  const trialEndsAt = savedTrialEnd && savedTrialEnd > trialEnd ? savedTrialEnd : trialEnd;

  if (trialEndsAt > now) return { plan: "trial", canUseRoutePlanner: true, trialEndsAt };
  return { plan: "free", canUseRoutePlanner: false, trialEndsAt: null };
}
