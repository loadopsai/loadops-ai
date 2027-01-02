import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/app/lib/supabase";
import { getAccess, type Access } from "@/app/lib/access";

const NO_ACCESS: Access = { plan: "free", canUseRoutePlanner: false, hasFleet: false, trialEndsAt: null };

const PAYING = "lo-paying";
const PAYING_MS = 24 * 60 * 60 * 1000;

/** Call when someone goes to pay, so their payment is looked for when they come back. */
export function rememberPaying() {
  try { localStorage.setItem(PAYING, String(Date.now())); } catch { /* The ended screen still has a button to check. */ }
}
function wentToPay() {
  try { return Date.now() - Number(localStorage.getItem(PAYING)) < PAYING_MS; } catch { return false; }
}
function forgetPaying() {
  try { localStorage.removeItem(PAYING); } catch { /* It runs out by itself. */ }
}

async function readAccess(user: User): Promise<Access> {
  const { data, error } = await supabase.from("user_plans").select("plan, expires_at").eq("email", user.email).maybeSingle();
  if (error) throw new Error(error.message);
  return getAccess(data, user.created_at);
}

/** Asks the server to look for a payment on Gumroad. Returns true when a paid plan is on. */
async function askForPayment(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch("/api/check-payment", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token ?? ""}` } });
  if (!res.ok) throw new Error(`The payment check answered ${res.status}`);
  return (await res.json()).paid === true;
}

export function usePlan() {
  const [access, setAccess] = useState<Access>(NO_ACCESS);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    const fetchPlan = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let access = await readAccess(user);
      const onTrial = access.trialEndsAt !== null;
      if (!access.canUseRoutePlanner || (onTrial && wentToPay())) {
        const paid = await askForPayment().catch((err) => {
          console.warn("The payment could not be checked:", err);
          return false;
        });
        if (paid) access = await readAccess(user);
      }
      if (access.canUseRoutePlanner && !access.trialEndsAt) forgetPaying();
      if (!active) return;
      setUser(user);
      setAccess(access);
    };

    fetchPlan().catch((err) => {
      console.error("Could not load plan:", err);
      if (active) setFailed(true);
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  /** Looks for a payment and opens the plan it paid for. Returns false when there is none. */
  const checkPayment = useCallback(async () => {
    if (!user || !await askForPayment()) return false;
    const access = await readAccess(user);
    setAccess(access);
    return access.canUseRoutePlanner && !access.trialEndsAt;
  }, [user]);

  const { plan } = access;
  return {
    ...access,
    user,
    loading,
    /** The plan could not be read, so nothing is known about this person. */
    failed,
    checkPayment,
    isTrial: plan === "trial",
    isFree: plan === "free",
    isBasic: plan === "basic" || plan === "pro" || plan === "enterprise",
    isPro: plan === "pro" || plan === "enterprise",
    isEnterprise: plan === "enterprise",
  };
}
