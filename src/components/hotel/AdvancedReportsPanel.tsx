import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Lock, TrendingUp, LogIn, LogOut, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";

// --- Shared refresh coordinator -------------------------------------------
// Coalesces concurrent refreshSession() calls into a single in-flight promise
// and applies a short cooldown after a failed refresh so back-to-back 401s
// from rapid range changes don't all trigger their own refresh+retry.
let inFlightRefresh: Promise<string | null> | null = null;
let lastRefreshFailedAt = 0;
const REFRESH_FAILURE_COOLDOWN_MS = 5000;

async function refreshAccessTokenOnce(): Promise<string | null> {
  if (Date.now() - lastRefreshFailedAt < REFRESH_FAILURE_COOLDOWN_MS) return null;
  if (inFlightRefresh) return inFlightRefresh;
  inFlightRefresh = (async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error || !data?.session?.access_token) {
        lastRefreshFailedAt = Date.now();
        return null;
      }
      lastRefreshFailedAt = 0;
      return data.session.access_token;
    } finally {
      inFlightRefresh = null;
    }
  })();
  return inFlightRefresh;
}

interface AdvancedData {
  totals: { reservations: number; active: number; rooms: number; revenue: number };
  kpis: {
    adr: number;
    revpar: number;
    occupancy_rate: number;
    avg_lead_time_days: number;
    avg_stay_nights: number;
    cancellation_rate: number;
  };
  source_mix: { source: string; count: number; revenue: number }[];
  lead_time_buckets: { label: string; count: number }[];
}

interface Props { range: string; debounceMs?: number }

