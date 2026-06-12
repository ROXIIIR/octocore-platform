import { Link } from "react-router-dom";
import { Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlan } from "@/hooks/usePlan";
import { FeatureKey, minPlanForFeature, PLANS } from "@/lib/plans";

interface PlanGateProps {
  feature: FeatureKey;
  children: React.ReactNode;
}

export function PlanGate({ feature, children }: PlanGateProps) {
  const { hasFeature, loading, config } = usePlan();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (hasFeature(feature)) return <>{children}</>;

  const requiredPlan = PLANS[minPlanForFeature(feature)];

  return (
    <div className="max-w-2xl mx-auto py-12">
      <div className="rounded-2xl border bg-card p-8 shadow-premium text-center">
        <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-hotel-purple-light flex items-center justify-center">
          <Lock className="h-6 w-6 text-hotel-purple" />
        </div>
        <h2 className="text-2xl font-bold font-display mb-2">
          This feature requires the {requiredPlan.name} plan
        </h2>
        <p className="text-muted-foreground mb-6">
          Your current plan ({config?.name ?? "—"}) doesn't include this feature.
          Upgrade to {requiredPlan.name} to unlock it.
        </p>
        <div className="rounded-xl border bg-muted/30 p-4 mb-6 text-left">
          <p className="text-sm font-semibold mb-2 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-hotel-orange" />
            {requiredPlan.name} includes
          </p>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {requiredPlan.bullets.map(b => <li key={b}>• {b}</li>)}
          </ul>
        </div>
        <Button asChild className="bg-gradient-cta hover:opacity-90">
          <Link to="/hotel/subscription">Upgrade plan</Link>
        </Button>
      </div>
    </div>
  );
}
