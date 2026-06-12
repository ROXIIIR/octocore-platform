import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type ClientStatus = "active" | "trialing" | "past_due" | "suspended";

export interface HotelClientState {
  clientId: string | null;
  hotelName: string | null;
  status: ClientStatus | null;
  plan: string | null;
  trialEndsAt: Date | null;
  trialExpired: boolean;
  trialDaysLeft: number | null;
  /** True when the account can perform writes (server enforces too). */
  canWrite: boolean;
  loading: boolean;
  refresh: () => void;
}

export function useHotelClient(): HotelClientState {
  const { user } = useAuth();
  const [clientId, setClientId] = useState<string | null>(null);
  const [hotelName, setHotelName] = useState<string | null>(null);
  const [status, setStatus] = useState<ClientStatus | null>(null);
  const [plan, setPlan] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    supabase
      .from("clients")
      .select("id, hotel_name, status, plan, trial_ends_at")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        // `trial_ends_at` is a new column; cast through unknown until types regenerate.
        const row = data as unknown as
          | { id: string; hotel_name: string; status: ClientStatus; plan: string; trial_ends_at: string | null }
          | null;
        setClientId(row?.id ?? null);
        setHotelName(row?.hotel_name ?? null);
        setStatus(row?.status ?? null);
        setPlan(row?.plan ?? null);
        setTrialEndsAt(row?.trial_ends_at ? new Date(row.trial_ends_at) : null);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [user, reloadKey]);

  const now = Date.now();
  const trialExpired =
    status === "trialing" && !!trialEndsAt && trialEndsAt.getTime() <= now;
  const trialDaysLeft =
    status === "trialing" && trialEndsAt
      ? Math.max(0, Math.ceil((trialEndsAt.getTime() - now) / 86_400_000))
      : null;
  const canWrite = status !== "suspended" && !trialExpired;

  return {
    clientId,
    hotelName,
    status,
    plan,
    trialEndsAt,
    trialExpired,
    trialDaysLeft,
    canWrite,
    loading,
    refresh: () => setReloadKey((k) => k + 1),
  };
}
