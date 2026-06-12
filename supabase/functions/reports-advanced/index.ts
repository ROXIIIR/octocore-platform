import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

interface Reservation {
  check_in: string;
  check_out: string;
  status: string;
  total_price: number;
  created_at: string;
  source: string | null;
  room_id: string | null;
}

function daysBetween(a: string, b: string): number {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.max(Math.round(ms / 86400000), 0);
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing auth" }, 401);

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: uerr } = await userClient.auth.getUser();
    if (uerr || !user) return json({ error: "Unauthorized" }, 401);

    // Plan enforcement — Pro or Business only
    const { data: allowed, error: planErr } = await userClient.rpc("user_has_plan_feature", {
      _user_id: user.id,
      _feature: "advanced_reports",
    });
    if (planErr) return json({ error: planErr.message }, 500);
    if (!allowed) {
      return json({
        error: "advanced_reports_required",
        message: "Advanced reports require the Pro plan or higher. Upgrade to unlock RevPAR, ADR, source mix and lead time analytics.",
        required_plan: "pro",
      }, 403);
    }

    // Resolve client_id from authenticated user (RLS scoped)
    const { data: client, error: cerr } = await userClient
      .from("clients")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (cerr) return json({ error: cerr.message }, 500);
    if (!client) return json({ error: "No hotel client linked to this user." }, 404);

    const url = new URL(req.url);
    const range = url.searchParams.get("range") || "90d";
    const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "365d" ? 365 : 90;
    const start = new Date(Date.now() - days * 86400000);
    const startStr = ymd(start);

    const [resRes, roomsRes] = await Promise.all([
      userClient
        .from("reservations")
        .select("check_in, check_out, status, total_price, created_at, source, room_id")
        .eq("client_id", client.id)
        .gte("check_in", startStr),
      userClient.from("rooms").select("id").eq("client_id", client.id),
    ]);

    if (resRes.error) return json({ error: resRes.error.message }, 500);
    if (roomsRes.error) return json({ error: roomsRes.error.message }, 500);

    const reservations = (resRes.data || []) as Reservation[];
    const totalRooms = (roomsRes.data || []).length;
    const active = reservations.filter(r => ["confirmed", "checked_in", "checked_out"].includes(r.status));

    // KPIs
    const totalRoomNights = active.reduce((s, r) => s + daysBetween(r.check_in, r.check_out), 0);
    const totalRevenue = active.reduce((s, r) => s + Number(r.total_price || 0), 0);
    const adr = totalRoomNights > 0 ? totalRevenue / totalRoomNights : 0;
    const availableRoomNights = totalRooms * days;
    const occupancyRate = availableRoomNights > 0 ? (totalRoomNights / availableRoomNights) * 100 : 0;
    const revpar = availableRoomNights > 0 ? totalRevenue / availableRoomNights : 0;
    const avgLeadTime = active.length > 0
      ? active.reduce((s, r) => s + daysBetween(r.created_at.slice(0, 10), r.check_in), 0) / active.length
      : 0;
    const avgStay = active.length > 0 ? totalRoomNights / active.length : 0;
    const cancellationRate = reservations.length > 0
      ? (reservations.filter(r => r.status === "cancelled").length / reservations.length) * 100
      : 0;

    // Source mix
    const sourceCounts: Record<string, { count: number; revenue: number }> = {};
    for (const r of reservations) {
      const key = r.source || "manual";
      if (!sourceCounts[key]) sourceCounts[key] = { count: 0, revenue: 0 };
      sourceCounts[key].count += 1;
      if (["confirmed", "checked_in", "checked_out"].includes(r.status)) {
        sourceCounts[key].revenue += Number(r.total_price || 0);
      }
    }
    const sourceMix = Object.entries(sourceCounts).map(([source, v]) => ({
      source,
      count: v.count,
      revenue: Math.round(v.revenue),
    }));

    // Lead time buckets
    const buckets = [
      { label: "0–7 days", min: 0, max: 7, count: 0 },
      { label: "8–30 days", min: 8, max: 30, count: 0 },
      { label: "31–90 days", min: 31, max: 90, count: 0 },
      { label: "90+ days", min: 91, max: Infinity, count: 0 },
    ];
    for (const r of active) {
      const lt = daysBetween(r.created_at.slice(0, 10), r.check_in);
      const b = buckets.find(b => lt >= b.min && lt <= b.max);
      if (b) b.count += 1;
    }

    return json({
      range,
      generated_at: new Date().toISOString(),
      totals: {
        reservations: reservations.length,
        active: active.length,
        rooms: totalRooms,
        revenue: Math.round(totalRevenue),
      },
      kpis: {
        adr: Math.round(adr * 100) / 100,
        revpar: Math.round(revpar * 100) / 100,
        occupancy_rate: Math.round(occupancyRate * 10) / 10,
        avg_lead_time_days: Math.round(avgLeadTime * 10) / 10,
        avg_stay_nights: Math.round(avgStay * 10) / 10,
        cancellation_rate: Math.round(cancellationRate * 10) / 10,
      },
      source_mix: sourceMix,
      lead_time_buckets: buckets.map(({ label, count }) => ({ label, count })),
    });
  } catch (e) {
    console.error("reports-advanced error", e);
    return json({ error: (e as Error).message || "Internal error" }, 500);
  }
});
