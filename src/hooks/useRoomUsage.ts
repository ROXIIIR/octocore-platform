import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useHotelClient } from "@/hooks/useHotelClient";
import { usePlan } from "@/hooks/usePlan";

/**
 * Tracks how many rooms the current hotel has vs. the active plan's room limit.
 * `overLimit` = true when rooms.length > roomLimit (typically after a downgrade).
 * `atLimit`   = true when rooms.length >= roomLimit (no headroom to add more).
 */
export function useRoomUsage() {
  const { clientId, loading: clientLoading } = useHotelClient();
  const { roomLimit, config, loading: planLoading } = usePlan();
  const [count, setCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!clientId) return;
    const { count: c } = await supabase
      .from("rooms")
      .select("id", { count: "exact", head: true })
      .eq("client_id", clientId);
    setCount(c ?? 0);
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    if (clientLoading || !clientId) return;
    refresh();
  }, [clientId, clientLoading, refresh]);

  const isLoading = loading || clientLoading || planLoading;
  const atLimit = !isLoading && count >= roomLimit;
  const overLimit = !isLoading && count > roomLimit;

  return {
    count,
    roomLimit,
    planName: config?.name ?? null,
    atLimit,
    overLimit,
    loading: isLoading,
    refresh,
  };
}
