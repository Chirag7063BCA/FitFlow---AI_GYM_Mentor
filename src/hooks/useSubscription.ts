// src/hooks/useSubscription.ts
// ─────────────────────────────────────────────────────────────
// Drop this file in:  src/hooks/useSubscription.ts
// Usage:
//   const { plan, isPro, isElite, loading } = useSubscription();
// ─────────────────────────────────────────────────────────────

"use client";

import { useEffect, useState } from "react";



export type PlanTier = "free" | "pro" | "elite";

interface Subscription {
  plan: PlanTier;
  status: string;
  current_period_end: string | null;
}

interface UseSubscriptionReturn {
  plan: PlanTier;
  isPro: boolean;       // true for pro AND elite
  isElite: boolean;     // true only for elite
  isActive: boolean;    // false if expired
  loading: boolean;
  subscription: Subscription | null;
  refresh: () => Promise<void>;
}

export function useSubscription(): UseSubscriptionReturn {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSubscription = async () => {
    setLoading(true);
    try {
      // ── DEV BYPASS ────────────────────────────────────────────────────────
      // Set NEXT_PUBLIC_DEV_PLAN=pro or =elite in .env.local to simulate
      // a paid plan locally without paying. Remove before going to production.
      const devPlan = process.env.NEXT_PUBLIC_DEV_PLAN as PlanTier | undefined;
      if (devPlan && (devPlan === "pro" || devPlan === "elite")) {
        setSubscription({ plan: devPlan, status: "active", current_period_end: null });
        setLoading(false);
        return;
      }
      // ─────────────────────────────────────────────────────────────────────

      const res = await fetch('/api/auth/me');
      if (!res.ok) {
        setSubscription({ plan: "free", status: "active", current_period_end: null });
        return;
      }
      const resData = await res.json();
      if (!resData.user) {
        setSubscription(null);
        return;
      }

      const sub = resData.user.subscription;
      setSubscription({
        plan: sub.plan,
        status: sub.status,
        current_period_end: sub.currentPeriodEnd,
      });
    } catch {
      setSubscription({ plan: "free", status: "active", current_period_end: null });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSubscription(); }, []);

  const plan = subscription?.plan ?? "free";
  const isActive = subscription?.status === "active";

  return {
    plan,
    isPro: isActive && (plan === "pro" || plan === "elite"),
    isElite: isActive && plan === "elite",
    isActive,
    loading,
    subscription,
    refresh: fetchSubscription,
  };
}