export function AdvancedReportsPanel({ range, debounceMs = 350 }: Props) {
  const [data, setData] = useState<AdvancedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [debouncedRange, setDebouncedRange] = useState(range);
  const isFirstRun = useRef(true);

  // Debounce incoming `range` changes; fire immediately on first render.
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      setDebouncedRange(range);
      return;
    }
    const id = window.setTimeout(() => setDebouncedRange(range), debounceMs);
    return () => window.clearTimeout(id);
  }, [range, debounceMs]);

  // True while user has changed `range` but the debounced value hasn't caught
  // up yet — used to surface a subtle "updating" indicator while previous
  // results stay visible.
  const isDebouncing = range !== debouncedRange;

  useEffect(() => {
    let cancelled = false;
    // Only show the full-panel spinner on the very first load (no data yet).
    // Subsequent range changes keep previous results visible.
    setLoading((prev) => prev || data === null);
    setRefreshing(false);
    setError(null);
    setLocked(false);
    setSessionExpired(false);

    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
    const apikey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const url = `https://${projectId}.functions.supabase.co/reports-advanced?range=${encodeURIComponent(debouncedRange)}`;

    const callWithToken = (token: string) =>
      fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          apikey,
          "Content-Type": "application/json",
        },
      });

    (async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        let token = sessionData?.session?.access_token;
        if (!token) {
          if (!cancelled) {
            setSessionExpired(true);
            setError("Your session has expired. Please sign in again.");
            setLoading(false);
          }
          return;
        }

        let res = await callWithToken(token);

        // JWT expired / invalid → coordinated single refresh + retry
        if (res.status === 401) {
          if (!cancelled) setRefreshing(true);
          const newToken = await refreshAccessTokenOnce();
          if (cancelled) return;
          if (!newToken) {
            setRefreshing(false);
            setSessionExpired(true);
            setError("Your session has expired. Please sign in again.");
            setLoading(false);
            return;
          }
          token = newToken;
          res = await callWithToken(token);
          if (!cancelled) setRefreshing(false);
        }

        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (res.status === 401) {
          setSessionExpired(true);
          setError("Your session has expired. Please sign in again.");
        } else if (res.status === 403) {
          setLocked(true);
          setError(json?.message || "Advanced reports require the Pro plan.");
        } else if (!res.ok) {
          setError(json?.error || `Failed to load advanced reports (${res.status})`);
        } else {
          setData(json as AdvancedData);
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) {
          setRefreshing(false);
          setLoading(false);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [debouncedRange, reloadKey]);

  const handleRetrySession = () => {
    // Clear the shared cooldown so the next attempt can refresh again.
    lastRefreshFailedAt = 0;
    setReloadKey((k) => k + 1);
  };

  // Subtle indicator: pending debounce OR a background refetch while we
  // still have previous results to display.
  const isUpdating = (isDebouncing || (loading && data !== null)) && !refreshing && !locked;

  if (refreshing) {
    return (
      <div className="rounded-xl border border-hotel-purple/30 bg-hotel-purple/5 p-6 shadow-premium flex items-center justify-center gap-3 h-40">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-hotel-purple border-t-transparent" />
        <div className="text-sm">
          <p className="font-medium">Refreshing your session…</p>
          <p className="text-xs text-muted-foreground">Re-fetching advanced reports.</p>
        </div>
      </div>
    );
  }

  // Full-panel spinner only on first load (no prior data to keep on screen).
  if (loading && data === null) {
    return (
      <div className="rounded-xl border bg-card p-6 shadow-premium flex items-center justify-center h-40">
        <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (locked) {
    const pro = PLANS.pro;
    return (
      <div className="rounded-2xl border bg-card p-6 shadow-premium">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-hotel-purple-light flex items-center justify-center shrink-0">
            <Lock className="h-5 w-5 text-hotel-purple" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-semibold text-lg">Advanced Analytics</h3>
            <p className="text-sm text-muted-foreground mt-1">{error}</p>
            <ul className="mt-3 text-sm text-muted-foreground space-y-1">
              <li>• RevPAR, ADR & occupancy</li>
              <li>• Booking source revenue mix</li>
              <li>• Lead-time & length-of-stay analysis</li>
              <li>• Cancellation rate</li>
            </ul>
            <Button asChild className="mt-4 bg-gradient-cta hover:opacity-90">
              <Link to="/hotel/subscription">
                <Sparkles className="h-4 w-4 mr-2" />
                Upgrade to {pro.name} — {pro.priceLabel}/mo
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (sessionExpired) {
    const redirectTarget =
      typeof window !== "undefined" ? window.location.pathname + window.location.search : "/hotel/reports";
    const signInHref = `/login?redirect=${encodeURIComponent(redirectTarget)}`;

    const handleSignOut = async () => {
      if (signingOut) return; // guard against double-clicks
      setSigningOut(true);
      try {
        // Clear shared refresh cooldown so the next session can refresh immediately.
        lastRefreshFailedAt = 0;
        inFlightRefresh = null;
        // Fully clear local auth state (tokens in storage + in-memory session).
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Even if signOut fails, force a hard redirect so stale state is dropped.
      } finally {
        if (typeof window !== "undefined") {
          window.location.assign(signInHref);
        }
        // Note: we intentionally leave `signingOut` true; the page is about to
        // unload via the redirect above, so resetting state would only allow a
        // brief window for re-clicks before navigation completes.
      }
    };

    return (
      <div
        className="rounded-2xl border border-hotel-purple/30 bg-hotel-purple/5 p-6 shadow-premium"
        role="alert"
        aria-live="assertive"
        aria-busy={signingOut}
      >
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-hotel-purple-light flex items-center justify-center shrink-0">
            <LogIn className="h-5 w-5 text-hotel-purple" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-semibold text-lg">Session expired</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {signingOut
                ? "Signing you out…"
                : error || "Your session has expired. Please sign in again to view advanced reports."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={handleRetrySession} variant="outline" disabled={signingOut}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Try again
              </Button>
              <Button onClick={handleSignOut} variant="outline" disabled={signingOut} aria-busy={signingOut}>
                {signingOut ? (
                  <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <LogOut className="h-4 w-4 mr-2" />
                )}
                {signingOut ? "Signing out…" : "Sign out"}
              </Button>
              {signingOut ? (
                <Button disabled className="bg-gradient-cta opacity-60">
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign in again
                </Button>
              ) : (
                <Button asChild className="bg-gradient-cta hover:opacity-90">
                  <Link to={signInHref}>
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign in again
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }



  if (error || !data) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive flex items-center justify-between gap-3">
        <span>{error || "No advanced data available."}</span>
        <Button size="sm" variant="outline" onClick={handleRetrySession}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  const kpiCards = [
    { label: "ADR", value: `€${data.kpis.adr.toLocaleString()}`, hint: "Average daily rate" },
    { label: "RevPAR", value: `€${data.kpis.revpar.toLocaleString()}`, hint: "Revenue per available room" },
    { label: "Occupancy", value: `${data.kpis.occupancy_rate}%`, hint: "Room-nights sold / available" },
    { label: "Avg lead time", value: `${data.kpis.avg_lead_time_days} d`, hint: "Booking to arrival" },
    { label: "Avg stay", value: `${data.kpis.avg_stay_nights} n`, hint: "Nights per reservation" },
    { label: "Cancellations", value: `${data.kpis.cancellation_rate}%`, hint: "Cancelled / total" },
  ];

  // Pure debounce window: range changed but we haven't started fetching yet.
  // Show a soft "stale" badge without dimming, so previous results stay fully
  // legible until the new fetch actually kicks off.
  const isStaleDebounce = isDebouncing && !(loading && data !== null);
  // Active background refetch (post-debounce): keep the dimmed + spinner state.
  const isBackgroundFetching = loading && data !== null && !refreshing && !locked;

  return (
    <div className={`space-y-4 transition-opacity ${isBackgroundFetching ? "opacity-60" : "opacity-100"}`}>
      <div className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-hotel-purple" />
        <h2 className="font-display font-semibold text-lg">Advanced Analytics</h2>
        <span className="text-xs px-2 py-0.5 rounded-full bg-hotel-purple-light text-hotel-purple font-medium">Pro</span>
        {isStaleDebounce && (
          <span
            className="ml-2 inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full border border-hotel-purple/30 bg-hotel-purple/5 text-hotel-purple"
            aria-live="polite"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-hotel-purple animate-pulse" />
            Results may be updating
          </span>
        )}
        {isBackgroundFetching && (
          <span
            className="ml-2 inline-flex items-center gap-1.5 text-xs text-hotel-purple"
            aria-live="polite"
            aria-busy="true"
          >
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-hotel-purple border-t-transparent" />
            Updating…
          </span>
        )}
      </div>



      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map(c => (
          <div key={c.label} className="rounded-xl border bg-card p-4 shadow-premium">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="text-xl font-semibold font-display mt-1">{c.value}</p>
            <p className="text-[10px] text-muted-foreground mt-1">{c.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-3">Booking Source Mix</h3>
          {data.source_mix.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <div className="space-y-2">
              {data.source_mix.map(s => (
                <div key={s.source} className="flex items-center justify-between text-sm">
                  <span className="capitalize">{s.source.replace("_", " ")}</span>
                  <span className="text-muted-foreground">
                    {s.count} bookings · €{s.revenue.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-3">Lead Time Distribution</h3>
          <div className="space-y-2">
            {data.lead_time_buckets.map(b => {
              const max = Math.max(...data.lead_time_buckets.map(x => x.count), 1);
              const pct = (b.count / max) * 100;
              return (
                <div key={b.label} className="text-sm">
                  <div className="flex justify-between mb-1">
                    <span>{b.label}</span>
                    <span className="text-muted-foreground">{b.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-gradient-cta" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
