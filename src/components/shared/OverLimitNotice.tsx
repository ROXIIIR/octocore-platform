import { Link } from "react-router-dom";
import { AlertTriangle, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OverLimitNoticeProps {
  count: number;
  limit: number;
  planName: string | null;
  /** What is being blocked, e.g. "reservations" or "rooms". */
  blockedAction: string;
}

/**
 * Banner shown when a hotel is over the current plan's room limit
 * (usually after a downgrade). Blocks creation of new reservations/rooms
 * until the owner removes rooms or upgrades their plan.
 */
export function OverLimitNotice({ count, limit, planName, blockedAction }: OverLimitNoticeProps) {
  const limitLabel = limit === Infinity ? "unlimited" : limit;
  return (
    <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 flex flex-col sm:flex-row items-start gap-3">
      <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
        <AlertTriangle className="h-5 w-5 text-destructive" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">
          You're over your {planName ?? "current"} plan limit
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Your hotel has <strong>{count} rooms</strong> but the {planName ?? "current"} plan allows only{" "}
          <strong>{limitLabel}</strong>. New {blockedAction} are blocked until you either
          remove rooms or upgrade your plan.
        </p>
      </div>
      <Button asChild size="sm" className="bg-gradient-cta hover:opacity-90 w-full sm:w-auto">
        <Link to="/hotel/subscription">
          Upgrade plan <ArrowUpRight className="h-4 w-4 ml-1" />
        </Link>
      </Button>
    </div>
  );
}
