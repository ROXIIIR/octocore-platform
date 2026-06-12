import { Link } from "react-router-dom";
import { AlertTriangle, Clock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHotelClient } from "@/hooks/useHotelClient";

/**
 * Banner shown across hotel routes when the account is on a trial.
 * - Trialing with days left → soft reminder.
 * - Trial expired → hard upgrade banner (writes are blocked at the DB level).
 * - Suspended → blocked notice.
 */
export function TrialBanner() {
  const { status, trialExpired, trialDaysLeft, loading } = useHotelClient();
  if (loading || !status) return null;

  if (status === "suspended") {
    return (
      <div
        role="alert"
        className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 flex items-start gap-3"
      >
        <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
        <div className="flex-1 text-sm">
          <p className="font-semibold text-destructive">Account suspended</p>
          <p className="text-destructive/80">
            Your account is currently suspended. Please contact support to restore access.
          </p>
        </div>
      </div>
    );
  }

  if (trialExpired) {
    return (
      <div
        role="alert"
        className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 flex items-start gap-3 flex-wrap"
      >
        <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
        <div className="flex-1 min-w-[200px] text-sm">
          <p className="font-semibold text-destructive">Your free trial has expired</p>
          <p className="text-destructive/80">
            You can still view your data, but creating or editing anything is disabled
            until you upgrade.
          </p>
        </div>
        <Button asChild size="sm" className="bg-gradient-cta hover:opacity-90">
          <Link to="/hotel/subscription">
            <Sparkles className="h-4 w-4 mr-2" />
            Upgrade now
          </Link>
        </Button>
      </div>
    );
  }

  if (status === "trialing" && trialDaysLeft !== null) {
    const urgent = trialDaysLeft <= 2;
    return (
      <div
        className={`mb-4 rounded-xl border px-4 py-3 flex items-center gap-3 flex-wrap ${
          urgent
            ? "border-hotel-orange/40 bg-hotel-orange/10"
            : "border-hotel-purple/30 bg-hotel-purple/5"
        }`}
      >
        <Clock
          className={`h-5 w-5 shrink-0 ${
            urgent ? "text-hotel-orange" : "text-hotel-purple"
          }`}
        />
        <div className="flex-1 min-w-[200px] text-sm">
          <p className="font-semibold">
            {trialDaysLeft === 0
              ? "Your free trial ends today"
              : `${trialDaysLeft} ${trialDaysLeft === 1 ? "day" : "days"} left in your free trial`}
          </p>
          <p className="text-muted-foreground text-xs">
            Upgrade anytime to keep full access without interruption.
          </p>
        </div>
        <Button asChild size="sm" variant={urgent ? "default" : "outline"} className={urgent ? "bg-gradient-cta hover:opacity-90" : ""}>
          <Link to="/hotel/subscription">
            <Sparkles className="h-4 w-4 mr-2" />
            Upgrade
          </Link>
        </Button>
      </div>
    );
  }

  return null;
}
