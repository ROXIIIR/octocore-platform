import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useHotelClient } from "@/hooks/useHotelClient";
import { PlanKey, PLANS, planHasFeature, FeatureKey } from "@/lib/plans";

export function usePlan() {
  const { clientId, loading: clientLoading } = useHotelClient();
  const [plan, setPlan] = useState<PlanKey | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (clientLoading) return;
    if (!clientId) { setPlan(null); setLoading(false); return; }
    let cancelled = false;
    supabase.from("clients").select("plan").eq("id", clientId).maybeSingle().then(({ data }) => {
      if (cancelled) return;
      setPlan(((data?.plan as PlanKey) || "starter"));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [clientId, clientLoading]);

  const config = plan ? PLANS[plan] : null;

  return {
    plan,
    config,
    loading: loading || clientLoading,
    roomLimit: config?.roomLimit ?? 0,
    hasFeature: (f: FeatureKey) => (plan ? planHasFeature(plan, f) : false),
  };
}
