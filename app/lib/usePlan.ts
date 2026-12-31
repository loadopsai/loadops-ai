import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/app/lib/supabase";
import { getAccess, type Access } from "@/app/lib/access";

const NO_ACCESS: Access = { plan: "free", canUseRoutePlanner: false, hasFleet: false, trialEndsAt: null };

export function usePlan() {
  const [access, setAccess] = useState<Access>(NO_ACCESS);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchPlan = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setLoading(false); return; }

      const { data } = await supabase
        .from("user_plans")
        .select("plan, expires_at")
        .eq("email", user.email)
        .maybeSingle();
      if (!active) return;

      setUser(user);
      setAccess(getAccess(data, user.created_at));
      setLoading(false);
    };

    fetchPlan().catch((err) => {
      console.error("Could not load plan:", err);
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const { plan } = access;
  return {
    ...access,
    user,
    loading,
    isTrial: plan === "trial",
    isFree: plan === "free",
    isBasic: plan === "basic" || plan === "pro" || plan === "enterprise",
    isPro: plan === "pro" || plan === "enterprise",
    isEnterprise: plan === "enterprise",
  };
}
